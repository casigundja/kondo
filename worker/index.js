import pg from 'pg';
import { createKondoAiMiddleware } from '../server/kondoAiHandler.js';
import { createKondoApiMiddleware } from '../server/kondoApiHandler.js';

const { Pool } = pg;

/**
 * Adapta um Request padrão Web Fetch (Cloudflare Workers) para o contrato
 * Node HTTP (req, res) usado pelos middlewares KONDO, preservando múltiplos
 * cabeçalhos Set-Cookie e status codes exatos.
 */
async function invokeNodeMiddleware(middleware, request, strippedPath) {
  const headersObj = {};
  request.headers.forEach((value, key) => {
    headersObj[key.toLowerCase()] = value;
  });
  if (!headersObj['x-forwarded-proto']) {
    headersObj['x-forwarded-proto'] = new URL(request.url).protocol.replace(':', '');
  }
  if (!headersObj['x-forwarded-for'] && headersObj['cf-connecting-ip']) {
    headersObj['x-forwarded-for'] = headersObj['cf-connecting-ip'];
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const rawBody = hasBody ? await request.text() : '';

  const req = {
    method,
    url: strippedPath,
    headers: headersObj,
    socket: { remoteAddress: headersObj['cf-connecting-ip'] || 'worker' },
    async *[Symbol.asyncIterator]() {
      if (rawBody) yield Buffer.from(rawBody, 'utf8');
    },
  };

  const outHeaders = new Headers();
  let statusCode = 200;
  let bodyText = '';

  const res = {
    get statusCode() {
      return statusCode;
    },
    set statusCode(code) {
      statusCode = code;
    },
    setHeader(name, value) {
      const key = String(name);
      if (key.toLowerCase() === 'set-cookie') {
        const list = Array.isArray(value) ? value : [value];
        for (const item of list) outHeaders.append('Set-Cookie', String(item));
      } else {
        outHeaders.set(key, String(value));
      }
    },
    end(payload = '') {
      bodyText = payload ? String(payload) : '';
    },
  };

  await middleware(req, res);
  return new Response(bodyText, { status: statusCode, headers: outHeaders });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname, search } = url;

    // 1. Endpoint KONDO AI (/api/kondo-ai)
    if (pathname === '/api/kondo-ai' || pathname === '/api/kondo-ai/') {
      const aiMiddleware = createKondoAiMiddleware({ env });
      return invokeNodeMiddleware(aiMiddleware, request, `/${search}`);
    }

    // 2. API Principal KONDO PostgreSQL (/api/kondo/*)
    if (pathname.startsWith('/api/kondo')) {
      const stripped = `${pathname.slice('/api/kondo'.length) || '/'}${search}`;
      const hyperdriveUrl = env?.HYPERDRIVE?.connectionString || '';
      const directUrl = env?.DATABASE_URL || '';
      // Prefere Cloudflare Hyperdrive (resolve IPv6 + TLS + pooling na edge); fallback para DATABASE_URL
      const requestPool = hyperdriveUrl
        ? new Pool({
            connectionString: hyperdriveUrl,
            max: 1,
            connectionTimeoutMillis: 10_000,
          })
        : directUrl
        ? new Pool({
            connectionString: directUrl,
            ssl: { rejectUnauthorized: false },
            max: 1,
            connectionTimeoutMillis: 10_000,
          })
        : null;

      try {
        const apiMiddleware = createKondoApiMiddleware({ env, poolOverride: requestPool });
        return await invokeNodeMiddleware(apiMiddleware, request, stripped);
      } finally {
        if (requestPool) {
          ctx.waitUntil(requestPool.end().catch(() => {}));
        }
      }
    }

    // 3. Static Assets + SPA fallback (/, /login, /admin)
    return env.ASSETS.fetch(request);
  },
};
