import { createApplication } from './application.js';
import { createRedisClient } from './redis.js';

function positiveInt(name, defaultValue) {
  const raw = process.env[name];
  if (raw === undefined) {
    return defaultValue;
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(name + ' doit être un entier strictement positif.');
  }
  return value;
}

const enabled = process.env.RATE_LIMIT_ENABLED ?? '1';
if (enabled !== '0' && enabled !== '1') {
  throw new Error('RATE_LIMIT_ENABLED doit valoir 0 ou 1.');
}

const port = positiveInt('PORT', 3000);
const redis = createRedisClient(process.env.REDIS_URL ?? 'redis://127.0.0.1:6380');
const server = createApplication({
  redis,
  active: enabled === '1',
  limit: positiveInt('RATE_LIMIT_MAX', 100),
  windowMs: positiveInt('RATE_LIMIT_WINDOW_MS', 60_000),
  namespace: process.env.RATE_LIMIT_NAMESPACE ?? 'adlc:atelier',
});

server.listen(port, '127.0.0.1', () => {
  console.log('Atelier ADLC sur http://127.0.0.1:' + port);
  if (enabled === '1') {
    redis.connect().catch((error) => {
      console.error(JSON.stringify({
        event: 'redis_connect_failed',
        errorType: error.name,
      }));
    });
  }
});

function stop() {
  if (redis.isOpen) {
    redis.destroy();
  }
  server.close();
}

process.once('SIGINT', stop);
process.once('SIGTERM', stop);
