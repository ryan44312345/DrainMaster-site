require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JwtService } = require('@nestjs/jwt');
const { ConfigService } = require('@nestjs/config');
const { randomBytes, createHash } = require('node:crypto');
const argon2 = require('argon2');
const { UsersService } = require('../dist/src/users/users.service');
const { AuthService } = require('../dist/src/auth/auth.service');
const { AuthGuard } = require('../dist/src/auth/guards/auth.guard');
async function setup() {
  let row = {
    id: 'user',
    tokenVersion: 0,
    failedLogins: 0,
    lockedUntil: null,
    passwordHash: await argon2.hash('a very long password'),
  };
  const db = {
    user: {
      findUnique: async () => row,
      updateMany: async ({ where, data }) => {
        if (
          where.resetHash &&
          (row?.resetHash !== where.resetHash || row.resetExpires <= where.resetExpires.gt)
        )
          return { count: 0 };
        if (where.lockedUntil && (!row.lockedUntil || row.lockedUntil > where.lockedUntil.lte))
          return { count: 0 };
        await db.user.update({ data });
        return { count: 1 };
      },
      update: async ({ data }) => {
        for (const [key, value] of Object.entries(data))
          row[key] =
            value && typeof value === 'object' && 'increment' in value
              ? row[key] + value.increment
              : value;
        return row;
      },
      delete: async () => {
        row = null;
      },
    },
  };
  db.$transaction = (fn) => fn(db);
  const jwt = new JwtService({
    secret: randomBytes(48).toString('hex'),
    signOptions: {
      algorithm: 'HS256',
      expiresIn: 900,
      issuer: 'drainmaster-api',
      audience: 'drainmaster-web',
    },
  });
  const auth = new AuthService(db, jwt, new ConfigService({ JWT_TTL_SECONDS: 900 }));
  await auth.onModuleInit();
  const guard = new AuthGuard(jwt, db);
  const verify = (token) =>
    guard.canActivate({
      switchToHttp: () => ({
        getRequest: () => ({ headers: { authorization: `Bearer ${token}` } }),
      }),
    });
  return { db, auth, users: new UsersService(db, auth), verify, row };
}
test('cinco falhas bloqueiam por 15 minutos e bloqueio expirado permite login', async () => {
  const { auth, row } = await setup();
  for (let i = 0; i < 5; i++)
    await assert.rejects(auth.login({ email: 'test@example.com', password: 'wrong' }));
  assert.equal(row.failedLogins, 5);
  assert.ok(row.lockedUntil.getTime() > Date.now() + 890000);
  await assert.rejects(auth.login({ email: 'test@example.com', password: 'a very long password' }));
  row.lockedUntil = new Date(Date.now() - 1);
  await auth.login({ email: 'test@example.com', password: 'a very long password' });
  assert.equal(row.failedLogins, 0);
});
test('logout invalida token emitido, exclusao invalida todos os acessos', async () => {
  const { auth, users, verify } = await setup();
  const { access_token } = await auth.login({
    email: 'test@example.com',
    password: 'a very long password',
  });
  assert.equal(await verify(access_token), true);
  await auth.logout('user');
  await assert.rejects(verify(access_token));
  const next = await auth.login({ email: 'test@example.com', password: 'a very long password' });
  await assert.rejects(users.remove('user', 'wrong'));
  await users.remove('user', 'a very long password');
  await assert.rejects(verify(next.access_token));
});
test('reset usa hash, expira e nao pode ser reutilizado; invalida sessao antiga', async () => {
  const { auth, row, verify } = await setup();
  const { access_token } = await auth.login({
    email: 'test@example.com',
    password: 'a very long password',
  });
  const token = randomBytes(32).toString('hex');
  row.resetHash = createHash('sha256').update(token).digest('hex');
  row.resetExpires = new Date(Date.now() - 1);
  await assert.rejects(auth.reset(token, 'another long password'));
  row.resetExpires = new Date(Date.now() + 10000);
  await auth.reset(token, 'another long password');
  await assert.rejects(auth.reset(token, 'another long password'));
  await assert.rejects(verify(access_token));
  assert.equal(await argon2.verify(row.passwordHash, 'another long password'), true);
  await assert.rejects(auth.forgot('test@example.com'), (e) => e.getStatus() === 503);
});
