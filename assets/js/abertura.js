// Decatec — abertura: vídeo da torneira cascata.
// Ao carregar, a torneira abre sozinha e fica ligada (vídeo em laço). Tocar nela fecha
// (o mesmo trecho ao contrário) e tocar de novo abre. Os três vídeos ficam um em cima do
// outro e só um aparece; o último quadro de um é o primeiro do outro, então não há salto.
(() => {
  const botao = document.querySelector('.torneira');
  if (!botao) return;
  const v = {};
  botao.querySelectorAll('.torneira__v').forEach((x) => { v[x.dataset.nome] = x; });
  const dica = botao.querySelector('.torneira__dica');
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sufixo = window.innerWidth < 700 ? '-m' : '';   // celular: vídeo menor
  Object.values(v).forEach((x) => { x.src = `assets/video/${x.dataset.nome}${sufixo}.mp4`; });

  let estado = 'fechada';   // fechada | abrindo | ligada | fechando
  let visivel = true;

  const mostrar = (alvo) => Object.values(v).forEach((x) => x.classList.toggle('torneira__v--ativo', x === alvo));
  // só troca de vídeo quando o novo já está tocando (evita piscar)
  function tocar(alvo, de) {
    alvo.currentTime = de || 0;
    const p = alvo.play();
    const trocar = () => { mostrar(alvo); Object.values(v).forEach((x) => { if (x !== alvo) x.pause(); }); };
    if (p && p.then) p.then(trocar).catch(() => {}); else trocar();
  }
  function rotulo() {
    const aberta = estado === 'abrindo' || estado === 'ligada';
    botao.setAttribute('aria-label', aberta ? 'Fechar a torneira' : 'Abrir a torneira');
    dica.textContent = aberta ? 'Toque para fechar' : 'Toque para abrir';
  }

  function abrir() {
    if (reduzir) { estado = 'ligada'; mostrar(v.ligada); rotulo(); return; }
    // se estava fechando, abre do ponto em que parou
    const de = estado === 'fechando' ? Math.max(0, v.fechar.duration - v.fechar.currentTime) : 0;
    estado = 'abrindo'; rotulo();
    tocar(v.abrir, de);
    v.fechar.preload = 'auto';
  }
  function fechar() {
    if (reduzir) { estado = 'fechada'; mostrar(v.abrir); rotulo(); return; }
    const de = estado === 'abrindo' ? Math.max(0, v.abrir.duration - v.abrir.currentTime) : 0;
    estado = 'fechando'; rotulo();
    tocar(v.fechar, de);
  }

  v.abrir.addEventListener('ended', () => {
    if (estado !== 'abrindo') return;
    estado = 'ligada';
    if (visivel) tocar(v.ligada, 0); else { mostrar(v.ligada); v.ligada.currentTime = 0; }
  });
  v.fechar.addEventListener('ended', () => { if (estado === 'fechando') estado = 'fechada'; });

  botao.addEventListener('click', () => {
    if (estado === 'ligada' || estado === 'abrindo') fechar(); else abrir();
    try { window.va && window.va('event', { name: 'Torneira', data: { acao: estado } }); } catch (_) {}
  });

  // fora da tela, o laço para (poupa bateria); ao voltar, continua
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    if (estado !== 'ligada') return;
    if (visivel) v.ligada.play().catch(() => {}); else v.ligada.pause();
  }).observe(botao);

  rotulo();
  if (reduzir) {
    // sem animação: mostra a torneira ligada, parada; tocar troca entre aberta e fechada
    estado = 'ligada'; mostrar(v.ligada); rotulo();
    return;
  }
  // abre sozinha quando o vídeo de abrir e o laço já carregaram
  let prontos = 0;
  const pronto = () => { if (++prontos === 2) abrir(); };
  [v.abrir, v.ligada].forEach((x) => {
    if (x.readyState >= 4) pronto(); else x.addEventListener('canplaythrough', pronto, { once: true });
  });
})();
