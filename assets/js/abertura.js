// Decatec — abertura: vídeo da torneira cascata.
// A torneira fica parada (é um quadro fixo); só a água mexe. Ao carregar, a água começa
// a cair e fica caindo sem parar (laço sem emenda). Tocar na torneira fecha (o mesmo
// trecho ao contrário) e tocar de novo abre.
//
// Camadas, uma em cima da outra: a foto parada (fechada), um laço em imagem animada
// (reserva) e os três vídeos. Uma camada só aparece por cima depois que o primeiro quadro
// dela já está na tela; a de baixo só some depois. Assim a imagem nunca pisca nem escurece.
//
// iPhone: no Modo de Pouca Energia (e com "reprodução automática" desligada) o Safari não
// deixa vídeo tocar sozinho, nem mudo. Nesse caso a água cai pelo laço em imagem animada,
// que o Safari sempre anima, e o primeiro toque na página libera os vídeos.
(() => {
  const botao = document.querySelector('.torneira');
  if (!botao) return;
  const v = {};
  botao.querySelectorAll('video.torneira__v').forEach((x) => { v[x.dataset.nome] = x; });
  const videos = Object.values(v);
  const foto = botao.querySelector('.torneira__foto');
  const laco = botao.querySelector('.torneira__laco');
  const camadas = [foto, laco, ...videos];
  const dica = botao.querySelector('.torneira__dica');
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sufixo = window.innerWidth < 700 ? '-m' : '';   // celular: vídeo menor

  let estado = 'fechada';   // fechada | abrindo | ligada | fechando
  let visivel = true;
  let ativo = foto;
  let limpar = 0;
  const querTocar = new Set();   // vídeos que a animação quer tocando agora

  function rotulo() {
    const aberta = estado === 'abrindo' || estado === 'ligada';
    botao.setAttribute('aria-label', aberta ? 'Fechar a torneira' : 'Abrir a torneira');
    dica.textContent = aberta ? 'Toque para fechar' : 'Toque para abrir';
  }
  let avisou = false;
  const avisar = () => { if (!avisou) { avisou = true; document.dispatchEvent(new Event('decatec:torneira-ligada')); } };

  // sem animação: só troca entre as duas fotos paradas
  if (reduzir) {
    estado = 'ligada'; foto.src = 'assets/video/torneira-ligada.webp'; rotulo(); avisar();
    botao.addEventListener('click', () => {
      estado = estado === 'ligada' ? 'fechada' : 'ligada';
      foto.src = `assets/video/torneira-${estado}.webp`;
      rotulo();
    });
    return;
  }

  videos.forEach((x) => { x.muted = true; x.src = `assets/video/${x.dataset.nome}${sufixo}.mp4`; });

  // põe a camada por cima (2) e a anterior logo abaixo (1);
  // "suave" = entra esmaecendo, quando o quadro não é igual ao de baixo
  function mostrar(alvo, suave) {
    if (alvo === ativo) return;
    const antes = ativo;
    camadas.forEach((x) => { x.style.zIndex = x === alvo ? '2' : x === antes ? '1' : '0'; });
    alvo.classList.toggle('torneira__v--suave', !!suave);
    alvo.classList.add('torneira__v--ativo');
    ativo = alvo;
    clearTimeout(limpar);
    limpar = setTimeout(() => {
      camadas.forEach((x) => {
        if (x === ativo) return;
        x.classList.remove('torneira__v--ativo', 'torneira__v--suave');
        if (x.pause) { querTocar.delete(x); x.pause(); }
      });
    }, suave ? 360 : 120);
  }

  // chama "pronto" quando um quadro novo do vídeo já foi pintado na tela
  function quandoPintar(alvo, pronto) {
    if (alvo.requestVideoFrameCallback) { alvo.requestVideoFrameCallback(() => pronto()); return; }
    const de = alvo.currentTime;
    const ver = () => { if (alvo.currentTime !== de) { alvo.removeEventListener('timeupdate', ver); requestAnimationFrame(pronto); } };
    alvo.addEventListener('timeupdate', ver);
  }

  // toca o vídeo e só o mostra quando o primeiro quadro aparece (antes disso ele seria preto/vazio)
  function tocar(alvo, de, suave) {
    querTocar.add(alvo);
    try { alvo.currentTime = de || 0; } catch (_) {}
    let p;
    try { p = alvo.play(); } catch (e) { p = Promise.reject(e); }
    quandoPintar(alvo, () => { if (querTocar.has(alvo)) mostrar(alvo, suave); });
    return Promise.resolve(p).catch((e) => { querTocar.delete(alvo); throw e; });
  }

  // No iPhone, um vídeo só pode tocar sozinho depois de tocar uma vez por um toque da pessoa.
  // No primeiro toque em qualquer lugar da página, dá play e pausa nos vídeos parados
  // (invisíveis por baixo): daí em diante as trocas funcionam sem travar.
  let liberado = false;
  function liberar() {
    if (liberado) return;
    liberado = true;
    ['touchend', 'click', 'keydown'].forEach((t) => document.removeEventListener(t, liberar, true));
    videos.forEach((x) => {
      x.preload = 'auto';
      if (!x.paused || querTocar.has(x)) return;
      let p;
      try { p = x.play(); } catch (_) { return; }
      if (p && p.then) p.then(() => { if (!querTocar.has(x)) x.pause(); }).catch(() => {});
    });
  }
  ['touchend', 'click', 'keydown'].forEach((t) => document.addEventListener(t, liberar, true));

  function abrir() {
    // se estava fechando, abre do ponto em que parou (mesmo quadro, sem salto)
    const de = estado === 'fechando' ? Math.max(0, v.fechar.duration - v.fechar.currentTime) : 0;
    estado = 'abrindo'; rotulo();
    v.fechar.preload = 'auto';
    // o laço começa no último quadro de abrir (e não depois que ele acaba): assim a água não para
    if (v.abrir.requestVideoFrameCallback) {
      const vigia = (_, info) => {
        if (estado !== 'abrindo') return;
        if (info.mediaTime >= v.abrir.duration - 1.6 / 24) ligar();
        else v.abrir.requestVideoFrameCallback(vigia);
      };
      v.abrir.requestVideoFrameCallback(vigia);
    }
    return tocar(v.abrir, de);
  }
  function ligar() {
    if (estado !== 'abrindo') return;
    estado = 'ligada';
    avisar();
    // o primeiro quadro do laço é a continuação do último quadro de abrir
    if (visivel) tocar(v.ligada, 0).catch(() => {});
    else { querTocar.delete(v.ligada); try { v.ligada.currentTime = 0; } catch (_) {} }
  }
  function fechar() {
    // abrindo: volta do ponto em que estava. Ligada: a água muda de leve, então esmaece.
    const meio = estado === 'abrindo' && ativo === v.abrir;
    const de = meio ? Math.max(0, v.abrir.duration - v.abrir.currentTime) : 0;
    estado = 'fechando'; rotulo();
    tocar(v.fechar, de, !meio).catch(() => {});
  }

  v.abrir.addEventListener('ended', ligar);
  v.fechar.addEventListener('ended', () => { if (estado === 'fechando') estado = 'fechada'; rotulo(); });

  botao.addEventListener('click', () => {
    liberar();
    if (estado === 'ligada' || estado === 'abrindo') fechar(); else abrir().catch(() => {});
    rotulo();
    try { window.va && window.va('event', { name: 'Torneira', data: { acao: estado } }); } catch (_) {}
  });

  // fora da tela, o laço para (poupa bateria); ao voltar, continua de onde estava
  new IntersectionObserver((es) => {
    visivel = es[es.length - 1].isIntersecting;
    if (estado !== 'ligada' || ativo === laco) return;
    if (visivel) tocar(v.ligada, v.ligada.currentTime).catch(() => {});
    else { querTocar.delete(v.ligada); v.ligada.pause(); }
  }).observe(botao);

  // o Safari não deixou tocar sozinho: a água cai pela imagem animada e a torneira já fica ligada
  function reserva() {
    if (estado !== 'abrindo') return;
    estado = 'ligada'; rotulo(); avisar();
    laco.src = `assets/video/torneira-laco${sufixo}.webp`;
    const pronto = () => { if (estado === 'ligada' && ativo === foto) mostrar(laco, true); };
    if (laco.decode) laco.decode().then(pronto, pronto); else laco.onload = pronto;
  }

  rotulo();
  // liga sozinha assim que o vídeo de abrir tem dados (não espera "canplaythrough":
  // o Safari do iPhone às vezes só baixa o vídeo depois do play e esse evento não vem)
  let comecou = false;
  const comecar = () => {
    if (comecou) return;
    comecou = true;
    abrir().then(() => {
      // já baixa e prepara o laço por baixo, para a troca ser imediata
      if (v.ligada.paused && !querTocar.has(v.ligada)) {
        v.ligada.play().then(() => { if (!querTocar.has(v.ligada)) v.ligada.pause(); }).catch(() => {});
      }
    }).catch(reserva);
  };
  if (v.abrir.readyState >= 2) comecar();
  else {
    v.abrir.addEventListener('loadeddata', comecar, { once: true });
    // se nem os dados vierem (Safari segurando o download), tenta o play mesmo assim
    setTimeout(comecar, 1500);
  }
})();
