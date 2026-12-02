import assert from 'node:assert/strict';
import test from 'node:test';
import { rateLimitKey } from '../src/limiteur.js';
import { get, startApp } from './support/http.js';
import { memoryRedis } from './support/redis-memoire.js';

function unavailableRedis() {
  function failedCommand() {
    throw new Error('Dépendance indisponible dans la recette.');
  }
  return { incr: failedCommand, eval: failedCommand };
}

test('la route protégée exige une identité reconnue', async (t) => {
  const url = await startApp(t, { redis: memoryRedis() });
  assert.equal((await get(url, { client: null })).status, 401);
  assert.equal((await get(url, { client: 'inconnu' })).status, 401);
});

test('un refus ne repousse pas la fin de la fenêtre', async (t) => {
  let time = 0;
  const redis = memoryRedis(() => time);
  const url = await startApp(t, { redis, limit: 1, windowMs: 2000 });
  assert.equal((await get(url)).status, 200);
  time = 1600;
  const refused = await get(url);
  assert.equal(refused.status, 429);
  assert.equal(refused.retryAfter, '1');
  time = 2000;
  assert.equal((await get(url)).status, 200);
});

test('un compteur hérité sans TTL récupère une expiration', async (t) => {
  const namespace = 'adlc:contrat';
  const redis = memoryRedis(() => 0);
  const key = rateLimitKey('client-a', namespace);
  redis.incr(key);
  assert.equal(redis.pTTL(key), -1);
  const url = await startApp(t, { redis, namespace, windowMs: 2000 });
  assert.equal((await get(url)).status, 200);
  assert.equal(redis.pTTL(key), 2000);
});

test('une panne Redis renvoie 503 et laisse une trace', async (t) => {
  const events = [];
  const url = await startApp(t, {
    redis: unavailableRedis(),
    log: (event) => events.push(event),
  });
  assert.equal((await get(url)).status, 503);
  assert.equal((await get(url, { path: '/health' })).status, 200);
  const metrics = (await get(url, { path: '/metrics' })).body;
  assert.equal(metrics.rate_limit_allowed_total, 0);
  assert.equal(metrics.rate_limit_redis_errors_total, 1);
  assert.deepEqual(events, [
    { event: 'redis_limit_unavailable', errorType: 'Error' },
  ]);
});

test('la désactivation explicite sert les clients sans appeler Redis', async (t) => {
  const url = await startApp(t, { redis: unavailableRedis(), active: false });
  assert.equal((await get(url)).status, 200);
  assert.equal((await get(url, { client: null })).status, 401);
  const metrics = (await get(url, { path: '/metrics' })).body;
  assert.equal(metrics.rate_limit_bypassed_total, 1);
  assert.equal(metrics.rate_limit_redis_errors_total, 0);
});
