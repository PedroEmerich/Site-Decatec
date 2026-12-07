// Decatec — abertura: misturador monocomando de bica cascata (corpo quadrado, bica chata,
// alavanca em cima), com a lâmina de água saindo pela boca. A torneira fica na abertura, mas a água
// é desenhada num canvas preso à tela: ela cai pela página inteira, passa por cima das outras partes
// e sai por baixo da tela. Ao rolar, a alavanca baixa, a água corta e o resto cai para fora.
import * as THREE from '../vendor/three.module.min.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- medidas (unidades ~ cm) ----------
const XC = 3.2;              // eixo do corpo
const CORPO_L = 1.7;         // largura do corpo (x)
const CORPO_P = 1.5;         // profundidade do corpo e da bica (z)
const CORPO_TOPO = 4.25;
const X_SAIDA = -0.55;       // boca da bica cascata (de onde sai a lâmina)
const AREJ_Y = 3.7;          // altura da boca
const LARG_LAMINA = 0.6;     // meia largura da lâmina na boca
// trajetória da lâmina: sai de lado, faz a curva e cai quase reta
const G_LAMINA = 30, VX_LAMINA = 3.4, TAU_LAMINA = 0.34;
const tDeY = (y) => Math.sqrt((2 * Math.max(0, AREJ_Y - y)) / G_LAMINA);
const xDaLamina = (y) => -VX_LAMINA * TAU_LAMINA * (1 - Math.exp(-tDeY(y) / TAU_LAMINA));
// caixa da torneira (para enquadrar): da curva da água até o fundo do corpo e o alto da alavanca
const CAIXA = { esq: X_SAIDA - VX_LAMINA * TAU_LAMINA - 0.3, dir: XC + CORPO_L / 2 + 0.2, topo: 5.6 };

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
  // faces chatas do cromo refletem o que está atrás da câmera e dos lados: rebatedores grandes e suaves
  const rebatedor = (w, h, x, y, z, ry, cima, baixo, forca) => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const gc = c.getContext('2d'); const gr = gc.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, cima); gr.addColorStop(1, baixo); gc.fillStyle = gr; gc.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }); mat.color.multiplyScalar(forca);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; cena.add(m);
  };
  rebatedor(60, 40, -10, 6, 34, Math.PI, '#ffffff', '#3a4654', 1.25);   // atrás da câmera, à esquerda
  rebatedor(50, 40, 34, 4, 8, -Math.PI / 2, '#dfe7f0', '#28313b', 0.9); // lado direito
  luz(2.5, 50, 0xffffff, 14, 2, 36, Math.PI, 0, 4);       // filete forte: risco vertical nas faces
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
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      uTempo: { value: 0 }, uTopo: { value: AREJ_Y }, uFrente: { value: AREJ_Y }, uSolto: { value: 0 },
      uClaro: { value: -999 },
      uLuz: { value: new THREE.Vector3(0.5, 0.8, 0.6).normalize() },
    },
    vertexShader: /* glsl */`
      ${RUIDO}
      uniform float uTempo, uTopo, uFrente, uSolto;
      varying vec3 vN, vPos;
      varying vec4 vLocal;     // x: posição na largura, y: caminho percorrido, z: onda, w: lado (frente/verso)
      varying float vY, vFolha;
      const float G = ${G_LAMINA.toFixed(1)}, VX = ${VX_LAMINA.toFixed(2)}, TAU = ${TAU_LAMINA.toFixed(2)}, Y0 = ${AREJ_Y.toFixed(2)};
      void main(){
        vec3 p = position;                 // cilindro de raio 1, y de 0 (na boca) a -1 (embaixo)
        float u = -p.y;
        float y = mix(uTopo, uFrente, pow(u, 2.6));   // mais vértices perto da boca, onde a lâmina curva
        float q = max(0., Y0 - y);         // quanto essa água já caiu
        float t = sqrt(2. * q / G);        // há quanto tempo saiu da boca
        // centro da lâmina e direção do movimento (sai de lado, a gravidade puxa para baixo)
        vec2 c = vec2(-VX * TAU * (1. - exp(-t / TAU)), Y0 - 0.5 * G * t * t);
        vec2 T = normalize(vec2(-VX * exp(-t / TAU), -G * t - 1e-4));
        vec2 N = vec2(-T.y, T.x);
        // lâmina larga e fina na boca; a tensão da água fecha a lâmina numa coluna mais abaixo
        float k1 = smoothstep(0.0, 0.9, t);
        float onda = snoise(vec3(p.z * 1.6, p.x * 0.6, q * 0.35 - uTempo * 6.));
        float rz = mix(${LARG_LAMINA.toFixed(2)}, 0.23, k1) * (1. + onda * 0.05 * k1);
        float rx = mix(0.028, 0.17, k1) * (1. + onda * (0.06 + 0.12 * smoothstep(6., 40., q)));
        // pontas arredondadas: a frente que desce e, com a torneira fechada, o fim da água
        float ponta = sqrt(smoothstep(0., 0.5, y - uFrente)) * mix(1., sqrt(smoothstep(0., 0.6, uTopo - y)), uSolto);
        rx *= ponta; rz *= mix(1., ponta, 0.6);
        // a coluna ondula de leve lá embaixo, a onda desce com a água
        vec2 bal = vec2(snoise(vec3(q * 0.06 - uTempo * 1.2, 1.7, 0.)), snoise(vec3(q * 0.06 - uTempo * 1.2, 5.3, 0.)));
        bal *= 0.12 * smoothstep(2., 14., q);
        // as bordas da lâmina ficam um pouco mais grossas (como na água de verdade)
        float borda = smoothstep(0.75, 1., abs(p.z)) * (1. - k1);
        float esp = rx * (1. + borda * 1.4);
        vec3 pos = vec3(c.x + N.x * p.x * esp + bal.x, c.y + N.y * p.x * esp, p.z * rz + bal.y);
        vec3 nrm = vec3(N * (p.x / max(esp, 1e-3)), p.z / max(rz, 1e-3));
        vLocal = vec4(p.z * rz, t * VX + q, onda, p.x);
        vFolha = 1. - k1;
        vY = c.y;
        vN = normalize(normalMatrix * normalize(nrm));
        vec4 mv = modelViewMatrix * vec4(pos, 1.);
        vPos = mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      ${RUIDO}
      uniform float uTempo, uClaro;
      uniform vec3 uLuz;
      varying vec3 vN, vPos;
      varying vec4 vLocal;
      varying float vY, vFolha;
      void main(){
        vec3 n = normalize(vN);
        vec3 v = normalize(-vPos);
        if (dot(n, v) < 0.) n = -n;
        float ndv = abs(dot(n, v));
        float lx = vLocal.x, s = vLocal.y;
        // riscos que correm com a água: finos e longos (ar preso), mais fortes lá embaixo
        float vel = 4.5 + s * 0.05;
        float riscos = snoise(vec3(lx * 7., vLocal.w * 1.3, s * 0.32 - uTempo * vel));
        float fino = snoise(vec3(lx * 19., vLocal.w * 2.1, s * 0.9 - uTempo * vel * 2.2));
        float brancura = smoothstep(0.1, 0.9, 0.45 + riscos * 0.45 + fino * 0.28);
        brancura *= mix(1., 0.35, vFolha);                     // na boca a lâmina é limpa, de vidro
        float aresta = smoothstep(0.82, 1.0, abs(lx) / max(${LARG_LAMINA.toFixed(2)} * (0.4 + 0.6 * vFolha), 0.2)) * vFolha;
        vec3 h = normalize(uLuz + v);
        float esp = pow(max(dot(n, h), 0.), 120.) * 2.6 + pow(max(dot(n, h), 0.), 14.) * 0.3;
        vec3 h2 = normalize(normalize(vec3(-0.8, 0.3, 0.5)) + v);
        float esp2 = pow(max(dot(n, h2), 0.), 60.) * 1.1;
        // reflexo do ambiente na lâmina: céu claro em cima, cozinha escura embaixo
        vec3 r = reflect(-v, n);
        vec3 ceu = mix(vec3(0.12, 0.16, 0.22), vec3(0.85, 0.9, 0.97), smoothstep(-0.2, 0.6, r.y));
        float fres = 0.04 + 0.96 * pow(1. - ndv, 5.);
        float borda = pow(1. - ndv, 3.);
        // sobre fundo escuro: água clara e brilhante
        vec3 corEsc = mix(vec3(0.42, 0.56, 0.68), vec3(1.0), brancura) * (0.55 + 0.45 * ndv)
          + ceu * fres * 1.2 + vec3(1.) * esp + vec3(0.75, 0.86, 1.) * esp2 + vec3(0.9, 0.96, 1.) * (borda + aresta) * 1.1;
        float aEsc = 0.12 + brancura * 0.6 + borda * 0.6 + fres * 0.4 + esp * 0.5 + aresta * 0.5;
        // sobre fundo claro (a página embaixo da abertura): a borda escurece, como água em cima de louça
        vec3 corCla = mix(vec3(0.5, 0.64, 0.76), vec3(0.94, 0.97, 1.0), brancura) * (0.75 + 0.25 * ndv)
          + vec3(1.) * esp - vec3(0.42, 0.34, 0.26) * borda;
        float aCla = 0.16 + brancura * 0.42 + borda * 0.75 + esp * 0.5;
        float claro = smoothstep(uClaro + 0.15, uClaro - 0.15, vY);
        gl_FragColor = vec4(mix(corEsc, corCla, claro), clamp(mix(aEsc, aCla, claro), 0., 0.95));
        #include <colorspace_fragment>
      }`,
  });
}

// ---------- torneira ----------
// caixa com cantos arredondados (retângulo arredondado na planta, chanfro em cima e embaixo)
function caixaArred(larg, alt, prof, raio, chanfro) {
  const f = new THREE.Shape();
  const x = larg / 2 - raio - chanfro, z = prof / 2 - raio - chanfro;
  f.moveTo(-x, -z - raio);
  f.lineTo(x, -z - raio); f.absarc(x, -z, raio, -Math.PI / 2, 0);
  f.lineTo(x + raio, z); f.absarc(x, z, raio, 0, Math.PI / 2);
  f.lineTo(-x, z + raio); f.absarc(-x, z, raio, Math.PI / 2, Math.PI);
  f.lineTo(-x - raio, -z); f.absarc(-x, -z, raio, Math.PI, Math.PI * 1.5);
  const geo = new THREE.ExtrudeGeometry(f, { depth: alt - chanfro * 2, bevelEnabled: true, bevelThickness: chanfro, bevelSize: chanfro, bevelSegments: 5, curveSegments: 10 });
  geo.rotateX(-Math.PI / 2);                  // extrusão vira altura (y)
  geo.translate(0, chanfro, 0);               // de 0 a alt
  geo.computeVertexNormals();
  return geo;
}

function montarTorneira(m) {
  const g = new THREE.Group();
  const frente = XC - CORPO_L / 2;            // face do corpo de onde sai a bica

  // corpo: bloco reto, alto, cantos levemente arredondados (desce até sair da abertura)
  const corpo = new THREE.Mesh(caixaArred(CORPO_L, CORPO_TOPO + 40, CORPO_P, 0.16, 0.06), m.cromo);
  corpo.position.set(XC, -40, 0); g.add(corpo);

  // bica cascata: chapa chata que sai do corpo, um pouco mais fina na ponta
  const perfil = new THREE.Shape();
  perfil.moveTo(frente + 0.1, 3.38);
  perfil.lineTo(X_SAIDA + 0.6, 3.62);
  perfil.quadraticCurveTo(X_SAIDA + 0.05, 3.66, X_SAIDA, 3.74);   // lábio que solta a água
  perfil.lineTo(X_SAIDA - 0.02, 3.9);
  perfil.quadraticCurveTo(X_SAIDA, 3.98, X_SAIDA + 0.12, 3.99);
  perfil.lineTo(frente + 0.1, 4.08);
  perfil.lineTo(frente + 0.1, 3.38);
  const geoBica = new THREE.ExtrudeGeometry(perfil, { depth: CORPO_P - 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 5, curveSegments: 16 });
  geoBica.translate(0, 0, -(CORPO_P - 0.12) / 2);
  g.add(new THREE.Mesh(geoBica, m.cromo));
  // fenda escura embaixo da ponta, de onde sai a lâmina
  const fenda = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, CORPO_P - 0.3), m.escuro);
  fenda.position.set(X_SAIDA + 0.34, 3.63, 0); fenda.rotation.z = -0.07; g.add(fenda);

  // alavanca em cima: base quadrada e a placa que levanta para abrir
  const alavanca = new THREE.Group();
  alavanca.position.set(XC + 0.15, CORPO_TOPO, 0);
  const base = new THREE.Mesh(caixaArred(1.05, 0.36, 1.05, 0.1, 0.04), m.cromo);
  alavanca.add(base);
  const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.28, 32), m.cromo);
  pescoco.position.y = 0.48; alavanca.add(pescoco);
  const braco = new THREE.Group(); braco.position.set(0.25, 0.62, 0);
  const placa = new THREE.Mesh(caixaArred(1.25, 0.42, 0.95, 0.08, 0.05), m.cromo);
  placa.geometry.translate(-0.55, -0.21, 0);
  braco.add(placa);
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

  let rodando = false, tempo = 0, ultimo = performance.now();
  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  cena.environment = pmrem.fromScene(ambiente(null), 0.04).texture;
  cena.environmentIntensity = 1.25;
  // só mostra a torneira quando o reflexo da cozinha já está pronto e o primeiro quadro foi desenhado
  let ambientePronto = false, avisar;
  const pronto = new Promise((r) => { avisar = r; });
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
    new THREE.MeshBasicMaterial({ color: 0xd8ebff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }),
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
    gt.y = lerp(topo - 2, Math.max(frente, fundoLocal), Math.random() ** 1.5);
    gt.x = xDaLamina(gt.y) + Math.cos(ang) * 0.18; gt.z = Math.sin(ang) * 0.22;
    gt.vx = Math.cos(ang) * (0.3 + Math.random() * 0.9); gt.vz = Math.sin(ang) * (0.3 + Math.random() * 0.9);
    gt.vy = -8 - Math.random() * 5;
    gt.r = 0.012 + Math.random() ** 4 * 0.035;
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
    pose.rotation.set(0.12 + mouse.sy * 0.04, 0.62 + mouse.sx * 0.14, 0);   // bica virada para a frente: a lâmina aparece larga
    braco.rotation.z = lerp(0.0, -0.32, fluxo);   // a frente da placa sobe para abrir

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
      // água que já ficou acima da tela não volta a aparecer: só cai o que se vê
      topo = Math.min(topo, pxY(-vh * 0.15) - pose.position.y);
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
      const ativa = gt.y < topo - 2 && gt.y > frente && gt.y > fundoLocal;
      s.setScalar(ativa ? gt.r : 0); pV.set(X_SAIDA + gt.x, gt.y, gt.z);
      gotas.setMatrixAt(i, m4.compose(pV, q, s));
    });
    gotas.instanceMatrix.needsUpdate = true;

    const torneiraNaTela = r.bottom > 0;
    canvas.style.visibility = torneiraNaTela || aguaNaTela ? 'visible' : 'hidden';
    if (torneiraNaTela || aguaNaTela) renderer.render(cena, camera);
    if (ambientePronto && avisar) { avisar(); avisar = null; }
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
  // a foto da cozinha vira o reflexo do cromo (carrega por último: tudo acima já existe)
  new THREE.TextureLoader().load(fundoUrl, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    cena.environment = pmrem.fromScene(ambiente(t), 0.04).texture;
    ambientePronto = true; pedir();
  }, undefined, () => { ambientePronto = true; pedir(); });

  return {
    pronto,
    foto() { renderer.render(cena, camera); return renderer.domElement.toDataURL('image/png'); },
  };
}
