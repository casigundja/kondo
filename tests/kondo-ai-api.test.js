import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { describe, it } from 'node:test';
import { buildSystemPrompt, createKondoAiMiddleware } from '../server/kondoAiHandler.js';

function mockReq({ method = 'POST', body = '{}', headers = {}, ip = '127.0.0.1' } = {}) {
  const stream = Readable.from(body ? [Buffer.from(body, 'utf8')] : []);
  stream.method = method;
  stream.headers = headers;
  stream.socket = { remoteAddress: ip };
  return stream;
}

function mockRes() {
  const headers = {};
  let raw = '';
  return {
    statusCode: 200,
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    end(chunk = '') {
      raw += String(chunk);
    },
    get headers() {
      return headers;
    },
    get json() {
      return JSON.parse(raw || '{}');
    },
  };
}

describe('Segurança & Contrato HTTP do endpoint /api/kondo-ai', () => {
  it('rejeita métodos diferentes de POST com 405 e cabeçalhos de segurança', async () => {
    const mw = createKondoAiMiddleware();
    const res = mockRes();
    await mw(mockReq({ method: 'GET', body: '' }), res);

    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.allow, 'POST');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['cache-control'], 'no-store');
  });

  it('rejeita JSON malformado com 400', async () => {
    const mw = createKondoAiMiddleware();
    const res = mockRes();
    await mw(mockReq({ body: '{json-invalido' }), res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.json.error, 'Invalid JSON');
  });

  it('bloqueia payload acima de 32KB com 413 (proteção anti-DoS)', async () => {
    const mw = createKondoAiMiddleware();
    const res = mockRes();
    const hugeBody = JSON.stringify({ messages: [{ sender: 'user', text: 'A'.repeat(40_000) }] });
    await mw(mockReq({ body: hugeBody }), res);

    assert.equal(res.statusCode, 413);
  });

  it('aplica rate limiting por IP e devolve 429 + Retry-After', async () => {
    const mw = createKondoAiMiddleware({ rateLimitMax: 2, rateLimitWindowMs: 60_000 });
    const body = JSON.stringify({ messages: [{ sender: 'user', text: 'Olá' }] });

    const r1 = mockRes();
    await mw(mockReq({ body, ip: '10.0.0.1' }), r1);
    assert.equal(r1.statusCode, 200);

    const r2 = mockRes();
    await mw(mockReq({ body, ip: '10.0.0.1' }), r2);
    assert.equal(r2.statusCode, 200);

    const r3 = mockRes();
    await mw(mockReq({ body, ip: '10.0.0.1' }), r3);
    assert.equal(r3.statusCode, 429);
    assert.ok(Number(r3.headers['retry-after']) >= 1);
  });

  it('chama Gemini com sucesso quando chave presente e devolve resposta segura', async () => {
    const fakeFetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'Olá! Como posso ajudar na KONDO?' }] } }],
      }),
    });

    const mw = createKondoAiMiddleware({
      env: { GEMINI_API_KEY: 'test-key-123' },
      fetchImpl: fakeFetch,
    });
    const res = mockRes();
    await mw(
      mockReq({
        body: JSON.stringify({
          messages: [{ sender: 'user', text: 'Quero saber do KONDO Pay' }],
          context: { route: 'login', snapshot: null },
        }),
      }),
      res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.json.provider, 'gemini');
    assert.equal(res.json.reply, 'Olá! Como posso ajudar na KONDO?');
  });

  it('gera prompt respeitando o escopo da rota (/login, /admin resident vs management)', () => {
    const loginPrompt = buildSystemPrompt({ route: 'login', snapshot: null });
    assert.match(loginPrompt, /Portal de Login \(\/login\)/);

    const residentPrompt = buildSystemPrompt({
      route: 'admin',
      snapshot: {
        scope: 'resident',
        condoName: 'Residencial Atlântico Sul',
        unit: 'Bloco A • Apt 204',
        residentName: 'Nádia Tchissola',
        entity: '00428',
        myOpenKz: 85000,
        myUnpaidCount: 1,
        myActivePasses: 1,
      },
    });
    assert.match(residentPrompt, /nunca partilhe dados de outras unidades/i);
    assert.match(residentPrompt, /Bloco A • Apt 204/);
  });
});
