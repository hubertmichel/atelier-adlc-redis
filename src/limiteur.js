import { createHash } from 'node:crypto';

export function rateLimitKey(clientId, namespace) {
  const digest = createHash('sha256').update(clientId).digest('hex');
  return namespace + ':rate-limit:' + digest;
}

export async function checkRateLimit(redis, key, { limit, windowMs }) {
  const count = await redis.incr(key);
  if (count === 1) {
    await redis.pExpire(key, windowMs);
  }
  const ttlMs = await redis.pTTL(key);

  return {
    allowed: count <= limit,
    retryAfter: Math.max(1, Math.ceil(ttlMs / 1000)),
  };
}
