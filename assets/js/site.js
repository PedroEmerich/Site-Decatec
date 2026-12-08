// Decatec: escolha de loja (WhatsApp/telefone), abas de problema e lista de peças.
(() => {
  const LOJAS = {
    tatuape:    { zap: '5511987920607', zapTxt: '(11) 98792-0607', tel: '+551129418492', telTxt: '(11) 2941-8492' },
    alphaville: { zap: '5511964078794', zapTxt: '(11) 96407-8794', tel: '+551141958226', telTxt: '(11) 4195-8226' },
  };
  const MSG_PADRAO = 'Olá! Vim pelo site e preciso de ajuda com uma peça ou conserto Deca/Hydra.';
  // Pedido de peça vai direto para esta loja, sem perguntar qual (peça é enviada para todo o Brasil).
  const LOJA_PECAS = 'tatuape';

  // Medição (Vercel Web Analytics). Sem cookies. Eventos personalizados só contam no plano Pro.
  const medir = (nome, dados) => { try { window.va && window.va('event', { name: nome, data: dados }); } catch (_) {} };
  const lojaDoNumero = (txt) => Object.keys(LOJAS).find((k) => txt.includes(LOJAS[k].zap) || txt.includes(LOJAS[k].tel.slice(1))) || 'outra';
  let origemAtual = 'pagina';

  // pedido de peça: abre o WhatsApp da loja de peças, com a mensagem pronta
  function zapPecas(msg, origem) {
    medir('WhatsApp', { origem, loja: LOJA_PECAS });
    window.open('https://wa.me/' + LOJAS[LOJA_PECAS].zap + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  }
  window.decatecZapPecas = zapPecas; // usado pelo carrinho

  const dlg = document.getElementById('escolha');
  const titulo = document.getElementById('escolha-titulo');
  const pecaTxt = document.getElementById('escolha-peca');
  const opcoes = dlg.querySelectorAll('.escolha__loja');

  function abrir(modo, msg, peca) {
    const tel = modo === 'tel';
    dlg.classList.toggle('escolha--tel', tel);
    titulo.textContent = tel ? 'Para qual loja quer ligar?' : 'Qual loja fica melhor para você?';
    pecaTxt.hidden = !peca;
    if (peca) pecaTxt.textContent = 'Peça: ' + peca;
    opcoes.forEach((a) => {
      const l = LOJAS[a.dataset.loja];
      if (tel) {
        a.href = 'tel:' + l.tel;
        a.removeAttribute('target');
        a.querySelector('em').textContent = l.telTxt;
        a.querySelector('.escolha__aviso').textContent = '';
      } else {
        a.href = 'https://wa.me/' + l.zap + '?text=' + encodeURIComponent(msg);
        a.target = '_blank';
        a.rel = 'noopener';
        a.querySelector('em').textContent = 'WhatsApp';
        a.querySelector('.escolha__aviso').textContent = ' (abre em nova aba)';
      }
    });
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else window.location.href = opcoes[0].href; // navegador muito antigo: vai direto
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-contato]');
    if (!b) return;
    e.preventDefault();
    const peca = b.dataset.peca;
    const msg = b.dataset.msg || (peca ? `Olá! Vim pelo site e quero comprar esta peça: ${peca}.` : MSG_PADRAO);
    origemAtual = b.dataset.origem || (peca ? 'peca' : 'pagina');
    if (b.dataset.contato === 'zap' && (peca || b.hasAttribute('data-direto'))) {
      // pedido de peça: abre o WhatsApp direto, sem escolher loja
      zapPecas(msg, origemAtual);
      return;
    }
    abrir(b.dataset.contato, msg, peca);
  });

  opcoes.forEach((a) => a.addEventListener('click', () => setTimeout(() => dlg.close(), 150)));

  // conta cliques que de fato abrem WhatsApp ou ligação
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="https://wa.me/"], a[href^="tel:"]');
    if (!a) return;
    const zap = a.href.startsWith('https://wa.me/');
    const origem = a.closest('#escolha') ? origemAtual : (a.closest('section')?.id || 'pagina');
    medir(zap ? 'WhatsApp' : 'Ligar', { origem, loja: lojaDoNumero(a.href) });
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // clique fora fecha

  // ---- qual é o problema: abas (setas trocam, Home/End vão às pontas) ----
  const abas = [...document.querySelectorAll('.sintomas__aba')];
  const listaAbas = document.querySelector('.sintomas__abas');
  if (abas.length) {
    const painel = (a) => document.getElementById(a.getAttribute('aria-controls'));
    const escolher = (a, focar) => {
      abas.forEach((b) => {
        const sel = b === a;
        b.setAttribute('aria-selected', sel);
        b.tabIndex = sel ? 0 : -1;
        painel(b).hidden = !sel;
      });
      if (focar) a.focus();
    };
    abas.forEach((a, i) => {
      a.addEventListener('click', () => { escolher(a); medir('Problema', { qual: a.getAttribute('aria-controls') }); });
      a.addEventListener('keydown', (e) => {
        const n = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        let alvo = null;
        if (n) alvo = abas[(i + n + abas.length) % abas.length];
        if (e.key === 'Home') alvo = abas[0];
        if (e.key === 'End') alvo = abas[abas.length - 1];
        if (alvo) { e.preventDefault(); escolher(alvo, true); }
      });
    });
    escolher(abas.find((a) => a.getAttribute('aria-selected') === 'true') || abas[0]);
    const mq = window.matchMedia('(min-width: 60rem)');
    const orientar = () => listaAbas.setAttribute('aria-orientation', mq.matches ? 'vertical' : 'horizontal');
    orientar(); mq.addEventListener('change', orientar);
  }

  // ---- peças mais procuradas: no celular, 6 peças e botão "Mostrar mais" ----
  const lista = document.getElementById('lista');
  const mais = document.getElementById('mais');
  if (lista && mais) {
    mais.addEventListener('click', () => {
      lista.classList.remove('cards--curta');
      mais.setAttribute('aria-expanded', 'true');
      const prox = lista.querySelector('.card[data-mais] .btn');
      if (prox) prox.focus(); // leva o foco à primeira peça que apareceu
    });
  }

  // números da abertura: contam de 0 até o valor ao carregar a página
  const contas = [...document.querySelectorAll('[data-conta]')];
  if (contas.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const fmt = (n) => n.toLocaleString('pt-BR');
    // guarda a largura final para o número não empurrar o resto enquanto conta
    contas.forEach((el) => { el.style.minWidth = el.getBoundingClientRect().width + 'px'; el.textContent = '0'; });
    const DUR = 1800;
    let t0 = 0;
    const passo = (t) => {
      if (!t0) t0 = t;
      const p = Math.min(1, (t - t0) / DUR);
      const e = 1 - Math.pow(1 - p, 3);
      contas.forEach((el) => { el.textContent = fmt(Math.round(+el.dataset.conta * e)); });
      if (p < 1) requestAnimationFrame(passo);
    };
    setTimeout(() => requestAnimationFrame(passo), 350);
  }

  // menu do celular: o botão abre e fecha a folha com as seções
  const topo = document.querySelector('.topo');
  const botaoMenu = document.querySelector('.topo__menu');
  if (topo && botaoMenu) {
    const rotuloMenu = botaoMenu.querySelector('.sr');
    const menu = (abrir) => {
      topo.classList.toggle('topo--aberto', abrir);
      botaoMenu.setAttribute('aria-expanded', String(abrir));
      rotuloMenu.textContent = abrir ? 'Fechar menu' : 'Abrir menu';
    };
    botaoMenu.addEventListener('click', () => menu(!topo.classList.contains('topo--aberto')));
    topo.querySelectorAll('.topo__nav a').forEach((a) => a.addEventListener('click', () => menu(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && topo.classList.contains('topo--aberto')) { menu(false); botaoMenu.focus(); }
    });
    document.addEventListener('click', (e) => { if (!topo.contains(e.target)) menu(false); });
    window.matchMedia('(min-width: 60rem)').addEventListener('change', () => menu(false));
  }

  // faixas que deslizam: bolinhas embaixo dizem qual cartão está na tela e levam até ele
  const estreita = window.matchMedia('(max-width: 39.99rem)');
  document.querySelectorAll('.deslizar').forEach((faixa) => {
    const itens = [...faixa.children];
    if (itens.length < 2) return;
    const pontos = document.createElement('div');
    pontos.className = 'pontos';
    // posição do cartão dentro da faixa (já contando a rolagem)
    const lugar = (item) => item.getBoundingClientRect().left - faixa.getBoundingClientRect().left + faixa.scrollLeft;
    const botoes = itens.map((item, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Ver ${i + 1} de ${itens.length}`);
      b.addEventListener('click', () => faixa.scrollTo({ left: lugar(item) - parseFloat(getComputedStyle(faixa).paddingLeft), behavior: 'smooth' }));
      pontos.appendChild(b);
      return b;
    });
    faixa.after(pontos);
    // faixa sem link dentro: dá para rolar pelo teclado também
    if (!faixa.querySelector('a, button')) faixa.tabIndex = 0;
    const marcar = () => {
      const meio = faixa.scrollLeft + faixa.clientWidth / 2;
      let atual = 0;
      itens.forEach((item, i) => { if (lugar(item) <= meio) atual = i; });
      if (faixa.scrollLeft + faixa.clientWidth >= faixa.scrollWidth - 4) atual = itens.length - 1;
      botoes.forEach((b, i) => b.setAttribute('aria-current', String(i === atual)));
    };
    let pedido = false;
    faixa.addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(() => { pedido = false; marcar(); }); } }, { passive: true });
    estreita.addEventListener('change', marcar);
    marcar();
  });
})();
