// Decatec — abertura: torneira 3D. A água cai pela página; ao rolar, a torneira fecha.
// Sem WebGL, fica a foto da torneira. Com "menos movimento", tudo fica parado.
const secao = document.querySelector('.abertura');
const canvas = document.querySelector('.agua-tela');
const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function temWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (_) { return false; }
}

async function iniciar() {
  if (!secao || !canvas || !temWebGL()) return;
  if (document.readyState !== 'complete') await new Promise((r) => window.addEventListener('load', r, { once: true }));
  const { iniciarTorneira3D } = await import('./torneira3d.js');
  iniciarTorneira3D({ canvas, abertura: secao, fundoUrl: 'assets/img/fundos/cozinha.webp', reduzirMovimento: reduzir });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    secao.classList.add('abertura--3d');
    canvas.classList.add('agua-tela--pronta');
  }));
}

iniciar();
