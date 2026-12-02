export function memoryRedis(now = Date.now) {
  const counters = new Map();

  function getCounter(key) {
    const counter = counters.get(key);
    if (counter?.expiresAt <= now()) {
      counters.delete(key);
      return undefined;
    }
    return counter;
  }

  return {
    incr(key) {
      const counter = getCounter(key) ?? { count: 0 };
      counter.count += 1;
      counters.set(key, counter);
      return counter.count;
    },
    pExpire(key, durationMs) {
      const counter = getCounter(key);
      if (!counter) {
        return false;
      }
      counter.expiresAt = now() + durationMs;
      return true;
    },
    pTTL(key) {
      const counter = getCounter(key);
      if (!counter) {
        return -2;
      }
      return counter.expiresAt === undefined ? -1 : counter.expiresAt - now();
    },
    eval(_script, { keys: [key], arguments: [durationMs] }) {
      // Ce double applique le contrat. Seul le test d'intégration exécute le Lua.
      const count = this.incr(key);
      if (this.pTTL(key) === -1) {
        this.pExpire(key, Number(durationMs));
      }
      return [count, this.pTTL(key)];
    },
  };
}
