// Decatec — abertura: torneira 3D. A água cai pela página; ao rolar, a torneira fecha.
// A torneira só aparece quando já está pronta (nada de foto trocando por 3D na frente da pessoa).
// Sem WebGL, ou se der erro, aparece a foto da torneira.
const secao = document.querySelector('.abertura');
const canvas = document.querySelector('.agua-tela');
const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function temWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (_) { return false; }
}
const semTres = () => secao && secao.classList.add('abertura--foto');

async function iniciar() {
  if (!secao || !canvas) return;
  if (!temWebGL()) { semTres(); return; }
  // se o 3D demorar demais (rede lenta), mostra a foto enquanto isso
  const espera = setTimeout(semTres, 10000);
  try {
    const { iniciarTorneira3D } = await import('./torneira3d.js');
    const t = iniciarTorneira3D({ canvas, abertura: secao, fundoUrl: 'assets/img/fundos/cozinha.webp', reduzirMovimento: reduzir });
    await t.pronto;
    clearTimeout(espera);
    secao.classList.add('abertura--3d');
    canvas.classList.add('agua-tela--pronta');
  } catch (e) { clearTimeout(espera); semTres(); console.warn(e); }
}

iniciar();
