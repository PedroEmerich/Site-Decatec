/* DECATEC — interações */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  document.body.classList.add('is-loading');
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Loader ---------- */
  const finishLoad = () => {
    $('.loader').classList.add('is-done');
    document.body.classList.remove('is-loading');
    setTimeout(() => document.body.classList.add('is-ready'), 150);
  };
  window.addEventListener('load', () => setTimeout(finishLoad, reduce ? 0 : 1100));
  setTimeout(finishLoad, 3500); // segurança

  /* ---------- Mouse global ---------- */
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0 };
  addEventListener('pointermove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.nx = e.clientX / innerWidth - 0.5;
    mouse.ny = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  /* ---------- Cursor ---------- */
  const cursor = $('.cursor');
  if (fine && !reduce) {
    document.documentElement.classList.add('has-cursor');
    const dot = $('.cursor__dot'), ring = $('.cursor__ring'), label = $('.cursor__label');
    let rx = mouse.x, ry = mouse.y;
    const loop = () => {
      rx = lerp(rx, mouse.x, 0.16); ry = lerp(ry, mouse.y, 0.16);
      dot.style.transform = `translate(${mouse.x}px, ${mouse.y}px)`;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor], a, button, input, select, textarea');
      if (!t) return;
      const txt = t.dataset.cursor;
      if (txt) { label.textContent = txt; cursor.classList.add('is-hover'); }
    });
    document.addEventListener('pointerout', e => {
      const t = e.target.closest('[data-cursor]');
      if (t && !t.contains(e.relatedTarget)) cursor.classList.remove('is-hover');
    });
    addEventListener('pointerdown', () => cursor.classList.add('is-down'));
    addEventListener('pointerup', () => cursor.classList.remove('is-down'));
  }

  /* ---------- Botões magnéticos ---------- */
  if (fine && !reduce) {
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * 0.28}px, ${y * 0.4}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Cards: tilt 3D + luz ---------- */
  $$('.card, .segment, .step, .stat').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', `${px * 100}%`);
      el.style.setProperty('--my', `${py * 100}%`);
      if (fine && !reduce && el.classList.contains('tilt')) {
        el.style.setProperty('--tx', `${(0.5 - py) * 10}deg`);
        el.style.setProperty('--ty', `${(px - 0.5) * 12}deg`);
      }
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--tx', '0deg');
      el.style.setProperty('--ty', '0deg');
    });
  });

  /* ---------- Revelação no scroll ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      io.unobserve(en.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
  // atraso em cascata por grupo
  $$('.reveal').forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
    el.style.setProperty('--d', `${sibs.indexOf(el) * 0.08}s`);
    io.observe(el);
  });

  /* ---------- Contadores ---------- */
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target, end = +el.dataset.count, suf = el.dataset.suffix || '';
      const start = end > 1000 ? end - 60 : 0, t0 = performance.now(), dur = 1800;
      const tick = now => {
        const p = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(start + (end - start) * e) + suf;
        if (p < 1) requestAnimationFrame(tick);
      };
      reduce ? (el.textContent = end + suf) : requestAnimationFrame(tick);
      countIO.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(el => countIO.observe(el));

  /* ---------- Manifesto palavra a palavra ---------- */
  const man = $('.split-words');
  const wrapWords = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part.trim()) { frag.append(part); return; }
          const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.append(s);
        });
        n.replaceWith(frag);
      } else wrapWords(n);
    });
  };
  wrapWords(man);
  const words = $$('.w', man);

  /* ---------- Hero 3D ---------- */
  const stack = $('.stack');
  const floats = $$('.float-card');
  let srx = 58, srz = -38;

  /* ---------- Processo horizontal ---------- */
  const proc = $('.process'), track = $('.process__track'), procBar = $('.process__bar i');
  const steps = $$('.step', track);
  const horizontal = () => innerWidth > 720;

  /* ---------- Profundidade (empresa) ---------- */
  const depth = $('#depth');
  const dLayers = depth ? $$('.depth__layer', depth) : [];

  /* ---------- Navegação ---------- */
  const nav = $('#nav'), bar = $('.progress span');
  let lastY = scrollY;
  const links = $$('.nav__links a');
  const sections = links.map(a => $(a.getAttribute('href')));

  /* ---------- Loop de scroll/render ---------- */
  const frame = () => {
    const y = scrollY, vh = innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    nav.classList.toggle('is-scrolled', y > 40);
    if (!document.documentElement.classList.contains('menu-open')) {
      nav.classList.toggle('is-hidden', y > lastY && y > 600);
    }
    lastY = y;

    // link ativo
    let current = -1;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * 0.45) current = i; });
    links.forEach((a, i) => a.classList.toggle('is-active', i === current));

    if (!reduce) {
      // hero: explode camadas com scroll + gira com mouse
      const hp = clamp(y / (vh * 0.9), 0, 1);
      const tx = 58 - hp * 18 + mouse.ny * -14;
      const tz = -38 + hp * 30 + mouse.nx * 22;
      srx = lerp(srx, tx, 0.08); srz = lerp(srz, tz, 0.08);
      stack.style.setProperty('--rx', `${srx}deg`);
      stack.style.setProperty('--rz', `${srz}deg`);
      stack.style.setProperty('--sp', (document.body.classList.contains('is-ready') ? 1 : 0.2) + hp * 0.9);
      floats.forEach((f, i) => {
        const k = i ? -1 : 1;
        f.style.transform = `translate3d(${mouse.nx * 30 * k}px, ${mouse.ny * 30 * k - hp * 80 * k}px, 0)`;
      });

      // manifesto
      if (man) {
        const r = man.getBoundingClientRect();
        const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0, 1);
        const n = Math.floor(p * words.length * 1.05);
        words.forEach((w, i) => w.classList.toggle('on', i < n));
      }

      // processo
      if (horizontal()) {
        const r = proc.getBoundingClientRect();
        const total = proc.offsetHeight - vh;
        const p = clamp(-r.top / total, 0, 1);
        const dist = track.scrollWidth - innerWidth;
        track.style.transform = `translate3d(${-p * dist}px,0,0)`;
        procBar.style.transform = `scaleX(${p})`;
        steps.forEach((s, i) => {
          const sr = s.getBoundingClientRect();
          const c = (sr.left + sr.width / 2) / innerWidth - 0.5;
          s.style.transform = `perspective(1000px) rotateY(${c * -18}deg) translateZ(${-Math.abs(c) * 120}px)`;
          s.style.opacity = 1 - Math.min(Math.abs(c) * 0.6, 0.55);
        });
      } else {
        track.style.transform = ''; steps.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
      }

      // profundidade
      if (depth) {
        const r = depth.getBoundingClientRect();
        const c = (r.top + r.height / 2 - vh / 2) / vh;
        dLayers.forEach((l, i) => {
          const z = (i + 1) * 30;
          l.style.transform = `translate3d(${mouse.nx * z * 0.6}px, ${c * z * 1.4 + mouse.ny * z * 0.6}px, ${i * 40}px) rotateX(${mouse.ny * -6}deg) rotateY(${mouse.nx * 8}deg)`;
        });
      }
    } else {
      words.forEach(w => w.classList.add('on'));
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  /* ---------- Menu mobile ---------- */
  const burger = $('.nav__burger');
  const toggleMenu = open => {
    document.documentElement.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    $('.mobile-menu').setAttribute('aria-hidden', !open);
  };
  burger.addEventListener('click', () => toggleMenu(!document.documentElement.classList.contains('menu-open')));
  $$('.mobile-menu a').forEach(a => a.addEventListener('click', () => toggleMenu(false)));

  /* ---------- Canvas: malha de pontos reativa ---------- */
  const cv = $('.hero__canvas'), ctx = cv.getContext('2d');
  let W, H, pts = [], dpr = Math.min(devicePixelRatio || 1, 2);
  const build = () => {
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gap = innerWidth < 720 ? 46 : 38;
    pts = [];
    for (let y = gap / 2; y < H; y += gap)
      for (let x = gap / 2; x < W; x += gap) pts.push({ ox: x, oy: y, x, y });
  };
  build();
  addEventListener('resize', build);
  const heroEl = $('.hero');
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const hr = heroEl.getBoundingClientRect();
    if (hr.bottom > 0) {
      const mx = mouse.x - hr.left, my = mouse.y - hr.top, R = 180;
      const t = performance.now() / 1000;
      for (const p of pts) {
        const dx = p.ox - mx, dy = p.oy - my, d = Math.hypot(dx, dy);
        const f = d < R && !reduce ? (1 - d / R) : 0;
        const tx = p.ox + (dx / (d || 1)) * f * 26;
        const ty = p.oy + (dy / (d || 1)) * f * 26 + (reduce ? 0 : Math.sin(t + p.ox * 0.02) * 1.5);
        p.x = lerp(p.x, tx, 0.12); p.y = lerp(p.y, ty, 0.12);
        const a = 0.08 + f * 0.8;
        ctx.fillStyle = f > 0.02 ? `rgba(54,198,255,${a})` : 'rgba(160,180,205,0.11)';
        const s = 1.1 + f * 1.8;
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      }
    }
    requestAnimationFrame(draw);
  };
  draw();
})();
