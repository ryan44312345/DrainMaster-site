# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Moradores de Caraguatatuba que buscam entender, se informar e mitigar os impactos das chuvas e enchentes na região.

## Product Purpose
O objetivo principal é a conscientização da população sobre os problemas de drenagem da cidade e a apresentação de soluções possíveis. O projeto também servirá futuramente como portal para abrigar um jogo educativo sobre o tema.

## Positioning
Uma iniciativa local, educativa e encorajadora que traduz problemas de infraestrutura urbana complexa em informações acessíveis, voltada exclusivamente para a realidade de Caraguá.

## Operating Context
O site será acessado via navegadores (mobile e desktop) por cidadãos comuns, seja para fins educativos, campanhas locais ou busca de informações preventivas.

## Capabilities and Constraints
- Página do jogo: vídeo original da história como hero, tempo vinculado à rolagem suave com Lenis, textos durante a sequência e partida após o final. Rolar para cima retrocede; parar de rolar mantém o quadro. Header e footer preservados. Botão antecipado “Ir direto ao jogo” removido a pedido do usuário; ação para entrar na partida apenas ao final da história. Movimento reduzido usa rolagem nativa e controles de vídeo.
- Header e footer da home são compartilhados por todas as rotas. Páginas claras usam header com fundo claro e texto escuro; links de seção retornam à home. Na loja, o destaque continua sticky abaixo do header e o footer comum vem após o catálogo.
- Tipografia de todas as páginas segue a home: Playfair Display em títulos principais e de seção; Outfit no corpo, subtítulos de itens, navegação e formulários. Preservar os layouts, cores e comportamentos em ajustes tipográficos. Esta preferência substitui a restrição anterior de Outfit como única fonte na autenticação.
- Loja: preservar o layout atual com destaque fixo à esquerda e catálogo que rola à direita no desktop. Aproximar fontes, cores e estados da identidade da home; manter a adaptação móvel e os controles existentes. Catálogo, preços e checkout são demonstrativos.
- Login e cadastro seguem a referencia visual fornecida pelo usuario: fotografia de Caraguatatuba a esquerda e formulario branco a direita. No cadastro, acrescentar nome de usuario e confirmar senha. A fotografia fornecida pelo usuario tem sua marca de autoria preservada.
- Autenticacao por e-mail e senha integrada a API NestJS/Prisma/MySQL. Nome de usuario corresponde ao campo `name` da API, sem identificador unico adicional. Google e Facebook ainda nao possuem OAuth configurado.
- O foco atual está na página principal de conscientização (Soluções, Onde Ocorre, Como Resolver).
- A integração com a página do jogo ocorrerá em uma etapa posterior.
- Desenvolvido em ambiente Web moderno utilizando React, Vite, TailwindCSS e GSAP para interações.

## Brand Commitments
- Tom de voz: Otimista, acessível e claro.
- A comunicação deve evitar alarmismo e pânico, focando na esperança e em soluções práticas.

## Evidence on Hand
- Sistema visual preexistente com uso de tipografia forte (Playfair Display, Outfit) e paleta baseada em contrastes (Azul, Laranja/Amarelo, Branco).
- Soluções embasadas: Piscinões e Reservatórios, Jardins de Chuva, Desassoreamento.
- Recursos de mídia (fotografias e ícones Lucide) integrados na interface.

## Product Principles
1. **Acessibilidade de Informação:** Traduzir termos técnicos da engenharia e urbanismo para a linguagem do dia a dia do morador.
2. **Visão de Solução:** Focar em como mitigar os problemas e modernizar a cidade, mantendo uma abordagem otimista e voltada ao futuro.
3. **Preparação para o Lúdico:** Projetar a interface para que a futura introdução do jogo faça sentido dentro do universo de conscientização.
