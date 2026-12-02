import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import test from 'node:test';
import { rateLimitKey } from '../src/limiteur.js';
import { createRedisClient } from '../src/redis.js';
import { get, startApp } from './support/http.js';

const redisUrl = process.env.REDIS_URL ?? 'redis://127.0.0.1:6380';
const localHosts = ['127.0.0.1', 'localhost', '[::1]'];
if (!localHosts.includes(new URL(redisUrl).hostname)) {
  throw new Error('Utiliser une instance Redis locale dédiée à la recette.');
}

async function openRedis(t) {
  const redis = createRedisClient(redisUrl, { reconnect: false });
  await redis.connect();
  t.after(() => {
    if (redis.isOpen) {
      redis.destroy();
    }
  });
  return redis;
}

test('Redis partage 100 admissions et 20 refus entre deux instances', async (t) => {
  const namespace = 'adlc:test:' + randomUUID();
  const redisA = await openRedis(t);
  const redisB = await openRedis(t);
  const urls = await Promise.all([
    startApp(t, { redis: redisA, namespace }),
    startApp(t, { redis: redisB, namespace }),
  ]);
  const results = await Promise.all(Array.from(
    { length: 120 },
    (_, index) => get(urls[index % urls.length]),
  ));
  const allowed = results.filter(({ status }) => status === 200);
  const refused = results.filter(({ status }) => status === 429);
  assert.equal(allowed.length, 100);
  assert.equal(refused.length, 20);
  assert.ok(refused.every(({ retryAfter }) => Number(retryAfter) > 0));
  assert.equal((await get(urls[1], { client: 'b' })).status, 200);
  const totals = await Promise.all(urls.map((url) => get(url, { path: '/metrics' })));
  assert.equal(totals.reduce((sum, { body }) => sum + body.rate_limit_rejected_total, 0), 20);
});

test('Redis expire un compteur récupéré et permet une nouvelle fenêtre', async (t) => {
  const namespace = 'adlc:test:' + randomUUID();
  const redis = await openRedis(t);
  const key = rateLimitKey('client-a', namespace);
  const windowMs = 1000;
  await redis.set(key, '1');
  try {
    const url = await startApp(t, { redis, namespace, windowMs, limit: 1 });
    assert.equal((await get(url)).status, 429);
    const ttl = await redis.pTTL(key);
    assert.ok(ttl > 0 && ttl <= windowMs, 'Un TTL borné doit exister après le refus.');
    const deadline = Date.now() + 4000;
    while ((await redis.exists(key)) && Date.now() < deadline) {
      await sleep(50);
    }
    assert.equal(await redis.exists(key), 0);
    assert.equal((await get(url)).status, 200);
  } finally {
    await redis.del(key);
  }
});

test('la perte de la connexion Redis fait remonter un HTTP 503', async (t) => {
  const redis = await openRedis(t);
  const url = await startApp(t, {
    redis,
    log: () => {},
    namespace: 'adlc:test:' + randomUUID(),
  });
  assert.equal((await get(url)).status, 200);
  redis.destroy();
  assert.equal((await get(url)).status, 503);
  assert.equal((await get(url, { path: '/metrics' })).body.rate_limit_redis_errors_total, 1);
});
