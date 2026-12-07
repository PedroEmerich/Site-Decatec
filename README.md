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
| Destaque | Desenho de um reparo de válvula que se abre peça por peça ao carregar. É o único movimento automático. Ele não roda se a pessoa pediu menos movimento no sistema. |
| Layout | Alinhado à esquerda. Peças em lista tipo tabela de peças, não em grade de cards. |

## Arquivos

```
index.html
assets/css/site.css
assets/js/site.js     escolha da loja (WhatsApp/telefone) e busca na lista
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
- Se a loja online antiga continua. Se não, os links de categoria precisam de páginas novas.
