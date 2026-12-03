---
version: 1
slug: "src-pages-jogo-jsx"
primary_target: "src/pages/Jogo.jsx"
related_targets: ["src/components/GameStory.jsx","src/components/game-story.css","src/pages/game.css"]
name: "DrainMaster — história e partida"
description: "Sistema visual restrito à narrativa por rolagem e à seção de jogo em /jogo."
colors:
  page: "#F7FAFC"
  ink: "#0F1C34"
  accent: "#57BEE6"
  highlight: "#FFCAAF"
  muted: "#526779"
  line: "#d2dfe8"
  on-story: "#ffffff"
typography:
  display:
    fontFamily: "Playfair Display, serif"
    fontSize: "clamp(56px, 10.5vw, 160px)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-.035em"
  story-headline:
    fontFamily: "Playfair Display, serif"
    fontSize: "clamp(38px, 5.8vw, 88px)"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-.03em"
  story-body:
    fontFamily: "Outfit, sans-serif"
    fontSize: "clamp(17px, 1.5vw, 21px)"
    lineHeight: 1.55
  control:
    fontFamily: "Outfit, sans-serif"
    fontSize: "14px"
    fontWeight: 600
spacing:
  page-gutter: "5%"
---

# /jogo — história controlada pela rolagem

Modo Experience. O público, a finalidade educativa e a identidade da home estão em PRODUCT.md. O usuário definiu a composição após rejeitar as duas rodadas de propostas: vídeo da história como hero, progresso ligado ao scroll, textos durante a sequência e jogo após seu final. Essa decisão substitui todas as imagens propostas anteriormente; nenhuma delas é uma composição aprovada.

Contrato: a história original é o foco do primeiro viewport. Playfair Display nos títulos, Outfit nos textos, paleta da home e header/footer compartilhados. A rolagem determina o instante do vídeo; sem rolagem, sem avanço; ao subir, a história retrocede. A abertura ocupa 460svh no desktop e 420svh no celular, com vídeo sticky de 100svh. A partida vem imediatamente depois. A partida sucede a narrativa, sem atalho antecipado. Movimento reduzido troca a narrativa animada por vídeo com controles nativos e texto no fluxo.

Conteúdo confirmado: vídeo de dez segundos, extraído com checksum verificado de `Jogo.pck`, mostra rio limpo, chuva, resíduos e recuperação. O cenário é fictício. Mecânica descrita no projeto: comprar barcos, recolher lixo, vender e ampliar a frota. Não há métricas ou resultados reais inventados. A sincronização de progresso não é anunciada como concluída.

Fontes da implementação: `src/components/GameStory.jsx`, `src/components/game-story.css`, `src/pages/Jogo.jsx`, `src/pages/game.css`. Header e footer continuam compartilhados. O header mantém os textos claros sobre a história para contraste. O HTML do Godot desliga somente foco automático de inicialização. Vídeo e poster estão em `public/story`, com origem registrada em `sources.json` e metadados no poster.

Pontos a verificar: vídeo avança e retrocede; currentTime permanece estável ao parar; frames carregam; textos acompanham a história; sem overflow horizontal; atalho e links; guia; tela cheia; limpeza ao mudar de rota; movimento reduzido e erro no vídeo. Validação automatizada local: `.impeccable/review/story-validation.cjs`; exige Playwright no ambiente de revisão, não nas dependências do aplicativo. Evidências em `.impeccable/review/story-*`.

## Overview

Este registro documenta somente a implementação de `/jogo`; não substitui o sistema da autenticação nem cria uma nova identidade global. A história original ocupa o primeiro viewport e dá lugar à partida. A paisagem é material do próprio jogo, enquanto texto e controles mantêm a tipografia e as cores da home. O contrato está no comentário `user-pinned-scroll-story` de `index.html`.

O sistema construído usa uma sequência contínua, títulos grandes sobre o vídeo e uma seção de partida clara. A ajuda fica em um elemento `details` na própria página, sem modal. Header e footer reutilizam os componentes compartilhados. As propostas de composição anteriores permanecem descartadas.

## Colors

O azul escuro dá fundo à história, ao canvas e ao atalho “Ir direto ao jogo”; texto branco mantém a leitura sobre a narrativa. O atalho tem fundo opaco, sem depender da luminosidade de cada quadro. Na partida, o fundo claro separa o conteúdo da história, com textos auxiliares em `muted` e divisórias em `line`. O ciano identifica foco e o indicador de avanço da narrativa; o pêssego identifica a ação de entrar na partida e muda para ciano no hover.

Os valores normativos deste escopo estão no frontmatter e vêm das variáveis globais de `src/index.css`, além dos tons auxiliares presentes em `game.css`. Não extrapolar os tokens da autenticação para esta superfície.

## Typography

Playfair Display, em peso 700, serve ao nome do jogo, aos títulos dos capítulos e ao título da partida. Outfit serve aos parágrafos, ao guia, ao estado da conta, aos links e aos controles. O título da partida usa `clamp(36px, 4.5vw, 64px)`, com entrelinha 1.1; a descrição usa 18px no desktop e 16px no layout compacto.

Até 600px, o nome do jogo usa `clamp(42px, 12vw, 72px)` e os títulos da história usam `clamp(34px, 9vw, 52px)`. A descrição da história tem limite de 560px no desktop e 33ch no celular. Em movimento reduzido, o nome usa `clamp(48px, 7vw, 90px)` e os capítulos usam `clamp(28px, 4vw, 42px)` antes dos ajustes móveis aplicáveis.

**Regra de continuidade tipográfica.** A narrativa muda de cena, mas conserva as funções tipográficas da home; a fonte própria do conteúdo renderizado pelo Godot não redefine a tipografia do site.

## Layout

A área da história mede 460svh, reduzida para 420svh até 600px. O palco fica sticky em `top: 0`, com altura de 100svh. O vídeo cobre esse palco; no celular, seu recorte usa `object-position: 52% center`. Os capítulos ficam junto à margem inferior esquerda, com gutters de 5%; a base do bloco fica a 18% do palco no desktop e a 19% no celular.

A seção da partida tem largura máxima de 1560px, padding de 80px 5% 88px e margem de rolagem superior de 76px. Seu título e o link do guia compartilham uma linha no desktop e se empilham até 700px. O canvas usa proporção 16:9; o iframe é absoluto e contido no próprio canvas. O guia usa duas colunas de instruções no desktop e uma até 700px. A mesma faixa compacta reduz o padding da seção para 48px 5% 56px e empilha estado da conta e links finais.

**Regra do quadro parado.** A posição do scroll determina o instante do vídeo; não há reprodução automática nem tween de recuperação. Ao parar a rolagem, o instante permanece estável. Rolar para cima retrocede.

Com movimento reduzido ou erro do vídeo, a história passa ao fluxo normal, sem palco sticky nem vínculo entre scroll e tempo. O espaço de 72px para o header pertence ao padding do contêiner do palco; o vídeo não recebe padding ou margem e mantém toda a largura em 16:9. Em movimento reduzido há controles nativos. Em erro há mensagem e acesso direto à partida.

## Elevation & Depth

Esta superfície não acrescenta sombras. A profundidade da história vem do vídeo e de uma camada de contraste escura sobre ele, mais forte na base do texto. O indicador ciano fica na borda inferior. O header conserva o tratamento compartilhado de transparência e blur; seus textos ficam claros enquanto ele está sobre a história. A partida separa áreas por fundo e divisórias finas.

## Shapes

O palco ocupa o viewport sem moldura. A ação final tem cantos de 10px. O canvas usa cantos de 14px e os remove em tela cheia. O botão de tela cheia é circular, com alvo de 44×44px, posicionado acima do iframe. O guia é uma faixa aberta delimitada por linhas, não uma grade de cartões.

## Components

**História por rolagem.** `GameStory` mantém o vídeo pausado e usa ScrollTrigger para converter progresso em `currentTime`, limitado ao último quadro útil. Buscas são agrupadas por `requestAnimationFrame` e retomam o último destino após `seeked`. Os quatro capítulos alternam opacidade e deslocamento vertical de até 24px; conteúdos invisíveis ficam `inert` e `aria-hidden`. O indicador inferior representa o mesmo progresso. A limpeza remove callbacks, listeners e o contexto GSAP ao sair da rota.

**Acesso à partida.** O usuário removeu o atalho antecipado “Ir direto ao jogo”. O último capítulo mantém a ação pêssego para a âncora da partida. A seção de destino aceita foco programático com `tabIndex=-1`. O link “Consultar o guia” abre o `details` antes de levar à sua âncora. Links e botões têm foco ciano de 3px, afastado 5px.

**Rolagem suave.** Lenis, já instalado no projeto, suaviza a roda do mouse com duração de .9s e âncoras com offset de -80px. Os eventos de scroll atualizam o ScrollTrigger. Dentro do canvas e do menu móvel, os controles retêm sua interação nativa. Tela cheia pausa o Lenis; sair retoma a rolagem. Movimento reduzido desativa essa suavização. A instância e os listeners são removidos ao sair da rota.

**Partida e tela cheia.** O iframe só é montado quando 10% do canvas entra na viewport; o controle “Carregar partida” também permite inicialização explícita. O botão da página expande o contêiner da partida. A política do iframe nega tela cheia automática, e o HTML do export desativa somente o foco automático de inicialização. A interação por clique permanece no jogo. A interface informa a conexão da conta sem prometer sincronização de progresso concluída.

**Vídeo e poster.** `public/story/game-history.mp4` é uma adaptação H.264 sem áudio do recurso original `res://videos/Animated_river_landscape_transformation_sequence._20261015090004.ogv`, extraído de `public/drainmaster-game/Jogo.pck`. Tem 10 segundos, 1280×720, 24fps e keyframes a cada seis quadros. `poster.jpg` é o primeiro quadro. `public/story/sources.json` registra origem e SHA-256; o poster contém procedência incorporada. O autor original não foi identificado pelo export fornecido. O cenário não é uma filmagem real de Caraguatatuba.

## Do's and Don'ts

- Preservar o vínculo reversível entre rolagem, vídeo e textos; não converter essa abertura em autoplay.
- Manter a alternativa de movimento reduzido com vídeo inteiro e controles nativos.
- Reutilizar o header e o footer; não levar o layout da narrativa para as outras rotas.
- Conservar o aviso de dependência da sincronização e não inventar pontuações, resultados ou métricas de jogo.
- Não apresentar a paisagem ilustrada como registro real da cidade nem atribuir autoria desconhecida.

Atualizacao de desempenho: o tempo procurado e quantizado aos quadros originais de24fps. Busca repetida pelo mesmo quadro e atualizacoes redundantes de atributos acessiveis foram evitadas. Nao ha tween de recuperacao do video: ele continua pausado e ligado a posicao real da rolagem.

Restauracao solicitada: video original sem interpolacao nem aumento de compressao. Mantidos Lenis, texto sincronizado e pausa ligada ao scroll.
