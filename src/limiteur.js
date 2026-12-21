import { createHash } from 'node:crypto';

export function rateLimitKey(clientId, namespace) {
  const digest = createHash('sha256').update(clientId).digest('hex');
  return namespace + ':rate-limit:' + digest;
}

// Une seule opération Redis pour le compteur et la fenêtre fixe.
const incrementWithExpiry = `
  local count = redis.call('INCR', KEYS[1])
  local ttl = redis.call('PTTL', KEYS[1])
  if ttl == -1 then
    redis.call('PEXPIRE', KEYS[1], ARGV[1])
    ttl = tonumber(ARGV[1])
  end
  return {count, ttl}
`;

export async function checkRateLimit(redis, key, { limit, windowMs }) {
  const [count, ttlMs] = await redis.eval(incrementWithExpiry, {
    keys: [key],
    arguments: [String(windowMs)],
  });

  return {
    allowed: count <= limit,
    retryAfter: Math.max(1, Math.ceil(ttlMs / 1000)),
  };
}
