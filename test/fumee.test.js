import assert from 'node:assert/strict';
import test from 'node:test';
import { get, startApp } from './support/http.js';
import { memoryRedis } from './support/redis-memoire.js';

test('le service expose son état de vie', async (t) => {
  const url = await startApp(t, { redis: memoryRedis() });
  const response = await get(url, { path: '/health', client: null });
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'alive' });
});

test('le seuil nominal renvoie 429 avec Retry-After', async (t) => {
  const url = await startApp(t, { redis: memoryRedis(), limit: 3 });
  for (let request = 0; request < 3; request += 1) {
    assert.equal((await get(url)).status, 200);
  }
  const refused = await get(url);
  assert.equal(refused.status, 429);
  assert.match(refused.retryAfter, /^[1-9]\d*$/);
  assert.equal((await get(url, { client: 'b' })).status, 200);
});
