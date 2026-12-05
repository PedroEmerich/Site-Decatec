/* DECATEC — interações */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  $('#year').textContent = new Date().getFullYear();
  requestAnimationFrame(() => setTimeout(() => document.body.classList.add('is-ready'), 200));

  /* Entrada no scroll, em cascata */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
  $$('[data-anim]').forEach(el => {
    const group = [...el.parentElement.children].filter(c => c.hasAttribute('data-anim'));
    el.style.setProperty('--d', `${Math.min(group.indexOf(el), 6) * 0.09}s`);
    io.observe(el);
  });

  /* Contadores */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, end = +el.dataset.count, suf = el.dataset.suffix || '';
    const start = end > 1000 ? end - 40 : 0, t0 = performance.now(), dur = 1800;
    const step = now => {
      const p = clamp((now - t0) / dur, 0, 1), k = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(start + (end - start) * k) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    reduce ? (el.textContent = end + suf) : requestAnimationFrame(step);
    cio.unobserve(el);
  }), { threshold: 0.5 });
  $$('[data-count]').forEach(el => cio.observe(el));

  /* Cabeçalho, menu ativo, parallax e linha do tempo */
  const header = $('#header');
  const links = $$('.menu a');
  const targets = links.map(a => $(a.getAttribute('href')));
  const para = $$('[data-parallax]');
  const tl = $('.vline');
  let ticking = false;

  const onScroll = () => {
    const y = scrollY, vh = innerHeight;
    header.classList.toggle('is-scrolled', y > 30);

    let cur = 0;
    targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < vh * 0.4) cur = i; });
    links.forEach((a, i) => a.classList.toggle('is-active', i === cur));

    if (!reduce) {
      para.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        const c = r.top + r.height / 2 - vh / 2;
        el.style.translate = `0 ${c * +el.dataset.parallax}px`;
      });
    }
    if (tl) {
      const r = tl.getBoundingClientRect();
      tl.style.setProperty('--tl', clamp((vh * 0.8 - r.top) / (vh * 0.5), 0, 1));
    }
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Mouse: leve inclinação na imagem do hero */
  const media = $('.hero__media'), frame = $('.frame');
  if (media && !reduce && matchMedia('(hover: hover)').matches) {
    media.addEventListener('pointermove', e => {
      const r = media.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      frame.style.transform = `perspective(1200px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
    });
    media.addEventListener('pointerleave', () => { frame.style.transform = ''; });
    frame.style.transition = 'transform .6s cubic-bezier(.22,1,.36,1)';
  }

  /* Slides do hero */
  const slides = $$('.slide'), dots = $$('.dots button'), label = $('.slides__label');
  const names = ['Centros verticais', 'Centros horizontais', 'Integração eletro-hidráulica'];
  let si = 0, timer;
  const DUR = 5000;
  document.documentElement.style.setProperty('--slide', DUR + 'ms');
  const go = i => {
    si = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('is-on', k === si));
    dots.forEach((d, k) => { d.classList.remove('is-on'); if (k === si) { void d.offsetWidth; d.classList.add('is-on'); } });
    label.textContent = names[si];
    clearTimeout(timer);
    if (!reduce) timer = setTimeout(() => go(si + 1), DUR);
  };
  dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
  go(0);

  /* Menu mobile */
  const burger = $('.burger');
  const setMenu = open => {
    document.documentElement.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
  };
  burger.addEventListener('click', () => setMenu(!document.documentElement.classList.contains('menu-open')));
  links.forEach(a => a.addEventListener('click', () => setMenu(false)));
})();
