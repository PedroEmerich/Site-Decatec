// Decatec: escolha de loja (WhatsApp/telefone) e busca de peças.
(() => {
  const LOJAS = {
    tatuape:    { zap: '5511987920607', zapTxt: '(11) 98792-0607', tel: '+551129418492', telTxt: '(11) 2941-8492' },
    alphaville: { zap: '5511964078794', zapTxt: '(11) 96407-8794', tel: '+551141958226', telTxt: '(11) 4195-8226' },
  };
  const MSG_PADRAO = 'Olá! Vim pelo site e preciso de ajuda com uma peça ou conserto Deca/Hydra.';

  const dlg = document.getElementById('escolha');
  const titulo = document.getElementById('escolha-titulo');
  const pecaTxt = document.getElementById('escolha-peca');
  const opcoes = dlg.querySelectorAll('.escolha__loja');

  function abrir(modo, msg, peca) {
    const tel = modo === 'tel';
    dlg.classList.toggle('escolha--tel', tel);
    titulo.textContent = tel ? 'Para qual loja quer ligar?' : 'Qual loja fica melhor para você?';
    pecaTxt.hidden = !peca;
    if (peca) pecaTxt.textContent = 'Peça: ' + peca;
    opcoes.forEach((a) => {
      const l = LOJAS[a.dataset.loja];
      if (tel) {
        a.href = 'tel:' + l.tel;
        a.removeAttribute('target');
        a.querySelector('em').textContent = l.telTxt;
        a.querySelector('.escolha__aviso').textContent = '';
      } else {
        a.href = 'https://wa.me/' + l.zap + '?text=' + encodeURIComponent(msg);
        a.target = '_blank';
        a.rel = 'noopener';
        a.querySelector('em').textContent = 'WhatsApp';
        a.querySelector('.escolha__aviso').textContent = ' (abre em nova aba)';
      }
    });
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else window.location.href = opcoes[0].href; // navegador muito antigo: vai direto
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-contato]');
    if (!b) return;
    e.preventDefault();
    const peca = b.dataset.peca;
    const msg = b.dataset.msg || (peca ? `Olá! Quero o preço da peça: ${peca}.` : MSG_PADRAO);
    abrir(b.dataset.contato, msg, peca);
  });

  opcoes.forEach((a) => a.addEventListener('click', () => setTimeout(() => dlg.close(), 150)));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // clique fora fecha

  // ---- busca ----
  const campo = document.getElementById('busca');
  const itens = [...document.querySelectorAll('#lista .item')];
  const vazio = document.getElementById('vazio');
  const vazioZap = document.getElementById('vazio-zap');
  const status = document.getElementById('busca-status');
  let espera;
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  itens.forEach((li) => {
    li._texto = norm(li.dataset.busca + ' ' + li.textContent);
  });

  function filtrar() {
    const q = norm(campo.value.trim());
    const termos = q.split(/\s+/).filter(Boolean);
    let achou = 0;
    itens.forEach((li) => {
      const ok = termos.length
        ? termos.every((t) => li._texto.includes(t))
        : !li.hasAttribute('data-extra');
      li.hidden = !ok;
      if (ok) achou++;
    });
    vazio.hidden = achou > 0;
    // avisa o leitor de tela depois que a pessoa para de digitar
    clearTimeout(espera);
    espera = setTimeout(() => {
      status.textContent = !termos.length ? ''
        : achou === 0 ? 'Nenhuma peça encontrada.'
        : achou === 1 ? '1 peça encontrada.' : `${achou} peças encontradas.`;
    }, 500);
    if (!achou) vazioZap.dataset.msg = `Olá! Procuro a peça "${campo.value.trim()}". Vocês têm?`;
  }

  campo.addEventListener('input', filtrar);
  campo.form.addEventListener('submit', (e) => { e.preventDefault(); filtrar(); });
})();
