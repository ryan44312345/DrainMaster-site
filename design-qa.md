# Loja DrainMaster — validação do frontend

final result: passed

Escopo: `/loja`, seu acesso pela navegação principal e o fluxo demonstrativo de catálogo, produto, carrinho e revisão da compra. Não representa validação de uma operação comercial real.

## Referência e comparação

- Fonte selecionada pelo usuário: https://hanssen-template.framer.website/ e `src/ref/hanssen-template_framer_website.html`.
- Capturas comparadas no mesmo quadro: `.impeccable/review/comparison-desktop.png` e `.impeccable/review/comparison-mobile.png`.
- Desktop: 1440 × 1000 CSS px, deviceScaleFactor 1. Celular: 390 × 844 CSS px, deviceScaleFactor 1.
- Composição preservada: duas colunas iguais, fotografia fixa à esquerda, apresentação e atalhos à direita, faixa de navegação do catálogo, imagens 3:4 com etiquetas recortadas, rodapé na coluna direita.
- Medidas no desktop: margem/vão de 12px; colunas de 702px; imagem de destaque com 976px de altura; apresentação de 333px contra aproximadamente 332px na referência; cartões de 345 × 460px.
- No celular: destaque de 408px, apresentação de aproximadamente 268px e galeria de uma coluna. Categorias disponíveis no menu.
- Diferenças intencionais: conteúdo comercial demonstrativo, seis produtos, preços, busca, carrinho e diálogos; fontes Outfit e Playfair Display e cores da página principal DrainMaster. Não se pretende copiar os produtos, a marca ou as fotografias da Hanssen.

## Verificação funcional

Playwright autorizado pelo usuário. Resultado registrado em `.impeccable/review/shop-tests.json`.

- Catálogo com seis produtos e todas as imagens carregadas.
- Destaques: anterior, próximo e seleção por indicador.
- Categorias, busca sem distinção de acentos, estado vazio, limpeza e ordenação por preço.
- Produto: seleção de tamanho e quantidade; confirmação ao adicionar.
- Carrinho: soma em centavos, mudança de quantidade, remoção, estado vazio e persistência após recarregar.
- Finalização: revisão explicitamente identificada como simulação; sem pedido enviado ou pagamento.
- Navegação móvel da página principal até a loja; acesso às categorias e ao carrinho em 320px.
- Sem rolagem horizontal em 320, 390, 768, 1024 e 1440px.
- Diálogos nativos, fechamento por Escape, restauração de foco e opção de movimento reduzido conferidos. Não foi realizada auditoria completa com tecnologias assistivas.
- Nenhum erro JavaScript de página durante os testes.
- `npm.cmd run build`: passou. O Vite mantém um aviso sobre o tamanho do pacote JavaScript do projeto.

## Ajustes e confirmação

A primeira inspeção identificou a necessidade de manter o menu móvel rolável dentro da imagem e acomodar a marca em 320px. Ambos foram ajustados e os testes foram repetidos. A navegação principal também recebeu acesso móvel à loja. As capturas finais foram comparadas à referência em conjunto, com estados adicionais de produto e carrinho inspecionados em tamanho legível.

Revisão independente Impeccable: **ship**, sem achados materiais nos artefatos fornecidos. O revisor inspecionou as capturas, o código e os resultados registrados; não executou novamente o navegador.

## Limites da entrega

Produtos, fotografias e preços são ilustrativos, identificados dessa forma na interface. O catálogo fica em `src/lib/shop-catalog.js`; as fotografias são locais, com origens registradas em `public/shop/sources.json` e metadados incorporados. O carrinho usa armazenamento local validado e não depende de conta. Estoque, frete, pedidos e pagamento reais não estão integrados.

## Atualização — rolagem e zoom

Rolagem suave da loja com Lenis (dependência existente), com pausa ao abrir diálogos e limpeza ao sair da rota. Zoom de 5,5% nas imagens dos cartões e 3,5% no destaque, em 0,8s, somente para ponteiro fino com hover. Toque e preferência de movimento reduzido mantêm imagens estáticas; mudanças nessa preferência são atendidas sem recarregar.

Playwright: zoom e retorno conferidos sem deslocamento dos cartões; rolagem de roda intermediária de 281px até o destino de 600px; fundo bloqueado com diálogo aberto; atalhos móveis alinhados à margem de 12px; desativação/recriação de Lenis por movimento reduzido; limpeza na navegação. Sem erros de JavaScript. Capturas desktop e celular em `.impeccable/review/shop-motion-desktop.png` e `shop-motion-mobile.png`. Build aprovado. Esta atualização teve verificação direta, sem uma nova revisão independente.
