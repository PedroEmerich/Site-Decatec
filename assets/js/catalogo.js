// Decatec — catálogo: busca, filtros com contagem, ordenar, grade/lista, "mostrar mais" e detalhe da peça.
// Os cards já vêm no HTML (buscador e quem está sem JavaScript veem tudo); aqui só filtramos e ordenamos.
(() => {
  const grade = document.getElementById('grade');
  if (!grade) return;
  const POR_VEZ = 24;
  const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const medir = (nome, dados) => { try { window.va && window.va('event', { name: nome, data: dados }); } catch (_) {} };
  const mqDesk = window.matchMedia('(min-width: 60rem)');

  // ---------- peças, lidas dos cards ----------
  const pecas = [...grade.querySelectorAll('.card')].map((li) => {
    const nome = li.querySelector('.card__abrir').textContent.trim();
    const codigo = (li.querySelector('.card__cod')?.textContent || '').replace('código', '').trim();
    const p = {
      li, nome, codigo, id: li.dataset.id,
      marca: [li.dataset.marca],
      cat: li.dataset.cats.split(' ').filter(Boolean),
      linha: li.dataset.linhas.split(' ').filter(Boolean),
      tipo: [li.dataset.tipo],
      bitola: li.dataset.bitolas.split('|').filter(Boolean),
      rel: +li.dataset.rel,
    };
    p.texto = norm([nome, codigo, li.dataset.tipo, li.dataset.marca, li.dataset.bitolas].join(' '));
    p.chave = norm(nome);
    return p;
  });
  let extra = {}; // descrição e ficha, do JSON (só para o detalhe)
  let nomesCat = {}, nomesLinha = {};
  fetch('assets/data/catalogo.json').then((r) => r.json()).then((d) => {
    d.pecas.forEach((p) => { extra[p.id] = p; });
    d.meta.categorias.forEach(([id, nome]) => { nomesCat[id] = nome; });
    d.meta.linhas.forEach(([id, nome]) => { nomesLinha[id] = nome; });
    // a busca também acha palavras da descrição
    pecas.forEach((p) => { const x = extra[p.id]; if (x) p.texto += ' ' + norm(x.desc + ' ' + x.info); });
    montarFiltros(); aplicar(false);
  }).catch(() => {});

  // nomes usados nos filtros enquanto o JSON não chega
  const NOMES = {
    marca: { deca: 'Deca', hydra: 'Hydra' },
    cat: { descarga: 'Descarga e caixa acoplada', registros: 'Registros', torneiras: 'Torneiras e misturadores', cozinha: 'Cozinha e banheiro', duchas: 'Duchas e chuveiros', escoamento: 'Válvulas de escoamento', sifoes: 'Sifões', basicos: 'Básicos residenciais' },
    linha: { 'max-duo': 'Hydra Max, Duo, Eco, Plus e Slim', 2515: 'Hydra 2511, 2515 e 2516', 2520: 'Hydra Luxo 2520 e Master 2530', 'caixa-acoplada': 'Caixa acoplada Deca' },
  };
  const ORDEM_BITOLA = ['½"', '¾"', '1"', '1¼"', '1½"'];
  const nomeDe = (g, v) => (g === 'cat' ? nomesCat[v] : g === 'linha' ? nomesLinha[v] : null) || (NOMES[g] && NOMES[g][v]) || v;
  const GRUPOS = ['marca', 'cat', 'linha', 'tipo', 'bitola'];

  // ---------- estado (vai para a URL, dá para mandar o link) ----------
  const est = { q: '', ordem: 'rel', vista: 'grade', limite: POR_VEZ };
  GRUPOS.forEach((g) => { est[g] = new Set(); });
  const url = new URL(location.href);
  est.q = url.searchParams.get('q') || '';
  GRUPOS.forEach((g) => (url.searchParams.get(g) || '').split(',').filter(Boolean).forEach((v) => est[g].add(v)));
  // links antigos da página inicial: ?cat=caixa-acoplada é uma linha
  if (est.cat.has('caixa-acoplada')) { est.cat.delete('caixa-acoplada'); est.linha.add('caixa-acoplada'); }
  est.ordem = url.searchParams.get('ordem') || 'rel';
  est.vista = url.searchParams.get('vista') === 'lista' ? 'lista' : 'grade';

  function salvarURL() {
    const u = new URL(location.href);
    ['q', 'ordem', 'vista', ...GRUPOS].forEach((k) => u.searchParams.delete(k));
    if (est.q) u.searchParams.set('q', est.q);
    GRUPOS.forEach((g) => { if (est[g].size) u.searchParams.set(g, [...est[g]].join(',')); });
    if (est.ordem !== 'rel') u.searchParams.set('ordem', est.ordem);
    if (est.vista !== 'grade') u.searchParams.set('vista', est.vista);
    history.replaceState(null, '', u);
  }

  // ---------- filtro ----------
  const termos = () => norm(est.q).split(/\s+/).filter(Boolean);
  const passaGrupo = (p, g) => !est[g].size || p[g].some((v) => est[g].has(v));
  const passaBusca = (p, ts) => ts.every((t) => p.texto.includes(t));
  // passa em tudo, menos (opcional) num grupo: é o que dá a contagem de cada opção
  const passa = (p, ts, fora) => passaBusca(p, ts) && GRUPOS.every((g) => g === fora || passaGrupo(p, g));

  // ---------- painel de filtros ----------
  const form = document.getElementById('filtro-form');
  function opcoesDe(g) {
    const vals = new Set(); pecas.forEach((p) => p[g].forEach((v) => vals.add(v)));
    let lista = [...vals];
    if (g === 'cat') lista.sort((a, b) => Object.keys(NOMES.cat).indexOf(a) - Object.keys(NOMES.cat).indexOf(b));
    else if (g === 'linha') lista.sort((a, b) => Object.keys(NOMES.linha).indexOf(a) - Object.keys(NOMES.linha).indexOf(b));
    else if (g === 'bitola') lista.sort((a, b) => ORDEM_BITOLA.indexOf(a) - ORDEM_BITOLA.indexOf(b));
    else if (g === 'tipo') lista.sort((a, b) => (a === 'Outros') - (b === 'Outros') || pecas.filter((p) => p.tipo[0] === b).length - pecas.filter((p) => p.tipo[0] === a).length);
    else lista.sort();
    return lista;
  }
  function montarFiltros() {
    GRUPOS.forEach((g) => {
      const caixa = form.querySelector(`[data-grupo="${g}"] .grupo__ops`);
      const abertos = caixa.classList.contains('grupo__ops--todos');
      caixa.innerHTML = '';
      opcoesDe(g).forEach((v, i) => {
        const id = `f-${g}-${i}`;
        const l = document.createElement('label');
        l.className = 'op'; l.htmlFor = id;
        l.innerHTML = `<input type="checkbox" id="${id}" name="${g}"><span class="op__caixa" aria-hidden="true"></span><span class="op__nome"></span><span class="op__n"></span>`;
        l.querySelector('input').value = v;
        l.querySelector('input').checked = est[g].has(v);
        l.querySelector('.op__nome').textContent = nomeDe(g, v);
        caixa.appendChild(l);
      });
      // tipo: mostra 6 e "ver todos"
      const ops = caixa.querySelectorAll('.op');
      if (g === 'tipo' && ops.length > 7) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'grupo__todos';
        const rot = () => { b.textContent = caixa.classList.contains('grupo__ops--todos') ? 'Mostrar menos' : `Ver todos os ${ops.length} tipos`; b.setAttribute('aria-expanded', caixa.classList.contains('grupo__ops--todos')); };
        b.addEventListener('click', () => { caixa.classList.toggle('grupo__ops--todos'); rot(); });
        if (abertos) caixa.classList.add('grupo__ops--todos');
        rot(); caixa.appendChild(b);
      }
    });
    montarAtalhos();
  }
  form.addEventListener('change', (e) => {
    const i = e.target; if (!i.name) return;
    i.checked ? est[i.name].add(i.value) : est[i.name].delete(i.value);
    est.limite = POR_VEZ;
    medir('Filtro', { grupo: i.name, valor: i.value });
    aplicar(true);
  });

  // atalhos de categoria no topo (um por vez)
  const atalhos = document.querySelector('.atalhos');
  function montarAtalhos() {
    atalhos.innerHTML = '';
    const todos = document.createElement('button');
    todos.type = 'button'; todos.className = 'atalho'; todos.dataset.cat = '';
    todos.innerHTML = `Todas <span>${pecas.length}</span>`;
    atalhos.appendChild(todos);
    opcoesDe('cat').forEach((v) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'atalho'; b.dataset.cat = v;
      b.innerHTML = `${nomeDe('cat', v)} <span>${pecas.filter((p) => p.cat.includes(v)).length}</span>`;
      atalhos.appendChild(b);
    });
  }
  atalhos.addEventListener('click', (e) => {
    const b = e.target.closest('.atalho'); if (!b) return;
    est.cat.clear(); if (b.dataset.cat) est.cat.add(b.dataset.cat);
    est.limite = POR_VEZ;
    form.querySelectorAll('input[name="cat"]').forEach((i) => { i.checked = est.cat.has(i.value); });
    aplicar(true);
    document.getElementById('resultados').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  // ---------- busca ----------
  const campo = document.getElementById('q');
  campo.value = est.q;
  let espera;
  campo.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(() => { est.q = campo.value.trim(); est.limite = POR_VEZ; aplicar(true); }, 180); });
  campo.form.addEventListener('submit', (e) => {
    e.preventDefault(); est.q = campo.value.trim(); est.limite = POR_VEZ; aplicar(true);
    document.getElementById('resultados').scrollIntoView({ behavior: 'smooth' });
    if (!visiveis.length && est.q) medir('Busca sem resultado', { termo: est.q.slice(0, 40), pagina: 'catalogo' });
  });

  // ---------- ordenar e vista ----------
  const ordem = document.getElementById('ordem');
  ordem.value = est.ordem;
  ordem.addEventListener('change', () => { est.ordem = ordem.value; aplicar(true); });
  const ORDENS = {
    rel: (a, b) => a.rel - b.rel,
    az: (a, b) => a.chave.localeCompare(b.chave, 'pt'),
    za: (a, b) => b.chave.localeCompare(a.chave, 'pt'),
    cod: (a, b) => (a.codigo || '9').localeCompare(b.codigo || '9'),
    'cod-': (a, b) => (b.codigo || '').localeCompare(a.codigo || ''),
    marca: (a, b) => a.marca[0].localeCompare(b.marca[0]) || a.rel - b.rel,
  };
  const botoesVista = document.querySelectorAll('.vista__btn');
  botoesVista.forEach((b) => b.addEventListener('click', () => { est.vista = b.dataset.vista; aplicar(false); salvarURL(); }));

  // ---------- desenhar ----------
  const totais = document.querySelectorAll('[data-total]');
  const status = document.getElementById('cat-status');
  const ativos = document.querySelector('.ativos');
  const mais = document.querySelector('.cat__mais');
  const vazio = document.getElementById('cat-vazio');
  const btnFiltros = document.querySelector('[data-abrir-filtros]');
  let visiveis = [];

  function aplicar(mudouURL) {
    const ts = termos();
    visiveis = pecas.filter((p) => passa(p, ts)).sort(ORDENS[est.ordem] || ORDENS.rel);
    // reordena o DOM e mostra só até o limite
    const frag = document.createDocumentFragment();
    visiveis.forEach((p) => frag.appendChild(p.li));
    pecas.filter((p) => !visiveis.includes(p)).forEach((p) => frag.appendChild(p.li));
    grade.appendChild(frag);
    pecas.forEach((p) => { p.li.hidden = true; });
    visiveis.slice(0, est.limite).forEach((p) => { p.li.hidden = false; });

    // contagens das opções (facetas)
    form.querySelectorAll('input[type="checkbox"]').forEach((i) => {
      const n = pecas.filter((p) => passa(p, ts, i.name) && p[i.name].includes(i.value)).length;
      const l = i.closest('.op');
      l.querySelector('.op__n').textContent = n;
      i.checked = est[i.name].has(i.value);
      l.classList.toggle('op--zero', n === 0 && !i.checked);
    });
    atalhos.querySelectorAll('.atalho').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat ? (est.cat.size === 1 && est.cat.has(b.dataset.cat)) : !est.cat.size));

    // total e aviso para leitor de tela
    const n = visiveis.length;
    status.innerHTML = `<b>${n}</b> ${n === 1 ? 'peça' : 'peças'}${est.q ? ` para “${est.q.replace(/[<>&"]/g, '')}”` : ''}`;
    totais.forEach((t) => { if (!t.closest('#cat-status')) t.textContent = pecas.length; });

    // filtros ativos em chips
    const lista = [];
    if (est.q) lista.push(['q', est.q, `Busca: ${est.q}`]);
    GRUPOS.forEach((g) => est[g].forEach((v) => lista.push([g, v, nomeDe(g, v)])));
    ativos.hidden = !lista.length;
    ativos.innerHTML = '';
    lista.forEach(([g, v, rot]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ativo';
      b.innerHTML = '<span></span><i aria-hidden="true">×</i>';
      b.querySelector('span').textContent = rot;
      b.setAttribute('aria-label', `Tirar filtro: ${rot}`);
      b.addEventListener('click', () => {
        if (g === 'q') { est.q = ''; campo.value = ''; } else est[g].delete(v);
        aplicar(true); (ativos.querySelector('.ativo') || campo).focus();
      });
      ativos.appendChild(b);
    });
    if (lista.length > 1) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ativo ativo--limpar'; b.dataset.limpar = ''; b.textContent = 'Limpar tudo';
      ativos.appendChild(b);
    }
    const nFiltros = GRUPOS.reduce((s, g) => s + est[g].size, 0);
    const marcaN = btnFiltros.querySelector('.barra-cat__n');
    marcaN.hidden = !nFiltros; marcaN.textContent = nFiltros;

    // mostrar mais
    mais.hidden = n <= est.limite;
    if (!mais.hidden) {
      mais.querySelector('.cat__mostrando').textContent = `Mostrando ${est.limite} de ${n} peças`;
      mais.querySelector('.cat__barra i').style.transform = `scaleX(${est.limite / n})`;
    }
    vazio.hidden = n > 0;
    if (!n) document.getElementById('vazio-zap').dataset.msg = est.q ? `Olá! Procuro a peça "${est.q}". Vocês têm?` : 'Olá! Vim pelo catálogo do site e não achei a minha peça. Posso mandar uma foto?';

    // vista
    grade.classList.toggle('cards--lista', est.vista === 'lista');
    botoesVista.forEach((b) => b.setAttribute('aria-pressed', b.dataset.vista === est.vista));
    if (mudouURL) salvarURL();
  }
  document.getElementById('cat-mais').addEventListener('click', () => {
    const primeiro = est.limite;
    est.limite += POR_VEZ; aplicar(false);
    const alvo = visiveis[primeiro]; if (alvo) alvo.li.querySelector('.card__abrir').focus(); // foco na primeira peça nova
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-limpar]')) return;
    est.q = ''; campo.value = ''; GRUPOS.forEach((g) => est[g].clear()); est.limite = POR_VEZ; aplicar(true);
  });

  // ---------- filtros no celular: gaveta de vidro ----------
  const painel = document.getElementById('filtros');
  const fundo = document.querySelector('.filtro-fundo');
  let quemAbriu = null;
  function abrirFiltros() {
    quemAbriu = document.activeElement;
    painel.classList.add('filtro-painel--aberto'); fundo.hidden = false; document.body.classList.add('sem-rolar');
    btnFiltros.setAttribute('aria-expanded', 'true');
    painel.setAttribute('role', 'dialog'); painel.setAttribute('aria-modal', 'true');
    requestAnimationFrame(() => painel.querySelector('input, button').focus());
  }
  function fecharFiltros() {
    if (!painel.classList.contains('filtro-painel--aberto')) return;
    painel.classList.remove('filtro-painel--aberto'); fundo.hidden = true; document.body.classList.remove('sem-rolar');
    btnFiltros.setAttribute('aria-expanded', 'false');
    painel.removeAttribute('role'); painel.removeAttribute('aria-modal');
    (quemAbriu || btnFiltros).focus();
  }
  btnFiltros.addEventListener('click', abrirFiltros);
  document.querySelectorAll('[data-fechar-filtros]').forEach((b) => b.addEventListener('click', fecharFiltros));
  fundo.addEventListener('click', fecharFiltros);
  painel.addEventListener('keydown', (e) => {
    if (!painel.classList.contains('filtro-painel--aberto')) return;
    if (e.key === 'Escape') { e.preventDefault(); fecharFiltros(); }
    if (e.key === 'Tab') { // foco fica dentro da gaveta
      const f = [...painel.querySelectorAll('input, button, select')].filter((x) => x.offsetParent);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  mqDesk.addEventListener('change', () => { if (mqDesk.matches) fecharFiltros(); });

  // ---------- detalhe da peça ----------
  const modal = document.getElementById('peca-modal');
  const pm = (id) => document.getElementById(id);
  let pecaAtual = null;
  grade.addEventListener('click', (e) => {
    const b = e.target.closest('.card__abrir'); if (!b) return;
    abrirPeca(pecas.find((p) => p.li === b.closest('.card')));
  });
  function abrirPeca(p) {
    pecaAtual = p;
    const x = extra[p.id] || {};
    const img = p.li.querySelector('.card__foto img');
    pm('pm-img').src = img ? img.src : ''; pm('pm-img').hidden = !img;
    pm('pm-nome').textContent = p.nome;
    pm('pm-marca').textContent = p.marca[0] === 'hydra' ? 'Hydra' : 'Deca';
    pm('pm-cod').textContent = p.codigo ? 'cód. ' + p.codigo : '';
    const ficha = [['Tipo', p.tipo[0]], ['Bitola', p.bitola.join(', ')], ['Categoria', p.cat.map((c) => nomeDe('cat', c)).join(', ')], ['Linha', p.linha.map((l) => nomeDe('linha', l)).join(', ')]].filter(([, v]) => v);
    pm('pm-ficha').innerHTML = '';
    ficha.forEach(([k, v]) => { const d = document.createElement('div'); d.innerHTML = '<dt></dt><dd></dd>'; d.firstChild.textContent = k; d.lastChild.textContent = v; pm('pm-ficha').appendChild(d); });
    const desc = [x.desc, x.info].filter(Boolean).join(' ');
    pm('pm-desc').textContent = desc; pm('pm-desc').hidden = !desc;
    pm('pm-zap').dataset.peca = p.li.querySelector('.btn--card').dataset.peca;
    pm('pm-copiar').hidden = !p.codigo;
    pm('pm-aviso').textContent = '';
    modal.showModal();
    medir('Detalhe da peça', { codigo: p.codigo || p.id });
  }
  pm('pm-copiar').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(pecaAtual.codigo); pm('pm-copiar').textContent = 'Código copiado'; pm('pm-aviso').textContent = 'Código copiado.'; }
    catch (_) { pm('pm-aviso').textContent = 'Não deu para copiar. O código é ' + pecaAtual.codigo; }
    setTimeout(() => { pm('pm-copiar').textContent = 'Copiar código'; }, 2000);
  });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });
  modal.addEventListener('close', () => { if (pecaAtual) pecaAtual.li.querySelector('.card__abrir').focus(); });
  // pedir preço de dentro do detalhe: fecha o detalhe primeiro
  pm('pm-zap').addEventListener('click', () => setTimeout(() => modal.close(), 50));

  montarFiltros();
  aplicar(false);
  document.documentElement.classList.add('cat-pronto');
})();
