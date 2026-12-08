// Decatec — área administrativa: entrar, listar, criar, editar, inativar e excluir peças; vídeos do caminho.
import { dados, modo, criarId } from './dados.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const BITOLAS = ['½"', '¾"', '1"', '1¼"', '1½"'];

let meta = { categorias: [], linhas: [], tipos: [] };
let pecas = [];
let filtro = 'todas';

// ---------- avisos ----------
let toastT;
function avisar(txt, erro) {
  const t = $('toast');
  t.textContent = txt; t.classList.toggle('adm-toast--erro', !!erro); t.classList.add('adm-toast--on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('adm-toast--on'), 3800);
}

// ---------- entrar / sair ----------
async function inicio() {
  if (modo === 'demo') { $('adm-modo').hidden = false; $('adm-aviso-demo').hidden = false; $('login-dica').hidden = false; }
  meta = (await fetch('assets/data/catalogo.json').then((r) => r.json())).meta;
  let u = null;
  try { u = await dados.usuario(); } catch (_) {}
  if (u) mostrarPainel(u); else mostrarLogin();
}

function mostrarLogin() {
  $('tela-painel').hidden = true; $('adm-conta').hidden = true; $('tela-login').hidden = false;
  $('form-login').email.focus();
}

$('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target, erro = $('login-erro');
  erro.textContent = '';
  if (!f.email.value.trim() || !f.senha.value) { erro.textContent = 'Preencha e-mail e senha.'; return; }
  const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Entrando…';
  try {
    const u = await dados.entrar(f.email.value.trim(), f.senha.value);
    f.senha.value = '';
    mostrarPainel(u);
  } catch (err) { erro.textContent = err.message || 'Não deu para entrar.'; }
  b.disabled = false; b.textContent = 'Entrar';
});
document.querySelector('.adm-senha__ver').addEventListener('click', (e) => {
  const i = e.target.previousElementSibling, ver = i.type === 'password';
  i.type = ver ? 'text' : 'password'; e.target.textContent = ver ? 'Esconder' : 'Mostrar'; e.target.setAttribute('aria-pressed', ver);
});
$('adm-sair').addEventListener('click', async () => { await dados.sair(); location.reload(); });

async function mostrarPainel(u) {
  $('tela-login').hidden = true; $('tela-painel').hidden = false; $('adm-conta').hidden = false;
  $('adm-email').textContent = u.email || '';
  montarOpcoes();
  await carregar();
}

// ---------- abas ----------
const abas = [$('tab-pecas'), $('tab-caminho')];
function escolherAba(a) {
  abas.forEach((b) => {
    const sel = b === a; b.setAttribute('aria-selected', sel); b.tabIndex = sel ? 0 : -1;
    $(b.getAttribute('aria-controls')).hidden = !sel;
  });
  if (a.id === 'tab-caminho') carregarCaminho();
}
abas.forEach((a, i) => {
  a.addEventListener('click', () => escolherAba(a));
  a.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const b = abas[(i + (e.key === 'ArrowRight' ? 1 : abas.length - 1)) % abas.length]; escolherAba(b); b.focus();
  });
});

// ---------- lista ----------
async function carregar() {
  $('carregando').hidden = false;
  try { pecas = await dados.listar(); } catch (err) { avisar(err.message, true); pecas = []; }
  $('carregando').hidden = true;
  desenhar();
}

const urls = new Map();
async function url(u) { if (!urls.has(u)) urls.set(u, await dados.resolver(u)); return urls.get(u); }

function desenhar() {
  const q = norm($('busca').value).split(/\s+/).filter(Boolean);
  $('n-todas').textContent = pecas.length;
  $('n-ativas').textContent = pecas.filter((p) => p.ativo).length;
  $('n-inativas').textContent = pecas.filter((p) => !p.ativo).length;
  const vis = pecas
    .filter((p) => filtro === 'todas' || (filtro === 'ativas') === p.ativo)
    .filter((p) => { const t = norm(p.nome + ' ' + p.codigo + ' ' + p.tipo + ' ' + p.marca); return q.every((x) => t.includes(x)); })
    .sort((a, b) => (a.ativo === b.ativo ? 0 : a.ativo ? 1 : -1) || a.nome.localeCompare(b.nome, 'pt'));
  const lista = $('lista');
  lista.innerHTML = vis.map((p) => `
    <li class="adm-item${p.ativo ? '' : ' adm-item--inativa'}" data-id="${esc(p.id)}">
      <span class="adm-item__foto">${p.img ? `<img alt="" loading="lazy" data-src="${esc(p.img)}">` : '<span>sem foto</span>'}</span>
      <span class="adm-item__txt">
        <b>${esc(p.nome)}</b>
        <small>${[p.marca, p.codigo && 'cód. ' + p.codigo, p.tipo].filter(Boolean).map(esc).join(' · ')}${p.videos.length ? ` · ${p.videos.length} vídeo${p.videos.length > 1 ? 's' : ''}` : ''}</small>
      </span>
      <span class="adm-status adm-status--${p.ativo ? 'ativa' : 'inativa'}">${p.ativo ? 'Ativa' : 'Inativa'}</span>
      <span class="adm-item__acoes">
        <button class="adm-btn adm-btn--linha adm-btn--peq" type="button" data-acao="editar">Editar<span class="sr"> ${esc(p.nome)}</span></button>
        <button class="adm-btn adm-btn--linha adm-btn--peq" type="button" data-acao="ativo">${p.ativo ? 'Inativar' : 'Ativar'}<span class="sr"> ${esc(p.nome)}</span></button>
        ${p.ativo ? '' : `<button class="adm-btn adm-btn--perigo adm-btn--peq" type="button" data-acao="excluir">Excluir<span class="sr"> ${esc(p.nome)}</span></button>`}
      </span>
    </li>`).join('');
  $('vazio').hidden = vis.length > 0;
  lista.querySelectorAll('img[data-src]').forEach(async (i) => { i.src = await url(i.dataset.src); });
}

$('busca').addEventListener('input', desenhar);
document.querySelectorAll('[data-filtro]').forEach((b) => b.addEventListener('click', () => {
  filtro = b.dataset.filtro;
  document.querySelectorAll('[data-filtro]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  desenhar();
}));

$('lista').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-acao]'); if (!b) return;
  const p = pecas.find((x) => x.id === b.closest('.adm-item').dataset.id); if (!p) return;
  if (b.dataset.acao === 'editar') abrirEditor(p);
  if (b.dataset.acao === 'ativo') {
    b.disabled = true;
    try {
      const nova = await dados.salvar({ ...p, ativo: !p.ativo });
      Object.assign(p, nova);
      avisar(p.ativo ? 'Peça ativada. Já aparece no catálogo.' : 'Peça inativada. Saiu do catálogo; agora pode ser excluída.');
      desenhar();
      document.querySelector(`.adm-item[data-id="${CSS.escape(p.id)}"] [data-acao="ativo"]`)?.focus();
    } catch (err) { avisar(err.message, true); b.disabled = false; }
  }
  if (b.dataset.acao === 'excluir') {
    const dlg = $('confirmar');
    $('cf-texto').textContent = p.nome;
    dlg.returnValue = '';
    dlg.showModal();
    dlg.addEventListener('close', async () => {
      if (dlg.returnValue !== 'sim') { b.focus(); return; }
      try {
        await dados.excluir(p.id);
        pecas = pecas.filter((x) => x !== p);
        avisar('Peça excluída.');
        desenhar();
        $('busca').focus();
      } catch (err) { avisar(err.message, true); }
    }, { once: true });
  }
});

// ---------- editor ----------
const form = $('form-peca');
const editor = $('editor');
let atual = null;        // peça em edição (null = nova)
let fotos = [];          // [{ url } | { arquivo, previa }]
let videos = [];

function chips(caixa, nome, opcoes) {
  caixa.innerHTML = opcoes.map(([v, rot]) => `<label class="adm-chip"><input type="checkbox" name="${nome}" value="${esc(v)}"><span>${esc(rot)}</span></label>`).join('');
}
function montarOpcoes() {
  $('ed-tipo').innerHTML = meta.tipos.map((t) => `<option>${esc(t)}</option>`).join('');
  chips($('ed-cats'), 'cats', meta.categorias);
  chips($('ed-linhas'), 'linhas', meta.linhas);
  chips($('ed-bitolas'), 'bitolas', BITOLAS.map((b) => [b, b]));
}
const marcados = (nome) => [...form.querySelectorAll(`input[name="${nome}"]:checked`)].map((i) => i.value);

function abrirEditor(p) {
  atual = p || null;
  form.reset();
  $('ed-erro').textContent = '';
  $('ed-titulo').textContent = p ? 'Editar peça' : 'Nova peça';
  const v = p || { nome: '', codigo: '', marca: 'Deca', tipo: meta.tipos[meta.tipos.length - 1] || 'Outros', cats: [], linhas: [], bitolas: [], desc: '', info: '', ativo: true, fotos: [], videos: [] };
  form.nome.value = v.nome; form.codigo.value = v.codigo; form.marca.value = v.marca; form.tipo.value = v.tipo;
  form.desc.value = v.desc; form.info.value = v.info; form.ativo.checked = v.ativo;
  ['cats', 'linhas', 'bitolas'].forEach((g) => form.querySelectorAll(`input[name="${g}"]`).forEach((i) => { i.checked = v[g].includes(i.value); }));
  fotos = v.fotos.map((u) => ({ url: u }));
  videos = v.videos.map((u) => ({ url: u }));
  desenharMidias();
  editor.showModal();
  form.nome.focus();
}
$('nova').addEventListener('click', () => abrirEditor(null));
editor.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', () => editor.close()));

const ehYoutube = (u) => /youtube\.com|youtu\.be/.test(u);
async function previa(m) {
  if (m.arquivo) return m.previa || (m.previa = URL.createObjectURL(m.arquivo));
  return ehYoutube(m.url) ? '' : url(m.url);
}
function desenharMidias() {
  const fc = $('ed-fotos');
  fc.innerHTML = fotos.map((m, i) => `
    <div class="adm-midia">
      <img alt="Foto ${i + 1}${i === 0 ? ' (capa)' : ''}" data-i="${i}">
      ${i === 0 ? '<span class="adm-midia__capa">Capa</span>' : `<button type="button" class="adm-midia__btn" data-capa="${i}">Pôr como capa</button>`}
      <button type="button" class="adm-midia__tirar" data-tirar-foto="${i}" aria-label="Tirar foto ${i + 1}">×</button>
    </div>`).join('') || '<p class="adm-dica">Sem fotos ainda.</p>';
  fc.querySelectorAll('img[data-i]').forEach(async (img) => { img.src = await previa(fotos[+img.dataset.i]); });
  const vc = $('ed-videos');
  vc.innerHTML = videos.map((m, i) => `
    <div class="adm-midia adm-midia--video">
      ${m.url && ehYoutube(m.url) ? `<span class="adm-midia__yt">YouTube<small>${esc(m.url)}</small></span>` : `<video muted playsinline preload="metadata" data-i="${i}"></video>`}
      <button type="button" class="adm-midia__tirar" data-tirar-video="${i}" aria-label="Tirar vídeo ${i + 1}">×</button>
    </div>`).join('') || '<p class="adm-dica">Sem vídeos.</p>';
  vc.querySelectorAll('video[data-i]').forEach(async (v) => { v.src = await previa(videos[+v.dataset.i]); });
}
$('ed-fotos').addEventListener('click', (e) => {
  const c = e.target.closest('[data-capa]'), t = e.target.closest('[data-tirar-foto]');
  if (c) { const [m] = fotos.splice(+c.dataset.capa, 1); fotos.unshift(m); desenharMidias(); }
  if (t) { fotos.splice(+t.dataset.tirarFoto, 1); desenharMidias(); }
});
$('ed-videos').addEventListener('click', (e) => {
  const t = e.target.closest('[data-tirar-video]');
  if (t) { videos.splice(+t.dataset.tirarVideo, 1); desenharMidias(); }
});
$('ed-add-fotos').addEventListener('change', (e) => {
  [...e.target.files].forEach((f) => fotos.push({ arquivo: f }));
  e.target.value = ''; desenharMidias();
});
const LIMITE_VIDEO = 50 * 1024 * 1024;
$('ed-add-video').addEventListener('change', (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  if (f.size > LIMITE_VIDEO) { avisar('Vídeo maior que 50 MB. Reduza o vídeo ou use um link do YouTube.', true); return; }
  videos.push({ arquivo: f }); desenharMidias();
});
$('ed-add-youtube').addEventListener('click', () => {
  const u = $('ed-youtube').value.trim();
  if (!ehYoutube(u)) { avisar('Cole um link do YouTube (youtube.com ou youtu.be).', true); return; }
  videos.push({ url: u }); $('ed-youtube').value = ''; desenharMidias();
});

// foto reduzida para no máximo 1200 px, em WebP
async function reduzir(arquivo) {
  try {
    const bmp = await createImageBitmap(arquivo);
    const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.85));
    return blob ? new File([blob], (arquivo.name || 'foto').replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' }) : arquivo;
  } catch (_) { return arquivo; }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const erro = $('ed-erro'); erro.textContent = '';
  const nome = form.nome.value.trim();
  if (!nome) { erro.textContent = 'Dê um nome para a peça.'; form.nome.focus(); return; }
  const b = $('ed-salvar'); b.disabled = true;
  try {
    const enviar = async (lista, foto) => {
      const out = [];
      for (let i = 0; i < lista.length; i++) {
        const m = lista[i];
        if (m.url) { out.push(m.url); continue; }
        b.textContent = `Enviando ${foto ? 'foto' : 'vídeo'} ${i + 1}…`;
        out.push(await dados.enviar(foto ? await reduzir(m.arquivo) : m.arquivo, foto ? 'pecas' : 'videos'));
      }
      return out;
    };
    const urlsFotos = await enviar(fotos, true);
    const urlsVideos = await enviar(videos, false);
    b.textContent = 'Salvando…';
    const peca = {
      ...(atual || { id: criarId(nome), rel: 999 }),
      nome, codigo: form.codigo.value.trim(), marca: form.marca.value, tipo: form.tipo.value,
      cats: marcados('cats'), linhas: marcados('linhas'), bitolas: marcados('bitolas'),
      desc: form.desc.value.trim(), info: form.info.value.trim(), ativo: form.ativo.checked,
      fotos: urlsFotos, videos: urlsVideos,
    };
    const salva = await dados.salvar(peca);
    if (atual) Object.assign(atual, salva); else pecas.unshift(salva);
    editor.close();
    avisar(atual ? 'Peça salva.' : 'Peça criada.');
    desenhar();
  } catch (err) { erro.textContent = err.message || 'Não deu para salvar.'; }
  b.disabled = false; b.textContent = 'Salvar peça';
});

// ---------- caminho de drone ----------
const TRECHOS_PADRAO = [
  ['Chegando em Alphaville', 'A entrada da cidade'], ['Pelas alamedas', 'Rumo ao Centro Comercial'],
  ['No Centro Comercial', 'A Calçada dos Cravos'], ['Chegou', 'A porta da Decatec, nº 116'],
];
let trechos = [];
async function carregarCaminho() {
  let lista = [];
  try { lista = await dados.lerCaminho(); } catch (err) { avisar(err.message, true); }
  trechos = TRECHOS_PADRAO.map(([titulo, sub], i) => {
    const t = lista.find((x) => +x.ordem === i + 1) || lista[i] || {};
    return { titulo: t.titulo || titulo, sub: t.sub || sub, video: t.video || '', capa: t.capa || '', novoVideo: null, novaCapa: null };
  });
  desenharCaminho();
}
function desenharCaminho() {
  $('caminho-lista').innerHTML = trechos.map((t, i) => `
    <fieldset class="adm-cartao adm-trecho" data-i="${i}">
      <legend>Trecho ${i + 1}</legend>
      <div class="adm-trecho__previa">${t.video || t.novoVideo ? `<video muted playsinline preload="metadata" controls data-v="${i}"></video>` : '<span>Sem vídeo</span>'}</div>
      <label class="adm-campo"><span>Título</span><input data-campo="titulo" value="${esc(t.titulo)}" maxlength="60"></label>
      <label class="adm-campo"><span>Subtítulo</span><input data-campo="sub" value="${esc(t.sub)}" maxlength="80"></label>
      <div class="adm-trecho__botoes">
        <label class="adm-btn adm-btn--linha adm-btn--peq adm-arquivo">${t.video || t.novoVideo ? 'Trocar vídeo' : '+ Vídeo'}<input type="file" accept="video/mp4,video/webm,video/quicktime" data-arq="video"></label>
        <label class="adm-btn adm-btn--linha adm-btn--peq adm-arquivo">${t.capa || t.novaCapa ? 'Trocar capa' : '+ Capa'}<input type="file" accept="image/*" data-arq="capa"></label>
        ${t.video || t.novoVideo ? '<button type="button" class="adm-btn adm-btn--fantasma adm-btn--peq" data-tirar>Tirar vídeo</button>' : ''}
      </div>
    </fieldset>`).join('');
  $('caminho-lista').querySelectorAll('video[data-v]').forEach(async (v) => {
    const t = trechos[+v.dataset.v];
    v.src = t.novoVideo ? URL.createObjectURL(t.novoVideo) : await url(t.video);
    if (t.novaCapa || t.capa) v.poster = t.novaCapa ? URL.createObjectURL(t.novaCapa) : await url(t.capa);
  });
}
$('caminho-lista').addEventListener('input', (e) => {
  const i = e.target.closest('[data-i]'); if (!i || !e.target.dataset.campo) return;
  trechos[+i.dataset.i][e.target.dataset.campo] = e.target.value;
});
$('caminho-lista').addEventListener('change', (e) => {
  const i = e.target.closest('[data-i]'), tipo = e.target.dataset.arq; if (!i || !tipo) return;
  const f = e.target.files[0]; if (!f) return;
  if (tipo === 'video' && f.size > LIMITE_VIDEO) { avisar('Vídeo maior que 50 MB. Reduza o vídeo antes de enviar.', true); return; }
  trechos[+i.dataset.i][tipo === 'video' ? 'novoVideo' : 'novaCapa'] = f;
  desenharCaminho();
});
$('caminho-lista').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tirar]'); if (!b) return;
  const t = trechos[+b.closest('[data-i]').dataset.i]; t.video = ''; t.novoVideo = null; desenharCaminho();
});
$('form-caminho').addEventListener('submit', async (e) => {
  e.preventDefault();
  const b = e.target.querySelector('[type=submit]'); b.disabled = true;
  try {
    for (const [i, t] of trechos.entries()) {
      if (t.novoVideo) { b.textContent = `Enviando vídeo ${i + 1}…`; t.video = await dados.enviar(t.novoVideo, 'caminho'); t.novoVideo = null; }
      if (t.novaCapa) { b.textContent = `Enviando capa ${i + 1}…`; t.capa = await dados.enviar(await reduzir(t.novaCapa), 'caminho'); t.novaCapa = null; }
    }
    b.textContent = 'Salvando…';
    await dados.salvarCaminho(trechos.map(({ titulo, sub, video, capa }) => ({ titulo, sub, video, capa })));
    avisar('Caminho salvo. Já aparece na página inicial.');
    desenharCaminho();
  } catch (err) { avisar(err.message || 'Não deu para salvar.', true); }
  b.disabled = false; b.textContent = 'Salvar caminho';
});

inicio();
