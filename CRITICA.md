# Crítica do site atual — decatec.com.br

Análise feita em 07/12/2026, no desktop (1440 px) e no celular (iPhone 13).
Páginas vistas: início, "Conheça a Decatec", lista de categoria, página de produto e "Sobre Nós".

---

## 1. Contexto

**Quem é a Decatec:** Serviço Autorizado Deca e Hydra, com duas lojas (Tatuapé, em São Paulo, e Alphaville, em Barueri). Faz duas coisas:

1. **Vende peças originais** Deca e Hydra (mais de 2.000 itens, envio para todo o Brasil).
2. **Presta serviço técnico**: conserto, instalação, manutenção e fim de vazamento, inclusive em casa.

**Quem visita o site:**

| Público | O que quer | Como decide |
|---|---|---|
| Morador com vazamento ou descarga com defeito | Resolver logo. Muitas vezes não sabe o nome da peça. | Liga ou chama no WhatsApp |
| Encanador / profissional | Achar a peça certa pelo código e saber se tem em estoque | Busca pelo código ou pelo modelo |
| Síndico, hotel, hospital, empresa | Manutenção com garantia de peça original | Pede orçamento |
| Revenda / home center | Comprar em volume | Fala com o comercial |

**Teste dos 5 segundos (home):** não dá para dizer o que a Decatec faz. A primeira coisa que aparece é um banner sobre "economizar água" de produtos que nem são vendidos ali. Não existe uma ação principal clara. O serviço técnico, que é o negócio mais forte, não aparece.

---

## 2. Problemas graves (severidade 4 — corrigir antes de tudo)

| # | Problema | Princípio | Por que importa |
|---|---|---|---|
| 1 | **Todos os preços aparecem como "R$ 0,00"** nas listas ("Mais vistos", "Mais vendidos") e o produto diz só "CONSULTE-NOS". O carrinho mostra "R$ 0,00" no topo. | Confiança / H1 Visibilidade do status | Parece loja quebrada. O cliente desiste ou acha que é golpe. |
| 2 | **A página "Sobre Nós" dá erro 500** e mostra o e-mail do técnico que fez o site. | H9 Erros / Goodwill | Link quebrado no rodapé de todas as páginas. Passa descuido e expõe dado de terceiro. |
| 3 | **O serviço técnico some.** O botão "Serviço autorizado" leva para outro domínio (decatecshop.com.br). Na home, "Serviço autorizado" é só um ícone com título, sem texto e sem ação. | Hierarquia visual / Modelo mental | Quem tem vazamento não acha como chamar um técnico. É o caminho que mais gera dinheiro. |
| 4 | **WhatsApp e telefone só no rodapé**, em texto pequeno, sem link clicável. | Lei de Fitts / Goodwill (informação escondida) | No celular, é preciso rolar ~9.000 px para achar o contato. |
| 5 | **Texto de rodapé "Copyrights © 2095"** e dados bancários de exemplo ("Agência 0000", "Nome do Correntista") no código da página. | Confiança | Sinais de site abandonado. |

## 3. Problemas de layout e hierarquia (severidade 3)

- **Cabeçalho pesado.** No desktop são 3 faixas (barra escura, logo, menu) = 250 px antes do conteúdo. No celular a barra de cima vira 4 botões grandes ("PÁGINA INICIAL", "CADASTRE-SE"…) que tomam a tela toda. *(Lei de Prägnanz, Hick)*
- **Carrossel na abertura.** 4 slides que trocam sozinhos; o primeiro fala de economia de água (Linkmatic, Hydra Duo, Balance), que não é o foco da loja. Um slide é imagem repetida com nome de arquivo "b555555555anner". Carrosséis são ignorados pela maioria (cegueira de banner). *(Atenção seletiva)*
- **Grande vazio branco** entre o carrossel e os produtos (~120 px no desktop, ~350 px no celular). Parece que a página terminou. *(Falso fundo)*
- **Vitrine sem título nem lógica.** 12 peças soltas, sem dizer o que são ("Mais vendidas"? "Destaques"?). Nomes cortados no meio: "Kit Conversor DECA Base Registro Docol ...". *(Reconhecer em vez de lembrar)*
- **Celular: cada produto ocupa a tela inteira.** A foto de uma peça pequena fica com 900 px de altura. A página vai a ~9.000 px. *(Responsivo / esforço)*
- **Fotos de produto sem padrão:** fundos diferentes, tamanhos diferentes, algumas borradas. *(Lei da similaridade)*
- **Botão "VER DETALHES" repetido 3 vezes por card** (ícone, link do título e botão). Leitor de tela lê tudo 3 vezes. *(H8 / acessibilidade)*
- **Selos de pagamento antigos** (Unibanco, Banco Real — bancos que não existem mais) e selo "Compra 100% segura" genérico. Tiram credibilidade em vez de dar.

## 4. Navegação e arquitetura (severidade 3)

- **Menu pelo nome interno, não pelo problema do cliente.** Itens como "BÁSICOS RESIDENCIAIS", "2515 LISA-2516 VCE-2511 VCR", "Max/Duo/Eco/Plus/Slim". O morador pensa "minha descarga vaza", não "2520 Luxo-2530 Master". *(H2 Linguagem do usuário, Modelo mental)*
- **Categorias misturam critério:** por cômodo ("Cozinha e Banheiro"), por peça ("Sifões"), por modelo ("2515 LISA"). Uma peça pode estar em 3 lugares. *(Esquema de organização)*
- **Busca escondida** num ícone de lupa. Para o encanador, que sabe o código (ex.: 4686874), a busca é o caminho nº 1. *(Flexibilidade, H7)*
- **"Cadastre-se" aparece 4 vezes** (barra, menu, newsletter, rodapé) — e cadastro não é o objetivo de quem chega. *(Hick, H8)*
- **"Videos" aparece duas vezes** no rodapé; "Sobre Nós" e "Conheça a Decatec" são a mesma coisa com nomes diferentes (e um deles quebrado). *(H4 Consistência)*
- **Sem rota para empresas e revendas,** embora a página institucional liste 18 tipos de clientes (hotéis, hospitais, condomínios…).

## 5. O que atrapalha a conversão

1. **Não existe CTA principal.** O que mais chama atenção são 12 botões azuis "VER DETALHES" — todos iguais. *(Von Restorff)*
2. **Preço escondido** ("Consulte-nos") sem dizer *como* consultar. Não há botão "Pedir preço pelo WhatsApp" na página do produto.
3. **Contato não clicável** (telefone sem `tel:`, WhatsApp sem link `wa.me`).
4. **Nenhuma prova de confiança visível**: tempo de mercado, "autorizado oficial", quantos clientes, avaliações. Tudo isso existe, mas está enterrado no texto institucional.
5. **Newsletter com promessa vaga**: "Cadastre-se e ganhe descontos incríveis" — sem dizer quanto, nem quando.
6. **Excesso de texto onde ele não ajuda** (página institucional com missão/visão/valores em blocos longos) e **falta de texto onde ajuda** (home e produto).

## 6. Acessibilidade (rápido)

- Textos de menu e títulos em CAIXA ALTA longa: difícil de ler.
- Texto cinza claro no rodapé (#999 sobre #eee) — contraste abaixo de 4,5:1.
- Imagens de pagamento com `alt="Clients"`; banner com alt "Banner repitido com tel de alphaville".
- Ícones sociais e setas do carrossel sem rótulo.
- Alvos de toque pequenos nos links do rodapé.

---

## 7. Análise dos textos (UX writing)

**Tom atual:** formal, técnico e repetitivo. Repete "Serviço Autorizado Deca Hydra, Decatec" em quase toda frase. Mistura grafias (Hydra / Hidra, Videos / Vídeos). Frases muito longas (a primeira frase de "Conheça a Decatec" tem **55 palavras**; o ideal é até 20).

**O que vale manter do tom:** seriedade, foco em "peça original", orgulho de ser autorizado. É uma empresa técnica e confiável — o texto deve soar como um bom técnico explicando: direto, educado, sem enfeite.

| Texto atual | Problema | Texto novo |
|---|---|---|
| "Seja bem-vindo, se você ainda não possui cadastro, clique aqui!" | Pede cadastro antes de ajudar. "Clique aqui" não diz nada. | **"Peças originais Deca e Hydra com envio para todo o Brasil"** |
| "Conheça algumas soluções Deca e Hydra para economizar água com design sem abrir mão do conforto." | Fala de produto, não do problema do cliente. 20 palavras sem verbo de ação. | **"Vazamento ou descarga com defeito? A gente resolve com peça original."** |
| "VER DETALHES" (×3 por card) | Genérico, repetido. | **"Ver peça"** (um só, no card todo) |
| "CONSULTE-NOS" (no lugar do preço) | Não diz como. | **"Pedir preço no WhatsApp"** (botão verde) + "Resposta em horário comercial" |
| "R$ 0,00" | Parece erro. | Não mostrar valor zerado. Mostrar preço real ou "Preço sob consulta". |
| "Serviço autorizado" (só título) | Sem explicação, sem ação. | **"Técnico Deca e Hydra na sua casa"** + "Conserto, instalação e manutenção com peça original e garantia." + botão **"Agendar visita"** |
| "Dúvidas, clique aqui!" | Vago. | **"Não sabe qual peça é a sua?"** + "Mande uma foto pelo WhatsApp que a gente identifica." |
| "Cadastre-se e ganhe descontos incríveis" | Promessa vaga ("incríveis"). | **"Receba dicas de manutenção e ofertas de peças"** + botão **"Quero receber"** |
| "BÁSICOS RESIDENCIAIS" | Jargão interno. | **"Peças para casa"** |
| "VÁLVULA HYDRA/CAIXA ACOPLADA" | Nome técnico. | **"Descarga (válvula e caixa acoplada)"** |
| "TORNEIRAS/REGISTROS/MISTURADORES" | Lista com barras, caixa alta. | **"Torneiras e registros"** |
| "Copyrights © 2095 Todos os direitos reservados a Decatec Serviços autorizado Deca e Hidra." | Ano errado, erro de grafia, concordância. | **"© 2026 Decatec — Serviço Autorizado Deca e Hydra"** |
| Nome de produto em caixa alta: "REPARO 4688224 MVS REGISTRO PRESSAO DECA 1416 3/4"" | Difícil de ler e de achar. | Padrão: **[O que é] + [para que modelo] + [código]** → "Reparo para registro de pressão Deca 1416 ¾" — cód. 4688224" |

**Regras de texto para o site novo:**

1. Fale com "você". A empresa fala como "a gente" ou "a Decatec".
2. Frases de até 20 palavras. Um assunto por frase.
3. Botão = verbo + coisa: "Pedir preço", "Agendar visita", "Falar no WhatsApp".
4. Sempre "Hydra" (nunca "Hidra"). Sempre "peça original".
5. Caixa alta só em rótulos curtos (até 3 palavras).
6. Termo técnico só com explicação ao lado: "reparo (o miolo da válvula)".
