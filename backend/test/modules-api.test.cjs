require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { Test } = require('@nestjs/testing');
const { JwtService } = require('@nestjs/jwt');
const { ValidationPipe } = require('@nestjs/common');

process.env.DATABASE_URL = 'mysql://test@localhost/drainmaster_test';
process.env.JWT_SECRET = randomBytes(48).toString('hex');
const { AppModule } = require('../dist/src/app.module');
const { PrismaService } = require('../dist/src/prisma/prisma.service');

test('modulos reais resolvem dependencias e preservam rotas publicas, privadas e administrativas', async () => {
  let savedState = null;
  const database = {
    user: {
      findUnique: async ({ where }) => ({
        id: where.id,
        role: where.id === 'admin' ? 'ADMIN' : 'PLAYER',
        tokenVersion: 0,
        disabled: false,
      }),
      findMany: async () => [],
      count: async () => 2,
      update: async ({ data }) => data,
    },
    gameProgress: {
      count: async () => 0,
      findUnique: async () => savedState,
      upsert: async ({ create }) => {
        savedState = create;
        return create;
      },
    },
  };
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(database)
    .compile();
  const app = module.createNestApplication({ logger: false });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }),
  );
  try {
    await app.listen(0, '127.0.0.1');
    const origin = await app.getUrl();
    const jwt = app.get(JwtService);
    const player = await jwt.signAsync({ sub: 'player', ver: 0 });
    const admin = await jwt.signAsync({ sub: 'admin', ver: 0 });
    async function request(path, { token, method = 'GET', body } = {}) {
      return fetch(`${origin}/api/${path}`, {
        method,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    }
    assert.equal((await request('news')).status, 404);
    assert.equal((await request('organizations')).status, 404);
    for (const route of ['auth/me', 'game/progress', 'admin/report', 'admin/users'])
      assert.equal((await request(route)).status, 401);
    assert.equal((await request('admin/report', { token: player })).status, 403);
    assert.equal((await request('admin/report', { token: admin })).status, 200);
    assert.equal(
      (
        await request('admin/users/invalid-id', {
          token: player,
          method: 'PUT',
          body: { disabled: true },
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await request('admin/users/invalid-id', {
          token: admin,
          method: 'PUT',
          body: { disabled: true },
        })
      ).status,
      400,
    );
    assert.equal(
      (await request('users/me', { token: player, method: 'PATCH', body: { name: 'Ana' } })).status,
      200,
    );
    assert.equal(
      (await request('auth/me', { token: player, method: 'PATCH', body: { name: 'Ana' } })).status,
      404,
    );
    assert.equal(
      (
        await request('game/progress', {
          token: player,
          method: 'PUT',
          body: { state: { level: 1 } },
        })
      ).status,
      200,
    );
    const progress = await request('game/progress', { token: player });
    assert.deepEqual((await progress.json()).state, { level: 1 });
    assert.equal(
      (
        await request('game/progress', {
          token: player,
          method: 'PUT',
          body: { state: {}, userId: 'another-player' },
        })
      ).status,
      400,
    );
  } finally {
    await app.close();
  }
});
