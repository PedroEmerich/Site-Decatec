// Decatec — detalhes de movimento: entrada ao rolar, números que contam, cursor e cards.
// Com "menos movimento" ligado, nada disso roda e tudo aparece pronto.
(() => {
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouseFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduzir) return;

  // ---- blocos entram suaves quando chegam na tela ----
  const revela = document.querySelectorAll('[data-revela]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('visivel'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    revela.forEach((el) => io.observe(el));
    // foco de teclado num bloco ainda escondido: mostra na hora
    document.addEventListener('focusin', (e) => { const b = e.target.closest('[data-revela]'); if (b) b.classList.add('visivel'); });
  } else revela.forEach((el) => el.classList.add('visivel'));

  // ---- números contam até o valor (o valor final já está no HTML) ----
  const fmt = new Intl.NumberFormat('pt-BR');
  const contar = (el) => {
    const fim = +el.dataset.conta, t0 = performance.now(), dur = 1400;
    const passo = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 4);
      el.textContent = fmt.format(Math.round(fim * e));
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  };
  if ('IntersectionObserver' in window) {
    const ioN = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { contar(en.target); ioN.unobserve(en.target); }
    }), { threshold: 0.6 });
    document.querySelectorAll('[data-conta]').forEach((el) => ioN.observe(el));
  }

  // ---- trilho de "Como funciona" enche conforme a pessoa rola ----
  const passos = document.querySelector('.passos');
  if (passos) {
    const atualizar = () => {
      const r = passos.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.8 - r.top) / (r.height * 0.9)));
      passos.style.setProperty('--enche', p.toFixed(3));
    };
    window.addEventListener('scroll', () => requestAnimationFrame(atualizar), { passive: true });
    atualizar();
  }

  if (!mouseFino) return;

  // ---- anel que segue o cursor (o cursor normal continua visível) ----
  const anel = document.createElement('div');
  anel.className = 'cursor';
  anel.setAttribute('aria-hidden', 'true');
  anel.innerHTML = '<span></span>';
  document.body.appendChild(anel);
  const txt = anel.firstChild;
  let x = -100, y = -100, ax = -100, ay = -100, ativo = false;

  document.addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    const alvo = e.target.closest('a, button, input, .estudio__palco');
    const palco = alvo && alvo.classList.contains('estudio__palco');
    anel.classList.toggle('cursor--link', !!alvo && !palco);
    anel.classList.toggle('cursor--palco', !!palco);
    txt.textContent = palco ? 'Arraste para girar' : '';
    if (!ativo) { ativo = true; anel.classList.add('cursor--on'); requestAnimationFrame(mover); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => anel.classList.remove('cursor--on'));
  document.addEventListener('pointerdown', () => anel.classList.add('cursor--aperta'));
  document.addEventListener('pointerup', () => anel.classList.remove('cursor--aperta'));

  function mover() {
    ax += (x - ax) * 0.22; ay += (y - ay) * 0.22;
    anel.style.transform = `translate3d(${ax}px, ${ay}px, 0)`;
    if (Math.abs(x - ax) + Math.abs(y - ay) > 0.3) requestAnimationFrame(mover); else ativo = false;
  }

  // ---- card inclina para o mouse e a luz segue o cursor ----
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--ry', ((px - 0.5) * 8).toFixed(2) + 'deg');
      card.style.setProperty('--rx', ((0.5 - py) * 8).toFixed(2) + 'deg');
      card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg');
    });
  });
})();
