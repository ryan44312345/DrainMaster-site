-- DrainMaster: estrutura e dados ficticios para MySQL 8+ / InnoDB.
-- Selecione um banco vazio ou migrado antes de executar; este arquivo nao escolhe banco.
-- Uso local/demonstracao. Todas as contas usam a senha publica: DrainMasterDemo2026!
-- Reimportar preserva registros ja existentes: nao sobrescreve nem apaga dados.
-- DDL nao e transacional no MySQL; somente os INSERTs abaixo usam transacao.
-- Nao inclui noticias, ONGs, credenciais reais ou tokens ativos de recuperacao.
-- Veja README.md para importacao, migracoes Prisma e limites destes exemplos.

SET NAMES utf8mb4;

-- CreateTable
CREATE TABLE IF NOT EXISTS `users` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(254) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `disabled` BOOLEAN NOT NULL DEFAULT false,
    `role` VARCHAR(16) NOT NULL DEFAULT 'PLAYER',
    `avatarUrl` VARCHAR(2048) NULL,
    `tokenVersion` INTEGER NOT NULL DEFAULT 0,
    `failedLogins` INTEGER NOT NULL DEFAULT 0,
    `lockedUntil` DATETIME(3) NULL,
    `resetHash` CHAR(64) NULL,
    `resetExpires` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    UNIQUE INDEX `users_resetHash_key`(`resetHash`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `game_progress` (
    `userId` CHAR(36) NOT NULL,
    `state` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`userId`),
    CONSTRAINT `mockup_progress_user_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `shop_items` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(80) NOT NULL,
    `name` VARCHAR(180) NOT NULL,
    `description` TEXT NOT NULL,
    `imageUrl` VARCHAR(2048) NULL,
    `pricePoints` INTEGER UNSIGNED NOT NULL,
    `requiredLevel` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `shop_items_code_key`(`code`),
    INDEX `shop_items_isActive_requiredLevel_idx`(`isActive`, `requiredLevel`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;


-- Fixtures auxiliares da loja visual (ainda sem modelo ou API de comercio).
CREATE TABLE IF NOT EXISTS mockup_fixtures (
    fixtureKey VARCHAR(80) NOT NULL PRIMARY KEY,
    payload JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

START TRANSACTION;

-- 1. Contas: administrador, jogadores, conta desativada e bloqueio de 15 minutos.
INSERT INTO `users` (
    `id`, `name`, `email`, `passwordHash`, `disabled`, `role`, `avatarUrl`, `tokenVersion`, `failedLogins`, `lockedUntil`, `resetHash`, `resetExpires`, `createdAt`, `updatedAt`
)
SELECT
    '10000000-0000-4000-8000-000000000001',
    'Administrador Demo',
    'admin@example.com',
    '$argon2id$v=19$m=19456,t=2,p=1$AKbH2fKti+vL0/YziFGKEw$3uKyMLv9qzdLWmJrCUo/ZuxAOD+a+8i9ZDbnp1CT1Uc',
    0,
    'ADMIN',
    NULL,
    0,
    0,
    NULL,
    NULL,
    NULL,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `id` = '10000000-0000-4000-8000-000000000001' OR `email` = 'admin@example.com');

INSERT INTO `users` (
    `id`, `name`, `email`, `passwordHash`, `disabled`, `role`, `avatarUrl`, `tokenVersion`, `failedLogins`, `lockedUntil`, `resetHash`, `resetExpires`, `createdAt`, `updatedAt`
)
SELECT
    '10000000-0000-4000-8000-000000000002',
    'Jogador Iniciante',
    'iniciante@example.com',
    '$argon2id$v=19$m=19456,t=2,p=1$DNQC1704d1y7DXPvaSvHSA$KRGSxixZxt5TK1ZcjmFCngIrb5f+j/T3ULUNG+9Rvhg',
    0,
    'PLAYER',
    NULL,
    0,
    0,
    NULL,
    NULL,
    NULL,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `id` = '10000000-0000-4000-8000-000000000002' OR `email` = 'iniciante@example.com');

INSERT INTO `users` (
    `id`, `name`, `email`, `passwordHash`, `disabled`, `role`, `avatarUrl`, `tokenVersion`, `failedLogins`, `lockedUntil`, `resetHash`, `resetExpires`, `createdAt`, `updatedAt`
)
SELECT
    '10000000-0000-4000-8000-000000000003',
    'Jogador em Progresso',
    'jogador@example.com',
    '$argon2id$v=19$m=19456,t=2,p=1$AqcJYYDJbkFbW+tGpEspKQ$e3Mg934KwX5ZGWjG+9sFMLzsWiCIj5WOJHlU8XcSntw',
    0,
    'PLAYER',
    NULL,
    0,
    0,
    NULL,
    NULL,
    NULL,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `id` = '10000000-0000-4000-8000-000000000003' OR `email` = 'jogador@example.com');

INSERT INTO `users` (
    `id`, `name`, `email`, `passwordHash`, `disabled`, `role`, `avatarUrl`, `tokenVersion`, `failedLogins`, `lockedUntil`, `resetHash`, `resetExpires`, `createdAt`, `updatedAt`
)
SELECT
    '10000000-0000-4000-8000-000000000004',
    'Jogador Avançado',
    'avancado@example.com',
    '$argon2id$v=19$m=19456,t=2,p=1$Gv0yVYgPIruFS94llgBlGw$1iLEKJ5AI7W5l6qTVfJTR6zoxP6LZTd350R7dQStd98',
    0,
    'PLAYER',
    NULL,
    0,
    0,
    NULL,
    NULL,
    NULL,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `id` = '10000000-0000-4000-8000-000000000004' OR `email` = 'avancado@example.com');

INSERT INTO `users` (
    `id`, `name`, `email`, `passwordHash`, `disabled`, `role`, `avatarUrl`, `tokenVersion`, `failedLogins`, `lockedUntil`, `resetHash`, `resetExpires`, `createdAt`, `updatedAt`
)
SELECT
    '10000000-0000-4000-8000-000000000005',
    'Conta Desativada',
    'desativado@example.com',
    '$argon2id$v=19$m=19456,t=2,p=1$uUXgVuhhfCqNgiSHlTCgpQ$vrN/zTNGBT7AN+jilOhElYMDmTKMKFrloRzpyJm8NlI',
    1,
    'PLAYER',
    NULL,
    0,
    0,
    NULL,
    NULL,
    NULL,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `id` = '10000000-0000-4000-8000-000000000005' OR `email` = 'desativado@example.com');

INSERT INTO `users` (
    `id`, `name`, `email`, `passwordHash`, `disabled`, `role`, `avatarUrl`, `tokenVersion`, `failedLogins`, `lockedUntil`, `resetHash`, `resetExpires`, `createdAt`, `updatedAt`
)
SELECT
    '10000000-0000-4000-8000-000000000006',
    'Conta Bloqueada',
    'bloqueado@example.com',
    '$argon2id$v=19$m=19456,t=2,p=1$v4+mYoz+JsDOFAjSRixqvg$fmjddYhxDAKS5dCpLcH5THByLWdrDEnPiNDLF8RNV2E',
    0,
    'PLAYER',
    NULL,
    0,
    5,
    DATE_ADD(CURRENT_TIMESTAMP(3), INTERVAL 15 MINUTE),
    NULL,
    NULL,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `id` = '10000000-0000-4000-8000-000000000006' OR `email` = 'bloqueado@example.com');

-- 2. Saves privados: exemplos ilustrativos; o Godot ainda precisa definir seu contrato.
INSERT INTO `game_progress` (
    `userId`, `state`, `updatedAt`
)
SELECT
    '10000000-0000-4000-8000-000000000002',
    '{"version":1,"points":0,"completedLevels":[],"drainagePercent":0,"inventory":[],"settings":{"sound":true,"music":true}}',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `game_progress` WHERE `userId` = '10000000-0000-4000-8000-000000000002')
  AND EXISTS (SELECT 1 FROM users WHERE id = '10000000-0000-4000-8000-000000000002' AND email = 'iniciante@example.com');

INSERT INTO `game_progress` (
    `userId`, `state`, `updatedAt`
)
SELECT
    '10000000-0000-4000-8000-000000000003',
    '{"version":1,"points":1250,"completedLevels":[1],"drainagePercent":65,"inventory":[{"code":"collector-basic","quantity":1}],"settings":{"sound":true,"music":false}}',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `game_progress` WHERE `userId` = '10000000-0000-4000-8000-000000000003')
  AND EXISTS (SELECT 1 FROM users WHERE id = '10000000-0000-4000-8000-000000000003' AND email = 'jogador@example.com');

INSERT INTO `game_progress` (
    `userId`, `state`, `updatedAt`
)
SELECT
    '10000000-0000-4000-8000-000000000004',
    '{"version":1,"points":5000,"completedLevels":[1,2,3],"drainagePercent":95,"inventory":[{"code":"collector-basic","quantity":2},{"code":"ground-radar","quantity":1}],"settings":{"sound":false,"music":false}}',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `game_progress` WHERE `userId` = '10000000-0000-4000-8000-000000000004')
  AND EXISTS (SELECT 1 FROM users WHERE id = '10000000-0000-4000-8000-000000000004' AND email = 'avancado@example.com');

-- 3. Catalogo do jogo: pontos inteiros, niveis de desbloqueio e item inativo.
INSERT INTO `shop_items` (
    `id`, `code`, `name`, `description`, `imageUrl`, `pricePoints`, `requiredLevel`, `isActive`, `createdAt`, `updatedAt`
)
SELECT
    '20000000-0000-4000-8000-000000000001',
    'collector-basic',
    'Coletor básico',
    'Ferramenta inicial para recolher resíduos.',
    NULL,
    100,
    0,
    1,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `shop_items` WHERE `id` = '20000000-0000-4000-8000-000000000001' OR `code` = 'collector-basic');

INSERT INTO `shop_items` (
    `id`, `code`, `name`, `description`, `imageUrl`, `pricePoints`, `requiredLevel`, `isActive`, `createdAt`, `updatedAt`
)
SELECT
    '20000000-0000-4000-8000-000000000002',
    'diver',
    'Mergulhador',
    'Equipe de coleta para pontos submersos.',
    NULL,
    300,
    0,
    1,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `shop_items` WHERE `id` = '20000000-0000-4000-8000-000000000002' OR `code` = 'diver');

INSERT INTO `shop_items` (
    `id`, `code`, `name`, `description`, `imageUrl`, `pricePoints`, `requiredLevel`, `isActive`, `createdAt`, `updatedAt`
)
SELECT
    '20000000-0000-4000-8000-000000000003',
    'pipe',
    'Tubulação',
    'Conecta áreas de coleta e transporte.',
    NULL,
    250,
    0,
    1,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `shop_items` WHERE `id` = '20000000-0000-4000-8000-000000000003' OR `code` = 'pipe');

INSERT INTO `shop_items` (
    `id`, `code`, `name`, `description`, `imageUrl`, `pricePoints`, `requiredLevel`, `isActive`, `createdAt`, `updatedAt`
)
SELECT
    '20000000-0000-4000-8000-000000000004',
    'reservoir',
    'Reservatório móvel',
    'Armazena água temporariamente.',
    NULL,
    500,
    0,
    1,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `shop_items` WHERE `id` = '20000000-0000-4000-8000-000000000004' OR `code` = 'reservoir');

INSERT INTO `shop_items` (
    `id`, `code`, `name`, `description`, `imageUrl`, `pricePoints`, `requiredLevel`, `isActive`, `createdAt`, `updatedAt`
)
SELECT
    '20000000-0000-4000-8000-000000000005',
    'ground-radar',
    'Radar de solo',
    'Ferramenta tecnológica liberada após concluir o nível 1.',
    NULL,
    1500,
    1,
    1,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `shop_items` WHERE `id` = '20000000-0000-4000-8000-000000000005' OR `code` = 'ground-radar');

INSERT INTO `shop_items` (
    `id`, `code`, `name`, `description`, `imageUrl`, `pricePoints`, `requiredLevel`, `isActive`, `createdAt`, `updatedAt`
)
SELECT
    '20000000-0000-4000-8000-000000000006',
    'monitor',
    'Monitoramento',
    'Melhoria de monitoramento para fases avançadas.',
    NULL,
    2500,
    2,
    1,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `shop_items` WHERE `id` = '20000000-0000-4000-8000-000000000006' OR `code` = 'monitor');

INSERT INTO `shop_items` (
    `id`, `code`, `name`, `description`, `imageUrl`, `pricePoints`, `requiredLevel`, `isActive`, `createdAt`, `updatedAt`
)
SELECT
    '20000000-0000-4000-8000-000000000007',
    'tutorial-kit',
    'Kit de treinamento',
    'Exemplo de item gratuito para o tutorial.',
    NULL,
    0,
    0,
    1,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `shop_items` WHERE `id` = '20000000-0000-4000-8000-000000000007' OR `code` = 'tutorial-kit');

INSERT INTO `shop_items` (
    `id`, `code`, `name`, `description`, `imageUrl`, `pricePoints`, `requiredLevel`, `isActive`, `createdAt`, `updatedAt`
)
SELECT
    '20000000-0000-4000-8000-000000000008',
    'experimental-boat',
    'Barco experimental',
    'Exemplo de produto retirado do catálogo.',
    NULL,
    3000,
    3,
    0,
    '2026-11-12 12:00:00.000',
    '2026-11-12 12:00:00.000'
WHERE NOT EXISTS (SELECT 1 FROM `shop_items` WHERE `id` = '20000000-0000-4000-8000-000000000008' OR `code` = 'experimental-boat');

-- 4. Loja do site: catalogo em centavos e exemplo de carrinho em JSON.
INSERT INTO `mockup_fixtures` (
    `fixtureKey`, `payload`
)
SELECT
    'site-shop-catalog',
    '{"currency":"BRL","priceUnit":"cents","products":[{"id":"camiseta","name":"Camiseta essencial","category":"Vestuário","price":7990,"image":"/shop/camiseta.jpg","alt":"Camiseta branca de manga curta em modelo","description":"Uma camiseta branca de corte clássico para compor o dia a dia.","options":["P","M","G","GG"],"optionLabel":"Tamanho"},{"id":"garrafa","name":"Garrafa do dia a dia","category":"Acessórios","price":5990,"image":"/shop/garrafa.jpg","alt":"Garrafa verde com tampa de rosca em fundo claro","description":"Garrafa com tampa de rosca para acompanhar a sua rotina.","options":["Único"],"optionLabel":"Modelo"},{"id":"bolsa","name":"Mochila urbana","category":"Acessórios","price":14990,"image":"/shop/bolsa.jpg","alt":"Mochila azul-marinho com bolso frontal","description":"Mochila azul-marinho com bolso frontal e alça de mão.","options":["Único"],"optionLabel":"Tamanho"},{"id":"caneca","name":"Caneca de pausa","category":"Acessórios","price":3990,"image":"/shop/caneca.jpg","alt":"Caneca branca sobre superfície clara","description":"Uma caneca branca de linhas simples para as pequenas pausas.","options":["Único"],"optionLabel":"Modelo"},{"id":"caderno","name":"Caderno de ideias","category":"Papelaria","price":2990,"image":"/shop/caderno.jpg","alt":"Caderno espiral aberto com páginas pautadas","description":"Caderno espiral pautado para anotações, planos e novas ideias.","options":["Único"],"optionLabel":"Modelo"},{"id":"bone","name":"Boné essencial","category":"Vestuário","price":4990,"image":"/shop/bone.jpg","alt":"Boné branco com tela na parte traseira","description":"Boné branco com aba curva e detalhes em tela.","options":["Único"],"optionLabel":"Tamanho"}]}'
WHERE NOT EXISTS (SELECT 1 FROM `mockup_fixtures` WHERE `fixtureKey` = 'site-shop-catalog');

INSERT INTO `mockup_fixtures` (
    `fixtureKey`, `payload`
)
SELECT
    'site-shop-cart',
    '{"storageKey":"drainmaster-shop-cart-v1","items":[{"id":"camiseta","option":"M","quantity":2},{"id":"garrafa","option":"Único","quantity":1}]}'
WHERE NOT EXISTS (SELECT 1 FROM `mockup_fixtures` WHERE `fixtureKey` = 'site-shop-cart');

COMMIT;
