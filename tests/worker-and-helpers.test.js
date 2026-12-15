import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeSqlForSqlite } from '../server/d1Client.js';
import { parseAnimatableKpi } from '../src/admin/hooks/useAnimatedValue.js';
import { getPaginationRange } from '../src/admin/hooks/usePagination.js';
import worker, { withSecurityHeaders } from '../worker/index.js';

describe('Normalizador SQL D1/SQLite & Helpers de UI KONDO', () => {
  it('converte placeholders $1..$N, casts, booleanos e now() para SQLite/D1', () => {
    const out = normalizeSqlForSqlite(
      "UPDATE user_profiles SET is_active = NOT is_active, role = $1::kondo_role, updated_at = now() WHERE id = $2 AND is_active = true",
      ['CONDO_MANAGER', 'u-123']
    );
    assert.equal(out.sql.includes('::'), false);
    assert.match(out.sql, /CASE WHEN is_active = 1 THEN 0 ELSE 1 END/);
    assert.match(out.sql, /datetime\('now'\)/);
    assert.match(out.sql, /is_active = 1/);
    assert.deepEqual(out.params, ['CONDO_MANAGER', 'u-123']);
  });

  it('gera intervalos compactos de paginação com reticências corretas', () => {
    assert.deepEqual(getPaginationRange(1, 1), [1]);
    assert.deepEqual(getPaginationRange(2, 5), [1, 2, 3, 4, 5]);
    assert.deepEqual(getPaginationRange(1, 12), [1, 2, 'ellipsis-right', 12]);
    assert.deepEqual(getPaginationRange(6, 12), [1, 'ellipsis-left', 5, 6, 7, 'ellipsis-right', 12]);
    assert.deepEqual(getPaginationRange(12, 12), [1, 'ellipsis-left', 11, 12]);
  });

  it('identifica valores KPI animáveis e preserva códigos com zero à esquerda', () => {
    assert.deepEqual(parseAnimatableKpi('805 000 Kz'), {
      target: 805000,
      prefix: '',
      suffix: ' Kz',
      useSpaces: true,
    });
    assert.deepEqual(parseAnimatableKpi('94%'), {
      target: 94,
      prefix: '',
      suffix: '%',
      useSpaces: false,
    });
    assert.deepEqual(parseAnimatableKpi(12), {
      target: 12,
      prefix: '',
      suffix: '',
      useSpaces: false,
    });
    assert.equal(parseAnimatableKpi('00428'), null, 'Entidade Multicaixa não deve perder zeros à esquerda');
    assert.equal(parseAnimatableKpi('Online'), null);
  });
});

describe('Cloudflare Worker Edge (worker/index.js) & Cabeçalhos de Segurança', () => {
  it('injeta cabeçalhos de segurança (incl. HSTS em HTTPS) nas respostas de assets SPA', async () => {
    const fakeEnv = {
      ASSETS: {
        fetch: async () => new Response('<html>KONDO</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
      },
    };
    const res = await worker.fetch(new Request('https://kondo.casimirogundja.workers.dev/login'), fakeEnv);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff');
    assert.equal(res.headers.get('X-Frame-Options'), 'SAMEORIGIN');
    assert.equal(res.headers.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
    assert.match(res.headers.get('Permissions-Policy') || '', /camera=\(self\)/);
    assert.match(res.headers.get('Strict-Transport-Security') || '', /max-age=31536000/);
  });

  it('roteia /api/kondo/health pelo binding D1 e aplica cabeçalhos de segurança', async () => {
    const fakeD1 = {
      prepare: () => ({
        all: async () => ({ results: [{ db: 'kondo-db', engine: 'cloudflare-d1', tables_count: 11 }] }),
      }),
    };
    const res = await worker.fetch(
      new Request('https://kondo.casimirogundja.workers.dev/api/kondo/health'),
      { DB: fakeD1 }
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('X-Frame-Options'), 'SAMEORIGIN');
    const json = await res.json();
    assert.equal(json.connected, true);
    assert.equal(json.engine, 'cloudflare-d1');
    assert.equal(json.tables_count, 11);
  });

  it('withSecurityHeaders omite HSTS em HTTP local mas mantém demais cabeçalhos', () => {
    const wrapped = withSecurityHeaders(new Response('ok'), 'http://localhost:5173/');
    assert.equal(wrapped.headers.get('X-Frame-Options'), 'SAMEORIGIN');
    assert.equal(wrapped.headers.get('Strict-Transport-Security'), null);
  });
});
