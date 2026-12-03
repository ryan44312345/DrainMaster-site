# /jogo — história controlada pela rolagem

Modo Experience. O público, a finalidade educativa e a identidade da home estão em PRODUCT.md. O usuário definiu a composição após rejeitar as duas rodadas de propostas: vídeo da história como hero, progresso ligado ao scroll, textos durante a sequência e jogo após seu final. Essa decisão substitui todas as imagens propostas anteriormente; nenhuma delas é uma composição aprovada.

Contrato: a história original é o foco do primeiro viewport. Playfair Display nos títulos, Outfit nos textos, paleta da home e header/footer compartilhados. A rolagem determina o instante do vídeo; sem rolagem, sem avanço; ao subir, a história retrocede. A abertura ocupa 460svh no desktop e 420svh no celular, com vídeo sticky de 100svh. A partida vem imediatamente depois. Atalhos permitem pular a história. Movimento reduzido troca a narrativa animada por vídeo com controles nativos e texto no fluxo.

Conteúdo confirmado: vídeo de dez segundos, extraído com checksum verificado de `Jogo.pck`, mostra rio limpo, chuva, resíduos e recuperação. O cenário é fictício. Mecânica descrita no projeto: comprar barcos, recolher lixo, vender e ampliar a frota. Não há métricas ou resultados reais inventados. A sincronização de progresso não é anunciada como concluída.

Fontes da implementação: `src/components/GameStory.jsx`, `src/components/game-story.css`, `src/pages/Jogo.jsx`, `src/pages/game.css`. Header e footer continuam compartilhados. O header mantém os textos claros sobre a história para contraste. O HTML do Godot desliga somente foco automático de inicialização. Vídeo e poster estão em `public/story`, com origem registrada em `sources.json` e metadados no poster.

Pontos a verificar: vídeo avança e retrocede; currentTime permanece estável ao parar; frames carregam; textos acompanham a história; sem overflow horizontal; atalho e links; guia; tela cheia; limpeza ao mudar de rota; movimento reduzido e erro no vídeo. Validação automatizada local: `.impeccable/review/story-validation.cjs`; exige Playwright no ambiente de revisão, não nas dependências do aplicativo. Evidências em `.impeccable/review/story-*`.
