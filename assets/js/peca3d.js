// Decatec — reparo do acionador Hydra Luxo/Master (cód. 4336004) em 3D.
// Medidas tiradas da foto da peça. Tudo é peça de torno, então quase tudo é LatheGeometry.
// A peça é montada ao longo do eixo Y e desmonta com o scroll; o mouse inclina e arrastar gira.
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const V = (r, y) => new THREE.Vector2(r, y);

// ---------- materiais ----------
function materiais(leve) {
  const aco = new THREE.MeshPhysicalMaterial({ color: 0xd9dcdf, metalness: 1, roughness: 0.24 });
  const acoEscuro = new THREE.MeshPhysicalMaterial({ color: 0x6b7076, metalness: 1, roughness: 0.4 });
  const latao = new THREE.MeshPhysicalMaterial({ color: 0xd9a650, metalness: 1, roughness: 0.27 });
  const pom = new THREE.MeshPhysicalMaterial({
    color: 0xf3f2ec, roughness: 0.36, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.4, sheenColor: 0xffffff,
  });
  // corpo: plástico de engenharia leitoso, deixa ver o parafuso por dentro (como na foto)
  // no celular, sem transmissão (pesa na placa de vídeo)
  const pomLeitoso = leve ? new THREE.MeshPhysicalMaterial({ color: 0xf1f0ea, roughness: 0.32, clearcoat: 0.3, clearcoatRoughness: 0.35 }) : new THREE.MeshPhysicalMaterial({
    color: 0xf6f5f0, roughness: 0.3, metalness: 0, transmission: 0.42, thickness: 0.6, ior: 1.48,
    attenuationColor: 0xece6d8, attenuationDistance: 1.6, clearcoat: 0.3, clearcoatRoughness: 0.35,
  });
  const borracha = new THREE.MeshPhysicalMaterial({ color: 0x15171a, roughness: 0.52, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.6 });
  return { aco, acoEscuro, latao, pom, pomLeitoso, borracha };
}

// helicoide para mola e roscas
class Helice extends THREE.Curve {
  constructor(raio, y0, y1, passo, fimFechado = 0) { super(); Object.assign(this, { raio, y0, y1, passo, fimFechado }); }
  getPoint(t, alvo = new THREE.Vector3()) {
    const voltas = (this.y1 - this.y0) / this.passo;
    const a = t * voltas * Math.PI * 2;
    let y = this.y0 + t * (this.y1 - this.y0);
    if (this.fimFechado) {
      // pontas assentadas: a mola sobe devagar no começo e no fim
      const k = this.fimFechado;
      y = this.y0 + (t - k * Math.sin(2 * Math.PI * t) / (2 * Math.PI)) * (this.y1 - this.y0);
    }
    return alvo.set(Math.cos(a) * this.raio, y, Math.sin(a) * this.raio);
  }
}

const torno = (pts, mat, seg = 96) => new THREE.Mesh(new THREE.LatheGeometry(pts, seg), mat);

// ---------- peças (coordenadas em "unidades" ≈ 7 mm) ----------
function montarPecas(m) {
  const pecas = [];
  const add = (nome, obj, desmonte) => { obj.name = nome; pecas.push({ nome, obj, desmonte }); return obj; };

  // 1. Parafuso inox de cabeça panela com fenda
  {
    const g = new THREE.Group();
    const cabeca = torno([V(0, 0.22), V(0.44, 0.22), V(0.64, 0.26), V(0.75, 0.34), V(0.79, 0.45), V(0.79, 0.58), V(0.76, 0.6), V(0.19, 0.6)], m.aco);
    const fenda = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.1, 0.13), m.acoEscuro);
    fenda.position.y = 0.265;
    const haste = torno([V(0.001, 0.6), V(0.19, 0.6), V(0.19, 9.3), V(0.15, 9.42), V(0.001, 9.45)], m.aco, 48);
    const rosca = new THREE.Mesh(new THREE.TubeGeometry(new Helice(0.2, 0.75, 9.3, 0.115), 1400, 0.042, 6), m.aco);
    g.add(cabeca, fenda, haste, rosca);
    add('parafuso', g, { y: -8.8, ordem: 0, desrosca: 7 });
  }
  // 2. Guia superior (disco branco onde a mola apoia)
  add('guia', torno([V(0.23, 3.8), V(0.98, 3.8), V(1.05, 3.87), V(1.05, 4.33), V(0.98, 4.4), V(0.62, 4.4), V(0.62, 4.52), V(0.23, 4.52), V(0.23, 3.8)], m.pom), { y: -3.6, ordem: 1 });
  // 3. Mola de retorno inox, pontas assentadas
  add('mola', new THREE.Mesh(new THREE.TubeGeometry(new Helice(0.93, 4.45, 7.0, 0.5, 0.9), 900, 0.07, 10), m.aco), { y: -2.0, esticar: 1.12, ordem: 2 });
  // 4. Bucha de latão (sai de lado para aparecer)
  add('bucha', torno([V(0.22, 4.72), V(0.41, 4.72), V(0.46, 4.78), V(0.46, 6.02), V(0.41, 6.08), V(0.22, 6.08), V(0.22, 4.72)], m.latao, 64), { y: -0.9, x: 2.3, ordem: 3 });
  // 5. Êmbolo branco com aba
  add('embolo', torno([V(0.23, 6.0), V(0.74, 6.0), V(0.8, 6.06), V(0.8, 6.86), V(1.04, 6.9), V(1.06, 6.96), V(1.06, 7.26), V(1.0, 7.32), V(0.23, 7.32), V(0.23, 6.0)], m.pom), { y: 0.7, ordem: 4 });
  // 6. Anel de vedação de cima
  {
    const anel = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.1, 24, 96), m.borracha);
    anel.rotation.x = Math.PI / 2; anel.position.y = 7.45;
    const g = new THREE.Group(); g.add(anel);
    add('anel1', g, { y: 2.2, ordem: 5 });
  }
  // 7. Corpo do acionador: tubo leitoso, aba, canal do anel e ponta roscada
  {
    const g = new THREE.Group();
    const corpo = torno([
      V(0.24, 7.6), V(0.82, 7.6), V(0.86, 7.66), V(0.86, 10.26), V(1.02, 10.3), V(1.02, 10.46),
      V(0.86, 10.5), V(0.86, 10.7), V(0.9, 10.74), V(0.9, 11.62), V(0.84, 11.7), V(0.24, 11.7),
    ], m.pomLeitoso, 128);
    // nervuras do corpo, como na foto
    for (let i = 0; i < 4; i++) {
      const n = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 0.1), m.pom);
      const a = i * Math.PI / 2 + Math.PI / 4;
      n.position.set(Math.cos(a) * 0.86, 8.95, Math.sin(a) * 0.86);
      n.rotation.y = -a;
      g.add(n);
    }
    const rosca = new THREE.Mesh(new THREE.TubeGeometry(new Helice(0.9, 10.8, 11.55, 0.2), 260, 0.055, 8), m.pom);
    g.add(corpo, rosca);
    add('corpo', g, { y: 3.7, ordem: 6 });
  }
  // 8. Anel de vedação de baixo (sai por cima da rosca)
  {
    const anel = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.1, 24, 96), m.borracha);
    anel.rotation.x = Math.PI / 2; anel.position.y = 10.6;
    const g = new THREE.Group(); g.add(anel);
    add('anel2', g, { y: 6.5, ordem: 7 });
  }
  return pecas;
}

// pontos onde ficam as etiquetas (em coordenadas da peça montada)
const ANCORAS = {
  parafuso: [0, 0.5, 0], guia: [0, 4.1, 1.05], mola: [0, 5.6, 0.95], bucha: [0.46, 5.4, 0],
  embolo: [0, 6.5, 0.8], anel1: [0, 7.45, 1.03], corpo: [0, 9.0, 0.86], anel2: [0, 10.6, 1.04],
};

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;

export function iniciarPeca3D({ canvas, palco, rotulos, aoProgresso, reduzirMovimento }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  // celular: menos pixels, mais fluidez
  const toque = window.matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, toque ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  cena.environmentIntensity = 0.9;

  // luz de estúdio: principal quente, recorte frio por trás
  const chave = new THREE.DirectionalLight(0xfff1dc, 2.2); chave.position.set(4, 6, 8);
  const recorte = new THREE.DirectionalLight(0x9cc4ff, 1.6); recorte.position.set(-6, 3, -6);
  const baixo = new THREE.DirectionalLight(0xffffff, 0.35); baixo.position.set(0, -6, 3);
  cena.add(chave, recorte, baixo);

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);

  const m = materiais(toque);
  const pecas = montarPecas(m);
  const eixo = new THREE.Group();     // peça inteira, montada no eixo Y
  pecas.forEach((p) => eixo.add(p.obj));
  eixo.position.y = -6;               // centro da peça montada na origem
  const giro = new THREE.Group();     // gira em torno do próprio eixo (arrastar)
  giro.add(eixo);
  const pose = new THREE.Group();     // deita e inclina a peça
  pose.add(giro);
  cena.add(pose);

  // sombra suave embaixo
  const sombraTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2;
  cena.add(sombra);

  // ---------- estado ----------
  let retrato = false, umaPorVez = false;
  let progresso = 0, progressoSuave = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let rolar = 0.6, velRolar = 0, arrastando = false, ultX = 0;
  let visivel = true, rodando = false;

  function medir() {
    const r = palco.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    retrato = w / h < 0.95;
    umaPorVez = w < 640;
    palco.classList.toggle('palco--retrato', retrato);
    camera.updateProjectionMatrix();
    pedir();
  }

  function enquadrar(tamanho) {
    const comp = tamanho + 0.9;
    const meia = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // no celular a peça fica na diagonal para usar a altura também
    const a = umaPorVez ? 0.55 : 0.06;
    const larg = retrato ? comp * 0.5 / meia : comp * 0.5 * Math.cos(a) / (meia * camera.aspect) * 1.04;
    const alt = retrato ? 3.2 / (meia * camera.aspect) : (comp * 0.5 * Math.sin(a) + 1.8) / meia * 1.04;
    const d = Math.max(larg, alt);
    camera.position.set(0, retrato ? 0 : 0.6, d);
    camera.lookAt(0, 0, 0);
  }

  const tmp = new THREE.Vector3();
  function quadro() {
    // amortece entrada
    progressoSuave += (progresso - progressoSuave) * (reduzirMovimento ? 1 : 0.12);
    mouse.sx += (mouse.x - mouse.sx) * 0.08;
    mouse.sy += (mouse.y - mouse.sy) * 0.08;
    if (!arrastando) {
      velRolar *= 0.94;
      if (!reduzirMovimento) velRolar += (0.0025 - velRolar) * 0.02; // giro lento, mostra o brilho do metal
    }
    rolar += velRolar;

    // desmontagem em ordem: parafuso sai girando, depois cada peça
    const e = ease(clamp((progressoSuave - 0.06) / 0.62));
    pecas.forEach((p) => {
      const ini = p.desmonte.ordem * 0.07;
      const ep = ease(clamp((e - ini) / (1 - 0.07 * 7)));
      p.obj.position.y = p.desmonte.y * ep;
      p.obj.position.x = (p.desmonte.x || 0) * ep;
      if (p.desmonte.esticar) p.obj.scale.y = lerp(1, p.desmonte.esticar, ep);
      if (p.desmonte.desrosca) p.obj.rotation.y = -ep * p.desmonte.desrosca * Math.PI * 2;
      p.obj.userData.ep = ep;
    });
    // enquadra pelo tamanho real do conjunto neste instante
    const yP = pecas[0].obj.position.y, yC = pecas[6].obj.position.y, yA = pecas[7].obj.position.y;
    const ini = 0.22 + yP, fim = Math.max(11.7 + yC, 10.7 + yA);
    // peça que acabou de sair (para mostrar uma etiqueta por vez no celular)
    let ativa = -1;
    pecas.forEach((p, i) => { if (p.obj.userData.ep > 0.55) ativa = i; });
    eixo.position.y = -(ini + fim) / 2;

    // deitada no desktop, em pé (inclinada) no celular
    if (retrato) {
      pose.rotation.set(-0.3 + mouse.sy * 0.2, 0.5 + mouse.sx * 0.3, Math.PI - 0.14);
    } else {
      pose.rotation.set(0.28 + mouse.sy * 0.22, -0.42 + mouse.sx * 0.35, -Math.PI / 2 + (umaPorVez ? 0.55 : 0.06));
    }
    giro.rotation.y = rolar;
    enquadrar(fim - ini);

    const sEsc = lerp(13, 26, e);
    sombra.scale.set(retrato ? 4.2 : sEsc, retrato ? sEsc : 4.2, 1);
    sombra.position.set(0, retrato ? -lerp(8.5, 12, e) : -2.7, retrato ? -3 : 0);
    if (retrato) sombra.rotation.x = 0; else sombra.rotation.x = -Math.PI / 2;
    sombra.material.opacity = retrato ? 0 : 0.9;

    renderer.render(cena, camera);

    // etiquetas
    const r = palco.getBoundingClientRect();
    const mostrar = clamp((progressoSuave - 0.5) / 0.2);
    rotulos.forEach((el) => {
      const a = ANCORAS[el.dataset.parte];
      const p = pecas.find((x) => x.nome === el.dataset.parte);
      tmp.set(a[0], a[1], a[2]);
      p.obj.localToWorld(tmp);
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * r.width, y = (-tmp.y * 0.5 + 0.5) * r.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      // a etiqueta não sai da tela: só o texto desliza, o ponto fica na peça
      el.style.setProperty('--dx', (Math.min(Math.max(x, 70), r.width - 70) - x).toFixed(1) + 'px');
      const alvo = umaPorVez ? (pecas.indexOf(p) === ativa ? 1 : 0) : mostrar;
      const atual = parseFloat(el.style.opacity || 0);
      el.style.opacity = (umaPorVez ? atual + (alvo - atual) * 0.2 : alvo).toFixed(3);
    });
    aoProgresso && aoProgresso(progressoSuave);

    const parado = Math.abs(progresso - progressoSuave) < 0.0005 && Math.abs(mouse.x - mouse.sx) < 0.001
      && Math.abs(mouse.y - mouse.sy) < 0.001 && Math.abs(velRolar) < 0.0002 && !arrastando;
    if (visivel && !(parado && reduzirMovimento)) requestAnimationFrame(quadro); else rodando = false;
  }
  function pedir() { if (!rodando && visivel) { rodando = true; requestAnimationFrame(quadro); } }

  // ---------- entradas ----------
  palco.addEventListener('pointermove', (ev) => {
    const r = palco.getBoundingClientRect();
    mouse.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = ((ev.clientY - r.top) / r.height) * 2 - 1;
    if (arrastando) { velRolar = (ev.clientX - ultX) * 0.008; ultX = ev.clientX; }
    pedir();
  });
  palco.addEventListener('pointerleave', () => { mouse.x = 0; mouse.y = 0; pedir(); });
  palco.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType !== 'mouse') return; // no toque, o dedo rola a página
    arrastando = true; ultX = ev.clientX; palco.setPointerCapture(ev.pointerId); palco.classList.add('arrastando');
  });
  const soltar = () => { arrastando = false; palco.classList.remove('arrastando'); pedir(); };
  palco.addEventListener('pointerup', soltar);
  palco.addEventListener('pointercancel', soltar);

  new ResizeObserver(medir).observe(palco);
  new IntersectionObserver(([en]) => { visivel = en.isIntersecting; pedir(); }).observe(palco);
  medir();

  return {
    definirProgresso(p) { progresso = clamp(p); pedir(); },
    // uma imagem do estado atual (para cartaz/teste)
    foto() { renderer.render(cena, camera); return renderer.domElement.toDataURL('image/png'); },
  };
}
