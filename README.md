# Site Decatec — redesign

Site estático (HTML + CSS + JS puro, sem build). Abrir `index.html` no navegador.

- `css/style.css` — identidade branca com azul e dourado (cores em `:root`)
- `js/main.js` — animações de entrada, contadores, parallax, menu
- `assets/img/` — fotos e logo do cliente (ver `LEIA-ME.txt`)

## Pendências com o cliente
- Logo oficial em `assets/img/logo.png` (hoje: logo em texto com serifa, igual à fachada)
- Fotos de equipamentos especiais, torno CNC e peças de reposição
- Link do PDF "Apresentação comercial"
- Confirmar o telefone fixo: o site antigo mostra 3668-6461, mas o link usa 3668-8481
- Notícia da IMTS 2026 (evento de setembro): atualizar ou trocar
- Ligar o formulário a um serviço de envio

## Ao publicar
Troque o número `?v=` nos links de `css/style.css` e `js/main.js` no `index.html` a cada mudança. Assim o navegador não usa arquivo velho do cache.
