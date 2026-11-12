// Rebuild the portable fixture file from the current Prisma schema.
const { execFileSync } = require('node:child_process');
const { writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const argon2 = require('argon2');

const backend = resolve(__dirname, '..');
const password = 'DrainMasterDemo2026!';
const timestamp = '2026-11-12 12:00:00.000';
const id = (group, number) => `${group}0000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
const quote = (value) =>
  value === null
    ? 'NULL'
    : typeof value === 'number'
      ? String(value)
      : typeof value === 'boolean'
        ? String(Number(value))
        : `'${String(value).replaceAll("'", "''")}'`;

function insert(table, row, uniqueFields = [], extraCondition = '') {
  const columns = Object.keys(row);
  const conditions = [columns[0], ...uniqueFields].map((key) => `\`${key}\` = ${quote(row[key])}`);
  return `INSERT INTO \`${table}\` (\n    ${columns.map((key) => `\`${key}\``).join(', ')}\n)\nSELECT\n    ${columns.map((key) => quote(row[key])).join(',\n    ')}\nWHERE NOT EXISTS (SELECT 1 FROM \`${table}\` WHERE ${conditions.join(' OR ')})${extraCondition};\n`;
}

async function main() {
  let schema = execFileSync(
    process.execPath,
    [
      resolve(backend, 'node_modules/prisma/build/index.js'),
      'migrate',
      'diff',
      '--from-empty',
      '--to-schema',
      'prisma/schema.prisma',
      '--script',
    ],
    { cwd: backend, encoding: 'utf8' },
  );
  schema = schema.replace(
    /-- CreateTable\s+CREATE TABLE `(articles|organizations)`[\s\S]*?;\s*/g,
    '',
  );
  schema = schema.replace(/-- AddForeignKey[\s\S]*$/, '');
  schema = schema.replaceAll('CREATE TABLE ', 'CREATE TABLE IF NOT EXISTS ');
  schema = schema.replace(
    'PRIMARY KEY (`userId`)',
    'PRIMARY KEY (`userId`),\n    CONSTRAINT `mockup_progress_user_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE',
  );

  const accounts = [
    ['admin', 'Administrador Demo', 'ADMIN', false, 0, null],
    ['iniciante', 'Jogador Iniciante', 'PLAYER', false, 0, null],
    ['jogador', 'Jogador em Progresso', 'PLAYER', false, 0, null],
    ['avancado', 'Jogador Avançado', 'PLAYER', false, 0, null],
    ['desativado', 'Conta Desativada', 'PLAYER', true, 0, null],
    ['bloqueado', 'Conta Bloqueada', 'PLAYER', false, 5, 'LOCKED'],
  ];
  const statements = [];
  for (const [index, [email, name, role, disabled, failedLogins, locked]] of accounts.entries()) {
    const hash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    assert.equal(await argon2.verify(hash, password), true);
    const row = {
      id: id(1, index + 1),
      name,
      email: `${email}@example.com`,
      passwordHash: hash,
      disabled,
      role,
      avatarUrl: null,
      tokenVersion: 0,
      failedLogins,
      lockedUntil: null,
      resetHash: null,
      resetExpires: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    let sql = insert('users', row, ['email']);
    if (locked) {
      // Keep the lock relative to import time, not the date this file was generated.
      const values = sql.indexOf('SELECT\n');
      const prefix = sql.slice(0, values);
      const valuesSql = sql
        .slice(values)
        .replace(
          /    NULL,\n    NULL,\n    NULL,/,
          '    DATE_ADD(CURRENT_TIMESTAMP(3), INTERVAL 15 MINUTE),\n    NULL,\n    NULL,',
        );
      sql = prefix + valuesSql;
    }
    statements.push(sql);
  }

  const states = [
    {
      version: 1,
      points: 0,
      completedLevels: [],
      drainagePercent: 0,
      inventory: [],
      settings: { sound: true, music: true },
    },
    {
      version: 1,
      points: 1250,
      completedLevels: [1],
      drainagePercent: 65,
      inventory: [{ code: 'collector-basic', quantity: 1 }],
      settings: { sound: true, music: false },
    },
    {
      version: 1,
      points: 5000,
      completedLevels: [1, 2, 3],
      drainagePercent: 95,
      inventory: [
        { code: 'collector-basic', quantity: 2 },
        { code: 'ground-radar', quantity: 1 },
      ],
      settings: { sound: false, music: false },
    },
  ];
  states.forEach((state, index) => {
    const userId = id(1, index + 2);
    const email = `${accounts[index + 1][0]}@example.com`;
    statements.push(
      insert(
        'game_progress',
        { userId, state: JSON.stringify(state), updatedAt: timestamp },
        [],
        `\n  AND EXISTS (SELECT 1 FROM users WHERE id = ${quote(userId)} AND email = ${quote(email)})`,
      ),
    );
  });

  const items = [
    [
      'collector-basic',
      'Coletor básico',
      'Ferramenta inicial para recolher resíduos.',
      100,
      0,
      true,
    ],
    ['diver', 'Mergulhador', 'Equipe de coleta para pontos submersos.', 300, 0, true],
    ['pipe', 'Tubulação', 'Conecta áreas de coleta e transporte.', 250, 0, true],
    ['reservoir', 'Reservatório móvel', 'Armazena água temporariamente.', 500, 0, true],
    [
      'ground-radar',
      'Radar de solo',
      'Ferramenta tecnológica liberada após concluir o nível 1.',
      1500,
      1,
      true,
    ],
    ['monitor', 'Monitoramento', 'Melhoria de monitoramento para fases avançadas.', 2500, 2, true],
    ['tutorial-kit', 'Kit de treinamento', 'Exemplo de item gratuito para o tutorial.', 0, 0, true],
    [
      'experimental-boat',
      'Barco experimental',
      'Exemplo de produto retirado do catálogo.',
      3000,
      3,
      false,
    ],
  ];
  const shopSql = items.map(
    ([code, name, description, pricePoints, requiredLevel, isActive], index) =>
      insert(
        'shop_items',
        {
          id: id(2, index + 1),
          code,
          name,
          description,
          imageUrl: null,
          pricePoints,
          requiredLevel,
          isActive,
          createdAt: timestamp,
          updatedAt: timestamp,
        },
        ['code'],
      ),
  );

  const { shopProducts } = await import(
    pathToFileURL(resolve(backend, '../src/lib/shop-catalog.js')).href
  );
  const fixtures = [
    {
      key: 'site-shop-catalog',
      payload: { currency: 'BRL', priceUnit: 'cents', products: shopProducts },
    },
    {
      key: 'site-shop-cart',
      payload: {
        storageKey: 'drainmaster-shop-cart-v1',
        items: [
          { id: 'camiseta', option: 'M', quantity: 2 },
          { id: 'garrafa', option: 'Único', quantity: 1 },
        ],
      },
    },
  ];
  const fixtureSql = fixtures.map((row) =>
    insert('mockup_fixtures', { fixtureKey: row.key, payload: JSON.stringify(row.payload) }),
  );

  const sql = `-- DrainMaster: estrutura e dados ficticios para MySQL 8+ / InnoDB.
-- Selecione um banco vazio ou migrado antes de executar; este arquivo nao escolhe banco.
-- Uso local/demonstracao. Todas as contas usam a senha publica: ${password}
-- Reimportar preserva registros ja existentes: nao sobrescreve nem apaga dados.
-- DDL nao e transacional no MySQL; somente os INSERTs abaixo usam transacao.
-- Nao inclui noticias, ONGs, credenciais reais ou tokens ativos de recuperacao.
-- Veja README.md para importacao, migracoes Prisma e limites destes exemplos.

SET NAMES utf8mb4;

${schema}
-- Fixtures auxiliares da loja visual (ainda sem modelo ou API de comercio).
CREATE TABLE IF NOT EXISTS mockup_fixtures (
    fixtureKey VARCHAR(80) NOT NULL PRIMARY KEY,
    payload JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

START TRANSACTION;

-- 1. Contas: administrador, jogadores, conta desativada e bloqueio de 15 minutos.
${statements.slice(0, accounts.length).join('\n')}
-- 2. Saves privados: exemplos ilustrativos; o Godot ainda precisa definir seu contrato.
${statements.slice(accounts.length).join('\n')}
-- 3. Catalogo do jogo: pontos inteiros, niveis de desbloqueio e item inativo.
${shopSql.join('\n')}
-- 4. Loja do site: catalogo em centavos e exemplo de carrinho em JSON.
${fixtureSql.join('\n')}
COMMIT;
`;
  writeFileSync(
    resolve(__dirname, 'drainmaster.sql'),
    sql.replaceAll(') DEFAULT CHARACTER SET', ') ENGINE=InnoDB DEFAULT CHARACTER SET'),
    'utf8',
  );
  console.log(
    `Mockup gerado: ${accounts.length} contas, ${states.length} saves, ${items.length} itens do jogo e ${fixtures.length} fixtures do site. Hashes Argon2id verificados.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
