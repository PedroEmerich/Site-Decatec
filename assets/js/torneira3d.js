// Decatec — abertura: torneira gourmet cromada com água correndo, em 3D.
// Bica alta em arco, corpo com alavanca lateral e arejador. A água é um jato
// aerado (branco leitoso, com riscos que descem) e gotas soltas que brilham.
// O cromo reflete a cozinha do fundo. Ao rolar a página, a alavanca fecha e a água para.
import * as THREE from '../vendor/three.module.min.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const V2 = (r, y) => new THREE.Vector2(r, y);

// ---------- medidas (unidades ~ cm) ----------
const CORPO_X = 4.2;          // eixo do corpo
const R_CORPO = 0.95;
const R_BICA = 0.5;
const ARCO_C = new THREE.Vector2(2.1, 5.0), ARCO_R = 2.1;
const SAIDA_Y = 3.35;         // fim da bica (antes do arejador)
const AREJ_Y = 2.82;          // boca do arejador (de onde sai a água)
const R_JATO = 0.4;

class Arco extends THREE.Curve {
  getPoint(t, alvo = new THREE.Vector3()) {
    const a = t * Math.PI; // de 0 (direita) a PI (esquerda), passando pelo alto
    return alvo.set(ARCO_C.x + Math.cos(a) * ARCO_R, ARCO_C.y + Math.sin(a) * ARCO_R, 0);
  }
}

// ---------- ambiente: a cozinha do fundo, mais janelas de luz para o cromo brilhar ----------
function ambiente(texCozinha) {
  const cena = new THREE.Scene();
  const esfera = new THREE.Mesh(
    new THREE.SphereGeometry(50, 64, 32),
    new THREE.MeshBasicMaterial({ map: texCozinha, side: THREE.BackSide, color: texCozinha ? 0xffffff : 0x34404c }),
  );
  esfera.rotation.y = Math.PI * 0.55;
  cena.add(esfera);
  const luz = (w, h, cor, x, y, z, ry = 0, rx = 0, forca = 4) => {
    const mat = new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide });
    mat.color.multiplyScalar(forca); // mais que branco: o reflexo estoura como luz de verdade
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); cena.add(m);
  };
  luz(34, 6, 0xffffff, 0, 24, 12, 0, Math.PI / 2.6, 5);  // faixa larga acima e à frente: risco branco no topo do arco
  luz(7, 30, 0xdfe9f4, -26, 4, 14, Math.PI / 2.4, 0, 3); // janela fria à esquerda: filete na lateral
  luz(6, 22, 0xffc98f, 24, 6, 10, -Math.PI / 2.2, 0, 3.5); // pendente quente à direita
  luz(40, 8, 0x9bbbe0, 0, -16, 14, 0, -Math.PI / 3, 1.6); // bancada clara embaixo
  luz(4, 60, 0xe8eef5, 6, 0, 40, Math.PI, 0, 1.3);       // atrás da câmera: filete vertical, corpo não fica preto
  return cena;
}

// ---------- textura do arejador (colmeia escura) e riscos do metal ----------
function texColmeia() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#2a2f35'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#07090b';
  for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) {
    const cx = x * 15 + (y % 2) * 7.5, cy = y * 13;
    g.beginPath();
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; g.lineTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6); }
    g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function texEscovado() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  for (let y = 0; y < 256; y++) { const k = 200 + Math.round(Math.random() * 55); g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(0, y, 4, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 6); return t;
}

// ---------- água: jato aerado com riscos que descem ----------
const RUIDO = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

function materialAgua() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uTempo: { value: 0 }, uTopo: { value: 0 }, uFundo: { value: -30 },
      uLuz: { value: new THREE.Vector3(0.5, 0.8, 0.6).normalize() },
    },
    vertexShader: /* glsl */`
      ${RUIDO}
      uniform float uTempo, uTopo, uFundo;
      varying vec3 vN, vPos, vLocal;
      varying float vDesce;
      void main(){
        vec3 p = position;                 // cilindro de raio 1, y de 0 (boca) a -1
        float d = -p.y;                    // 0 na boca, 1 no fim
        float y = mix(uTopo, uFundo, d);
        float queda = max(0., -y + ${AREJ_Y.toFixed(2)});   // distância desde o arejador
        // jato afina ao cair e fica levemente irregular (ar misturado)
        float r = ${R_JATO.toFixed(2)} * (0.86 + 0.14 * exp(-queda * 0.5));
        float ang = atan(p.z, p.x);
        float on = snoise(vec3(cos(ang) * 1.3, sin(ang) * 1.3, queda * 0.9 - uTempo * 6.));
        r *= 1. + on * 0.06 * smoothstep(0., 2.5, queda);
        // o jato todo balança de leve, a onda desce com a água
        vec2 bal = vec2(snoise(vec3(queda * 0.12 - uTempo * 1.5, 1.7, 0.)), snoise(vec3(queda * 0.12 - uTempo * 1.5, 5.3, 0.)));
        bal *= 0.12 * smoothstep(1., 9., queda);
        vec3 pos = vec3(p.x * r + bal.x, y, p.z * r + bal.y);
        vLocal = vec3(ang, queda, on);
        vDesce = queda;
        vN = normalize(normalMatrix * vec3(p.x, 0., p.z));
        vec4 mv = modelViewMatrix * vec4(pos, 1.);
        vPos = mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      ${RUIDO}
      uniform float uTempo;
      uniform vec3 uLuz;
      varying vec3 vN, vPos, vLocal;
      varying float vDesce;
      void main(){
        vec3 n = normalize(vN);
        vec3 v = normalize(-vPos);
        float ndv = abs(dot(n, v));
        float fres = pow(1. - ndv, 2.2);
        float ang = vLocal.x, q = vLocal.y;
        // riscos verticais longos que correm para baixo (bolhas de ar alongadas)
        float riscos = snoise(vec3(cos(ang) * 4., sin(ang) * 4., q * 0.35 - uTempo * 4.2));
        float fino = snoise(vec3(cos(ang) * 11., sin(ang) * 11., q * 0.9 - uTempo * 9.));
        float brancura = smoothstep(0.05, 0.85, 0.5 + riscos * 0.45 + fino * 0.3);
        // perto do arejador a água sai mais branca (mais ar)
        brancura = mix(brancura, 1., exp(-q * 1.2) * 0.6);
        vec3 corpo = mix(vec3(0.36, 0.5, 0.64), vec3(1.0), brancura);
        // brilho especular forte (luz de cima à direita) e um reflexo frio do outro lado
        vec3 h = normalize(uLuz + v);
        float esp = pow(max(dot(n, h), 0.), 90.) * 2.2 + pow(max(dot(n, h), 0.), 12.) * 0.25;
        vec3 h2 = normalize(normalize(vec3(-0.8, 0.3, 0.5)) + v);
        float esp2 = pow(max(dot(n, h2), 0.), 50.) * 0.9;
        float borda = pow(1. - ndv, 4.);
        vec3 cor = corpo * (0.6 + 0.4 * ndv) + vec3(1.) * esp + vec3(0.75, 0.86, 1.) * esp2 + vec3(0.9, 0.96, 1.) * borda * 1.3;
        // centro translúcido (vê o fundo), riscos de ar brancos, borda densa e clara
        float a = 0.16 + brancura * 0.62 + borda * 0.7 + esp * 0.5;
        a = clamp(a, 0., 0.96);
        // a ponta de baixo some dentro da página
        gl_FragColor = vec4(cor, a);
        #include <colorspace_fragment>
      }`,
  });
}

export function iniciarTorneira3D({ canvas, palco, fundoUrl, reduzirMovimento }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const toque = window.matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, toque ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

  // reflexo: começa com um estúdio simples e troca pela cozinha quando a foto chegar
  cena.environment = pmrem.fromScene(ambiente(null), 0.04).texture;
  new THREE.TextureLoader().load(fundoUrl, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    cena.environment = pmrem.fromScene(ambiente(t), 0.04).texture;
    pedir();
  });

  const chave = new THREE.DirectionalLight(0xfff3e0, 1.4); chave.position.set(6, 9, 8);
  const recorte = new THREE.DirectionalLight(0x9fc4ff, 1.6); recorte.position.set(-8, 3, -6);
  cena.add(chave, recorte);
  cena.environmentIntensity = 1.25;

  // ---------- materiais ----------
  const escovado = texEscovado();
  const cromo = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.07, clearcoat: 0.6, clearcoatRoughness: 0.05 });
  const cromoFosco = new THREE.MeshPhysicalMaterial({ color: 0xdde2e6, metalness: 1, roughness: 0.22, roughnessMap: escovado });
  const colmeia = new THREE.MeshStandardMaterial({ map: texColmeia(), roughness: 0.6, metalness: 0.4 });

  // ---------- peças ----------
  const torneira = new THREE.Group();

  // corpo: torneado, com anel de acabamento e ombro arredondado no alto
  const perfilCorpo = [V2(0, -16), V2(R_CORPO, -16), V2(R_CORPO, -4.3), V2(R_CORPO - 0.06, -4.24), V2(R_CORPO - 0.06, -4.1), V2(R_CORPO + 0.04, -4.02)];
  perfilCorpo.push(V2(R_CORPO + 0.04, -3.7), V2(R_CORPO, -3.62), V2(R_CORPO, 1.6));
  for (let k = 1; k <= 12; k++) { const a = (k / 12) * Math.PI / 2; perfilCorpo.push(V2(R_BICA + (R_CORPO - R_BICA) * Math.cos(a), 1.6 + Math.sin(a) * 0.75)); }
  perfilCorpo.push(V2(0, 2.4));
  const corpo = new THREE.Mesh(new THREE.LatheGeometry(perfilCorpo, 96), cromo);
  corpo.position.x = CORPO_X;
  torneira.add(corpo);

  // bica: sobe, faz o arco e desce até o arejador
  const caminho = new THREE.CurvePath();
  caminho.add(new THREE.LineCurve3(new THREE.Vector3(CORPO_X, 1.9, 0), new THREE.Vector3(CORPO_X, ARCO_C.y, 0)));
  caminho.add(new Arco());
  caminho.add(new THREE.LineCurve3(new THREE.Vector3(0, ARCO_C.y, 0), new THREE.Vector3(0, SAIDA_Y, 0)));
  const bica = new THREE.Mesh(new THREE.TubeGeometry(caminho, 320, R_BICA, 64, false), cromo);
  torneira.add(bica);

  // arejador: anel torneado com friso escovado e colmeia embaixo
  const perfilArej = [V2(0.45, AREJ_Y + 0.04), V2(0.52, AREJ_Y), V2(0.58, AREJ_Y + 0.06), V2(0.6, AREJ_Y + 0.14), V2(0.6, AREJ_Y + 0.42), V2(0.56, AREJ_Y + 0.5), V2(R_BICA - 0.02, SAIDA_Y + 0.05)];
  const arej = new THREE.Mesh(new THREE.LatheGeometry(perfilArej, 72), cromo);
  torneira.add(arej);
  const friso = new THREE.Mesh(new THREE.CylinderGeometry(0.612, 0.612, 0.16, 72, 1, true), cromoFosco);
  friso.position.y = AREJ_Y + 0.27;
  torneira.add(friso);
  const tela = new THREE.Mesh(new THREE.CircleGeometry(0.45, 48), colmeia);
  tela.rotation.x = Math.PI / 2; tela.position.y = AREJ_Y + 0.04;
  torneira.add(tela);

  // alavanca lateral: cubo no corpo + haste afinando, gira para fechar
  const alavanca = new THREE.Group();
  alavanca.position.set(CORPO_X + R_CORPO, -0.9, 0);
  const cubo = new THREE.Mesh(new THREE.LatheGeometry([V2(0, 0), V2(0.56, 0), V2(0.6, 0.05), V2(0.6, 0.42), V2(0.54, 0.5), V2(0, 0.52)], 64), cromo);
  cubo.rotation.z = -Math.PI / 2; cubo.position.x = -0.12;
  alavanca.add(cubo);
  const haste = new THREE.Group();
  haste.position.x = 0.28;
  const perfilHaste = [V2(0, 0), V2(0.26, 0)];
  for (let k = 1; k <= 20; k++) { const t = k / 20; perfilHaste.push(V2(lerp(0.26, 0.15, t), t * 3.4)); }
  for (let k = 1; k <= 8; k++) { const a = (k / 8) * Math.PI / 2; perfilHaste.push(V2(0.15 * Math.cos(a), 3.4 + Math.sin(a) * 0.15)); }
  const vara = new THREE.Mesh(new THREE.LatheGeometry(perfilHaste, 48), cromo);
  vara.scale.z = 0.72; // achatada, como alavanca de verdade
  haste.add(vara);
  alavanca.add(haste);
  torneira.add(alavanca);

  // ---------- água ----------
  const agua = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 220, true).translate(0, -0.5, 0), materialAgua());
  agua.frustumCulled = false;
  agua.renderOrder = 2;
  torneira.add(agua);

  // gotas soltas que escapam do jato e brilham
  const N_GOTAS = toque ? 36 : 70;
  const gotas = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xd8ebff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }),
    N_GOTAS,
  );
  gotas.frustumCulled = false; gotas.renderOrder = 3;
  torneira.add(gotas);
  const estado = [];
  const nova = (g, inicial) => {
    const ang = Math.random() * Math.PI * 2;
    g.x = Math.cos(ang) * R_JATO * 0.9; g.z = Math.sin(ang) * R_JATO * 0.9;
    g.y = AREJ_Y - (inicial ? Math.random() * 14 : 1.5 + Math.random() * 3);
    g.vx = Math.cos(ang) * (0.3 + Math.random() * 0.9); g.vz = Math.sin(ang) * (0.3 + Math.random() * 0.9);
    g.vy = -6 - Math.random() * 4;
    g.r = 0.02 + Math.random() ** 3 * 0.06;
    return g;
  };
  for (let i = 0; i < N_GOTAS; i++) estado.push(nova({}, true));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pV = new THREE.Vector3();

  // ---------- montagem e câmera ----------
  const pose = new THREE.Group(); pose.add(torneira);
  cena.add(pose);

  let fluxo = 1, fluxoAlvo = 1, topoAgua = AREJ_Y, velTopo = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let visivel = true, rodando = false, tempo = 0, ultimo = performance.now(), largura = 1, altura = 1;

  function medir() {
    const r = palco.getBoundingClientRect();
    largura = Math.max(1, r.width); altura = Math.max(1, r.height);
    renderer.setSize(largura, altura, false);
    camera.aspect = largura / altura;
    const retrato = camera.aspect < 0.9;
    const meia = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // a torneira inteira (do arejador à alavanca) precisa caber na largura reservada
    const larguraTorneira = 9.6;                 // de -1 a 8.6
    const fracao = retrato ? 0.82 : clamp(0.44 + (1.6 - camera.aspect) * 0.2, 0.4, 0.56);
    const dLarg = larguraTorneira / (2 * meia * camera.aspect * fracao);
    const dAlt = 15.5 / (2 * meia);              // arco inteiro na altura, com folga para o topo do site
    const d = retrato ? dLarg : Math.max(dLarg, dAlt);
    camera.position.set(0, 0, d);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const hw = meia * d * camera.aspect, hh = meia * d;
    // desktop: torneira na metade direita; celular: embaixo, centralizada
    if (retrato) {
      // arco começa um pouco abaixo do meio da tela; o texto fica em cima
      pose.position.set(-(-1 + 8.6) / 2 + 0.3, hh * 0.04 - (ARCO_C.y + ARCO_R + R_BICA), 0);
    } else {
      pose.position.set(hw - 8.6 - hw * 0.1, hh * 0.66 - (ARCO_C.y + ARCO_R + R_BICA), 0);
    }
    pedir();
  }

  function quadro(agora) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000 || 0.016); ultimo = agora;
    if (!reduzirMovimento) tempo += dt;
    mouse.sx += (mouse.x - mouse.sx) * 0.06; mouse.sy += (mouse.y - mouse.sy) * 0.06;
    fluxo += (fluxoAlvo - fluxo) * (reduzirMovimento ? 1 : 0.12);

    pose.rotation.set(0.08 + mouse.sy * 0.05, -0.32 + mouse.sx * 0.22, 0);
    // alavanca: aberta inclinada para trás; fechada em pé
    haste.rotation.set(0, 0, lerp(0.05, -0.62, fluxo));
    alavanca.rotation.x = lerp(0, -0.25, fluxo);

    // água: com a torneira fechando, o topo do jato se solta e cai
    if (fluxo > 0.5) { topoAgua = AREJ_Y; velTopo = 0; } else { velTopo += 40 * dt; topoAgua -= velTopo * dt; }
    const u = agua.material.uniforms;
    u.uTempo.value = tempo; u.uTopo.value = topoAgua; u.uFundo.value = -40;
    agua.visible = topoAgua > -38;

    estado.forEach((g, i) => {
      if (!reduzirMovimento) {
        g.vy -= 30 * dt; g.x += g.vx * dt; g.z += g.vz * dt; g.y += g.vy * dt;
        if (g.y < -40 && fluxo > 0.5) nova(g);
      }
      const ativa = g.y < topoAgua - 1.2;
      s.setScalar(ativa ? g.r : 0); pV.set(g.x, g.y, g.z);
      gotas.setMatrixAt(i, m4.compose(pV, q, s));
    });
    gotas.instanceMatrix.needsUpdate = true;

    renderer.render(cena, camera);
    if (visivel && !reduzirMovimento) requestAnimationFrame(quadro); else rodando = false;
  }
  function pedir() { if (!rodando && visivel) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); } }

  window.addEventListener('pointermove', (ev) => {
    mouse.x = (ev.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (ev.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  new ResizeObserver(medir).observe(palco);
  new IntersectionObserver(([en]) => { visivel = en.isIntersecting; pedir(); }).observe(palco);
  medir();

  return {
    // 0 = torneira aberta, 1 = já rolou a abertura toda (fecha)
    definirProgresso(p) { fluxoAlvo = p > 0.55 ? 0 : 1; if (reduzirMovimento) pedir(); },
    foto() { renderer.render(cena, camera); return renderer.domElement.toDataURL('image/png'); },
  };
}
