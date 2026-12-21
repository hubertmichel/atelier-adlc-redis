import { createServer } from 'node:http';
import { checkRateLimit, rateLimitKey } from './limiteur.js';

const labClients = new Map([
  ['Bearer atelier-a', 'client-a'],
  ['Bearer atelier-b', 'client-b'],
]);

export function createApplication({
  redis,
  active = true,
  limit = 100,
  windowMs = 60_000,
  namespace = 'adlc:atelier',
  log = (event) => console.error(JSON.stringify(event)),
}) {
  const metrics = {
    rate_limit_allowed_total: 0,
    rate_limit_rejected_total: 0,
    rate_limit_redis_errors_total: 0,
    rate_limit_bypassed_total: 0,
  };

  function json(response, status, body, headers = {}) {
    response.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    });
    response.end(JSON.stringify(body));
  }

  return createServer(async (request, response) => {
    const path = request.url?.split('?')[0];
    if (request.method !== 'GET') {
      return json(response, 405, { error: 'method_not_allowed' }, { Allow: 'GET' });
    }
    if (path === '/health') {
      return json(response, 200, { status: 'alive' });
    }
    if (path === '/metrics') {
      return json(response, 200, metrics);
    }
    if (path !== '/api/orders') {
      return json(response, 404, { error: 'not_found' });
    }

    const clientId = labClients.get(request.headers.authorization);
    if (!clientId) {
      return json(response, 401, { error: 'authentication_required' });
    }

    if (!active) {
      metrics.rate_limit_bypassed_total += 1;
      return json(response, 200, { orders: [] });
    }

    let quota;
    try {
      const key = rateLimitKey(clientId, namespace);
      quota = await checkRateLimit(redis, key, { limit, windowMs });
    } catch (error) {
      metrics.rate_limit_redis_errors_total += 1;
      log({ event: 'redis_limit_unavailable', errorType: error.name });
      return json(response, 503, { error: 'rate_limit_unavailable' });
    }

    if (!quota.allowed) {
      metrics.rate_limit_rejected_total += 1;
      return json(response, 429, { error: 'rate_limit_exceeded' }, {
        'Retry-After': String(quota.retryAfter),
      });
    }

    metrics.rate_limit_allowed_total += 1;
    return json(response, 200, { orders: [] });
  });
}
