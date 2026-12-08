// Decatec — caminho até a loja em 4 trechos de drone.
// Cada trecho é um botão com data-video (e data-capa, opcional). Tocar num trecho mostra o vídeo dele;
// "Ver o caminho inteiro" toca os 4 em sequência. Sem vídeos, fica o aviso de "em breve".
// A área administrativa pode trocar os vídeos: window.decatecCaminho.definir([{ titulo, sub, video, capa }]).
(() => {
  const raiz = document.getElementById('caminho');
  if (!raiz) return;
  const video = raiz.querySelector('.caminho__video');
  const legenda = raiz.querySelector('.caminho__legenda');
  const tudo = raiz.querySelector('.caminho__tudo');
  const botoes = [...raiz.querySelectorAll('.trecho')];
  let atual = -1, emSequencia = false;

  const temVideo = (b) => !!b.dataset.video;
  const titulo = (b) => b.querySelector('b').textContent;

  function preparar() {
    const algum = botoes.some(temVideo);
    raiz.classList.toggle('caminho--videos', algum);
    video.hidden = !algum;
    tudo.hidden = !algum;
    const primeiro = botoes.find(temVideo);
    if (primeiro && atual < 0) { video.poster = primeiro.dataset.capa || ''; }
  }

  function marcar(i) {
    botoes.forEach((b, k) => {
      if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }

  function tocar(i) {
    const b = botoes[i];
    if (!b) return;
    atual = i;
    marcar(i);
    const rot = `Trecho ${i + 1} de ${botoes.length} · ${titulo(b)}`;
    if (!temVideo(b)) {
      legenda.textContent = rot + ': vídeo em breve';
      if (emSequencia) setTimeout(() => proximo(), 1200);
      return;
    }
    legenda.textContent = rot;
    if (video.getAttribute('src') !== b.dataset.video) {
      video.src = b.dataset.video;
      video.poster = b.dataset.capa || '';
    } else video.currentTime = 0;
    video.play().catch(() => {});
  }

  function proximo() {
    if (atual < botoes.length - 1) tocar(atual + 1);
    else { emSequencia = false; tudo.textContent = 'Ver de novo'; }
  }

  botoes.forEach((b, i) => b.addEventListener('click', () => { emSequencia = false; tocar(i); }));
  tudo.addEventListener('click', () => {
    emSequencia = true; tudo.textContent = 'Ver o caminho inteiro';
    botoes.forEach((b) => { b.classList.remove('trecho--visto'); b.style.removeProperty('--feito'); });
    tocar(0);
  });
  // clicar no vídeo pausa ou continua
  video.addEventListener('click', () => { if (video.paused) video.play().catch(() => {}); else video.pause(); });
  video.addEventListener('timeupdate', () => {
    const b = botoes[atual];
    if (b && video.duration) b.style.setProperty('--feito', (video.currentTime / video.duration).toFixed(3));
  });
  video.addEventListener('ended', () => {
    const b = botoes[atual];
    if (b) { b.classList.add('trecho--visto'); b.style.setProperty('--feito', 1); }
    if (emSequencia) proximo();
  });
  // fora da tela, pausa
  new IntersectionObserver((es) => { if (!es[es.length - 1].isIntersecting && !video.paused) video.pause(); }).observe(raiz);

  window.decatecCaminho = {
    definir(lista) {
      (lista || []).forEach((t, i) => {
        const b = botoes[i]; if (!b || !t) return;
        if (t.titulo) b.querySelector('b').textContent = t.titulo;
        if (t.sub) b.querySelector('small').textContent = t.sub;
        b.dataset.video = t.video || '';
        b.dataset.capa = t.capa || '';
      });
      preparar();
    },
  };
  preparar();
  // vídeos enviados pela área administrativa, se houver
  import('./dados.js').then((m) => m.caminhoPublico()).then((l) => { if (l) window.decatecCaminho.definir(l); }).catch(() => {});
})();
