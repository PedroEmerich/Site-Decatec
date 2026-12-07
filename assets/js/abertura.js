// Decatec — abertura: torneira 3D com água. Ao rolar para fora, a torneira fecha.
// Sem WebGL, fica a foto da torneira. Com "menos movimento", a água fica parada.
const secao = document.querySelector('.abertura');
const palco = document.getElementById('palco-torneira');
const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function temWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (_) { return false; }
}

async function iniciar() {
  if (!secao || !palco || !temWebGL()) return;
  if (document.readyState !== 'complete') await new Promise((r) => window.addEventListener('load', r, { once: true }));
  const { iniciarTorneira3D } = await import('./torneira3d.js');
  const torneira = iniciarTorneira3D({
    canvas: palco.querySelector('canvas'),
    palco,
    fundoUrl: 'assets/img/fundos/cozinha.webp',
    reduzirMovimento: reduzir,
  });
  const aoRolar = () => {
    const r = secao.getBoundingClientRect();
    torneira.definirProgresso(Math.min(1, Math.max(0, -r.top / r.height)));
  };
  window.addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();
  requestAnimationFrame(() => requestAnimationFrame(() => secao.classList.add('abertura--3d')));
}

iniciar();
