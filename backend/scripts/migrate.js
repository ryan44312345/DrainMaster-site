const { spawnSync } = require('node:child_process');
const path = require('node:path');
const cwd = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(cwd, '.env'), quiet: true });

if (process.env.NODE_ENV === 'production') {
  console.error('Reset bloqueado em produção. Use npm run db:deploy para aplicar migrações.');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('Configure DATABASE_URL em backend/.env.');
  process.exit(1);
}

console.log('ATENÇÃO: migrate apaga TODOS os dados do banco configurado em DATABASE_URL.');
console.log('O Prisma solicitará confirmação antes do reset. Depois serão criados dados fictícios.');
const commands = [
  [require.resolve('prisma/build/index.js'), 'migrate', 'reset'],
  [process.env.npm_execpath, 'run', 'seed'],
];
for (const args of commands) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit' });
  if (result.error) console.error(result.error.message);
  if (result.error || result.status !== 0) process.exit(result.status || 1);
}
