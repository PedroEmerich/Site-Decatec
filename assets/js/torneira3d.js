// Decatec — abertura: misturador monocomando cromado (bica alta, alavanca em cima) com água correndo.
// A torneira fica na abertura, mas a água é desenhada num canvas preso à tela: ela cai pela página
// inteira, passa por cima das outras partes e sai por baixo da tela. Ao rolar, a alavanca baixa,
// a água corta e o resto do jato cai para fora. Voltando ao topo, a torneira abre de novo.
import * as THREE from '../vendor/three.module.min.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const V2 = (r, y) => new THREE.Vector2(r, y);

// ---------- medidas (unidades ~ cm) ----------
const XC = 4.0;              // eixo do corpo
const R_CORPO = 1.0;
const R_BICA = 0.42;
const X_SAIDA = -1.3;        // eixo da descida da bica (onde cai a água)
const SAIDA_Y = 4.3;         // fim do tubo
const AREJ_Y = 3.78;         // boca do arejador
const R_JATO = 0.34;
// caixa da torneira (para enquadrar): da ponta do arejador até a ponta da alavanca
const CAIXA = { esq: -1.95, dir: 7.4, topo: 7.2 };

class ArcoXY extends THREE.Curve {
  constructor(cx, cy, r, a0, a1) { super(); Object.assign(this, { cx, cy, r, a0, a1 }); }
  getPoint(t, alvo = new THREE.Vector3()) {
    const a = this.a0 + (this.a1 - this.a0) * t;
    return alvo.set(this.cx + Math.cos(a) * this.r, this.cy + Math.sin(a) * this.r, 0);
  }
}
const P3 = (x, y) => new THREE.Vector3(x, y, 0);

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

// ---------- água ----------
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
      uTempo: { value: 0 }, uTopo: { value: AREJ_Y }, uFrente: { value: AREJ_Y }, uSolto: { value: 0 },
      uClaro: { value: -999 },
      uLuz: { value: new THREE.Vector3(0.5, 0.8, 0.6).normalize() },
    },
    vertexShader: /* glsl */`
      ${RUIDO}
      uniform float uTempo, uTopo, uFrente, uSolto;
      varying vec3 vN, vPos, vLocal;
      varying float vY;
      void main(){
        vec3 p = position;                 // cilindro de raio 1, y de 0 (em cima) a -1 (embaixo)
        float y = mix(uTopo, uFrente, -p.y);
        float queda = max(0., ${AREJ_Y.toFixed(2)} - y);   // quanto essa água já caiu
        // o jato acelera e afina ao cair; fica mais irregular lá embaixo
        float r = ${R_JATO.toFixed(2)} * (0.74 + 0.26 * exp(-queda * 0.22));
        float ang = atan(p.z, p.x);
        float on = snoise(vec3(cos(ang) * 1.3, sin(ang) * 1.3, queda * 0.7 - uTempo * 7.));
        r *= 1. + on * (0.05 + 0.1 * smoothstep(8., 40., queda)) * smoothstep(0., 2.5, queda);
        // pontas arredondadas: a frente que desce e, com a torneira fechada, o fim do jato
        r *= sqrt(smoothstep(0., 0.5, y - uFrente));
        r *= mix(1., sqrt(smoothstep(0., 0.7, uTopo - y)), uSolto);
        // o jato todo ondula de leve, a onda desce com a água
        vec2 bal = vec2(snoise(vec3(queda * 0.08 - uTempo * 1.4, 1.7, 0.)), snoise(vec3(queda * 0.08 - uTempo * 1.4, 5.3, 0.)));
        bal *= 0.1 * smoothstep(1., 12., queda);
        vec3 pos = vec3(p.x * r + bal.x, y, p.z * r + bal.y);
        vLocal = vec3(ang, queda, on);
        vY = y;
        vN = normalize(normalMatrix * vec3(p.x, 0., p.z));
        vec4 mv = modelViewMatrix * vec4(pos, 1.);
        vPos = mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      ${RUIDO}
      uniform float uTempo, uClaro;
      uniform vec3 uLuz;
      varying vec3 vN, vPos, vLocal;
      varying float vY;
      void main(){
        vec3 n = normalize(vN);
        vec3 v = normalize(-vPos);
        float ndv = abs(dot(n, v));
        float ang = vLocal.x, q = vLocal.y;
        // riscos verticais longos que correm para baixo (bolhas de ar alongadas)
        float vel = 4.2 + q * 0.06;
        float riscos = snoise(vec3(cos(ang) * 4., sin(ang) * 4., q * 0.3 - uTempo * vel));
        float fino = snoise(vec3(cos(ang) * 11., sin(ang) * 11., q * 0.8 - uTempo * vel * 2.1));
        float brancura = smoothstep(0.05, 0.85, 0.5 + riscos * 0.45 + fino * 0.3);
        brancura = mix(brancura, 1., exp(-q * 1.1) * 0.6);   // sai mais branca do arejador
        vec3 h = normalize(uLuz + v);
        float esp = pow(max(dot(n, h), 0.), 90.) * 2.2 + pow(max(dot(n, h), 0.), 12.) * 0.25;
        vec3 h2 = normalize(normalize(vec3(-0.8, 0.3, 0.5)) + v);
        float esp2 = pow(max(dot(n, h2), 0.), 50.) * 0.9;
        float borda = pow(1. - ndv, 4.);
        // sobre fundo escuro: água clara e brilhante
        vec3 corEsc = mix(vec3(0.36, 0.5, 0.64), vec3(1.0), brancura) * (0.6 + 0.4 * ndv)
          + vec3(1.) * esp + vec3(0.75, 0.86, 1.) * esp2 + vec3(0.9, 0.96, 1.) * borda * 1.3;
        float aEsc = 0.16 + brancura * 0.62 + borda * 0.7 + esp * 0.5;
        // sobre fundo claro (a página embaixo da abertura): a borda escurece, como água em cima de louça
        vec3 corCla = mix(vec3(0.5, 0.64, 0.76), vec3(0.94, 0.97, 1.0), brancura) * (0.75 + 0.25 * ndv)
          + vec3(1.) * esp - vec3(0.42, 0.34, 0.26) * borda;
        float aCla = 0.18 + brancura * 0.42 + borda * 0.75 + esp * 0.5;
        float claro = smoothstep(uClaro + 0.15, uClaro - 0.15, vY);
        gl_FragColor = vec4(mix(corEsc, corCla, claro), clamp(mix(aEsc, aCla, claro), 0., 0.96));
        #include <colorspace_fragment>
      }`,
  });
}

// ---------- torneira ----------
function montarTorneira(m) {
  const g = new THREE.Group();

  // corpo: cilindro com chanfro no alto e o cartucho (onde fica a alavanca) um pouco mais fino
  const pc = [V2(0, -40), V2(R_CORPO, -40), V2(R_CORPO, 3.0), V2(R_CORPO - 0.05, 3.06), V2(0.93, 3.08), V2(0.9, 3.12), V2(0.9, 3.86)];
  for (let k = 1; k <= 8; k++) { const a = (k / 8) * Math.PI / 2; pc.push(V2(0.72 + 0.18 * Math.cos(a), 3.86 + 0.18 * Math.sin(a))); }
  pc.push(V2(0, 4.04));
  const corpo = new THREE.Mesh(new THREE.LatheGeometry(pc, 96), m.cromo);
  corpo.position.x = XC; g.add(corpo);
  // friso fino separando o cartucho
  const friso = new THREE.Mesh(new THREE.TorusGeometry(0.905, 0.018, 8, 96), m.escuro);
  friso.rotation.x = Math.PI / 2; friso.position.set(XC, 3.13, 0); g.add(friso);
  // anel giratório de onde sai a bica
  const pa = [V2(R_CORPO, 1.0), V2(1.08, 1.04), V2(1.11, 1.12), V2(1.11, 1.88), V2(1.08, 1.96), V2(R_CORPO, 2.0)];
  const anel = new THREE.Mesh(new THREE.LatheGeometry(pa, 96), m.cromo);
  anel.position.x = XC; g.add(anel);

  // bica: sai de lado, sobe reta, faz o arco e desce até o arejador
  const caminho = new THREE.CurvePath();
  caminho.add(new THREE.LineCurve3(P3(XC, 1.5), P3(2.7, 1.5)));
  caminho.add(new ArcoXY(2.7, 2.4, 0.9, -Math.PI / 2, -Math.PI));
  caminho.add(new THREE.LineCurve3(P3(1.8, 2.4), P3(1.8, 5.2)));
  caminho.add(new ArcoXY(0.25, 5.2, 1.55, 0, Math.PI));
  caminho.add(new THREE.LineCurve3(P3(X_SAIDA, 5.2), P3(X_SAIDA, SAIDA_Y)));
  const bica = new THREE.Mesh(new THREE.TubeGeometry(caminho, 400, R_BICA, 64, false), m.cromo);
  g.add(bica);

  // arejador: um pouco mais largo que o tubo, com friso escovado e colmeia embaixo
  const ar = [V2(0.38, AREJ_Y + 0.03), V2(0.44, AREJ_Y), V2(0.48, AREJ_Y + 0.04), V2(0.49, AREJ_Y + 0.1), V2(0.49, AREJ_Y + 0.42), V2(0.46, AREJ_Y + 0.5), V2(R_BICA - 0.01, SAIDA_Y + 0.04)];
  const arej = new THREE.Mesh(new THREE.LatheGeometry(ar, 72), m.cromo);
  arej.position.x = X_SAIDA; g.add(arej);
  const esc = new THREE.Mesh(new THREE.CylinderGeometry(0.495, 0.495, 0.14, 72, 1, true), m.fosco);
  esc.position.set(X_SAIDA, AREJ_Y + 0.26, 0); g.add(esc);
  const tela = new THREE.Mesh(new THREE.CircleGeometry(0.38, 48), m.colmeia);
  tela.rotation.x = Math.PI / 2; tela.position.set(X_SAIDA, AREJ_Y + 0.035, 0); g.add(tela);

  // alavanca em cima (monocomando): base redonda e a haste achatada que levanta para abrir
  const alavanca = new THREE.Group();
  alavanca.position.set(XC, 4.0, 0);
  const base = new THREE.Mesh(new THREE.LatheGeometry([V2(0, 0), V2(0.6, 0), V2(0.62, 0.04), V2(0.62, 0.3), V2(0.56, 0.4), V2(0, 0.42)], 64), m.cromo);
  alavanca.add(base);
  const forma = new THREE.Shape();
  forma.moveTo(0, -0.2); forma.lineTo(3.0, -0.12); forma.quadraticCurveTo(3.18, 0, 3.0, 0.12); forma.lineTo(0, 0.2); forma.lineTo(0, -0.2);
  const haste = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.07, bevelSegments: 6, curveSegments: 16 }), m.cromo);
  haste.geometry.translate(0, 0, -0.18);
  const braco = new THREE.Group(); braco.position.y = 0.3; braco.add(haste);
  alavanca.add(braco);
  g.add(alavanca);

  return { g, braco, materiais: [m.cromo, m.fosco, m.colmeia, m.escuro] };
}

export function iniciarTorneira3D({ canvas, abertura, fundoUrl, reduzirMovimento }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const toque = window.matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, toque ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true;

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  cena.environment = pmrem.fromScene(ambiente(null), 0.04).texture;
  cena.environmentIntensity = 1.25;
  new THREE.TextureLoader().load(fundoUrl, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    cena.environment = pmrem.fromScene(ambiente(t), 0.04).texture;
    pedir();
  });
  const chave = new THREE.DirectionalLight(0xfff3e0, 1.4); chave.position.set(6, 9, 8);
  const recorte = new THREE.DirectionalLight(0x9fc4ff, 1.6); recorte.position.set(-8, 3, -6);
  cena.add(chave, recorte);

  // a torneira some na borda de baixo da abertura (a água não)
  const corte = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const mat = {
    cromo: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06, clearcoat: 0.6, clearcoatRoughness: 0.05 }),
    fosco: new THREE.MeshPhysicalMaterial({ color: 0xdde2e6, metalness: 1, roughness: 0.24, roughnessMap: texEscovado() }),
    colmeia: new THREE.MeshStandardMaterial({ map: texColmeia(), roughness: 0.6, metalness: 0.4 }),
    escuro: new THREE.MeshStandardMaterial({ color: 0x15191d, roughness: 0.4, metalness: 0.6 }),
  };
  const { g: torneira, braco, materiais } = montarTorneira(mat);
  materiais.forEach((x) => { x.clippingPlanes = [corte]; });

  // água: jato + gotas, no mesmo grupo da torneira (acompanha a rolagem)
  const agua = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 480, true).translate(0, -0.5, 0), materialAgua());
  agua.position.x = X_SAIDA; agua.frustumCulled = false; agua.renderOrder = 2;
  torneira.add(agua);
  const N_GOTAS = toque ? 40 : 80;
  const gotas = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xd8ebff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }),
    N_GOTAS,
  );
  gotas.frustumCulled = false; gotas.renderOrder = 3;
  torneira.add(gotas);

  const pose = new THREE.Group(); pose.add(torneira); cena.add(pose);

  // ---------- estado ----------
  let k = 0.01;                 // unidades do mundo por pixel
  let vw = 1, vh = 1;
  let aberta = true, fluxo = 1;
  let topo = AREJ_Y, frente = AREJ_Y, velTopo = 0, velFrente = 0, fundoLocal = -40, claroLocal = -999;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let rodando = false, tempo = 0, ultimo = performance.now();
  const gotasEst = Array.from({ length: N_GOTAS }, () => ({ x: 0, y: -1e4, z: 0, vx: 0, vy: 0, vz: 0, r: 0 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pV = new THREE.Vector3();

  const pxX = (px) => (px - vw / 2) * k, pxY = (py) => (vh / 2 - py) * k;

  function medir() {
    vw = window.innerWidth; vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    pedir();
  }

  // enquadra a torneira dentro da caixa da abertura (que sobe com a rolagem)
  function enquadrar(r) {
    const retrato = vw / r.height < 0.9 || vw < 640;
    const alturaVisivel = retrato ? r.height * 0.44 : r.height * 0.6;     // do topo do arco até a borda de baixo
    const yArco = retrato ? r.height * 0.54 : r.height * 0.24;           // onde fica o alto do arco (px dentro da abertura)
    // escala: a torneira cabe na altura e na largura reservadas
    const larguraDisp = retrato ? vw * 0.8 : vw * 0.44;
    k = Math.max((CAIXA.topo - (AREJ_Y - 3)) / alturaVisivel, (CAIXA.dir - CAIXA.esq) / larguraDisp);
    const meia = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, 0, (k * vh) / (2 * meia));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    // posição: arejador à direita do texto (desktop) ou à esquerda, embaixo do texto (celular)
    const xArej = retrato ? vw * 0.2 : Math.min(vw * 0.6, vw - (CAIXA.dir - X_SAIDA) / k - vw * 0.05);
    pose.position.set(pxX(xArej) - X_SAIDA, pxY(r.top + yArco) - CAIXA.topo, 0);
    // corte da torneira na borda de baixo da abertura: plano que passa pela câmera
    // e pela linha da borda (assim o corte bate com a borda na tela, em qualquer profundidade)
    const yb = pxY(r.bottom), dz = camera.position.z;
    corte.normal.set(0, dz, yb).normalize();
    corte.constant = -dz * yb / Math.hypot(dz, yb);
    // fim da água: um pouco abaixo da tela; e onde começa a parte clara da página
    fundoLocal = pxY(vh + 60) - pose.position.y;
    claroLocal = pxY(r.bottom) - pose.position.y;
  }

  function novaGota(gt) {
    const ang = Math.random() * Math.PI * 2;
    gt.x = Math.cos(ang) * R_JATO * 0.8; gt.z = Math.sin(ang) * R_JATO * 0.8;
    gt.y = lerp(topo - 1, Math.max(frente, fundoLocal), Math.random());
    gt.vx = Math.cos(ang) * (0.3 + Math.random() * 0.9); gt.vz = Math.sin(ang) * (0.3 + Math.random() * 0.9);
    gt.vy = -8 - Math.random() * 5;
    gt.r = 0.02 + Math.random() ** 3 * 0.06;
  }

  function quadro(agora) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000 || 0.016); ultimo = agora;
    if (!reduzirMovimento) tempo += dt;
    const r = abertura.getBoundingClientRect();
    enquadrar(r);

    // abre ou fecha conforme a rolagem
    const passou = -r.top / r.height;
    if (aberta && passou > 0.32) aberta = false;
    else if (!aberta && passou < 0.2) aberta = true;
    fluxo += ((aberta ? 1 : 0) - fluxo) * (reduzirMovimento ? 1 : Math.min(1, dt * 8));

    mouse.sx += (mouse.x - mouse.sx) * 0.05; mouse.sy += (mouse.y - mouse.sy) * 0.05;
    pose.rotation.set(0.1 + mouse.sy * 0.04, -0.38 + mouse.sx * 0.18, 0);
    braco.rotation.z = lerp(0.02, 0.34, fluxo);

    // gravidade em unidades do mundo: o jato atravessa a tela em menos de um segundo
    const gr = vh * k * 3.2;
    if (reduzirMovimento) {
      topo = aberta ? AREJ_Y : fundoLocal; frente = fundoLocal;
    } else if (aberta) {
      if (topo < AREJ_Y - 0.01) { topo = AREJ_Y; frente = AREJ_Y; velFrente = vh * k * 0.6; } // reabriu: nova água
      velTopo = 0;
      if (frente > fundoLocal) { velFrente += gr * dt; frente = Math.max(fundoLocal, frente - velFrente * dt); }
      else frente = fundoLocal;
    } else {
      velTopo = Math.max(velTopo, vh * k * 0.6) + gr * dt;
      topo -= velTopo * dt;
      frente = fundoLocal;   // a ponta de baixo já saiu da tela
    }
    const u = agua.material.uniforms;
    u.uTempo.value = tempo; u.uTopo.value = topo; u.uFrente.value = Math.min(frente, topo - 0.01);
    u.uSolto.value = topo < AREJ_Y - 0.05 ? 1 : 0; u.uClaro.value = claroLocal;
    const aguaNaTela = topo > fundoLocal;
    agua.visible = aguaNaTela;

    gotasEst.forEach((gt, i) => {
      if (!reduzirMovimento) {
        gt.vy -= gr * 0.5 * dt; gt.x += gt.vx * dt; gt.z += gt.vz * dt; gt.y += gt.vy * dt;
        if ((gt.y < fundoLocal || gt.y > topo) && aberta && frente <= fundoLocal + 0.01) novaGota(gt);
      }
      const ativa = gt.y < topo - 1 && gt.y > frente && gt.y > fundoLocal;
      s.setScalar(ativa ? gt.r : 0); pV.set(X_SAIDA + gt.x, gt.y, gt.z);
      gotas.setMatrixAt(i, m4.compose(pV, q, s));
    });
    gotas.instanceMatrix.needsUpdate = true;

    const torneiraNaTela = r.bottom > 0;
    canvas.style.visibility = torneiraNaTela || aguaNaTela ? 'visible' : 'hidden';
    if (torneiraNaTela || aguaNaTela) renderer.render(cena, camera);
    const continuar = !reduzirMovimento && (torneiraNaTela || aguaNaTela);
    if (continuar) requestAnimationFrame(quadro); else rodando = false;
  }
  function pedir() { if (!rodando) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); } }

  window.addEventListener('pointermove', (ev) => {
    mouse.x = (ev.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (ev.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', medir);
  medir();

  return {
    foto() { renderer.render(cena, camera); return renderer.domElement.toDataURL('image/png'); },
  };
}
