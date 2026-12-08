// Decatec — abertura: vídeo da torneira cascata.
// A torneira fica parada (é um quadro fixo); só a água mexe. Ao carregar, a água começa
// a cair e fica caindo sem parar (laço sem emenda). Tocar na torneira fecha (o mesmo
// trecho ao contrário) e tocar de novo abre.
// Os três vídeos ficam um em cima do outro. O da vez entra por cima, já opaco; o de baixo
// só some depois. Assim a imagem nunca escurece nem pisca na troca.
(() => {
  const botao = document.querySelector('.torneira');
  if (!botao) return;
  const v = {};
  botao.querySelectorAll('.torneira__v').forEach((x) => { v[x.dataset.nome] = x; });
  const todos = Object.values(v);
  const dica = botao.querySelector('.torneira__dica');
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sufixo = window.innerWidth < 700 ? '-m' : '';   // celular: vídeo menor
  todos.forEach((x) => { x.src = `assets/video/${x.dataset.nome}${sufixo}.mp4`; });

  let estado = 'fechada';   // fechada | abrindo | ligada | fechando
  let visivel = true;
  let ativo = v.abrir;
  let limpar = 0;

  // põe o vídeo por cima (camada 2) e o anterior logo abaixo (camada 1);
  // "suave" = entra esmaecendo, quando o quadro não é igual ao de baixo
  function mostrar(alvo, suave) {
    if (alvo === ativo) return;
    const antes = ativo;
    todos.forEach((x) => { x.style.zIndex = x === alvo ? '2' : x === antes ? '1' : '0'; });
    alvo.classList.toggle('torneira__v--suave', !!suave);
    alvo.classList.add('torneira__v--ativo');
    ativo = alvo;
    clearTimeout(limpar);
    limpar = setTimeout(() => {
      todos.forEach((x) => { if (x !== ativo) { x.classList.remove('torneira__v--ativo', 'torneira__v--suave'); x.pause(); } });
    }, suave ? 360 : 120);
  }
  function tocar(alvo, de, suave) {
    try { alvo.currentTime = de || 0; } catch (_) {}
    const p = alvo.play();
    const trocar = () => mostrar(alvo, suave);
    if (p && p.then) p.then(trocar).catch(() => {}); else trocar();
  }
  function rotulo() {
    const aberta = estado === 'abrindo' || estado === 'ligada';
    botao.setAttribute('aria-label', aberta ? 'Fechar a torneira' : 'Abrir a torneira');
    dica.textContent = aberta ? 'Toque para fechar' : 'Toque para abrir';
  }

  function abrir() {
    // se estava fechando, abre do ponto em que parou (mesmo quadro, sem salto)
    const de = estado === 'fechando' ? Math.max(0, v.fechar.duration - v.fechar.currentTime) : 0;
    estado = 'abrindo'; rotulo();
    tocar(v.abrir, de);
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
  }
  let avisou = false;
  const avisar = () => { if (!avisou) { avisou = true; document.dispatchEvent(new Event('decatec:torneira-ligada')); } };
  function ligar() {
    if (estado !== 'abrindo') return;
    estado = 'ligada';
    avisar();
    // o primeiro quadro do laço é a continuação do último quadro de abrir
    if (visivel) tocar(v.ligada, 0); else { v.ligada.currentTime = 0; mostrar(v.ligada); }
  }
  function fechar() {
    // abrindo: volta do ponto em que estava. Ligada: a água muda de leve, então esmaece.
    const meio = estado === 'abrindo';
    const de = meio ? Math.max(0, v.abrir.duration - v.abrir.currentTime) : 0;
    estado = 'fechando'; rotulo();
    tocar(v.fechar, de, !meio);
  }

  v.abrir.addEventListener('ended', ligar);
  v.fechar.addEventListener('ended', () => { if (estado === 'fechando') estado = 'fechada'; rotulo(); });

  botao.addEventListener('click', () => {
    if (reduzir) {
      // sem animação: troca entre as imagens paradas
      estado = estado === 'ligada' ? 'fechada' : 'ligada';
      mostrar(estado === 'ligada' ? v.ligada : v.abrir);
    } else if (estado === 'ligada' || estado === 'abrindo') fechar(); else abrir();
    rotulo();
    try { window.va && window.va('event', { name: 'Torneira', data: { acao: estado } }); } catch (_) {}
  });

  // fora da tela, o laço para (poupa bateria); ao voltar, continua de onde estava
  new IntersectionObserver((es) => {
    visivel = es[es.length - 1].isIntersecting;
    if (estado !== 'ligada') return;
    if (visivel) v.ligada.play().catch(() => {}); else v.ligada.pause();
  }).observe(botao);

  if (reduzir) {
    estado = 'ligada'; mostrar(v.ligada); rotulo(); avisar();
    return;
  }
  rotulo();
  // liga sozinha assim que o vídeo de abrir e o laço podem tocar sem parar
  let prontos = 0;
  const pronto = () => { if (++prontos === 2) abrir(); };
  [v.abrir, v.ligada].forEach((x) => {
    if (x.readyState >= 4) pronto(); else x.addEventListener('canplaythrough', pronto, { once: true });
  });
})();
