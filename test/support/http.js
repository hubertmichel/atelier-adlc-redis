import { once } from 'node:events';
import { createApplication } from '../../src/application.js';

export async function startApp(t, options) {
  const server = createApplication(options);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return 'http://127.0.0.1:' + server.address().port;
}

export async function get(url, { path = '/api/orders', client = 'a' } = {}) {
  const response = await fetch(url + path, {
    headers: client ? { Authorization: 'Bearer atelier-' + client } : {},
    signal: AbortSignal.timeout(5000),
  });
  return {
    status: response.status,
    retryAfter: response.headers.get('Retry-After'),
    body: await response.json(),
  };
}
