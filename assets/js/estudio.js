// Decatec — "Mande uma foto": liga o scroll à desmontagem da peça 3D.
// A peça já começa a abrir enquanto a seção entra na tela; o texto não muda.
// Sem WebGL, ou com "menos movimento", fica a foto do modelo e a página rola normal.
const secao = document.querySelector('.estudio');
const palco = document.getElementById('palco');
const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function temWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (_) { return false; }
}

// progresso de 0 a 1: começa quando o topo da seção passa de 45% da tela
// e termina quando a parte presa acaba de passar
const ENTRADA = 0.45;
function progressoDaSecao() {
  const r = secao.getBoundingClientRect();
  const curso = Math.max(0, r.height - window.innerHeight);
  const total = window.innerHeight * ENTRADA + curso;
  return Math.min(1, Math.max(0, (window.innerHeight * ENTRADA - r.top) / total));
}

function aplicarEstado(p) {
  secao.style.setProperty('--p', p.toFixed(4));
  secao.classList.toggle('estudio--aberta', p > 0.62);
}

async function iniciar() {
  if (!secao || !palco) return;
  if (reduzir || !temWebGL()) {
    secao.classList.add('estudio--estatica');
    return;
  }
  secao.classList.add('estudio--rolagem');

  // "Mande uma foto" no menu: para no quadro com a peça toda aberta e os nomes à vista
  // (fim do trecho preso da seção), não no topo dela.
  const quadroAberto = () => secao.getBoundingClientRect().top + window.scrollY + secao.offsetHeight - window.innerHeight;
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest && ev.target.closest('a[href="#foto"], a[href="./#foto"]');
    if (!a || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    ev.preventDefault();
    window.scrollTo({ top: quadroAberto(), behavior: 'smooth' });
    if (location.hash !== '#foto') history.pushState(null, '', '#foto');
  });
  if (location.hash === '#foto') {
    const ir = () => window.scrollTo({ top: quadroAberto(), behavior: 'instant' });
    requestAnimationFrame(ir);
    window.addEventListener('load', () => requestAnimationFrame(ir), { once: true });
  }
  const enquantoCarrega = () => aplicarEstado(progressoDaSecao());
  window.addEventListener('scroll', enquantoCarrega, { passive: true });
  // até o 3D carregar, mostra a foto da peça montada (igual ao primeiro quadro)
  const cartaz = palco.querySelector('.estudio__cartaz');
  if (cartaz) cartaz.src = cartaz.src.replace('-aberto.webp', '.webp');
  aplicarEstado(progressoDaSecao());

  // carrega o 3D depois que a página já apareceu e a água da abertura já está caindo
  // (assim a montagem do 3D não disputa com a troca de vídeo da torneira).
  // Se a pessoa rolar até perto da seção antes disso, carrega na hora.
  if (document.readyState !== 'complete') await new Promise((r) => window.addEventListener('load', r, { once: true }));
  await new Promise((r) => {
    let feito = false;
    const ir = () => { if (!feito) { feito = true; io.disconnect(); r(); } };
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) ir(); }, { rootMargin: '60% 0px' });
    io.observe(secao);
    document.addEventListener('decatec:torneira-ligada', () => setTimeout(ir, 400), { once: true });
    setTimeout(ir, 4500);
  });
  const { iniciarPeca3D } = await import('./peca3d.js');
  const peca = iniciarPeca3D({
    canvas: palco.querySelector('canvas'),
    palco,
    rotulos: [...palco.querySelectorAll('.rotulo')],
    reduzirMovimento: false,
  });

  window.removeEventListener('scroll', enquantoCarrega);
  let pedido = false;
  const aoRolar = () => {
    if (pedido) return;
    pedido = true;
    requestAnimationFrame(() => {
      pedido = false;
      const p = progressoDaSecao();
      aplicarEstado(p);
      peca.definirProgresso(p);
    });
  };
  window.addEventListener('scroll', aoRolar, { passive: true });
  window.addEventListener('resize', aoRolar);
  aoRolar();

  // o canvas aparece por cima da foto quando o primeiro quadro estiver pronto
  requestAnimationFrame(() => requestAnimationFrame(() => secao.classList.add('estudio--3d')));

}

iniciar();
