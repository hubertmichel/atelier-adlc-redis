import { createClient } from '@redis/client';

export function createRedisClient(url, { reconnect = true } = {}) {
  const client = createClient({
    url,
    disableOfflineQueue: true,
    socket: {
      connectTimeout: 1000,
      reconnectStrategy: reconnect ? 250 : false,
    },
  });
  client.on('error', (error) => {
    console.error(JSON.stringify({
      event: 'redis_connection_error',
      errorType: error.name,
    }));
  });
  return client;
}
