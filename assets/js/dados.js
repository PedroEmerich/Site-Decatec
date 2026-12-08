// Decatec — dados das peças e do caminho de drone.
// Dois modos, com as mesmas funções:
//  - "supabase": banco de verdade, com login (configurado em config.js);
//  - "demo": sem banco. Tudo fica neste navegador (IndexedDB). Serve para ver e testar a área administrativa.
import config from './config.js';

const temBanco = !!(config.supabaseUrl && config.supabaseChave);
export const modo = temBanco ? 'supabase' : 'demo';
const BUCKET = 'midia';

// ---------- utilidades ----------
const semAcento = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function criarId(nome) {
  const base = semAcento(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'peca';
  return base + '-' + Math.random().toString(36).slice(2, 7);
}
// peça como o site usa (o banco chama a descrição de "descricao")
function normalizar(p) {
  const fotos = (p.fotos && p.fotos.length ? p.fotos : (p.img ? [p.img] : [])).filter(Boolean);
  return {
    id: p.id, nome: p.nome || '', codigo: p.codigo || '', marca: p.marca || 'Deca',
    cats: p.cats || [], linhas: p.linhas || [], tipo: p.tipo || 'Outros', bitolas: p.bitolas || [],
    desc: p.desc ?? p.descricao ?? '', info: p.info || '',
    fotos, img: fotos[0] || '', videos: (p.videos || []).filter(Boolean),
    ativo: p.ativo !== false, rel: Number.isFinite(+p.rel) ? +p.rel : 999,
    atualizado_em: p.atualizado_em || null,
  };
}
const paraBanco = (p) => ({
  id: p.id, nome: p.nome, codigo: p.codigo, marca: p.marca, cats: p.cats, linhas: p.linhas, tipo: p.tipo,
  bitolas: p.bitolas, descricao: p.desc, info: p.info, img: p.fotos[0] || '', fotos: p.fotos, videos: p.videos,
  ativo: p.ativo, rel: p.rel, atualizado_em: new Date().toISOString(),
});

// ================= modo demonstração (IndexedDB) =================
const idb = (() => {
  let db;
  const abrir = () => db || (db = new Promise((ok, erro) => {
    const r = indexedDB.open('decatec-demo', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
  }));
  const op = async (tipo, fn) => {
    const d = await abrir();
    return new Promise((ok, erro) => {
      const t = d.transaction('kv', tipo); const req = fn(t.objectStore('kv'));
      t.oncomplete = () => ok(req && req.result); t.onerror = () => erro(t.error);
    });
  };
  return {
    get: (k) => op('readonly', (s) => s.get(k)),
    set: (k, v) => op('readwrite', (s) => s.put(v, k)),
    del: (k) => op('readwrite', (s) => s.delete(k)),
  };
})();
const urlsDemo = new Map();
async function resolverDemo(u) {
  if (!u || !u.startsWith('idb:')) return u;
  if (urlsDemo.has(u)) return urlsDemo.get(u);
  const blob = await idb.get('arq:' + u.slice(4));
  const url = blob ? URL.createObjectURL(blob) : '';
  urlsDemo.set(u, url);
  return url;
}
async function pecasDemo() {
  let lista = await idb.get('pecas');
  if (!lista) {
    const d = await fetch(new URL('../data/catalogo.json', import.meta.url)).then((r) => r.json());
    lista = d.pecas.map((p) => normalizar({ ...p, ativo: true }));
    await idb.set('pecas', lista);
  }
  return lista.map(normalizar);
}

const demo = {
  async usuario() { return (await idb.get('sessao')) || null; },
  async entrar(email, senha) {
    if (senha !== 'demo') throw new Error('No modo demonstração a senha é "demo".');
    const u = { email: email || 'demo@decatec' };
    await idb.set('sessao', u);
    return u;
  },
  async sair() { await idb.del('sessao'); },
  async listar() { return pecasDemo(); },
  async salvar(p) {
    const lista = await pecasDemo();
    const i = lista.findIndex((x) => x.id === p.id);
    const nova = normalizar({ ...p, atualizado_em: new Date().toISOString() });
    if (i >= 0) lista[i] = nova; else lista.unshift(nova);
    await idb.set('pecas', lista);
    return nova;
  },
  async excluir(id) {
    const lista = await pecasDemo();
    const p = lista.find((x) => x.id === id);
    if (p && p.ativo) throw new Error('Inative a peça antes de excluir.');
    await idb.set('pecas', lista.filter((x) => x.id !== id));
    for (const u of [...(p?.fotos || []), ...(p?.videos || [])]) if (u.startsWith('idb:')) await idb.del('arq:' + u.slice(4));
  },
  async enviar(arquivo) {
    const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
    await idb.set('arq:' + id, arquivo);
    return 'idb:' + id;
  },
  resolver: resolverDemo,
  async lerCaminho() { return (await idb.get('caminho')) || []; },
  async salvarCaminho(lista) { await idb.set('caminho', lista); },
  // o site público só usa o modo demonstração se ele já foi usado neste navegador
  async ativoNoSite() { return !!(await idb.get('pecas')); },
};

// ================= Supabase =================
let sbPromessa;
const sb = () => sbPromessa || (sbPromessa = import('https://esm.sh/@supabase/supabase-js@2')
  .then(({ createClient }) => createClient(config.supabaseUrl, config.supabaseChave)));
const falhou = (error, msg) => { if (error) throw new Error(msg ? msg + ' (' + error.message + ')' : error.message); };

const banco = {
  async usuario() {
    const c = await sb();
    const { data } = await c.auth.getSession();
    return data.session ? { email: data.session.user.email, id: data.session.user.id } : null;
  },
  async entrar(email, senha) {
    const c = await sb();
    const { data, error } = await c.auth.signInWithPassword({ email, password: senha });
    if (error) throw new Error('E-mail ou senha não conferem.');
    const { data: adm } = await c.from('admins').select('user_id').eq('user_id', data.user.id).maybeSingle();
    if (!adm) { await c.auth.signOut(); throw new Error('Este usuário não tem acesso à área administrativa.'); }
    return { email: data.user.email, id: data.user.id };
  },
  async sair() { await (await sb()).auth.signOut(); },
  async listar() {
    const { data, error } = await (await sb()).from('pecas').select('*').order('nome');
    falhou(error, 'Não deu para ler as peças');
    return data.map(normalizar);
  },
  async salvar(p) {
    const { data, error } = await (await sb()).from('pecas').upsert(paraBanco(normalizar(p))).select().single();
    falhou(error, 'Não deu para salvar');
    return normalizar(data);
  },
  async excluir(id) {
    const c = await sb();
    const { data: p } = await c.from('pecas').select('ativo,fotos,videos').eq('id', id).maybeSingle();
    if (p && p.ativo) throw new Error('Inative a peça antes de excluir.');
    const { error } = await c.from('pecas').delete().eq('id', id);
    falhou(error, 'Não deu para excluir');
    // apaga os arquivos enviados para ela (os que estão no nosso armazenamento)
    const marca = `/storage/v1/object/public/${BUCKET}/`;
    const caminhos = [...(p?.fotos || []), ...(p?.videos || [])].filter((u) => u.includes(marca)).map((u) => decodeURIComponent(u.split(marca)[1]));
    if (caminhos.length) await c.storage.from(BUCKET).remove(caminhos);
  },
  async enviar(arquivo, pasta = 'pecas') {
    const c = await sb();
    const ext = (arquivo.name || '').split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || (arquivo.type.split('/')[1] || 'bin');
    const nome = `${pasta}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await c.storage.from(BUCKET).upload(nome, arquivo, { contentType: arquivo.type, cacheControl: '31536000' });
    falhou(error, 'Não deu para enviar o arquivo');
    return c.storage.from(BUCKET).getPublicUrl(nome).data.publicUrl;
  },
  resolver: async (u) => u,
  async lerCaminho() {
    const { data, error } = await (await sb()).from('caminho').select('*').order('ordem');
    falhou(error);
    return data;
  },
  async salvarCaminho(lista) {
    const linhas = lista.map((t, i) => ({ ordem: i + 1, titulo: t.titulo || '', sub: t.sub || '', video: t.video || '', capa: t.capa || '' }));
    const { error } = await (await sb()).from('caminho').upsert(linhas);
    falhou(error, 'Não deu para salvar o caminho');
  },
  async ativoNoSite() { return true; },
};

export const dados = temBanco ? banco : demo;

// ---------- para o site público ----------
const comPrazo = (p, ms) => Promise.race([p, new Promise((_, erro) => setTimeout(() => erro(new Error('demorou')), ms))]);

// leitura pública direto pela API do banco (sem baixar a biblioteca do Supabase)
async function rest(caminho) {
  const r = await fetch(`${config.supabaseUrl}/rest/v1/${caminho}`, { headers: { apikey: config.supabaseChave, Authorization: `Bearer ${config.supabaseChave}` } });
  if (!r.ok) throw new Error('banco ' + r.status);
  return r.json();
}

// peças ativas, com os endereços das fotos prontos; null = usar o catálogo fixo do HTML
export async function pecasPublicas() {
  try {
    if (!(await dados.ativoNoSite())) return null;
    const ler = temBanco ? rest('pecas?select=*&ativo=eq.true&order=rel,nome').then((l) => l.map(normalizar)) : dados.listar();
    const lista = (await comPrazo(ler, 6000)).filter((p) => p.ativo);
    if (!lista.length) return null;
    for (const p of lista) {
      p.fotos = await Promise.all(p.fotos.map(dados.resolver));
      p.videos = await Promise.all(p.videos.map(dados.resolver));
      p.img = p.fotos[0] || '';
    }
    return lista;
  } catch (_) { return null; }
}

export async function caminhoPublico() {
  try {
    if (!(await dados.ativoNoSite())) return null;
    const lista = await comPrazo(temBanco ? rest('caminho?select=*&order=ordem') : dados.lerCaminho(), 6000);
    if (!lista.length) return null;
    for (const t of lista) { t.video = await dados.resolver(t.video); t.capa = await dados.resolver(t.capa); }
    return lista;
  } catch (_) { return null; }
}
