import { createD1Client } from '../server/d1Client.js';
import { createKondoAiMiddleware } from '../server/kondoAiHandler.js';
import { createKondoApiMiddleware } from '../server/kondoApiHandler.js';

// Stores persistentes ao nível do isolate Cloudflare Worker para rate-limiting real
const AI_RATE_LIMIT_STORE = new Map();
const LOGIN_RATE_LIMIT_STORE = new Map();

const NATIVE_APP_ORIGINS = new Set([
  'capacitor://localhost',
  'ionic://localhost',
  'https://localhost',
]);

const DEFAULT_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https:",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function getAllowedCorsOrigin(request, env = {}) {
  const origin = request?.headers?.get?.('origin') || '';
  if (!origin) return '';
  if (NATIVE_APP_ORIGINS.has(origin)) return origin;
  const extra = String(env?.ALLOWED_APP_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return extra.includes(origin) ? origin : '';
}

/**
 * Aplica cabeçalhos HTTP de segurança padrão em todas as respostas (API e SPA/Assets).
 */
export function withSecurityHeaders(response, requestUrl = '', corsOrigin = '') {
  const headers = new Headers(response.headers);
  if (!headers.has('X-Content-Type-Options')) headers.set('X-Content-Type-Options', 'nosniff');
  if (!headers.has('X-Frame-Options')) headers.set('X-Frame-Options', 'SAMEORIGIN');
  if (!headers.has('Referrer-Policy')) headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (!headers.has('Permissions-Policy')) {
    headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
  }
  if (!headers.has('Cross-Origin-Opener-Policy')) {
    headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  }
  if (!headers.has('Content-Security-Policy')) {
    headers.set('Content-Security-Policy', DEFAULT_CSP);
  }
  if (String(requestUrl).startsWith('https://') && !headers.has('Strict-Transport-Security')) {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  if (corsOrigin) {
    headers.set('Access-Control-Allow-Origin', corsOrigin);
    headers.set('Access-Control-Allow-Credentials', 'true');
    headers.set(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Kondo-Client, X-Kondo-Active-Condo, X-Kondo-Active-Org'
    );
    headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    headers.set('Vary', 'Origin');
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Adapta um Request padrão Web Fetch (Cloudflare Workers) para o contrato
 * Node HTTP (req, res) usado pelos middlewares KONDO, preservando múltiplos
 * cabeçalhos Set-Cookie e status codes exatos.
 */
async function invokeNodeMiddleware(middleware, request, strippedPath, corsOrigin = '') {
  const headersObj = {};
  request.headers.forEach((value, key) => {
    headersObj[key.toLowerCase()] = value;
  });
  if (!headersObj['x-forwarded-proto']) {
    headersObj['x-forwarded-proto'] = new URL(request.url).protocol.replace(':', '');
  }
  if (headersObj['cf-connecting-ip']) {
    headersObj['x-forwarded-for'] = headersObj['cf-connecting-ip'];
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const contentLength = Number(headersObj['content-length'] || 0);
  if (hasBody && contentLength > 131_072) {
    return withSecurityHeaders(
      new Response(JSON.stringify({ error: 'Payload demasiado grande.' }), {
        status: 413,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }),
      request.url
    );
  }
  const rawBody = hasBody ? await request.text() : '';
  if (hasBody && rawBody.length > 131_072) {
    return withSecurityHeaders(
      new Response(JSON.stringify({ error: 'Payload demasiado grande.' }), {
        status: 413,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }),
      request.url
    );
  }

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
  return withSecurityHeaders(
    new Response(bodyText, { status: statusCode, headers: outHeaders }),
    request.url,
    corsOrigin
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, search } = url;
    const corsOrigin = getAllowedCorsOrigin(request, env);

    // 0. CORS Preflight para apps nativos iOS/Android (Capacitor)
    if (request.method === 'OPTIONS' && pathname.startsWith('/api/')) {
      return withSecurityHeaders(new Response(null, { status: 204 }), request.url, corsOrigin);
    }

    // 1. Endpoint KONDO AI (/api/kondo-ai)
    if (pathname === '/api/kondo-ai' || pathname === '/api/kondo-ai/') {
      const aiMiddleware = createKondoAiMiddleware({ env, rateLimitStore: AI_RATE_LIMIT_STORE });
      return invokeNodeMiddleware(aiMiddleware, request, `/${search}`, corsOrigin);
    }

    // 2. API Principal KONDO nativa em Cloudflare D1 (/api/kondo/*)
    if (pathname.startsWith('/api/kondo')) {
      const stripped = `${pathname.slice('/api/kondo'.length) || '/'}${search}`;
      const dbClient = createD1Client(env?.DB);
      const apiMiddleware = createKondoApiMiddleware({
        env,
        poolOverride: dbClient,
        loginRateLimitStore: LOGIN_RATE_LIMIT_STORE,
      });
      return invokeNodeMiddleware(apiMiddleware, request, stripped, corsOrigin);
    }

    // 2b. Qualquer rota /api/* inexistente devolve 404 JSON (nunca HTML SPA 200)
    if (pathname.startsWith('/api/')) {
      return withSecurityHeaders(
        new Response(JSON.stringify({ error: 'Endpoint de API não encontrado.' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }),
        request.url,
        corsOrigin
      );
    }

    // 3. Static Assets + SPA fallback (/, /login, /admin)
    const assetResponse = await env.ASSETS.fetch(request);
    return withSecurityHeaders(assetResponse, request.url);
  },
};
