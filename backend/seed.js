// Dados fictícios para desenvolvimento. Nunca execute em produção.
require('dotenv').config({ path: require('node:path').join(__dirname, '.env'), quiet: true });

async function seed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Seed de demonstração bloqueado em produção.');
  if (!process.env.DATABASE_URL) throw new Error('Configure DATABASE_URL em backend/.env.');

  const { PrismaClient } = require('./dist/src/generated/prisma/client');
  const { PrismaMariaDb } = require('@prisma/adapter-mariadb');
  const argon2 = require('argon2');
  const url = new URL(process.env.DATABASE_URL);
  const prisma = new PrismaClient({ adapter: new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    connectionLimit: 2,
  }) });

  try {
    const passwordHash = await argon2.hash('DrainMasterDemo2026!', {
      type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1,
    });
    const accounts = [
      ['admin', 'Administrador Demo', 'ADMIN', false],
      ['iniciante', 'Jogador Iniciante', 'PLAYER', false],
      ['jogador', 'Jogador em Progresso', 'PLAYER', false],
      ['avancado', 'Jogador Avançado', 'PLAYER', false],
      ['desativado', 'Conta Desativada', 'PLAYER', true],
      ['bloqueado', 'Conta Bloqueada', 'PLAYER', false],
    ];
    const items = [
      ['collector-basic', 'Coletor básico', 'Ferramenta inicial para recolher resíduos.', 100, 0, true],
      ['diver', 'Mergulhador', 'Equipe de coleta para pontos submersos.', 300, 0, true],
      ['pipe', 'Tubulação', 'Conecta áreas de coleta e transporte.', 250, 0, true],
      ['reservoir', 'Reservatório móvel', 'Armazena água temporariamente.', 500, 0, true],
      ['ground-radar', 'Radar de solo', 'Liberado após concluir o nível 1.', 1500, 1, true],
      ['monitor', 'Monitoramento', 'Melhoria para fases avançadas.', 2500, 2, true],
      ['tutorial-kit', 'Kit de treinamento', 'Item gratuito para o tutorial.', 0, 0, true],
      ['experimental-boat', 'Barco experimental', 'Exemplo de item inativo.', 3000, 3, false],
    ];
    await prisma.$transaction(async (tx) => {
      for (const [email, name, role, disabled] of accounts) {
        // Preserva contas existentes, inclusive senha, permissões e progresso.
        if (await tx.user.findUnique({ where: { email: `${email}@example.com` } })) continue;
        await tx.user.create({ data: {
          email: `${email}@example.com`, name, role, disabled, passwordHash,
          ...(email === 'bloqueado' ? { failedLogins: 5, lockedUntil: new Date(Date.now() + 900000) } : {}),
        } });
      }
      for (const [code, name, description, pricePoints, requiredLevel, isActive] of items) {
        await tx.shopItem.upsert({ where: { code }, update: {},
          create: { code, name, description, pricePoints, requiredLevel, isActive } });
      }
    }, { timeout: 30000 });
    console.log('Seed concluído: 6 contas fictícias e 8 itens disponíveis; registros existentes preservados.');
    console.log('Login demo: admin@example.com / DrainMasterDemo2026!');
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) seed().catch((error) => {
  console.error('Falha no seed:', error.message);
  process.exitCode = 1;
});
module.exports = { seed };
