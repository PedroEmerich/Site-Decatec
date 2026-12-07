// Decatec — reparo do acionador Hydra Luxo/Master (cód. 4336004) em 3D.
// Medidas tiradas da foto da peça. Quase tudo é peça de torno (LatheGeometry);
// roscas são cilindros com o filete esculpido, e a fenda do parafuso é cortada na cabeça.
// A peça fica na diagonal (esquerda embaixo, direita em cima) e desmonta com o scroll.
import * as THREE from '../vendor/three.module.min.js';

const V = (r, y) => new THREE.Vector2(r, y);

// ---------- texturas feitas no código (nada para baixar) ----------
// marcas de torno: riscos finos em volta da peça (no LatheGeometry, v corre ao longo do perfil)
function texTorno(repetir, contraste = 0.45, semente = 1) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512;
  const g = c.getContext('2d');
  let s = semente * 9301 + 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let v = 0.5;
  for (let y = 0; y < 512; y++) {
    v += (rnd() - 0.5) * 0.5; v = v * 0.7 + 0.15; // ruído com memória: riscos de larguras variadas
    const k = Math.round(255 * (1 - contraste + contraste * clamp(v + (rnd() - 0.5) * 0.6)));
    g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(0, y, 4, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, repetir);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
// grão fino de plástico injetado e borracha
function texGrao(tam = 256, contraste = 0.5, semente = 3) {
  const c = document.createElement('canvas'); c.width = c.height = tam;
  const g = c.getContext('2d'); const img = g.createImageData(tam, tam);
  let s = semente * 7919 + 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < tam * tam; i++) {
    const k = Math.round(255 * (1 - contraste + contraste * rnd()));
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = k; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

// ---------- materiais ----------
function materiais(leve) {
  const metal = (cor, rug, rep, sem) => {
    const t = texTorno(rep, 0.45, sem);
    return new THREE.MeshPhysicalMaterial({ color: cor, metalness: 1, roughness: rug, roughnessMap: t, bumpMap: t, bumpScale: 0.6 });
  };
  const grao = texGrao(256, 0.5, 3);
  const aco = (rep, sem) => metal(0xe4e7ea, 0.3, rep, sem);
  const latao = metal(0xe0ad5c, 0.34, 30, 7);
  const pom = new THREE.MeshPhysicalMaterial({
    color: 0xf2f1ec, roughness: 0.42, roughnessMap: grao, bumpMap: grao, bumpScale: 0.08, metalness: 0,
    clearcoat: 0.25, clearcoatRoughness: 0.45, sheen: 0.5, sheenRoughness: 0.6, sheenColor: 0xffffff,
  });
  // corpo: plástico leitoso que deixa ver o parafuso por dentro (como na foto)
  // no celular, sem transmissão (pesa na placa de vídeo)
  const pomLeitoso = leve
    ? new THREE.MeshPhysicalMaterial({ color: 0xefeee8, roughness: 0.36, roughnessMap: grao, clearcoat: 0.3, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: 0xffffff })
    : new THREE.MeshPhysicalMaterial({
      color: 0xf7f6f1, roughness: 0.3, roughnessMap: grao, metalness: 0, transmission: 0.5, thickness: 0.7, ior: 1.48,
      attenuationColor: 0xeee6d4, attenuationDistance: 1.4, clearcoat: 0.35, clearcoatRoughness: 0.3,
      sheen: 0.3, sheenColor: 0xffffff,
    });
  const borracha = new THREE.MeshPhysicalMaterial({
    color: 0x121416, roughness: 0.62, roughnessMap: grao, bumpMap: grao, bumpScale: 0.25, metalness: 0,
    sheen: 0.6, sheenRoughness: 0.5, sheenColor: 0x3a4048,
  });
  return { aco, latao, pom, pomLeitoso, borracha };
}

// helicoide (mola)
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

// perfil com mais pontos: deixa a fenda e os chanfros com quina limpa
function densificar(pts, passo = 0.02) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const n = Math.max(1, Math.ceil(a.distanceTo(b) / passo));
    for (let k = 1; k <= n; k++) out.push(new THREE.Vector2().lerpVectors(a, b, k / n));
  }
  return out;
}

const torno = (pts, mat, seg = 128) => new THREE.Mesh(new THREE.LatheGeometry(pts, seg), mat);

// rosca de verdade: cilindro com o filete em V esculpido em hélice, com saída suave nas pontas
function rosca(rMin, rMax, y0, y1, passo, mat, segA = 48, porPasso = 12) {
  const linhas = Math.ceil(((y1 - y0) / passo) * porPasso);
  const geo = new THREE.CylinderGeometry(1, 1, 1, segA, linhas, true);
  const pos = geo.attributes.position;
  const saida = passo * 1.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = y0 + (pos.getY(i) + 0.5) * (y1 - y0);
    const a = Math.atan2(z, x);
    let f = ((y - y0) / passo - a / (Math.PI * 2)) % 1; if (f < 0) f += 1;
    let h = clamp((1 - Math.abs(2 * f - 1)) * 1.3 - 0.12); // V com crista e raiz achatadas
    h *= Math.min(1, (y - y0) / saida, (y1 - y) / saida);  // filete some nas pontas
    const r = rMin + (rMax - rMin) * h;
    pos.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

// ---------- peças (coordenadas em "unidades" ≈ 7 mm) ----------
function montarPecas(m) {
  const pecas = [];
  const add = (nome, obj, desmonte) => { obj.name = nome; pecas.push({ nome, obj, desmonte }); return obj; };

  // 1. Parafuso inox de cabeça panela com fenda cortada
  {
    const g = new THREE.Group();
    const perfil = densificar([V(0.001, 0.22), V(0.44, 0.22), V(0.6, 0.245), V(0.7, 0.29), V(0.76, 0.36), V(0.79, 0.45), V(0.79, 0.56), V(0.765, 0.6), V(0.19, 0.6)], 0.012);
    const geo = new THREE.LatheGeometry(perfil, 220);
    // corta a fenda: o que está na faixa sobe até o fundo da fenda; o fundo fica escuro (sombra)
    const pos = geo.attributes.position; const cores = [];
    const meia = 0.062, fundo = 0.37;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      let k = 1;
      if (Math.abs(x) < meia && y < fundo) { pos.setY(i, fundo); k = 0.3; }
      cores.push(k, k, k);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
    geo.computeVertexNormals();
    const matCabeca = m.aco(8, 2); matCabeca.vertexColors = true;
    const cabeca = new THREE.Mesh(geo, matCabeca);
    const haste = torno([V(0.001, 0.6), V(0.19, 0.6), V(0.19, 0.82), V(0.16, 0.86), V(0.16, 9.32), V(0.12, 9.45), V(0.001, 9.46)], m.aco(60, 4), 48);
    const filete = rosca(0.158, 0.212, 0.86, 9.3, 0.115, m.aco(4, 5), 40, 10);
    g.add(cabeca, haste, filete);
    add('parafuso', g, { y: -8.4, ordem: 0, desrosca: 7 });
  }
  // 2. Guia superior (disco branco onde a mola apoia)
  add('guia', torno(densificar([V(0.23, 3.8), V(0.96, 3.8), V(1.03, 3.84), V(1.05, 3.9), V(1.05, 4.3), V(1.02, 4.37), V(0.96, 4.4), V(0.62, 4.4), V(0.6, 4.42), V(0.6, 4.52), V(0.23, 4.52), V(0.23, 3.8)], 0.05), m.pom), { y: -3.1, ordem: 1 });
  // 3. Mola de retorno inox, pontas assentadas
  add('mola', new THREE.Mesh(new THREE.TubeGeometry(new Helice(0.93, 4.45, 7.0, 0.5, 0.9), 900, 0.07, 14), m.aco(2, 6)), { y: -1.6, esticar: 1.1, ordem: 2 });
  // 4. Bucha de latão (sai de lado para aparecer)
  add('bucha', torno(densificar([V(0.22, 4.72), V(0.4, 4.72), V(0.46, 4.76), V(0.47, 4.8), V(0.47, 6.0), V(0.46, 6.04), V(0.4, 6.08), V(0.22, 6.08), V(0.22, 4.72)], 0.04), m.latao, 96), { y: -0.7, x: 2.1, ordem: 3 });
  // 5. Êmbolo branco com aba
  add('embolo', torno(densificar([V(0.23, 6.0), V(0.74, 6.0), V(0.8, 6.06), V(0.8, 6.86), V(1.03, 6.89), V(1.06, 6.95), V(1.06, 7.26), V(1.0, 7.32), V(0.23, 7.32), V(0.23, 6.0)], 0.05), m.pom), { y: 0.5, ordem: 4 });
  // 6. Anel de vedação de cima
  {
    const anel = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.1, 32, 128), m.borracha);
    anel.rotation.x = Math.PI / 2; anel.position.y = 7.45;
    const g = new THREE.Group(); g.add(anel);
    add('anel1', g, { y: 1.7, ordem: 5 });
  }
  // 7. Corpo do acionador: tubo leitoso, aba, canal do anel e ponta roscada
  {
    const g = new THREE.Group();
    const corpo = torno(densificar([
      V(0.24, 7.6), V(0.8, 7.6), V(0.85, 7.63), V(0.86, 7.68), V(0.86, 10.26), V(0.98, 10.28), V(1.02, 10.32), V(1.02, 10.44),
      V(0.98, 10.48), V(0.86, 10.5), V(0.86, 11.64), V(0.82, 11.7), V(0.24, 11.7),
    ], 0.05), m.pomLeitoso, 160);
    // nervuras do corpo, como na foto
    for (let i = 0; i < 4; i++) {
      const n = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 0.1), m.pom);
      const a = i * Math.PI / 2 + Math.PI / 4;
      n.position.set(Math.cos(a) * 0.86, 8.95, Math.sin(a) * 0.86);
      n.rotation.y = -a;
      g.add(n);
    }
    const filete = rosca(0.85, 0.95, 10.74, 11.6, 0.2, m.pom, 96, 14);
    g.add(corpo, filete);
    add('corpo', g, { y: 3.0, ordem: 6 });
  }
  // 8. Anel de vedação de baixo (sai por cima da rosca)
  {
    const anel = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.1, 32, 128), m.borracha);
    anel.rotation.x = Math.PI / 2; anel.position.y = 10.6;
    const g = new THREE.Group(); g.add(anel);
    add('anel2', g, { y: 5.3, ordem: 7 });
  }
  return pecas;
}

// ambiente de estúdio fotográfico: sala escura com softboxes. Dá os reflexos em faixa no metal.
function ambienteEstudio() {
  const s = new THREE.Scene();
  const sala = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x0b1622, side: THREE.BackSide }));
  sala.scale.setScalar(60);
  s.add(sala);
  const luz = (forca, cor, pos, esc) => {
    const mat = new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide });
    mat.color.multiplyScalar(forca);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    p.position.set(...pos); p.scale.set(esc[0], esc[1], 1); p.lookAt(0, 0, 0);
    s.add(p);
  };
  luz(7, 0xfff3e3, [2, 12, 9], [16, 5]);      // softbox grande, em cima e à frente
  luz(9, 0xd8e6ff, [-14, 2, -4], [2.2, 16]);  // tira fria atrás à esquerda (recorte)
  luz(6, 0xffffff, [14, 3, 4], [1.6, 14]);    // tira à direita
  luz(1.4, 0x9fb6cc, [0, -14, 4], [26, 12]);  // rebatedor de chão
  luz(2.5, 0xffe2b8, [6, -2, 14], [5, 3]);    // luz quente de preenchimento
  return s;
}

// pontos onde ficam as etiquetas (em coordenadas da peça montada)
const ANCORAS = {
  parafuso: [0, 0.4, 0], guia: [0, 4.1, 1.05], mola: [0, 5.6, 0.95], bucha: [0.47, 5.4, 0],
  embolo: [0, 6.5, 0.8], anel1: [0, 7.45, 1.03], corpo: [0, 9.0, 0.86], anel2: [0, 10.6, 1.04],
};

// de que lado do eixo sai cada etiqueta (1 = em cima, -1 = embaixo) e se fica perto (0) ou longe (1)
const LADO_ROTULO = {
  parafuso: [-1, 0], guia: [1, 0], mola: [1, 1], bucha: [-1, 0],
  embolo: [-1, 1], anel1: [1, 0], corpo: [-1, 0], anel2: [1, 1],
};

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function clamp(x, a = 0, b = 1) { return Math.min(b, Math.max(a, x)); }
const lerp = (a, b, t) => a + (b - a) * t;

// parte do scroll da seção que a peça leva para abrir por inteiro
export const FIM_DESMONTE = 0.7;

export function iniciarPeca3D({ canvas, palco, rotulos, aoProgresso, reduzirMovimento }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  // celular: menos pixels, mais fluidez
  const toque = window.matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, toque ? 1.5 : 2));
  renderer.toneMapping = THREE.NeutralToneMapping; // cor fiel: branco fica branco, latão fica latão
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(ambienteEstudio(), 0.02).texture;
  cena.environmentIntensity = 1.0;

  // luz direta: principal quente, recorte frio por trás, um toque por baixo
  const chave = new THREE.DirectionalLight(0xfff1dc, 1.6); chave.position.set(4, 7, 8);
  const recorte = new THREE.DirectionalLight(0xa8ccff, 1.8); recorte.position.set(-7, 4, -6);
  const baixo = new THREE.DirectionalLight(0xffffff, 0.25); baixo.position.set(0, -6, 3);
  cena.add(chave, recorte, baixo);

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 200);

  const m = materiais(toque);
  const pecas = montarPecas(m);
  const eixo = new THREE.Group();     // peça inteira, montada no eixo Y
  pecas.forEach((p) => eixo.add(p.obj));
  eixo.position.y = -6;
  const giro = new THREE.Group();     // gira em torno do próprio eixo (arrastar)
  giro.add(eixo);
  const pose = new THREE.Group();     // deita na diagonal e inclina
  pose.add(giro);
  const flutua = new THREE.Group();   // respiração leve
  flutua.add(pose);
  cena.add(flutua);

  // sombra suave embaixo
  const sombraTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(0.45, 'rgba(0,0,0,.25)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2;
  cena.add(sombra);

  // ---------- estado ----------
  let umaPorVez = false, angulo = 0.4;
  let progresso = 0, progressoSuave = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let rolar = 0.6, velRolar = 0, arrastando = false, ultX = 0;
  let visivel = true, rodando = false;
  const t0 = performance.now();

  function medir() {
    const r = palco.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const retrato = w / h < 0.95;
    umaPorVez = w < 640;
    // diagonal: esquerda embaixo, direita em cima. Em tela estreita, mais em pé para caber.
    angulo = retrato ? 0.9 : umaPorVez ? 0.6 : 0.4;
    palco.classList.toggle('palco--retrato', retrato);
    camera.updateProjectionMatrix();
    pedir();
  }

  // afasta a câmera o bastante para a peça inteira caber, no tamanho que ela tem agora
  function enquadrar(tamanho) {
    const comp = tamanho + 0.6;
    const meia = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const larg = comp * Math.cos(angulo) + 0.9;
    const alt = comp * Math.sin(angulo) + 1.9;
    const d = Math.max(larg / 2 / (meia * camera.aspect), alt / 2 / meia) * 1.03;
    camera.position.set(0, 0.5, d);
    camera.lookAt(0, 0, 0);
  }

  const tmp = new THREE.Vector3();
  function quadro(agora) {
    // amortece entrada
    progressoSuave += (progresso - progressoSuave) * (reduzirMovimento ? 1 : 0.2);
    mouse.sx += (mouse.x - mouse.sx) * 0.08;
    mouse.sy += (mouse.y - mouse.sy) * 0.08;
    if (!arrastando) {
      velRolar *= 0.94;
      if (!reduzirMovimento) velRolar += (0.0022 - velRolar) * 0.02; // giro lento, mostra o brilho do metal
    }
    rolar += velRolar;

    // desmontagem em ordem: parafuso sai girando, depois cada peça
    const e = ease(clamp((progressoSuave - 0.02) / (FIM_DESMONTE - 0.02)));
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
    let ativa = -1; // peça que acabou de sair (uma etiqueta por vez no celular)
    pecas.forEach((p, i) => { if (p.obj.userData.ep > 0.55) ativa = i; });
    eixo.position.y = -(ini + fim) / 2;

    // na diagonal: Z deita a peça (parafuso à esquerda) e levanta a ponta direita
    pose.rotation.set(0.24 + mouse.sy * 0.2, -0.2 + mouse.sx * 0.3, -Math.PI / 2 + angulo);
    giro.rotation.y = rolar;
    flutua.position.y = reduzirMovimento ? 0 : Math.sin(((agora || 0) - t0) / 1000 * 1.1) * 0.06;
    enquadrar(fim - ini);

    // sombra no "chão", abaixo da ponta mais baixa
    const comp = fim - ini;
    sombra.scale.set(comp * Math.cos(angulo) * 1.15, 2.6 + comp * 0.08, 1);
    sombra.position.set(0, -comp * Math.sin(angulo) / 2 - 1.4, 0);
    sombra.material.opacity = 0.85 - flutua.position.y * 2;

    renderer.render(cena, camera);

    // etiquetas
    const r = palco.getBoundingClientRect();
    const mostrar = clamp((progressoSuave - (FIM_DESMONTE - 0.14)) / 0.12);
    posicionarRotulos(r, mostrar, ativa);
    aoProgresso && aoProgresso(progressoSuave);

    const parado = Math.abs(progresso - progressoSuave) < 0.0005 && Math.abs(mouse.x - mouse.sx) < 0.001
      && Math.abs(mouse.y - mouse.sy) < 0.001 && Math.abs(velRolar) < 0.0002 && !arrastando;
    if (visivel && !(parado && reduzirMovimento)) requestAnimationFrame(quadro); else rodando = false;
  }
  // ---------- etiquetas ----------
  // Cada etiqueta sai do ponto da peça numa linha reta, perpendicular ao eixo da peça na tela,
  // alternando os lados (cima/baixo) e duas alturas. Se bater em outra, afasta mais um pouco.
  const pontos = rotulos.map(() => ({ x: 0, y: 0 }));
  rotulos.forEach((el) => {
    if (!el.querySelector('.rotulo__linha')) el.insertAdjacentHTML('afterbegin', '<i class="rotulo__linha"></i>');
  });
  function posicionarRotulos(r, mostrar, ativa) {
    rotulos.forEach((el, i) => {
      const a = ANCORAS[el.dataset.parte];
      const p = pecas.find((x) => x.nome === el.dataset.parte);
      tmp.set(a[0], a[1], a[2]);
      p.obj.localToWorld(tmp);
      tmp.project(camera);
      pontos[i].x = (tmp.x * 0.5 + 0.5) * r.width; pontos[i].y = (-tmp.y * 0.5 + 0.5) * r.height;
    });
    // eixo da peça na tela (do parafuso à ponta) e a normal que aponta para cima
    const p0 = pontos[0], p1 = pontos[pontos.length - 1];
    let dx = p1.x - p0.x, dy = p1.y - p0.y; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    let nx = dy, ny = -dx; if (ny > 0) { nx = -nx; ny = -ny; }
    const limiteD = Math.min(r.width, window.innerWidth - r.left) - 8, limiteE = Math.max(8, -r.left + 8);
    const base = umaPorVez ? 64 : 84, degrau = umaPorVez ? 0 : 52;
    const postas = [];
    rotulos.forEach((el, i) => {
      const b = el.lastElementChild;
      if (!el._w) { el._w = b.offsetWidth || 120; el._h = b.offsetHeight || 30; }
      const [lado, nivel] = LADO_ROTULO[el.dataset.parte] || [1, 0];
      const visivel = umaPorVez ? i === ativa : true;
      let dist = base + nivel * degrau, bx = 0, by = 0;
      for (let t = 0; t < 5; t++) {
        bx = pontos[i].x + nx * lado * dist; by = pontos[i].y + ny * lado * dist;
        // não sai da tela
        bx = Math.min(Math.max(bx, limiteE + el._w / 2), limiteD - el._w / 2);
        const bate = visivel && postas.some((q) => Math.abs(q.x - bx) < (q.w + el._w) / 2 + 6 && Math.abs(q.y - by) < (q.h + el._h) / 2 + 4);
        if (!bate) break;
        dist += 30;
      }
      if (visivel) postas.push({ x: bx, y: by, w: el._w, h: el._h });
      const lx = bx - pontos[i].x, ly = by - pontos[i].y;
      el.style.transform = `translate3d(${pontos[i].x.toFixed(1)}px, ${pontos[i].y.toFixed(1)}px, 0)`;
      el.style.setProperty('--bx', lx.toFixed(1) + 'px');
      el.style.setProperty('--by', ly.toFixed(1) + 'px');
      el.style.setProperty('--len', Math.max(0, Math.hypot(lx, ly) - el._h / 2).toFixed(1) + 'px');
      el.style.setProperty('--ang', Math.atan2(ly, lx).toFixed(4) + 'rad');
      const alvo = umaPorVez ? (visivel ? 1 : 0) : mostrar;
      const atual = parseFloat(el.style.opacity || 0);
      el.style.opacity = (umaPorVez ? atual + (alvo - atual) * 0.2 : alvo).toFixed(3);
    });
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
