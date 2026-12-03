# DrainMaster API e integração

Backend NestJS 11 / Prisma 7 / MySQL. Execute os comandos na raiz do repositório com Node 22.12+ e MySQL 8. No PowerShell com scripts desabilitados, use `npm.cmd`.

## Executar

```powershell
npm.cmd ci
npm.cmd --prefix backend ci
Copy-Item backend/.env.example backend/.env
# Preencha DATABASE_URL e JWT_SECRET no arquivo local; não versione segredos.
npm.cmd --prefix backend run setup
npm.cmd --prefix backend run dev
# Em outro terminal:
npm.cmd run dev
```

DATABASE_URL usa `mysql://USUARIO:SENHA@localhost:3306/drainmaster`. Crie o banco antes. Gere JWT_SECRET com `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. O Vite encaminha `/api` para a porta 3000. Em produção configure VITE_API_URL na compilação, FRONTEND_ORIGIN no backend, HTTPS e TLS no MySQL.

A migração `20261112000000_account_security` é aditiva e mantém usuários existentes. Não foi aplicada nesta entrega: esta cópia não contém `.env` com credenciais. Os testes usam persistência simulada, inclusive o contrato HTTP com servidor NestJS real.

## Rotas

### Comandos simplificados

Se a recuperação de senha falhar, confirme que a API está em execução. O envio SMTP tem limites de conexão, saudação e inatividade de 5 segundos; falhas de envio retornam HTTP 503. A interface distingue tempo de resposta esgotado de falha de conexão. Redes que bloqueiam as portas SMTP podem impedir o envio mesmo com credenciais corretas. Alterações no `.env` exigem reiniciar a API.

Execute dentro de `backend` (`cd backend`). No PowerShell, use `npm.cmd` se `npm` estiver bloqueado.

| Comando | O que faz |
| --- | --- |
| `npm run setup` | Aplica migrações sem reset, compila e executa o seed |
| `npm run migrate` | Solicita confirmação, apaga TODOS os dados do banco configurado, reaplica migrações, compila e executa o seed |
| `npm run seed` | Aplica migrações pendentes sem reset, compila e insere exemplos ausentes, preservando registros existentes |
| `npm run dev` | Compila e inicia a API |
| `npm run studio` | Abre o editor visual do banco |
| `npm run db:migrate -- --name nome_da_alteracao` | Cria uma migração durante o desenvolvimento |
| `npm run db:deploy` | Aplica migrações existentes sem seed e sem reset |

`seed.js` cria seis contas fictícias (admin, iniciante, jogador, avancado, desativado e bloqueado em `example.com`) e oito itens do jogo. Senha de demonstração: `DrainMasterDemo2026!`. Não cria saves nem fixtures do carrinho; para esses exemplos adicionais, consulte o mockup SQL. Contas e itens existentes não são sobrescritos. O bloqueio da conta bloqueada dura 15 minutos a partir da criação.

Configure `backend/.env` e disponibilize o MySQL antes de executar. O seed e o reset são bloqueados com `NODE_ENV=production`. Em produção, use `db:deploy`, `build` e `start`. O comando `dev` nunca reseta o banco. Para executar os comandos a partir da raiz, use `npm.cmd --prefix backend run NOME_DO_COMANDO`.

### Tabela preparada para a loja

O modelo `ShopItem` em `prisma/schema.prisma` representa o catálogo de ferramentas e melhorias do jogo, na tabela MySQL `shop_items`.

| Campo | Finalidade |
| --- | --- |
| id | UUID do item |
| code | Código único e estável para identificar o item no jogo |
| name / description | Nome e descrição do produto |
| imageUrl | Endereço opcional da imagem |
| pricePoints | Preço inteiro em pontos, sem valores negativos |
| requiredLevel | Nível mínimo concluído para desbloquear o item; 0 libera desde o início |
| isActive | Permite retirar o item do catálogo sem apagá-lo |
| createdAt / updatedAt | Datas de criação e atualização |

A migração `20261112000100_create_shop_items` cria a tabela. Aplique com `npm.cmd --prefix backend run db:deploy` depois de configurar `backend/.env`. A tabela ainda não foi criada no banco deste ambiente, pois esta cópia não possui `.env`.

Para o radar citado nos requisitos, configure `requiredLevel = 1`. A futura operação de compra deverá verificar no servidor o nível concluído e o saldo do jogador. Esta tabela é somente o catálogo: compras, inventário, saldo e rotas da loja serão implementados na etapa da loja.

Todas abaixo de `/api`. Rotas autenticadas recebem `Authorization: Bearer TOKEN`.

| Método | Rota | Acesso e corpo |
| --- | --- | --- |
| POST | auth/register | Público: name, email, password (12–128 caracteres) |
| POST | auth/login | Público: email, password; retorna access_token e expires_in |
| GET | auth/me | Autenticado: perfil sem hash |
| PATCH | users/me | Autenticado: name, avatarUrl (HTTPS ou null) |
| POST | auth/logout | Invalida todas as sessões da conta |
| POST | auth/change-password | currentPassword, password; invalida sessões |
| DELETE | users/me | password; exclui usuário e progresso em cascata |
| POST | auth/forgot-password | email; envia link com validade de 15 minutos |
| POST | auth/reset-password | token, password; uso único, invalida sessões |
| GET / PUT | game/progress | Autenticado; PUT recebe `{ "state": { ... } }` |

Contas novas são PLAYER. Um operador do banco pode promover uma conta existente para ADMIN via Prisma Studio; o cadastro público não aceita role. Não há interface para promover contas.

## Autenticação

Cinco falhas consecutivas bloqueiam a conta por 15 minutos; há também limite por IP. Senhas usam Argon2id. JWT dura 15 minutos por padrão. A versão de token é conferida no banco em cada acesso, permitindo invalidar sessões. O frontend mantém o token em memória: recarregar a página exige login. Logout limpa o estado local mesmo em falha de rede; nessa situação o servidor pode continuar aceitando o token até expirar.

Para recuperação de senha configure SMTP_URL e MAIL_FROM. Sem SMTP a rota retorna 503 e não simula envio. O link usa fragmento de URL, removido ao abrir a tela, e apenas o hash do token é armazenado. Envio real não foi testado. A foto é um endereço HTTPS; não existe upload de arquivos.

## Integração Godot

A página `/jogo` aceita somente mensagens do iframe atual e da própria origem. Não transmite JWT ao iframe.

1. Depois de instalar o listener para restauração, o jogo envia `window.parent.postMessage({ type: 'drainmaster:ready' }, window.location.origin)`.
2. A página lê a API e responde `{ type: 'drainmaster:restore', state }`; state pode ser null.
3. Para salvar, o jogo envia `{ type: 'drainmaster:save', state: { ... } }` para a mesma origem.
4. O jogo deve validar origem e remetente (`window.parent`) ao receber restauração. Envie apenas o estado serializável necessário e limite o tamanho a menos de 16 KB.

**O export atual não implementa esse protocolo.** É necessário alterar os scripts Godot e exportar novamente. O repositório contém Jogo.pck/wasm, sem fonte Godot. O backend armazena um save privado, não verifica pontuação: não é adequado publicar ranking ou validar compras com esse estado enviado pelo cliente. Não foram criadas pontuações fictícias. Mecânicas de coleta, transporte, mercado e loja permanecem responsabilidade do jogo.

## Cobertura e pendências dos PDFs

Implementados: autenticacao por senha, bloqueio, revogacao, recuperacao via SMTP, perfil, exclusao, armazenamento privado do progresso, ponte frontend/Godot preparada e moderacao de jogadores. O painel /admin mostra contagem de contas e saves; nao mede visitas ou sessoes de jogo.

Ainda pendentes: OAuth Google/Facebook (credenciais e implementação do fluxo), moderação de usuários e relatórios de engajamento, data de nascimento no cadastro, loja/regras e sincronização efetiva do jogo. O frontend informa que login social não está configurado. Não considerar esta entrega implementação integral dos dois PDFs.

## Validação

`npm.cmd --prefix backend test` compila e executa dez testes: validação, normalização, hash, duplicidade, JWT, contrato HTTP frontend/NestJS, bloqueio e expiração, revogação, exclusão, reset expirado e uso único. Persistência simulada. Execute `npm.cmd run build` para compilar o frontend. Integração real MySQL/SMTP/OAuth e inspeção visual em navegador ainda exigem validação.

Referências oficiais: [autenticação NestJS](https://docs.nestjs.com/security/authentication), [ValidationPipe](https://docs.nestjs.com/techniques/validation).


## Estrutura e responsabilidades

O recurso de notícias foi removido: não há página, links, módulo nem rotas `/api/news`. A migração histórica e o modelo legado `Article` com `@@ignore` foram preservados para evitar apagar dados existentes; esse modelo não é exposto pelo cliente Prisma.

A organiza??o segue os m?dulos de funcionalidade da documenta??o do NestJS:

```text
backend/
  prisma/                 Schema e migra??es do banco
  src/
    main.ts               Inicializa??o HTTP, CORS, valida??o e prefixo /api
    app.module.ts         Composi??o dos m?dulos e limite global de requisi??es
    config/               Valida??o das vari?veis de ambiente
    prisma/               PrismaModule e servi?o de conex?o compartilhado
    auth/                 Login, cadastro, sess?o, senha e guards
      dto/                Contratos de entrada de autentica??o
      guards/             AuthGuard e AdminGuard
    users/                Edi??o de perfil e exclus?o da pr?pria conta
      dto/
      dto/
      dto/
    game/                 Leitura e grava??o do progresso privado
      dto/
    admin/                Modera??o e contagens administrativas
      dto/
    generated/            Cliente Prisma gerado; n?o editar
  test/                   Testes de seguran?a e contratos HTTP
```

Cada dom?nio possui `*.module.ts`, `*.controller.ts`, `*.service.ts` e `dto/`. Controllers recebem dados HTTP e delegam opera??es aos services. Services concentram as opera??es do dom?nio. DTOs validam entradas. M?dulos declaram depend?ncias e limitam os providers exportados. PrismaModule exporta a conex?o; AuthModule exporta autentica??o e autoriza??o para os m?dulos que as utilizam. O AppModule comp?e a aplica??o, sem concentrar os services de todos os dom?nios.

AuthGuard verifica JWT, conta ativa e versao do token. AdminGuard exige ADMIN depois de AuthGuard. Parametros de identificacao na moderacao usam ParseUUIDPipe.

As altera??es de perfil e exclus?o passaram de `/api/auth/me` para `/api/users/me`; o frontend foi atualizado. `GET /api/auth/me` continua sendo a consulta da identidade da sess?o. As demais URLs foram preservadas. Esta reorganiza??o n?o altera o schema nem exige uma nova migra??o.

Use `npm.cmd --prefix backend run format` para formatar e `npm.cmd --prefix backend run format:check` para conferir o padr?o. O cliente Prisma gerado ? ignorado. O teste `modules-api.test.cjs` carrega o AppModule completo com banco simulado e verifica resolu??o de depend?ncias, permiss?es e contratos de rotas.

Refer?ncias: [m?dulos](https://docs.nestjs.com/modules), [controllers](https://docs.nestjs.com/controllers), [providers](https://docs.nestjs.com/providers).

## Mockup SQL

Estrutura e dados ficticios portateis ficam em `mockup/drainmaster.sql`. Leia `mockup/README.md` para importar, acessar as contas de demonstracao e regenerar os exemplos. O SQL inclui usuarios, progresso, itens do jogo e fixtures JSON do catalogo e carrinho da loja visual.

ONGs foram removidas da interface, da administracao e da API. O modelo legado `Organization` foi marcado com `@@ignore`, preservando tabelas preexistentes sem expor acesso no cliente Prisma. O mockup nao cria nem preenche ONGs ou noticias.
