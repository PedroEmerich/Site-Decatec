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
| Destaque | Vídeo da torneira que liga e fecha na abertura e a peça que desmonta em "Mande uma foto". Com "reduzir movimento" no sistema, tudo fica parado. |
| Layout | Alinhado à esquerda. Peças em cards. Fundos com fotos desfocadas. |

## Abertura: vídeo da torneira

A abertura mostra um **misturador de bica cascata** filmado (vídeo enviado pelo cliente),
sobre a foto desfocada da cozinha que já é o fundo do site.

- **A torneira não mexe.** Ela é um quadro fixo (o mesmo nos três vídeos); só a água corre por
  cima. Por isso não há tremor nem salto quando um vídeo passa para o outro.
- **Três trechos curtos** em `assets/video/`: `abrir.mp4` (a água começa a cair), `ligada.mp4`
  (laço sem emenda, água correndo) e `fechar.mp4` (o `abrir` ao contrário). No celular
  (tela < 700 px) entram as versões `-m`, mais leves.
- Ao carregar, a torneira **liga sozinha** e **fica ligada**: o laço emenda o fim no começo com
  uma fusão de meio segundo só na água, então não se vê o vídeo reiniciar.
- **Clicar fecha**; clicar de novo abre. No meio do movimento, volta do ponto em que estava.
- O laço começa no último quadro de `abrir` (via `requestVideoFrameCallback`), sem esperar o fim.
  O vídeo novo entra por cima, já opaco; o de baixo só some depois. A imagem nunca escurece.
- O 3D de "Mande uma foto" só carrega depois que a água já está caindo (ou quando a pessoa rola
  até perto da seção), para não disputar com a abertura.
- Fora da tela, o laço pausa e continua de onde parou ao voltar.
- Com "reduzir movimento": imagem parada da torneira ligada (`torneira-ligada.webp`); o clique
  troca para a fechada (`torneira-fechada.webp`).
- **Como os trechos foram feitos** (Python + OpenCV + ffmpeg): só a parte sem a mão (a partir do
  quadro 94, 3,9 s). A câmera do vídeo desce uns 120 px; cada quadro foi alinhado ao primeiro
  com mais de mil pontos seguidos quadro a quadro (fluxo óptico) e uma malha suave. A torneira e
  a pia vêm de um quadro só (mediana dos 5 primeiros, sem ruído); a água vem dos quadros
  alinhados, por uma máscara de bordas suaves logo abaixo da boca. O brilho da água foi
  igualado ao do quadro fixo (o vídeo original clareia com o tempo). Laço: quadros 144 a 190,
  escolhidos pela menor diferença entre fim e começo. Recorte sem a garrafa, as flores e a janela.
- As bordas do vídeo somem no fundo do site com máscara de gradiente (CSS), então o fundo
  original do vídeo não aparece.

## "Mande uma foto" com a peça 3D

Logo depois de "Peças mais procuradas". O texto fica parado à esquerda e o **reparo do acionador
Hydra Luxo/Master (cód. 4336004)** desmonta à direita conforme a pessoa rola. A peça começa a abrir
enquanto a seção ainda está entrando na tela, então abre inteira com pouca rolagem.
A peça fica parada (não gira sozinha nem com o mouse), para as etiquetas não se cruzarem. No fim aparece "No exemplo: cód. 4336004".

- Modelo em `assets/js/peca3d.js` (roscas esculpidas, fenda do parafuso, marcas de torno, luz de estúdio).
- Three.js r170 em `assets/vendor/` (licença MIT). Só carrega depois que a página abriu.
- Sem WebGL ou com "reduzir movimento": foto do modelo aberto (`assets/img/acionador-3d-aberto.webp`).
- Etiquetas: cada peça tem um lado fixo (acima ou abaixo do eixo), com linha até um ponto na peça.
  Se duas se encostam, a de cima sobe. No celular aparecem todas, mais perto da peça.

## Loja (Alphaville)

O site é da loja de Alphaville. A seção "Nossa loja em Alphaville" é um cartão só:
foto da fachada e dados à esquerda (`assets/img/lojas/alphaville.webp`), mapa do Google à direita
e, embaixo do mapa, os botões **Abrir no Google Maps** e **Abrir no Waze** (rota até a Calçada dos Cravos, 116).

### Caminho de drone

Logo abaixo do cartão, "O caminho até a loja, de drone": uma tela de vídeo e 4 trechos em forma de rota.
Tocar num trecho mostra o vídeo dele; "Ver o caminho inteiro" toca os 4 em sequência e marca cada trecho visto.
Sem vídeos, aparece "Vídeos do drone em breve".

Para pôr os vídeos: pela área administrativa (aba **Caminho de drone**) ou, sem banco,
preenchendo `data-video="assets/video/caminho-1.mp4"` em cada `.trecho` do `index.html`.
Dica: MP4 de 720p, até ~15 MB cada, sem áudio.

## Fundos

Fotos desfocadas feitas por código (`ferramentas/gerar_fundos.py`): cozinha (abertura), bancada
("Mande uma foto"), banheiro ("Qual é o problema?") e loja ("Nossas lojas"). Não usam banco de
imagens, então não têm licença para controlar. Para trocar por fotos reais, basta substituir os
arquivos em `assets/img/fundos/` com o mesmo nome.

## Seções da página

1. Abertura (vídeo da torneira). 2. Duas portas (comprar peça / chamar técnico).
3. **Qual é o problema?**: abas por sintoma, com a peça que costuma resolver, "Comprar" e "Chamar técnico para isso".
   No computador, a lista de problemas acompanha a rolagem até o fim do cartão da direita.
4. **Peças mais procuradas** em cards (sem busca nem filtro: isso fica no catálogo completo).
   No celular mostra 6 e o botão "Mostrar mais".
5. **Mande uma foto** (peça 3D que desmonta). 6. Serviço técnico + empresas. 7. Lojas. 8. Rodapé.

O contato geral é só o balão do WhatsApp no canto da tela. Ficam os botões ligados a uma peça
ou serviço ("Comprar", "Chamar técnico", "Pedir orçamento") e os das lojas.

**Menu do topo**: um link para cada parte da página e, no fim, o botão branco **Catálogo de peças**.
No celular, o botão fica ao lado do logo e os links passam de lado.

## Celular

- **Menu de botão**: topo fixo e baixo com logo, "Catálogo de peças" e o botão de três riscos.
  Ele abre uma folha com as seções em blocos numerados (01 a 06). Fecha ao tocar num link,
  fora do menu ou com Esc. Vale também no catálogo.
- **Faixas que deslizam** (telas < 640 px): as duas portas, os três passos do serviço técnico e
  as duas lojas ficam lado a lado e passam para o lado com o dedo. O próximo cartão aparece na
  borda, e bolinhas embaixo mostram onde a pessoa está (tocar leva ao cartão).
- **Centro**: abertura, títulos de seção, "Mande uma foto", empresas e rodapé ficam centralizados
  no celular. Textos longos (sintomas, cartões) continuam alinhados à esquerda, para ler melhor.
- Rodapé: "Peças" à esquerda; "Decatec" e "Ajuda" empilhadas à direita.

## Comprar e carrinho

Cada peça (no catálogo e em "Peças mais procuradas") tem **Comprar** e o ícone de carrinho.

- **Comprar** abre o WhatsApp com a mensagem pronta: "quero comprar esta peça: …".
- O **carrinho** junta várias peças. Ele não fica salvo: some ao fechar ou recarregar a página.
  O botão "Carrinho" aparece no canto de baixo, ao lado do balão do WhatsApp. Lá dá para mudar a
  quantidade, tirar peças e tocar em **Comprar pelo WhatsApp**: a mensagem vai com a lista, as
  quantidades e o total de peças.
- Código em `assets/js/carrinho.js`. O número do WhatsApp é o mesmo de `LOJA_PECAS` (`site.js`).

## Catálogo (`catalogo.html`)

Todas as peças da loja antiga (195), com fotos, em cards. Filtros (marca, categoria, linha da válvula,
tipo de peça, bitola) num painel de vidro, com a contagem de cada opção. Ordenar por mais procuradas,
nome ou código. Vista em grade ou lista. Busca por nome, código ou texto da descrição. Detalhe da peça
numa janela com ficha, "Comprar pelo WhatsApp", "Pôr no carrinho" e "Copiar código". Os filtros ficam na URL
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
assets/js/site.js     escolha da loja (WhatsApp/telefone), abas de problema
assets/js/carrinho.js carrinho de peças (não salvo) e mensagem do WhatsApp
assets/js/abertura.js liga/fecha o vídeo da torneira
assets/video/         trechos da torneira (abrir, ligada, fechar) e imagens paradas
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

- **Tudo vai para o WhatsApp de Alphaville** (11) 96407-8794, sem perguntar loja:
  "Comprar", o carrinho, "Mande uma foto" e o balão. A mensagem já leva o nome e o código da peça.
  Para trocar o número, mude `LOJA` em `assets/js/site.js`.
- "Ligar" chama (11) 4195-8226.
- No celular, uma barra fixa embaixo tem **WhatsApp** e **Ligar**.

## Horário da loja

A loja tem uma linha de horário pronta e escondida no `index.html`:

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
- Preço: o catálogo não mostra preço (a loja antiga também não tinha em todos). Hoje é "Comprar" (ou o carrinho) pelo WhatsApp, e a loja responde com o preço.

## Shopee e Mercado Livre

Dois botões redondos em cima do balão do WhatsApp (canto de baixo à direita), em `index.html` e `catalogo.html`:
- Shopee: https://shopee.com.br/decatec_alpha (ícone do Simple Icons, CC0)
- Mercado Livre: https://lista.mercadolivre.com.br/_CustId_429953201 (ícone do Arcticons, CC BY-SA 4.0)

## Área administrativa (`admin.html`)

Link discreto "Área da loja" no rodapé. Lá o dono entra com e-mail e senha e:
- cria peça nova, edita as que existem (nome, código, marca, tipo, categorias, linha, bitola, descrição);
- envia fotos (a primeira é a capa; são reduzidas para 1200 px em WebP) e vídeos (MP4 até 50 MB ou link do YouTube);
- **inativa** a peça sem estoque (some do catálogo na hora) e reativa depois;
- **exclui** só peça inativa, com confirmação (apaga também as fotos e vídeos enviados);
- troca os 4 vídeos do caminho de drone.

No catálogo, o detalhe da peça mostra as fotos extras e os vídeos numa faixa embaixo da foto.

### Banco: Supabase (grátis)

Enquanto o banco não é ligado, a área abre em **modo demonstração**: senha `demo`, tudo fica salvo só no
navegador de quem testou (os clientes continuam vendo o catálogo fixo). Para ligar de verdade:

1. Crie uma conta em supabase.com e um projeto (região São Paulo).
2. SQL Editor → cole e rode `supabase/esquema.sql`; depois rode `supabase/pecas.sql` (as 195 peças de hoje).
3. Authentication → Users → **Add user**: e-mail e senha do dono (marque "Auto Confirm User").
4. SQL Editor → dê acesso a esse login (troque o e-mail):
   `insert into public.admins (user_id) select id from auth.users where email = 'dono@decatec.com.br';`
5. Project Settings → API: copie **Project URL** e a chave **anon public** para `assets/js/config.js`.
6. Authentication → URL Configuration: ponha o endereço do site em "Site URL".

Segurança: a chave do `config.js` é pública por natureza. Quem protege são as regras do banco
(`esquema.sql`): visitante só lê peças ativas; só quem está na tabela `admins` cria, edita, envia arquivos e exclui,
e o banco recusa excluir peça ativa. As regras foram testadas num Postgres local imitando o Supabase.

Com o banco ligado, o catálogo lê as peças dele (os cartões fixos do HTML ficam só para buscadores e quem
está sem JavaScript). Se o banco demorar mais de 6 s, o catálogo fixo continua valendo.
`ferramentas/gerar_pecas_sql.py` refaz `supabase/pecas.sql` a partir de `assets/data/catalogo.json`.
