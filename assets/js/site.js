// Decatec: escolha de loja (WhatsApp/telefone), abas de problema, busca e filtro de peças.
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
    const msg = b.dataset.msg || (peca ? `Olá! Quero o preço da peça: ${peca}.` : MSG_PADRAO);
    origemAtual = b.dataset.origem || (peca ? 'peca' : 'pagina');
    if (b.dataset.contato === 'zap' && (peca || b.hasAttribute('data-direto'))) {
      // pedido de peça: abre o WhatsApp direto, sem escolher loja
      const l = LOJAS[LOJA_PECAS];
      medir('WhatsApp', { origem: origemAtual, loja: LOJA_PECAS });
      window.open('https://wa.me/' + l.zap + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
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

  // ---- busca da página inicial (o catálogo tem a dele) ----
  const campo = document.getElementById('busca');
  if (!campo || !document.getElementById('lista')) return;
  const itens = [...document.querySelectorAll('#lista .card')];
  const vazio = document.getElementById('vazio');
  const vazioZap = document.getElementById('vazio-zap');
  const status = document.getElementById('busca-status');
  let espera;
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  itens.forEach((li) => {
    li._texto = norm(li.dataset.busca + ' ' + li.textContent);
  });

  // celular: 6 peças e botão "Mostrar mais"
  const lista = document.getElementById('lista');
  const mais = document.getElementById('mais');
  let aberta = false;
  mais.addEventListener('click', () => {
    aberta = true;
    lista.classList.remove('cards--curta');
    mais.setAttribute('aria-expanded', 'true');
    const prox = lista.querySelector('.card[data-mais] .btn');
    if (prox) prox.focus(); // leva o foco à primeira peça que apareceu
  });

  // filtro por marca
  let marca = 'todas';
  const filtros = [...document.querySelectorAll('.filtro')];
  filtros.forEach((f) => f.addEventListener('click', () => {
    marca = f.dataset.filtro;
    filtros.forEach((g) => g.setAttribute('aria-pressed', g === f));
    filtrar(true);
  }));

  function filtrar(avisar) {
    const q = norm(campo.value.trim());
    const termos = q.split(/\s+/).filter(Boolean);
    const filtrando = termos.length || marca !== 'todas';
    // buscando ou filtrando, mostra todos os resultados
    lista.classList.toggle('cards--curta', !aberta && !filtrando);
    let achou = 0;
    itens.forEach((li) => {
      const ok = termos.every((t) => li._texto.includes(t)) && (marca === 'todas' || li.dataset.marca === marca);
      li.hidden = !ok;
      if (ok) achou++;
    });
    vazio.hidden = achou > 0;
    // avisa o leitor de tela depois que a pessoa para de digitar
    clearTimeout(espera);
    espera = setTimeout(() => {
      status.textContent = !filtrando && avisar !== true ? ''
        : achou === 0 ? 'Nenhuma peça encontrada.'
        : achou === 1 ? '1 peça encontrada.' : `${achou} peças encontradas.`;
    }, avisar === true ? 50 : 500);
    if (!achou) vazioZap.dataset.msg = `Olá! Procuro a peça "${campo.value.trim()}". Vocês têm?`;
  }

  campo.addEventListener('input', () => filtrar());
  campo.form.addEventListener('submit', (e) => { e.preventDefault(); filtrar(); semResultado(); });
  campo.addEventListener('change', semResultado); // ao sair do campo ou apertar Enter

  // conta buscas sem resultado: mostra quais peças as pessoas procuram e não acham
  let ultimaVazia = '';
  function semResultado() {
    const termo = campo.value.trim().slice(0, 40);
    if (!termo || vazio.hidden || termo === ultimaVazia) return; // vazio.hidden = achou peças
    ultimaVazia = termo;
    medir('Busca sem resultado', { termo });
  }
})();
