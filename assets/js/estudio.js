// Decatec — abertura: liga o scroll à desmontagem da peça 3D.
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

// progresso de 0 a 1 enquanto a seção presa passa pela tela
function progressoDaSecao() {
  const r = secao.getBoundingClientRect();
  const curso = r.height - window.innerHeight;
  return curso > 0 ? Math.min(1, Math.max(0, -r.top / curso)) : 0;
}

function aplicarEstado(p) {
  secao.style.setProperty('--p', p.toFixed(4));
  // a peça termina de abrir na metade do curso (FIM_DESMONTE); o texto troca um pouco antes
  secao.dataset.passo = p > 0.4 ? '2' : '1';
  secao.classList.toggle('estudio--aberta', p > 0.42);
}

async function iniciar() {
  if (!secao || !palco) return;
  if (reduzir || !temWebGL()) {
    secao.classList.add('estudio--estatica');
    return;
  }
  secao.classList.add('estudio--rolagem');
  const enquantoCarrega = () => aplicarEstado(progressoDaSecao());
  window.addEventListener('scroll', enquantoCarrega, { passive: true });
  // até o 3D carregar, mostra a foto da peça montada (igual ao primeiro quadro)
  const cartaz = palco.querySelector('.estudio__cartaz');
  if (cartaz) cartaz.src = cartaz.src.replace('-aberto.webp', '.webp');
  aplicarEstado(progressoDaSecao());

  // carrega o 3D depois que a página já apareceu
  if (document.readyState !== 'complete') await new Promise((r) => window.addEventListener('load', r, { once: true }));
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

  // teclado: o foco leva a página até o texto certo
  const irPara = (f) => {
    const r = secao.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + r.top + (r.height - window.innerHeight) * f, behavior: 'instant' });
  };
  secao.querySelector('.estudio__passo--2').addEventListener('focusin', () => { if (progressoDaSecao() < 0.45) irPara(0.6); });
  secao.querySelector('.estudio__passo--1').addEventListener('focusin', () => { if (progressoDaSecao() > 0.38) irPara(0); });
}

iniciar();
