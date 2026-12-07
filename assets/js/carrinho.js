// Decatec — carrinho de peças. Não fica salvo: vale só enquanto a página está aberta.
// O ícone de carrinho no card põe ou tira a peça. No painel (canto de baixo, à direita),
// "Comprar pelo WhatsApp" monta a mensagem com todas as peças e quantidades.
(() => {
  const itens = new Map(); // chave (nome da peça) -> { nome, codigo, foto, qtd }

  // ---------- painel ----------
  const raiz = document.createElement('section');
  raiz.className = 'carrinho';
  raiz.setAttribute('aria-label', 'Carrinho de peças');
  raiz.hidden = true;
  raiz.innerHTML = `
    <div class="carrinho__painel" id="carrinho-painel" hidden>
      <div class="carrinho__cab">
        <h2>Seu carrinho</h2>
        <button class="carrinho__fechar" type="button" aria-label="Fechar carrinho">×</button>
      </div>
      <ul class="carrinho__lista"></ul>
      <div class="carrinho__pe">
        <p class="carrinho__total"></p>
        <button class="btn btn--zap carrinho__comprar" type="button">Comprar pelo WhatsApp</button>
        <button class="carrinho__limpar" type="button">Esvaziar carrinho</button>
        <p class="carrinho__nota">A loja responde com preço e frete. Nada é cobrado aqui.</p>
      </div>
    </div>
    <button class="carrinho__botao" type="button" aria-expanded="false" aria-controls="carrinho-painel">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M3 4h2.2l2.1 10.4a1.6 1.6 0 0 0 1.6 1.3h8.4a1.6 1.6 0 0 0 1.6-1.2L20.6 8H6.2"/><circle cx="9.5" cy="19.6" r="1.4" fill="currentColor"/><circle cx="17" cy="19.6" r="1.4" fill="currentColor"/></svg>
      <span class="carrinho__rotulo">Carrinho</span>
      <span class="carrinho__qtd" aria-hidden="true">0</span>
      <span class="sr carrinho__qtd-sr"></span>
    </button>
    <p class="sr" role="status" aria-live="polite"></p>`;
  document.body.appendChild(raiz);

  const painel = raiz.querySelector('.carrinho__painel');
  const botao = raiz.querySelector('.carrinho__botao');
  const lista = raiz.querySelector('.carrinho__lista');
  const total = raiz.querySelector('.carrinho__total');
  const aviso = raiz.querySelector('[role="status"]');
  const qtdVis = raiz.querySelector('.carrinho__qtd');
  const qtdSr = raiz.querySelector('.carrinho__qtd-sr');

  const soma = () => [...itens.values()].reduce((n, i) => n + i.qtd, 0);
  const plural = (n) => (n === 1 ? '1 peça' : `${n} peças`);

  function abrir(sim) {
    painel.hidden = !sim;
    botao.setAttribute('aria-expanded', sim);
    raiz.classList.toggle('carrinho--aberto', sim);
    if (sim) raiz.querySelector('.carrinho__fechar').focus();
  }
  botao.addEventListener('click', () => abrir(painel.hidden));
  raiz.querySelector('.carrinho__fechar').addEventListener('click', () => { abrir(false); botao.focus(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !painel.hidden) { abrir(false); botao.focus(); } });
  document.addEventListener('click', (e) => { if (!painel.hidden && e.target.isConnected && !raiz.contains(e.target) && !e.target.closest('[data-carrinho]')) abrir(false); });

  // ---------- dados da peça, lidos do card ----------
  function dadosDo(b) {
    const card = b.closest('.card') || (b.dataset.card && document.getElementById(b.dataset.card));
    if (!card) return null;
    const nome = card.querySelector('.btn--card').dataset.peca;
    const codigo = (card.querySelector('.card__cod')?.textContent || '').replace('código', '').trim();
    const foto = card.querySelector('.card__foto img')?.getAttribute('src') || '';
    return { chave: nome, nome, codigo, foto };
  }

  // ---------- desenhar ----------
  function desenhar() {
    const n = soma();
    raiz.hidden = n === 0;
    if (n === 0) abrir(false);
    qtdVis.textContent = n;
    qtdSr.textContent = `, ${plural(n)}`;
    total.textContent = `${plural(n)} no carrinho`;
    lista.innerHTML = '';
    itens.forEach((it, chave) => {
      const li = document.createElement('li');
      li.className = 'carrinho__item';
      li.innerHTML = `
        <img alt="" width="56" height="56">
        <div class="carrinho__info"><b></b><span></span></div>
        <div class="carrinho__passo" role="group">
          <button type="button" data-passo="-1">−</button><output></output><button type="button" data-passo="1">+</button>
        </div>
        <button class="carrinho__tirar" type="button">×</button>`;
      const img = li.querySelector('img');
      if (it.foto) img.src = it.foto; else img.remove();
      li.querySelector('b').textContent = it.nome;
      li.querySelector('span').textContent = it.codigo ? 'cód. ' + it.codigo : '';
      li.querySelector('output').textContent = it.qtd;
      li.querySelector('.carrinho__passo').setAttribute('aria-label', 'Quantidade de ' + it.nome);
      li.querySelector('[data-passo="-1"]').setAttribute('aria-label', 'Uma a menos');
      li.querySelector('[data-passo="1"]').setAttribute('aria-label', 'Uma a mais');
      li.querySelector('.carrinho__tirar').setAttribute('aria-label', 'Tirar do carrinho: ' + it.nome);
      li.querySelectorAll('[data-passo]').forEach((p) => p.addEventListener('click', () => {
        it.qtd += +p.dataset.passo;
        if (it.qtd < 1) { itens.delete(chave); falar(`${it.nome} saiu do carrinho.`); }
        else falar(`${it.nome}: ${it.qtd}.`);
        desenhar(); focoNaLista(chave, p.dataset.passo);
      }));
      li.querySelector('.carrinho__tirar').addEventListener('click', () => {
        itens.delete(chave); falar(`${it.nome} saiu do carrinho.`); desenhar(); focoNaLista();
      });
      li.dataset.chave = chave;
      lista.appendChild(li);
    });
    sincronizar();
  }
  // depois de redesenhar, o foco volta para o mesmo botão (ou para o painel)
  function focoNaLista(chave, passo) {
    if (painel.hidden) { if (!raiz.hidden) botao.focus(); return; }
    const li = chave && [...lista.children].find((x) => x.dataset.chave === chave);
    const alvo = li ? li.querySelector(`[data-passo="${passo}"]`) : lista.querySelector('button') || raiz.querySelector('.carrinho__comprar');
    if (alvo) alvo.focus();
  }
  function falar(txt) { aviso.textContent = ''; setTimeout(() => { aviso.textContent = txt; }, 30); }

  // ícones dos cards mostram se a peça já está no carrinho
  function sincronizar() {
    document.querySelectorAll('[data-carrinho]').forEach((b) => {
      const d = dadosDo(b);
      const dentro = !!(d && itens.has(d.chave));
      b.setAttribute('aria-pressed', dentro);
      if (b.classList.contains('pm-carrinho')) b.textContent = dentro ? 'No carrinho ✓' : 'Pôr no carrinho';
    });
  }
  window.decatecCarrinho = { sincronizar };

  // ---------- pôr e tirar ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-carrinho]');
    if (!b) return;
    e.preventDefault();
    const d = dadosDo(b);
    if (!d) return;
    if (itens.has(d.chave)) {
      itens.delete(d.chave);
      falar(`${d.nome} saiu do carrinho. ${plural(soma())} no carrinho.`);
    } else {
      itens.set(d.chave, { ...d, qtd: 1 });
      falar(`${d.nome} foi para o carrinho. ${plural(soma())} no carrinho.`);
      raiz.classList.remove('carrinho--pulo'); void raiz.offsetWidth; raiz.classList.add('carrinho--pulo');
      try { window.va && window.va('event', { name: 'Carrinho', data: { codigo: d.codigo || d.nome.slice(0, 40) } }); } catch (_) {}
    }
    desenhar();
  });

  // ---------- comprar: mensagem pronta com todas as peças ----------
  raiz.querySelector('.carrinho__comprar').addEventListener('click', () => {
    const linhas = [...itens.values()].map((it) => {
      const cod = it.codigo && !it.nome.includes(it.codigo) ? ` (cód. ${it.codigo})` : '';
      return `• ${it.qtd}x ${it.nome}${cod}`;
    });
    const msg = `Olá! Vim pelo site e quero comprar estas peças:\n\n${linhas.join('\n')}\n\nTotal: ${plural(soma())}.`;
    if (window.decatecZapPecas) window.decatecZapPecas(msg, 'carrinho');
  });
  raiz.querySelector('.carrinho__limpar').addEventListener('click', () => {
    itens.clear(); falar('Carrinho vazio.'); desenhar();
  });

  desenhar();
})();
