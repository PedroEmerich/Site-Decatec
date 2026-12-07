// Decatec — detalhes de cursor e scroll. Só com mouse e sem "menos movimento".
(() => {
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouseFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---- linha de "Como funciona" enche conforme a pessoa rola ----
  const passos = document.querySelector('.passos');
  if (passos && !reduzir) {
    const atualizar = () => {
      const r = passos.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.85 - r.top) / (r.height + window.innerHeight * 0.35)));
      passos.style.setProperty('--enche', p.toFixed(3));
    };
    window.addEventListener('scroll', () => requestAnimationFrame(atualizar), { passive: true });
    atualizar();
  }

  if (!mouseFino || reduzir) return;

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
    const alvo = e.target.closest('a, button, input, .estudio__palco, .item');
    const palco = alvo && alvo.classList.contains('estudio__palco');
    anel.classList.toggle('cursor--link', !!alvo && !palco && !alvo.classList.contains('item'));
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

  // ---- foto grande da peça segue o cursor na lista ----
  const lista = document.getElementById('lista');
  if (lista) {
    const previa = document.createElement('div');
    previa.className = 'previa';
    previa.setAttribute('aria-hidden', 'true');
    previa.innerHTML = '<img alt=""><span></span>';
    document.body.appendChild(previa);
    const img = previa.querySelector('img'), cod = previa.querySelector('span');
    let px = 0, py = 0, qx = 0, qy = 0, rodando = false;
    const passo = () => {
      qx += (px - qx) * 0.18; qy += (py - qy) * 0.18;
      previa.style.transform = `translate3d(${qx + 28}px, ${qy - 90}px, 0)`;
      if (Math.abs(px - qx) + Math.abs(py - qy) > 0.3) requestAnimationFrame(passo); else rodando = false;
    };
    lista.addEventListener('pointermove', (e) => {
      const li = e.target.closest('.item');
      if (!li || e.target.closest('.btn')) { previa.classList.remove('previa--on'); return; }
      const foto = li.querySelector('img');
      if (img.getAttribute('src') !== foto.getAttribute('src')) img.src = foto.src;
      cod.textContent = "cód. " + (li.querySelector(".item__cod")?.textContent || "");
      px = e.clientX; py = e.clientY;
      if (!previa.classList.contains('previa--on')) { qx = px; qy = py; previa.classList.add('previa--on'); }
      if (!rodando) { rodando = true; requestAnimationFrame(passo); }
    });
    lista.addEventListener('pointerleave', () => previa.classList.remove('previa--on'));
  }
})();
