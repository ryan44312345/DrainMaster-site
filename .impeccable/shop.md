# Loja DrainMaster — contrato da superfície

- Rota: `/loja`. Modo: Operate, com catálogo conduzido por fotografia.
- Solicitação: criar uma loja de produtos, usando o mesmo layout da referência Hanssen, com fontes e cores da página principal DrainMaster. Playwright autorizado pelo usuário.
- Referências: `src/ref/hanssen-template_framer_website.html`, `https://hanssen-template.framer.website/`, `src/index.css`, `src/components/Hero.jsx` e captura da página principal em `review/home-desktop.png`.
- Composição confirmada por DOM: margem e vão de 12px; duas colunas iguais; fotografia fixa à esquerda, altura da janela menos 24px; apresentação e cinco atalhos à direita; faixa de catálogo com 65px; galeria com duas colunas de proporção 3:4; recortes arredondados nas etiquetas. Em 1440px: colunas de 702px, cartões de 345 × 460px, apresentação de aproximadamente 332px.
- No celular: fotografia de 408px, apresentação abaixo, atalhos transferidos ao menu, galeria em uma coluna, como na referência.
- Tipografia: Outfit para interface; Playfair Display para marca e títulos, conforme a página principal. Cores base: `#f7fafc`, `#0f1c34`, `#57bee6`, `#577590`, `#ffcaaf`. Superfícies auxiliares em tons desses azuis.
- Não substituir layout por novas direções. A referência já é a direção selecionada; não produzir composições alternativas.
- Catálogo temporário: seis produtos demonstrativos com fotografias ilustrativas locais; valores ilustrativos. O usuário foi consultado sobre os produtos reais. Não apresentar vendas, estoque, pagamentos ou políticas fictícias como disponíveis.
- Fluxo: abrir produto, selecionar tamanho e quantidade, adicionar ao carrinho, alterar/remover itens, persistir no navegador, revisar uma simulação explicitamente identificada. Não coletar dados pessoais nem pagamentos.
- Escopo: frontend da loja e entrada pela navegação existente. Preservar as alterações de backend e autenticação já em andamento no workspace.
