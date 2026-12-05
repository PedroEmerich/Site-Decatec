/* Decatec — dispositivo de fixação 3D (Three.js)
   Monta / explode conforme o scroll. Build: npm run build */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const canvas = document.querySelector('#fixture');
if (canvas) init(canvas);

function init(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    canvas.closest('.hero__3d')?.classList.add('no-webgl');
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(9.5, 7.2, 11);
  camera.lookAt(0, 0.6, 0);

  /* ---------- Luzes ---------- */
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe6f2, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(5, 12, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -8; key.shadow.camera.right = 8;
  key.shadow.camera.top = 8; key.shadow.camera.bottom = -8;
  key.shadow.radius = 6; key.shadow.bias = -0.0005;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbcd4ff, 1.2);
  rim.position.set(-8, 4, -6);
  scene.add(rim);

  /* ---------- Materiais ---------- */
  const M = {
    steel: new THREE.MeshPhysicalMaterial({ color: 0xc7ccd4, metalness: 0.92, roughness: 0.3, clearcoat: 0.3 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x5d6673, metalness: 0.9, roughness: 0.4 }),
    navy: new THREE.MeshPhysicalMaterial({ color: 0x123a86, metalness: 0.55, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    alu: new THREE.MeshPhysicalMaterial({ color: 0xe8ecf1, metalness: 1, roughness: 0.22 }),
    brass: new THREE.MeshPhysicalMaterial({ color: 0xd2a447, metalness: 1, roughness: 0.25, clearcoat: 0.4 }),
    hole: new THREE.MeshStandardMaterial({ color: 0x1b2230, metalness: 0.6, roughness: 0.6 }),
    black: new THREE.MeshStandardMaterial({ color: 0x1a2230, metalness: 0.3, roughness: 0.55 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.05, transmission: 0.9, thickness: 0.05 }),
    face: new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.6 }),
  };

  const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  };

  const root = new THREE.Group();
  scene.add(root);
  const parts = []; // { obj, base: Vector3, off: Vector3, rot }

  const addPart = (obj, off, rot = 0) => {
    root.add(obj);
    parts.push({ obj, base: obj.position.clone(), off: new THREE.Vector3(...off), rot, baseRotY: obj.rotation.y });
    return obj;
  };

  /* ---------- Placa-base ---------- */
  const base = new THREE.Group();
  base.add(mesh(new RoundedBoxGeometry(6.4, 0.45, 4.4, 4, 0.08), M.steel, 0, 0.225, 0));
  // furos roscados em grade
  const holeGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.02, 20);
  for (let x = -2.8; x <= 2.81; x += 0.7)
    for (const z of [-1.95, 1.95]) base.add(mesh(holeGeo, M.hole, x, 0.455, z));
  // rasgos T laterais
  for (const z of [-1.4, 1.4]) base.add(mesh(new THREE.BoxGeometry(6.41, 0.12, 0.16), M.steelDark, 0, 0.12, z));
  addPart(base, [0, -1.3, 0]);

  /* ---------- Bloco distribuidor (azul) ---------- */
  const mani = new THREE.Group();
  mani.add(mesh(new RoundedBoxGeometry(4.6, 0.55, 2.8, 4, 0.06), M.navy, 0, 0.725, 0));
  // conexões de latão na lateral
  const fitGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.22, 6);
  const fitNut = new THREE.CylinderGeometry(0.075, 0.075, 0.18, 24);
  for (const z of [-0.6, 0, 0.6]) {
    const f = mesh(fitGeo, M.brass, 2.38, 0.72, z); f.rotation.z = Math.PI / 2; mani.add(f);
    const n = mesh(fitNut, M.brass, 2.55, 0.72, z); n.rotation.z = Math.PI / 2; mani.add(n);
  }
  // manômetro
  const gauge = new THREE.Group();
  gauge.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 16), M.brass, 0, 0.17, 0));
  const g = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 40), M.steel, 0, 0.5, 0); g.rotation.x = Math.PI / 2; gauge.add(g);
  const gf = mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.01, 40), M.face, 0, 0.5, 0.075); gf.rotation.x = Math.PI / 2; gauge.add(gf);
  const needle = mesh(new THREE.BoxGeometry(0.02, 0.22, 0.01), M.brass, 0.05, 0.56, 0.085); needle.rotation.z = -0.8; gauge.add(needle);
  gauge.position.set(-1.9, 1.0, 1.2);
  mani.add(gauge);
  addPart(mani, [0, -0.2, 0]);

  /* ---------- Pinos de localização ---------- */
  const pins = new THREE.Group();
  for (const [x, z] of [[-1.15, -0.55], [1.15, 0.55]]) {
    pins.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.35, 24), M.steel, x, 1.17, z));
    pins.add(mesh(new THREE.SphereGeometry(0.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.steel, x, 1.34, z));
  }
  addPart(pins, [0, 0.9, 0]);

  /* ---------- Peça usinada (alumínio) ---------- */
  const part = new THREE.Group();
  part.add(mesh(new RoundedBoxGeometry(2.9, 0.7, 1.7, 5, 0.12), M.alu, 0, 1.35, 0));
  const boss = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 48), M.alu, 0, 1.85, 0); part.add(boss);
  part.add(mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.36, 48), M.hole, 0, 1.86, 0));
  for (const x of [-1.05, 1.05]) part.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 24), M.hole, x, 1.705, 0.45));
  addPart(part, [0, 3.1, 0], 0.6);

  /* ---------- Grampos hidráulicos ---------- */
  const clampGeo = {
    body: new THREE.CylinderGeometry(0.28, 0.3, 0.75, 36),
    cap: new THREE.CylinderGeometry(0.22, 0.28, 0.08, 36),
    rod: new THREE.CylinderGeometry(0.1, 0.1, 0.35, 20),
    arm: new RoundedBoxGeometry(0.95, 0.16, 0.28, 3, 0.05),
    pad: new THREE.CylinderGeometry(0.09, 0.11, 0.12, 20),
    fit: new THREE.CylinderGeometry(0.07, 0.07, 0.22, 6),
  };
  const clampAt = (x, z, ang, off) => {
    const c = new THREE.Group();
    c.add(mesh(clampGeo.body, M.navy, 0, 0.375, 0));
    c.add(mesh(clampGeo.cap, M.steel, 0, 0.79, 0));
    c.add(mesh(clampGeo.rod, M.steel, 0, 0.98, 0));
    const arm = mesh(clampGeo.arm, M.steel, 0.36, 1.18, 0); c.add(arm);
    c.add(mesh(clampGeo.pad, M.steelDark, 0.72, 1.06, 0));
    const f = mesh(clampGeo.fit, M.brass, -0.3, 0.25, 0); f.rotation.z = Math.PI / 2; c.add(f);
    c.position.set(x, 1.0, z);
    c.rotation.y = ang;
    return addPart(c, off, ang > 0 ? 0.5 : -0.5);
  };
  clampAt(-2.05, -0.95, 0, [-1.6, 1.4, -0.9]);
  clampAt(-2.05, 0.95, 0, [-1.6, 1.4, 0.9]);
  clampAt(2.05, -0.95, Math.PI, [1.6, 1.4, -0.9]);
  clampAt(2.05, 0.95, Math.PI, [1.6, 1.4, 0.9]);

  /* ---------- Chão com sombra ---------- */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.12 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.4;
  ground.receiveShadow = true;
  scene.add(ground);

  root.position.y = 0;
  root.rotation.y = -0.35;

  /* ---------- Rótulos HTML ---------- */
  const labelEls = [...document.querySelectorAll('[data-anchor]')];
  const anchors = {
    part: [part, new THREE.Vector3(0, 2.05, 0)],
    clamp: [parts[4].obj, new THREE.Vector3(0.4, 1.3, 0)],
    brass: [mani, new THREE.Vector3(2.55, 0.72, 0.6)],
    mani: [mani, new THREE.Vector3(-0.8, 1.0, -1.4)],
    base: [base, new THREE.Vector3(-2.6, 0.45, 2.0)],
  };

  /* ---------- Estado ---------- */
  let progress = 0, smooth = 0, intro = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', e => {
    mouse.x = e.clientX / innerWidth - 0.5;
    mouse.y = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 600 ? 38 : 30;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(canvas);

  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const tmp = new THREE.Vector3();
  const clock = new THREE.Clock();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const tick = () => {
    requestAnimationFrame(tick);
    if (!visible) return;
    const t = clock.getElapsedTime();
    intro = Math.min(1, intro + 0.012);
    smooth += (progress - smooth) * 0.08;
    mouse.sx += (mouse.x - mouse.sx) * 0.05;
    mouse.sy += (mouse.y - mouse.sy) * 0.05;

    // entrada: peças descem até se encaixar; depois explode com scroll
    const introE = 1 - ease(intro);
    const p = ease(Math.min(1, smooth));
    parts.forEach((pt, i) => {
      const k = Math.max(introE * (1 + i * 0.12), p);
      pt.obj.position.copy(pt.base).addScaledVector(pt.off, k);
      pt.obj.rotation.y = pt.baseRotY + pt.rot * k;
    });

    const idle = reduce ? 0 : Math.sin(t * 0.4) * 0.08;
    root.rotation.y = -0.35 + mouse.sx * 0.6 + idle + p * 0.5;
    root.rotation.x = mouse.sy * 0.12;
    root.position.y = Math.sin(t * 0.8) * 0.05 - p * 0.6;
    camera.position.y = 7.2 - p * 1.2;
    camera.lookAt(0, 0.6 + p * 0.8, 0);

    renderer.render(scene, camera);

    // rótulos
    const r = canvas.getBoundingClientRect();
    labelEls.forEach(el => {
      const [obj, local] = anchors[el.dataset.anchor] || [];
      if (!obj) return;
      tmp.copy(local);
      obj.localToWorld(tmp);
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * r.width;
      const y = (-tmp.y * 0.5 + 0.5) * r.height;
      const vis = Math.min(1, Math.max(0, (p - 0.45) / 0.35));
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      el.style.opacity = vis;
    });
  };
  tick();

  window.decatec3d = { setProgress: v => { progress = v; } };
}
