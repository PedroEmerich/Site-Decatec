# Site Decatec

Página inicial nova da Decatec, Serviço Autorizado Deca e Hydra.
É um site estático: HTML, CSS e JS puros, sem build e sem dependências.

- Plano e textos: [`BRIEFING.md`](BRIEFING.md)
- Crítica do site antigo: [`CRITICA.md`](CRITICA.md)

## Direção visual: "Ficha técnica"

Vem dos desenhos de peça explodida dos manuais Deca e Hydra.

| | |
|---|---|
| Fonte | Archivo (variável). Títulos largos e pesados, códigos de peça estreitos. Servida do próprio site, sem Google Fonts. |
| Cores | Louça `#F4F7F8`, marinho `#0F3553` (da marca), latão `#8A6216` para os códigos, cromo `#B4C0C7` para as linhas. Verde `#15803D` só para WhatsApp. |
| Destaque | Torneira 3D com água na abertura e a peça que desmonta em "Mande uma foto". Com "reduzir movimento" no sistema, tudo fica parado. |
| Layout | Alinhado à esquerda. Peças em cards. Fundos com fotos desfocadas. |

## Abertura: torneira 3D com água

A abertura mostra uma **torneira monocomando de bica alta** (o modelo mais comum hoje em cozinhas),
cromada, sobre uma cozinha desfocada. Com o mouse, a torneira inclina de leve.

- **A água não para na abertura**: ela é desenhada numa camada presa à tela (`canvas.agua-tela`,
  sem cliques) e cai pela página inteira, por cima de "Comprar peça / Chamar técnico", até sair
  por baixo da tela. No fundo claro, a água muda de cor para continuar visível.
- A torneira fica cortada na borda de baixo da abertura, como se saísse dela.
- Ao rolar mais de um terço da abertura, a alavanca fecha: o jato se solta da bica e o resto da
  água cai para fora da tela. Voltando ao topo, a torneira abre de novo.
- Modelo em código (`assets/js/torneira3d.js`): corpo torneado, anel giratório, bica alta em arco,
  arejador com colmeia, alavanca no alto. O cromo reflete a foto da cozinha, mais faixas de luz.
- Sem WebGL: aparece a foto da torneira (`assets/img/torneira-3d.webp`). Com "reduzir movimento",
  tudo fica parado.

## "Mande uma foto" com a peça 3D

Logo depois de "Peças mais procuradas". O texto fica parado à esquerda e o **reparo do acionador
Hydra Luxo/Master (cód. 4336004)** desmonta à direita conforme a pessoa rola. A peça começa a abrir
enquanto a seção ainda está entrando na tela, então abre inteira com pouca rolagem.
Arrastando, gira no próprio eixo. No fim aparece "No exemplo: cód. 4336004".

- Modelo em `assets/js/peca3d.js` (roscas esculpidas, fenda do parafuso, marcas de torno, luz de estúdio).
- Three.js r170 em `assets/vendor/` (licença MIT). Só carrega depois que a página abriu.
- Sem WebGL ou com "reduzir movimento": foto do modelo aberto (`assets/img/acionador-3d-aberto.webp`).
- Etiquetas: cada peça tem um lado fixo (acima ou abaixo do eixo), com linha até um ponto na peça.
  Se duas se encostam, a de cima sobe. No celular aparece uma etiqueta por vez.

## Lojas

O topo de cada cartão de loja usa a foto da fachada (`assets/img/lojas/tatuape.webp` e
`alphaville.webp`), escurecida de leve embaixo para o nome ficar legível.

## Fundos

Fotos desfocadas feitas por código (`ferramentas/gerar_fundos.py`): cozinha (abertura), bancada
("Mande uma foto"), banheiro ("Qual é o problema?") e loja ("Nossas lojas"). Não usam banco de
imagens, então não têm licença para controlar. Para trocar por fotos reais, basta substituir os
arquivos em `assets/img/fundos/` com o mesmo nome.

## Seções da página

1. Abertura (torneira 3D). 2. Duas portas (comprar peça / chamar técnico).
3. **Qual é o problema?**: abas por sintoma, com a peça que costuma resolver, "Pedir preço" e "Chamar técnico para isso".
4. **Peças mais procuradas** em cards, com busca e filtro Hydra/Deca. No celular mostra 6 e o botão "Mostrar mais".
5. **Mande uma foto** (peça 3D que desmonta). 6. Serviço técnico + empresas. 7. Lojas. 8. Rodapé.

O contato geral é só o balão do WhatsApp no canto da tela. Ficam os botões ligados a uma peça
ou serviço ("Pedir preço", "Chamar técnico", "Agendar visita", "Pedir orçamento") e os das lojas.

## Catálogo (`catalogo.html`)

Todas as peças da loja antiga (195), com fotos, em cards. Filtros (marca, categoria, linha da válvula,
tipo de peça, bitola) num painel de vidro, com a contagem de cada opção. Ordenar por mais procuradas,
nome ou código. Vista em grade ou lista. Busca por nome, código ou texto da descrição. Detalhe da peça
numa janela com ficha, "Pedir preço no WhatsApp" e "Copiar código". Os filtros ficam na URL
(ex.: `catalogo.html?cat=descarga&marca=hydra`), então dá para mandar o link de uma busca.
No celular, os filtros abrem numa gaveta que sobe de baixo.

Os cards já vêm prontos no HTML (o Google lê, e a página funciona sem JavaScript).
Para atualizar o catálogo a partir da loja antiga:

```
python3 ferramentas/gerar_catalogo.py lista.json
```

`lista.json` é a lista de produtos lida da loja (nome, link, foto, categorias, descrição).
O script limpa os nomes, acha o código, classifica tipo e bitola, baixa as fotos para
`assets/img/catalogo/` (quadradas, fundo branco) e reescreve os cards entre `<!-- CARDS -->` e
`<!-- /CARDS -->` e o `assets/data/catalogo.json`.

Os cards e as abas são gerados a partir de uma tabela de peças; para incluir uma peça, copie um `<li class="card">`
e mantenha `data-marca`, `data-busca` e `data-peca`.
- Para trocar as fotos de reserva, gere de novo a partir do modelo (montado e aberto, 1200×700, fundo transparente).

## Arquivos

```
index.html
catalogo.html         catálogo completo
assets/css/site.css
assets/css/catalogo.css
assets/js/catalogo.js filtros, ordem, busca e detalhe do catálogo
assets/data/catalogo.json
assets/img/catalogo/  fotos do catálogo
ferramentas/          gerador do catálogo e dos fundos
assets/js/site.js     escolha da loja (WhatsApp/telefone) e busca na lista
assets/js/abertura.js liga a torneira 3D e a água (fecha ao rolar)
assets/js/torneira3d.js modelo 3D da torneira e da água
assets/js/estudio.js  liga o scroll à peça 3D de "Mande uma foto"
assets/js/peca3d.js   modelo 3D da peça
assets/img/fundos/    fotos desfocadas de fundo
assets/js/efeitos.js  anel do cursor, foto da peça na lista, linha de "Como funciona"
assets/vendor/        Three.js
assets/fonts/         Archivo
assets/img/           logo, fotos das peças (do site atual), og.png, favicon
404.html              página de erro com saída para início e WhatsApp
vercel.json           URLs limpas e cache (fonte 1 ano, imagem 30 dias, CSS/JS sempre revalida)
robots.txt, sitemap.xml
```

## Publicar na Vercel

Importe o repositório na Vercel com **Framework Preset: Other**, sem comando de build
e com a raiz como pasta de saída. O `vercel.json` já cuida do resto.

**Atenção antes de apontar o domínio `decatec.com.br` para a Vercel:** os links do rodapé
e das categorias apontam para páginas da loja antiga nesse mesmo domínio. Quando o domínio
mudar, essas páginas deixam de existir. Antes disso é preciso decidir se a loja antiga vai
para um subdomínio (ex.: `loja.decatec.com.br`) ou se ganha páginas novas.

## Para ver

Abra o `index.html` por um servidor local (a fonte não carrega via `file://`):

```bash
python3 -m http.server 8000
```

## Como funciona

- **Pedido de peça vai direto para o WhatsApp do Tatuapé**, sem perguntar a loja:
  "Pedir preço", "Mande uma foto" e "Perguntar no WhatsApp" (busca sem resultado).
  A mensagem já leva o nome e o código da peça. Para trocar a loja, mude `LOJA_PECAS` em `assets/js/site.js`.
- Contato geral, visita técnica, orçamento e "Ligar" abrem a escolha entre **Tatuapé** e **Alphaville**.
- No celular a lista mostra 5 peças e um botão "Mostrar mais 3 peças". Ao buscar, aparecem todas.
- No celular, uma barra fixa embaixo tem **WhatsApp** e **Ligar**.
- A busca filtra as 12 peças da página. Se não achar nada, oferece perguntar no WhatsApp.
- Os links de categoria ainda apontam para a loja atual (`decatec.com.br/produto/...`).

## Horário das lojas

Cada loja tem uma linha de horário pronta e escondida no `index.html`:

```html
<p class="loja__horario" hidden><strong>Horário:</strong> [preencher]</p>
```

Troque `[preencher]` pelo horário (ex.: `seg. a sex., 8h às 18h; sáb., 8h às 12h`) e apague `hidden`.

## Medição (Vercel Web Analytics)

1. No painel da Vercel: projeto → **Analytics** → **Enable**. O script `/_vercel/insights/script.js` já está na página.
2. Visitas e páginas contam no plano grátis. Os eventos abaixo só aparecem no plano **Pro**:

| Evento | Quando | Dados |
|---|---|---|
| `WhatsApp` | Clique que abre o WhatsApp | `origem` (abertura, barra, peca, lojas…), `loja` |
| `Ligar` | Clique num telefone | `origem`, `loja` |
| `Busca sem resultado` | Busca que não achou peça (ao apertar Enter ou sair do campo) | `termo` |

Não usa cookies. Fora da Vercel (ou no `localhost`) o script não carrega e nada é contado.

## Falta confirmar com o cliente

- Logo em SVG ou PNG grande. O atual tem 257 px e fica um pouco borrado em telas de alta resolução.
- Fotos de peça maiores e em fundo branco. Algumas do site atual têm só 150 px.
- Fotos reais da equipe e das lojas.
- "Mais de 24 anos": confirmar o número.
- Área atendida, prazo e garantia do serviço técnico.
- Horário das lojas e CNPJ para o rodapé.
- A loja online antiga tem **195 peças**, não 2.000+. Se o número 2.000+ vale para o estoque das lojas, ok; se não, trocar no site.
- Preço: o catálogo não mostra preço (a loja antiga também não tinha em todos). Hoje é "Pedir preço" pelo WhatsApp.
