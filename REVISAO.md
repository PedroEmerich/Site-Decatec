# Revisão do site novo

Feita em 07/12/2026 sobre a página inicial nova (`index.html`) e a `404.html`.
Duas partes: auditoria de acessibilidade (já corrigida no código) e crítica de design
comparada com a [crítica do site antigo](CRITICA.md).

---

## 1. Acessibilidade — WCAG 2.2 AA

### Como foi testado

| Camada | Ferramenta | Resultado |
|---|---|---|
| Varredura automática | axe-core 4, regras WCAG 2.0/2.1/2.2 A e AA + boas práticas, PC e celular | **0 violações** depois das correções |
| Teclado | Tab por toda a página no Chromium (PC e celular), Enter, Esc | Ordem lógica, sem armadilhas, foco sempre visível |
| Contraste | Cálculo das cores do CSS | Todos os textos ≥ 4,5:1 |
| Reflow | Tela de 320 px e espaçamento de texto aumentado (1.4.12) | Sem rolagem lateral, nada cortado |
| Toque | Medida de todos os links e botões no iPhone 13 | Todos ≥ 24 px (AA) |
| Leitor de tela | Árvore de acessibilidade: nomes, landmarks, títulos, regiões de status | OK. **Não testado em VoiceOver/NVDA de verdade** (ver pendências) |

### O que estava errado e foi corrigido

| # | Problema | WCAG | Gravidade | Correção |
|---|---|---|---|---|
| 1 | Contorno de foco latão sobre o marinho do topo e do rodapé: 2,3:1, quase invisível | 2.4.7, 1.4.11 | Alta | Foco em latão claro `#E6CF9A` nesses fundos (8,3:1) |
| 2 | No celular, a barra fixa (WhatsApp / Ligar) cobria o elemento que recebia foco | 2.4.11 | Alta | `scroll-padding-bottom` reserva o espaço da barra. Testado em 45 paradas de Tab: nenhuma coberta |
| 3 | 8 botões com o mesmo nome "Pedir preço": no leitor de tela não dá para saber de qual peça | 2.4.6, 2.4.4 | Média | Texto escondido: "Pedir preço de Reparo para válvula Hydra Duo 2545C" |
| 4 | A busca filtrava a lista sem avisar o leitor de tela (e a lista inteira era `aria-live`, o que lia tudo de novo) | 4.1.3 | Média | Região de status: "5 peças encontradas." / "Nenhuma peça encontrada." meio segundo depois de parar de digitar |
| 5 | Texto de exemplo da busca com 3,9:1 | 1.4.3 | Média | Cinza da paleta, 6,1:1 |
| 6 | Telefones e e-mails das lojas com área de toque de 20 px, um colado no outro | 2.5.8 | Média | Área de toque de 44 px |
| 7 | Barra fixa fora de qualquer landmark, com `aria-label` num `div` | 1.3.1 | Baixa | Vira `<aside aria-label="Contato rápido">` |
| 8 | Links de WhatsApp abrem nova aba sem aviso | 3.2.5 (AAA) | Baixa | "(abre em nova aba)" para leitor de tela |
| 9 | Rolagem suave mesmo para quem pediu menos movimento | 2.3.3 (AAA) | Baixa | Só com `prefers-reduced-motion: no-preference` |

### O que já estava certo

- `lang="pt-BR"`, um `h1`, títulos sem pular nível, landmarks (`header`, `nav`, `main`, `footer`).
- Link "Pular para o conteúdo".
- Desenho do topo com `role="img"` e título. Fotos de peça com `alt=""` (o nome está no texto ao lado).
- Busca com `<label>` visível.
- Janela de escolha da loja é `<dialog>` nativo: prende o foco, fecha com Esc e devolve o foco ao botão.
- Animação do desenho desligada com `prefers-reduced-motion`.

---

## 2. Crítica de design: antes × depois

### Teste dos 5 segundos

| | Site antigo | Site novo |
|---|---|---|
| O que é? | Não dá para saber. Banner de economia de água. | "Peças originais e conserto Deca e Hydra" |
| Ação principal? | Nenhuma. 12 botões "VER DETALHES" iguais. | "Falar no WhatsApp", em verde, cor usada só para contato |
| Onde clico primeiro? | Carrossel ou menu com códigos | WhatsApp ou "Buscar peça" |

### O que melhorou

| Problema no site antigo | Situação no site novo |
|---|---|
| Preço "R$ 0,00", "© 2095", bancos extintos, dados bancários de exemplo | Resolvido. "Preço sob consulta", ano certo, sem selos velhos |
| Serviço técnico escondido em outro domínio | Resolvido. Porta "Chamar um técnico" no topo e seção "Como funciona" |
| WhatsApp e telefone só no rodapé, sem link | Resolvido. Topo, abertura, cada peça, lojas e barra fixa no celular. Todos clicáveis |
| Menu com nomes internos ("2515 LISA-2516 VCE") | Resolvido. Menu curto e lista "Qual é o problema?" |
| Busca escondida num ícone | Resolvido. Campo visível, aceita código ou nome |
| Nomes de peça cortados e em caixa alta | Resolvido. Nome claro + código em destaque |
| Cabeçalho de 250 px, carrossel, vazio branco | Resolvido. Topo fino, sem carrossel |
| "Cadastre-se" 4 vezes | Resolvido. Sem cadastro na página |
| Celular: 1 produto por tela, ~9.050 px de altura | Melhorou: ~6.700 px, peças em lista compacta |
| Contraste baixo no rodapé, `alt="Clients"` | Resolvido (ver parte 1) |

### O que ainda falta (pela crítica do site novo)

| # | Problema | Princípio | Efeito |
|---|---|---|---|
| A | **Os links de categoria, dos 6 "problemas" e do rodapé levam ao site antigo**, com "R$ 0,00" e páginas velhas | Consistência (H4), Goodwill | Quem clica sai do site novo e cai nos problemas que a reforma resolveu. E quando o domínio for para a Vercel esses links quebram |
| B | **"Qual é o problema?" só oferece "Ver peças"** | Modelo mental | O morador com vazamento quer conserto, não catálogo. Falta a opção "Chamar técnico" em cada problema |
| C | **Toda ação de contato pede para escolher a loja** antes de abrir o WhatsApp | Excise (passo a mais) | Um toque a mais em cada contato. Para venda de peça pelo Brasil, a loja tanto faz |
| D | **Sem prova social**: nenhuma avaliação, foto da equipe ou da loja | Confiança | "24+ anos" e "2.000 peças" são números sem rosto. Fotos de peça do site antigo têm baixa resolução |
| E | **Horário de atendimento não aparece** ("respondemos em horário comercial") | Visibilidade (H1) | Quem chama à noite não sabe quando terá resposta |
| F | **Página ainda longa no celular** (~6.700 px; meta do briefing era ~3.000) | Prägnanz | "Por que comprar", "Empresas" e "Como funciona" repetem a mesma mensagem de confiança |
| G | Rodapé sem CNPJ e sem formas de pagamento | Confiança | Normal em loja séria; depende do cliente |
| H | Nenhuma medição (cliques no WhatsApp, buscas sem resultado) | — | Sem dados, não dá para saber se a reforma vende mais |

---

## 3. Lista final de ajustes, por prioridade

1. **Resolver os links para o site antigo** (A). Escolher com o cliente: páginas de categoria novas neste site, ou loja antiga num subdomínio (`loja.decatec.com.br`) com links trocados. *Bloqueia a troca do domínio.*
2. **Dar a opção de conserto em cada problema** (B): "Ver peças" e "Chamar técnico" lado a lado.
3. **Fotos reais e prova social** (D): equipe, fachada das 2 lojas, fotos de peça em fundo branco e com resolução maior, e 2 ou 3 avaliações do Google.
4. ✅ *Feito.* **Cortar o passo da escolha de loja** (C): pedir preço de peça vai direto para um WhatsApp central. A escolha fica só para visita técnica e "Ligar".
5. ✅ *Feito em parte: celular de ~6.700 para ~6.050 px; seções juntas; linha de horário pronta, esperando o cliente.* **Mostrar horário e encurtar o celular** (E, F): horário junto do botão de WhatsApp e nas lojas; juntar "Por que comprar" com "Empresas".
6. ✅ *Feito: Vercel Web Analytics; ativar no painel.* **Medir** (H): contar cliques em WhatsApp/Ligar e buscas sem resultado (ex.: Vercel Analytics, sem cookies).
7. **Teste com leitor de tela de verdade** (VoiceOver no iPhone e NVDA no Windows), 20 minutos. Os testes automáticos e de teclado passaram, mas não substituem isso.
8. CNPJ, formas de pagamento e logo em SVG, quando o cliente enviar (G).
