import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { after, describe, it } from 'node:test';
import { closeDb, getDb } from '../server/db.js';
import { createKondoApiMiddleware, signSessionToken, verifySessionToken } from '../server/kondoApiHandler.js';

function createTestMiddleware(opts = {}) {
  return createKondoApiMiddleware({ poolOverride: getDb(), ...opts });
}

function mockReq({ method = 'GET', url = '/health', body = null, headers = {}, ip = '127.0.0.1' } = {}) {
  const payload = body !== null ? [Buffer.from(JSON.stringify(body), 'utf8')] : [];
  const stream = Readable.from(payload);
  stream.method = method;
  stream.url = url;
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

describe('Sessões Assinadas HMAC & API Cloudflare D1 / SQLite KONDO (/api/kondo/*)', () => {
  after(async () => {
    await closeDb();
  });

  it('assina e verifica token HMAC-SHA256 e rejeita assinatura adulterada', () => {
    const secret = 'test-secret-kondo';
    const token = signSessionToken({ id: 'u1', role: 'RESIDENT_OWNER' }, secret);
    const ok = verifySessionToken(token, secret);
    assert.equal(ok?.id, 'u1');
    assert.equal(ok?.role, 'RESIDENT_OWNER');
    assert.equal(verifySessionToken(`${token}tampered`, secret), null);
    assert.equal(verifySessionToken(token, 'wrong-secret'), null);
  });

  it('responde /health conectado ao Cloudflare D1 / SQLite com todas as tabelas criadas', async () => {
    const mw = createTestMiddleware();
    const res = mockRes();
    await mw(mockReq({ method: 'GET', url: '/health' }), res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.json.connected, true);
    assert.ok(res.json.tables_count >= 10);
  });

  it('bloqueia endpoints públicos de enumeração e auto-registo (/public/login-meta, /auth/identify, /auth/register)', async () => {
    const mw = createTestMiddleware();

    const metaRes = mockRes();
    await mw(mockReq({ method: 'GET', url: '/public/login-meta' }), metaRes);
    assert.equal(metaRes.statusCode, 403);

    const idRes = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/identify', body: { identifier: 'admin@kondo.co.ao' } }),
      idRes
    );
    assert.equal(idRes.statusCode, 403);

    const regRes = mockRes();
    await mw(
      mockReq({
        method: 'POST',
        url: '/auth/register',
        body: {
          name: 'Invasor Público',
          email: 'invasor@example.com',
          unit: 'Bloco Z • Apt 999',
          password: 'password123',
          condominiumId: '22222222-2222-4222-8222-222222222201',
        },
      }),
      regRes
    );
    assert.equal(regRes.statusCode, 403);
  });

  it('aplica rate-limiting contra força bruta no /auth/login (429 + Retry-After) e evita enumeração de e-mail', async () => {
    const mw = createTestMiddleware({ loginRateLimitMax: 3, loginRateLimitWindowMs: 60_000 });

    const missingUser = mockRes();
    await mw(
      mockReq({
        method: 'POST',
        url: '/auth/login',
        ip: '198.51.100.10',
        body: { identifier: 'nao.existe@kondo.co.ao', password: 'wrong' },
      }),
      missingUser
    );
    assert.equal(missingUser.statusCode, 401);

    const wrongPass1 = mockRes();
    await mw(
      mockReq({
        method: 'POST',
        url: '/auth/login',
        ip: '198.51.100.10',
        body: { identifier: 'admin@kondo.co.ao', password: 'wrong1' },
      }),
      wrongPass1
    );
    assert.equal(wrongPass1.statusCode, 401);
    assert.equal(
      missingUser.json.error,
      wrongPass1.json.error,
      'Erro de login deve ser idêntico para e-mail inexistente e senha incorreta'
    );

    const wrongPass2 = mockRes();
    await mw(
      mockReq({
        method: 'POST',
        url: '/auth/login',
        ip: '198.51.100.10',
        body: { identifier: 'admin@kondo.co.ao', password: 'wrong2' },
      }),
      wrongPass2
    );
    assert.equal(wrongPass2.statusCode, 401);

    const wrongPass3 = mockRes();
    await mw(
      mockReq({
        method: 'POST',
        url: '/auth/login',
        ip: '198.51.100.10',
        body: { identifier: 'admin@kondo.co.ao', password: 'wrong3' },
      }),
      wrongPass3
    );
    assert.equal(wrongPass3.statusCode, 401);

    // 4ª tentativa consecutiva deve receber 429 Too Many Requests
    const blocked = mockRes();
    await mw(
      mockReq({
        method: 'POST',
        url: '/auth/login',
        ip: '198.51.100.10',
        body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' },
      }),
      blocked
    );
    assert.equal(blocked.statusCode, 429);
    assert.ok(Number(blocked.headers['retry-after']) >= 1);
  });

  it('bloqueia /bootstrap sem cookie autenticado (401)', async () => {
    const mw = createTestMiddleware();
    const res = mockRes();
    await mw(mockReq({ method: 'GET', url: '/bootstrap' }), res);
    assert.equal(res.statusCode, 401);
  });

  it('autentica Morador no D1/SQLite com isolamento estrito à própria fracção', async () => {
    const mw = createTestMiddleware();

    // 1. Rejeitar senha errada
    const badLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'nadia.tchissola@gmail.com', password: 'errada' } }),
      badLogin
    );
    assert.equal(badLogin.statusCode, 401);

    // 2. Autenticar com senha correta
    const okLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'nadia.tchissola@gmail.com', password: 'kondo123' } }),
      okLogin
    );
    assert.equal(okLogin.statusCode, 200);
    assert.equal(okLogin.json.ok, true);
    const cookie = String(okLogin.headers['set-cookie'] || '').split(';')[0];
    assert.ok(cookie.startsWith('kondo_sid='));

    // 3. Bootstrap do Morador devolve APENAS a sua fracção e faturas
    const boot = mockRes();
    await mw(mockReq({ method: 'GET', url: '/bootstrap', headers: { cookie } }), boot);
    assert.equal(boot.statusCode, 200);
    assert.equal(boot.json.residents.length, 1);
    assert.equal(boot.json.residents[0].email, 'nadia.tchissola@gmail.com');
    assert.ok(boot.json.invoices.every((inv) => inv.unit === 'Bloco A • Apt 204'));

    // 4. Morador tentando criar condomínio recebe 403 Forbidden no servidor
    const forbiddenCondo = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/condominiums', headers: { cookie }, body: { name: 'Condo Invasor' } }),
      forbiddenCondo
    );
    assert.equal(forbiddenCondo.statusCode, 403);
  });

  it('garante que Portaria autenticada no D1/SQLite recebe ZERO faturas em /bootstrap', async () => {
    const mw = createTestMiddleware();
    const login = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'portaria@atlanticosul.co.ao', password: 'kondo123' } }),
      login
    );
    assert.equal(login.statusCode, 200);
    const cookie = String(login.headers['set-cookie'] || '').split(';')[0];

    const boot = mockRes();
    await mw(mockReq({ method: 'GET', url: '/bootstrap', headers: { cookie } }), boot);
    assert.equal(boot.statusCode, 200);
    assert.equal(boot.json.invoices.length, 0, 'Portaria não pode receber nenhuma fatura do D1');
    assert.ok(boot.json.accessLogs.length >= 1);
  });

  it('bloqueia acesso cruzado entre condomínios (anti-IDOR) para Síndico e Portaria', async () => {
    const mw = createTestMiddleware();
    const pool = getDb();

    // Login como Síndico do Atlântico Sul (2222...201)
    const synLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'sindico@atlanticosul.co.ao', password: 'kondo123' } }),
      synLogin
    );
    assert.equal(synLogin.statusCode, 200);
    const synCookie = String(synLogin.headers['set-cookie'] || '').split(';')[0];

    // Localizar registos pertencentes ao Miramar Prime (2222...202)
    const miramarTicket = (
      await pool.query("SELECT id, status FROM tickets WHERE condominium_id = '22222222-2222-4222-8222-222222222202' LIMIT 1")
    ).rows[0];
    const miramarRsv = (
      await pool.query("SELECT id, status FROM reservations WHERE condominium_id = '22222222-2222-4222-8222-222222222202' LIMIT 1")
    ).rows[0];
    const miramarAcc = (
      await pool.query("SELECT id, status FROM access_logs WHERE condominium_id = '22222222-2222-4222-8222-222222222202' LIMIT 1")
    ).rows[0];

    if (miramarTicket) {
      const r = mockRes();
      await mw(mockReq({ method: 'PATCH', url: `/tickets/${miramarTicket.id}/cycle`, headers: { cookie: synCookie } }), r);
      assert.equal(r.statusCode, 404, 'Síndico do Atlântico Sul NÃO pode alterar manutenção do Miramar Prime');
    }
    if (miramarRsv) {
      const r = mockRes();
      await mw(
        mockReq({
          method: 'PATCH',
          url: `/reservations/${miramarRsv.id}/status`,
          headers: { cookie: synCookie },
          body: { status: 'Recusada' },
        }),
        r
      );
      assert.equal(r.statusCode, 404, 'Síndico do Atlântico Sul NÃO pode alterar reserva do Miramar Prime');
    }
    if (miramarAcc) {
      const r = mockRes();
      await mw(
        mockReq({
          method: 'PATCH',
          url: `/access-logs/${miramarAcc.id}/status`,
          headers: { cookie: synCookie },
          body: { status: 'Saída registada' },
        }),
        r
      );
      assert.equal(r.statusCode, 404, 'Síndico do Atlântico Sul NÃO pode operar portaria do Miramar Prime');
    }
  });

  it('revoga imediatamente sessões/cookies de utilizador bloqueado em TODAS as rotas protegidas', async () => {
    const mw = createTestMiddleware();
    const adminLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' } }),
      adminLogin
    );
    assert.equal(adminLogin.statusCode, 200);
    const adminCookie = String(adminLogin.headers['set-cookie'] || '').split(';')[0];

    const uniqueEmail = `sindico.teste.${Date.now()}@kondo.co.ao`;
    let createdId = null;
    let createdTicketId = null;

    try {
      // 1. Admin cria Síndico para o Condomínio Vida Pacífica Sul
      const createRes = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/team',
          headers: { cookie: adminCookie },
          body: {
            role: 'CONDO_MANAGER',
            name: 'Síndico Teste E2E',
            email: uniqueEmail,
            phone: '+244 923 999 888',
            password: 'teste1234',
            condominiumId: '22222222-2222-4222-8222-222222222203',
            setAsPrimarySyndic: false,
          },
        }),
        createRes
      );
      assert.equal(createRes.statusCode, 201);
      createdId = createRes.json.user.id;
      assert.equal(createRes.json.user.role, 'CONDO_MANAGER');

      // 2. Novo Síndico faz login real no D1/SQLite
      const syndicLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: uniqueEmail, password: 'teste1234' } }),
        syndicLogin
      );
      assert.equal(syndicLogin.statusCode, 200);
      const syndicCookie = String(syndicLogin.headers['set-cookie'] || '').split(';')[0];

      // 3. Síndico ativo consegue abrir ticket e vê apenas o seu condomínio
      const syndicBoot = mockRes();
      await mw(mockReq({ method: 'GET', url: '/bootstrap', headers: { cookie: syndicCookie } }), syndicBoot);
      assert.equal(syndicBoot.statusCode, 200);
      assert.equal(syndicBoot.json.condominiums.length, 1);
      assert.equal(syndicBoot.json.condominiums[0].id, '22222222-2222-4222-8222-222222222203');

      const okTicket = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/tickets',
          headers: { cookie: syndicCookie },
          body: { title: 'Teste pré-bloqueio', category: 'Hidráulica' },
        }),
        okTicket
      );
      assert.equal(okTicket.statusCode, 201);
      createdTicketId = okTicket.json.ticket.id;

      // Síndico NÃO pode criar equipa (403)
      const forbiddenTeam = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/team',
          headers: { cookie: syndicCookie },
          body: { role: 'TENANT_ADMIN', name: 'Invasor', email: 'inv@kondo.co.ao', password: '123456' },
        }),
        forbiddenTeam
      );
      assert.equal(forbiddenTeam.statusCode, 403);

      // 4. Admin bloqueia o Síndico -> TANTO novo login QUANTO o cookie já emitido falham imediatamente com 401!
      const toggleRes = mockRes();
      await mw(
        mockReq({ method: 'PATCH', url: `/team/${createdId}/status`, headers: { cookie: adminCookie } }),
        toggleRes
      );
      assert.equal(toggleRes.statusCode, 200);
      assert.equal(toggleRes.json.user.isActive, false);

      const staleCookieMutation = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/tickets',
          headers: { cookie: syndicCookie },
          body: { title: 'Tentativa após bloqueio', category: 'Hidráulica' },
        }),
        staleCookieMutation
      );
      assert.equal(staleCookieMutation.statusCode, 401, 'Cookie de utilizador bloqueado deve ser rejeitado imediatamente');
      assert.match(String(staleCookieMutation.headers['set-cookie'] || ''), /Max-Age=0/);

      const blockedLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: uniqueEmail, password: 'teste1234' } }),
        blockedLogin
      );
      assert.equal(blockedLogin.statusCode, 401);
    } finally {
      const pool = getDb();
      if (createdTicketId) {
        await pool.query('DELETE FROM tickets WHERE id = $1', [createdTicketId]).catch(() => {});
      }
      if (createdId) {
        await pool.query('DELETE FROM audit_logs WHERE entity_id = $1 OR actor_user_id = $2', [createdId, createdId]).catch(() => {});
        await pool.query('DELETE FROM user_profiles WHERE id = $1', [createdId]).catch(() => {});
      }
    }
  });

  it('aplica todas as regras ao editar e excluir Moradores e Utilizadores no D1/SQLite', async () => {
    const mw = createTestMiddleware();
    const pool = getDb();

    const adminLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' } }),
      adminLogin
    );
    assert.equal(adminLogin.statusCode, 200);
    const adminCookie = String(adminLogin.headers['set-cookie'] || '').split(';')[0];
    const adminId = adminLogin.json.user.id;

    const stamp = Date.now();
    const resEmail = `morador.crud.${stamp}@kondo.co.ao`;
    const resUpdatedEmail = `morador.editado.${stamp}@kondo.co.ao`;
    const staffEmail = `portaria.crud.${stamp}@kondo.co.ao`;

    let residentId = null;
    let invoiceId = null;
    let staffId = null;

    try {
      // 1. Admin NÃO pode excluir nem rebaixar a própria conta
      const selfDel = mockRes();
      await mw(mockReq({ method: 'DELETE', url: `/team/${adminId}`, headers: { cookie: adminCookie } }), selfDel);
      assert.equal(selfDel.statusCode, 400);

      const selfDemote = mockRes();
      await mw(
        mockReq({
          method: 'PATCH',
          url: `/team/${adminId}`,
          headers: { cookie: adminCookie },
          body: { name: adminLogin.json.user.name, email: adminLogin.json.user.email, role: 'CONDO_MANAGER' },
        }),
        selfDemote
      );
      assert.equal(selfDemote.statusCode, 400);

      // 2. Criar, editar e excluir utilizador de Portaria (team)
      const createStaff = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/team',
          headers: { cookie: adminCookie },
          body: {
            role: 'STAFF_CONCIERGE',
            name: 'Operador Teste',
            email: staffEmail,
            phone: '+244 923 888 001',
            condominiumId: '22222222-2222-4222-8222-222222222201',
            password: 'teste1234',
          },
        }),
        createStaff
      );
      assert.equal(createStaff.statusCode, 201);
      staffId = createStaff.json.user.id;

      const editStaff = mockRes();
      await mw(
        mockReq({
          method: 'PATCH',
          url: `/team/${staffId}`,
          headers: { cookie: adminCookie },
          body: {
            name: 'Operador Atualizado',
            email: staffEmail,
            phone: '+244 923 888 002',
            title: 'Guarita Noturna',
            role: 'STAFF_CONCIERGE',
            condominiumId: '22222222-2222-4222-8222-222222222201',
          },
        }),
        editStaff
      );
      assert.equal(editStaff.statusCode, 200);
      assert.equal(editStaff.json.user.name, 'Operador Atualizado');
      assert.equal(editStaff.json.user.title, 'Guarita Noturna');

      const delStaff = mockRes();
      await mw(mockReq({ method: 'DELETE', url: `/team/${staffId}`, headers: { cookie: adminCookie } }), delStaff);
      assert.equal(delStaff.statusCode, 200);
      staffId = null;

      // 3. Criar Morador (devolve resident + user sincronizado) -> bloquear duplicado (409) -> editar -> bloquear exclusão com fatura aberta -> liquidar -> excluir
      const createRes = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/residents',
          headers: { cookie: adminCookie },
          body: {
            condominiumId: '22222222-2222-4222-8222-222222222201',
            name: 'Morador Teste CRUD',
            unit: `Bloco Z • Apt ${String(stamp).slice(-3)}`,
            role: 'Proprietário',
            bi: '005900112LA045',
            phone: '+244 923 700 100',
            email: resEmail,
            vehicle: 'LD-99-00-ZZ',
          },
        }),
        createRes
      );
      assert.equal(createRes.statusCode, 201);
      residentId = createRes.json.resident.id;
      assert.equal(createRes.json.user?.email, resEmail, 'POST /residents deve devolver a conta user sincronizada');

      // Duplicado deve retornar 409 Conflict
      const dupRes = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/residents',
          headers: { cookie: adminCookie },
          body: {
            condominiumId: '22222222-2222-4222-8222-222222222201',
            name: 'Outro Morador',
            unit: 'Bloco Z • Apt 998',
            email: resEmail,
          },
        }),
        dupRes
      );
      assert.equal(dupRes.statusCode, 409);

      const editRes = mockRes();
      await mw(
        mockReq({
          method: 'PATCH',
          url: `/residents/${residentId}`,
          headers: { cookie: adminCookie },
          body: {
            name: 'Morador Editado CRUD',
            unit: createRes.json.resident.unit,
            role: 'Inquilino',
            bi: '005900112LA045',
            phone: '+244 923 700 200',
            email: resUpdatedEmail,
            vehicle: 'LD-11-22-AA',
            biometricStatus: 'Validada',
          },
        }),
        editRes
      );
      assert.equal(editRes.statusCode, 200);
      assert.equal(editRes.json.resident.name, 'Morador Editado CRUD');
      assert.equal(editRes.json.resident.email, resUpdatedEmail);
      assert.equal(editRes.json.user?.email, resUpdatedEmail);

      // Emitir fatura pendente para esse morador
      const invRes = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/invoices',
          headers: { cookie: adminCookie },
          body: {
            condominiumId: '22222222-2222-4222-8222-222222222201',
            unit: createRes.json.resident.unit,
            residentName: 'Morador Editado CRUD',
            description: 'Quota Teste Bloqueio Exclusão',
            amountKz: 50000,
            dueDate: '2026-12-28',
          },
        }),
        invRes
      );
      assert.equal(invRes.statusCode, 201);
      invoiceId = invRes.json.invoice.id;

      // Tentar excluir com fatura pendente -> DEVE BLOQUEAR (409)
      const blockedDel = mockRes();
      await mw(
        mockReq({ method: 'DELETE', url: `/residents/${residentId}`, headers: { cookie: adminCookie } }),
        blockedDel
      );
      assert.equal(blockedDel.statusCode, 409);
      assert.match(blockedDel.json.error, /em aberto/i);

      // Liquidar fatura -> Agora exclusão DEVE passar (200) e revogar login do morador
      const payRes = mockRes();
      await mw(
        mockReq({
          method: 'PATCH',
          url: `/invoices/${invoiceId}/status`,
          headers: { cookie: adminCookie },
          body: { status: 'Pago' },
        }),
        payRes
      );
      assert.equal(payRes.statusCode, 200);

      const okDel = mockRes();
      await mw(
        mockReq({ method: 'DELETE', url: `/residents/${residentId}`, headers: { cookie: adminCookie } }),
        okDel
      );
      assert.equal(okDel.statusCode, 200);
      residentId = null;

      // Confirmar que o login do morador excluído foi revogado (401)
      const revokedLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: resUpdatedEmail, password: 'kondo123' } }),
        revokedLogin
      );
      assert.equal(revokedLogin.statusCode, 401);
    } finally {
      if (invoiceId) {
        await pool.query('DELETE FROM invoices WHERE id = $1', [invoiceId]).catch(() => {});
      }
      if (residentId) {
        await pool.query('DELETE FROM user_profiles WHERE resident_id = $1', [residentId]).catch(() => {});
        await pool.query('DELETE FROM residents WHERE id = $1', [residentId]).catch(() => {});
      }
      if (staffId) {
        await pool.query('DELETE FROM user_profiles WHERE id = $1', [staffId]).catch(() => {});
      }
    }
  });

  it('aplica regras de Editar, Arquivar (bloqueando operações), Excluir Condomínio e Auditoria no D1/SQLite', async () => {
    const mw = createTestMiddleware();
    const pool = getDb();

    const adminLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' } }),
      adminLogin
    );
    assert.equal(adminLogin.statusCode, 200);
    const adminCookie = String(adminLogin.headers['set-cookie'] || '').split(';')[0];

    // Síndico NÃO pode ver auditoria (403)
    const synLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'sindico@atlanticosul.co.ao', password: 'kondo123' } }),
      synLogin
    );
    assert.equal(synLogin.statusCode, 200);
    const synCookie = String(synLogin.headers['set-cookie'] || '').split(';')[0];

    const forbiddenAudit = mockRes();
    await mw(mockReq({ method: 'GET', url: '/audit-logs', headers: { cookie: synCookie } }), forbiddenAudit);
    assert.equal(forbiddenAudit.statusCode, 403);

    const stamp = String(Date.now()).slice(-4);
    const condoCode = `TST-${stamp}`;
    let tempCondoId = null;

    try {
      // 1. Condomínio com moradores/faturas (RAS-01) NÃO pode ser excluído definitivamente (409)
      const blockedCondoDel = mockRes();
      await mw(
        mockReq({
          method: 'DELETE',
          url: '/condominiums/22222222-2222-4222-8222-222222222201',
          headers: { cookie: adminCookie },
          body: { confirmCode: 'RAS-01' },
        }),
        blockedCondoDel
      );
      assert.equal(blockedCondoDel.statusCode, 409);

      // 2. Admin cria condomínio vazio -> edita -> arquiva -> bloqueia operações enquanto arquivado -> reativa -> exclui
      const createRes = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/condominiums',
          headers: { cookie: adminCookie },
          body: {
            name: 'Condomínio Teste Auditoria',
            code: condoCode,
            location: 'Talatona, Luanda',
            totalUnits: 20,
            occupiedUnits: 0,
            monthlyFeeKz: 55000,
            syndicName: 'A definir',
            syndicPhone: '+244 923 000 111',
          },
        }),
        createRes
      );
      assert.equal(createRes.statusCode, 201);
      tempCondoId = createRes.json.condominium.id;

      const editRes = mockRes();
      await mw(
        mockReq({
          method: 'PATCH',
          url: `/condominiums/${tempCondoId}`,
          headers: { cookie: adminCookie },
          body: {
            name: 'Condomínio Teste Editado',
            code: condoCode,
            location: 'Kilamba, Luanda',
            totalUnits: 30,
            occupiedUnits: 5,
            monthlyFeeKz: 70000,
            multicaixaEntity: '00991',
            syndicName: 'Eng. Teste',
            syndicPhone: '+244 923 000 222',
          },
        }),
        editRes
      );
      assert.equal(editRes.statusCode, 200);
      assert.equal(editRes.json.condominium.name, 'Condomínio Teste Editado');
      assert.equal(editRes.json.condominium.monthlyFeeKz, 70000);

      const archRes = mockRes();
      await mw(
        mockReq({ method: 'PATCH', url: `/condominiums/${tempCondoId}/archive`, headers: { cookie: adminCookie } }),
        archRes
      );
      assert.equal(archRes.statusCode, 200);
      assert.equal(archRes.json.condominium.isArchived, true);

      // Operações em condomínio arquivado DEVEM retornar 409 Conflict
      const blockedTicket = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/tickets',
          headers: { cookie: adminCookie },
          body: { condominiumId: tempCondoId, title: 'Manutenção em arquivado' },
        }),
        blockedTicket
      );
      assert.equal(blockedTicket.statusCode, 409);

      const blockedBatch = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/invoices/batch',
          headers: { cookie: adminCookie },
          body: { condominiumId: tempCondoId },
        }),
        blockedBatch
      );
      assert.equal(blockedBatch.statusCode, 409);

      const restoreRes = mockRes();
      await mw(
        mockReq({ method: 'PATCH', url: `/condominiums/${tempCondoId}/archive`, headers: { cookie: adminCookie } }),
        restoreRes
      );
      assert.equal(restoreRes.statusCode, 200);
      assert.equal(restoreRes.json.condominium.isArchived, false);

      // Tentativa de exclusão com código errado -> 400
      const wrongCodeDel = mockRes();
      await mw(
        mockReq({
          method: 'DELETE',
          url: `/condominiums/${tempCondoId}`,
          headers: { cookie: adminCookie },
          body: { confirmCode: 'ERRADO' },
        }),
        wrongCodeDel
      );
      assert.equal(wrongCodeDel.statusCode, 400);

      // Exclusão com código exato -> 200
      const okDel = mockRes();
      await mw(
        mockReq({
          method: 'DELETE',
          url: `/condominiums/${tempCondoId}`,
          headers: { cookie: adminCookie },
          body: { confirmCode: condoCode },
        }),
        okDel
      );
      assert.equal(okDel.statusCode, 200);

      // 3. Consultar /audit-logs como Admin e confirmar o rastro das ações
      const auditRes = mockRes();
      await mw(mockReq({ method: 'GET', url: '/audit-logs', headers: { cookie: adminCookie } }), auditRes);
      assert.equal(auditRes.statusCode, 200);
      assert.ok(Array.isArray(auditRes.json.auditLogs) && auditRes.json.auditLogs.length > 0);
      const actions = auditRes.json.auditLogs.map((a) => a.action);
      assert.ok(actions.includes('DELETE_CONDOMINIUM'));
      assert.ok(actions.includes('ARCHIVE_CONDOMINIUM'));
      tempCondoId = null;
    } finally {
      if (tempCondoId) {
        await pool.query('DELETE FROM condominiums WHERE id = $1', [tempCondoId]).catch(() => {});
      }
      await pool
        .query("DELETE FROM audit_logs WHERE json_extract(metadata, '$.code') = $1", [condoCode])
        .catch(() => {});
    }
  });

  it('suporta Encomendas (PIN), Assembleias Digitais (anti-duplo voto) e Documentos (anti-XSS) no D1/SQLite', async () => {
    const mw = createTestMiddleware();
    const pool = getDb();

    const adminLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' } }),
      adminLogin
    );
    assert.equal(adminLogin.statusCode, 200);
    const adminCookie = String(adminLogin.headers['set-cookie'] || '').split(';')[0];

    let parcelId = null;
    let assemblyId = null;
    let docId = null;

    try {
      // 1. Criar Encomenda com PIN de 6 dígitos e validar entrega com PIN incorreto (400) vs correto (200)
      const pRes = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/parcels',
          headers: { cookie: adminCookie },
          body: {
            unit: 'Bloco A • Apt 204',
            recipientName: 'Morador Teste',
            carrier: 'DHL Express',
            description: 'Envelope registado',
          },
        }),
        pRes
      );
      assert.equal(pRes.statusCode, 201);
      assert.match(pRes.json.parcel.pickupCode, /^\d{6}$/);
      parcelId = pRes.json.parcel.id;

      const badPin = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: `/parcels/${parcelId}/deliver`,
          headers: { cookie: adminCookie },
          body: { pickupCode: '000000' === pRes.json.parcel.pickupCode ? '999999' : '000000' },
        }),
        badPin
      );
      assert.equal(badPin.statusCode, 400);

      const goodPin = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: `/parcels/${parcelId}/deliver`,
          headers: { cookie: adminCookie },
          body: { pickupCode: pRes.json.parcel.pickupCode },
        }),
        goodPin
      );
      assert.equal(goodPin.statusCode, 200);
      assert.equal(goodPin.json.parcel.status, 'Entregue');

      // 2. Criar Assembleia Digital, votar uma vez (200), bloquear duplo voto (409) e encerrar (200)
      const asmRes = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/assemblies',
          headers: { cookie: adminCookie },
          body: {
            title: 'Assembleia de Teste Automatizado',
            description: 'Aprovação de melhoria na iluminação LED.',
            options: ['A favor', 'Contra'],
          },
        }),
        asmRes
      );
      assert.equal(asmRes.statusCode, 201);
      assemblyId = asmRes.json.assembly.id;

      const vote1 = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: `/assemblies/${assemblyId}/vote`,
          headers: { cookie: adminCookie },
          body: { choice: 'A favor', unit: 'UNIT-TEST-1' },
        }),
        vote1
      );
      assert.equal(vote1.statusCode, 200);
      assert.equal(vote1.json.assembly.totalVotes, 1);

      const vote2 = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: `/assemblies/${assemblyId}/vote`,
          headers: { cookie: adminCookie },
          body: { choice: 'Contra', unit: 'UNIT-TEST-1' },
        }),
        vote2
      );
      assert.equal(vote2.statusCode, 409, 'Mesma fracção não pode votar duas vezes');

      const closeRes = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: `/assemblies/${assemblyId}/close`,
          headers: { cookie: adminCookie },
        }),
        closeRes
      );
      assert.equal(closeRes.statusCode, 200);
      assert.equal(closeRes.json.assembly.status, 'Encerrada');

      // 3. Bloquear URL javascript: em Documentos (400), aceitar URL https:// (201) e remover (200)
      const badDoc = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/documents',
          headers: { cookie: adminCookie },
          body: { title: 'Doc Malicioso', fileUrl: 'javascript:alert(1)' },
        }),
        badDoc
      );
      assert.equal(badDoc.statusCode, 400);

      const okDoc = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/documents',
          headers: { cookie: adminCookie },
          body: {
            title: 'Regulamento Interno Teste',
            category: 'Regulamento',
            referencePeriod: '2026',
            fileUrl: 'https://kondo.casimirogundja.workers.dev/regulamento.pdf',
          },
        }),
        okDoc
      );
      assert.equal(okDoc.statusCode, 201);
      docId = okDoc.json.document.id;

      const delDoc = mockRes();
      await mw(
        mockReq({
          method: 'DELETE',
          url: `/documents/${docId}`,
          headers: { cookie: adminCookie },
        }),
        delDoc
      );
      assert.equal(delDoc.statusCode, 200);
      docId = null;
    } finally {
      if (parcelId) await pool.query('DELETE FROM parcels WHERE id = $1', [parcelId]).catch(() => {});
      if (assemblyId) {
        await pool.query('DELETE FROM assembly_votes WHERE assembly_id = $1', [assemblyId]).catch(() => {});
        await pool.query('DELETE FROM assemblies WHERE id = $1', [assemblyId]).catch(() => {});
      }
      if (docId) await pool.query('DELETE FROM condo_documents WHERE id = $1', [docId]).catch(() => {});
    }
  });

  it('persiste leads públicos, bloqueia lote duplicado, impede double-booking e protege taxa de reserva e serviços', async () => {
    const mw = createTestMiddleware();
    const pool = getDb();
    let leadId = null;
    let rsvId = null;
    const createdBatchIds = [];

    try {
      // 1. Lead público: valida e-mail inválido (400) e persiste lead válido (201)
      const badLead = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/public/leads',
          body: { name: 'Lead Invalido', email: 'sem-arroba', phone: '+244 923 111 222' },
        }),
        badLead
      );
      assert.equal(badLead.statusCode, 400);

      const okLead = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/public/leads',
          body: {
            name: 'Administradora Teste Luanda',
            email: `lead_${Date.now()}@kondo.co.ao`,
            phone: '+244 923 444 555',
            roleTitle: 'Diretor Comercial',
            source: 'landing_modal',
          },
        }),
        okLead
      );
      assert.equal(okLead.statusCode, 201);
      leadId = okLead.json.id;
      assert.ok(leadId);

      // Login como Admin e como Morador e Síndico
      const adminLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' } }),
        adminLogin
      );
      const adminCookie = String(adminLogin.headers['set-cookie'] || '').split(';')[0];

      const resLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'nadia.tchissola@gmail.com', password: 'kondo123' } }),
        resLogin
      );
      assert.equal(resLogin.statusCode, 200);
      const resCookie = String(resLogin.headers['set-cookie'] || '').split(';')[0];

      const synLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'sindico@atlanticosul.co.ao', password: 'kondo123' } }),
        synLogin
      );
      assert.equal(synLogin.statusCode, 200);
      const synCookie = String(synLogin.headers['set-cookie'] || '').split(';')[0];

      // 2. Emissão de lote com período dinâmico + bloqueio de duplicação (409 com mensagem real)
      const batchDesc = `Quota Ordinária • Teste ${Date.now()}`;
      const batch1 = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/invoices/batch',
          headers: { cookie: adminCookie },
          body: {
            condominiumId: '22222222-2222-4222-8222-222222222201',
            description: batchDesc,
            dueDate: '2026-12-20',
          },
        }),
        batch1
      );
      assert.equal(batch1.statusCode, 201);
      (batch1.json.invoices || []).forEach((inv) => createdBatchIds.push(inv.id));
      assert.ok(createdBatchIds.length > 0);

      const batch2 = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/invoices/batch',
          headers: { cookie: adminCookie },
          body: {
            condominiumId: '22222222-2222-4222-8222-222222222201',
            description: batchDesc,
            dueDate: '2026-12-20',
          },
        }),
        batch2
      );
      assert.equal(batch2.statusCode, 409);
      assert.match(String(batch2.json.error || ''), /já foram emitidas/i);

      // 3. Reserva: morador não pode zerar taxa (feeKz imposto no servidor) + double-booking retorna 409
      const testDate = '2028-06-15';
      const rsv1 = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/reservations',
          headers: { cookie: resCookie },
          body: {
            area: 'Salão de Festas Principal',
            date: testDate,
            slot: '14:00 – 21:00',
            feeKz: 0,
          },
        }),
        rsv1
      );
      assert.equal(rsv1.statusCode, 201);
      rsvId = rsv1.json.reservation.id;
      assert.equal(rsv1.json.reservation.feeKz, 45000, 'Taxa de reserva deve ser imposta pelo servidor para morador');

      const rsv2 = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/reservations',
          headers: { cookie: resCookie },
          body: {
            area: 'Salão de Festas Principal',
            date: testDate,
            slot: '14:00 – 21:00',
          },
        }),
        rsv2
      );
      assert.equal(rsv2.statusCode, 409);
      assert.match(String(rsv2.json.error || ''), /já existe uma reserva/i);

      // 4. PATCH /services/:id restrito a TENANT_ADMIN (Síndico recebe 403)
      const synPatch = mockRes();
      await mw(
        mockReq({
          method: 'PATCH',
          url: '/services/66666666-6666-4666-8666-666666666601',
          headers: { cookie: synCookie },
          body: { name: 'Tentativa Síndico', category: 'Energia' },
        }),
        synPatch
      );
      assert.equal(synPatch.statusCode, 403);
    } finally {
      if (leadId) await pool.query('DELETE FROM leads WHERE id = $1', [leadId]).catch(() => {});
      if (rsvId) await pool.query('DELETE FROM reservations WHERE id = $1', [rsvId]).catch(() => {});
      for (const id of createdBatchIds) {
        await pool.query('DELETE FROM invoices WHERE id = $1', [id]).catch(() => {});
      }
    }
  });

  it('suporta autenticacao Bearer Token para App nativo iOS/Android sem expor token no login Web', async () => {
    const mw = createTestMiddleware();

    // 1. Login Web padrao NAO expoe token no JSON (apenas cookie HttpOnly)
    const webLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' } }),
      webLogin
    );
    assert.equal(webLogin.statusCode, 200);
    assert.equal(webLogin.json.token, undefined);

    // 2. Login App Nativo (X-Kondo-Client: native) devolve token assinado e autentica /bootstrap via Bearer
    const nativeLogin = mockRes();
    await mw(
      mockReq({
        method: 'POST',
        url: '/auth/login',
        headers: { 'x-kondo-client': 'native' },
        body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' },
      }),
      nativeLogin
    );
    assert.equal(nativeLogin.statusCode, 200);
    assert.ok(typeof nativeLogin.json.token === 'string' && nativeLogin.json.token.includes('.'));

    const bearerBoot = mockRes();
    await mw(
      mockReq({
        method: 'GET',
        url: '/bootstrap',
        headers: { authorization: `Bearer ${nativeLogin.json.token}` },
      }),
      bearerBoot
    );
    assert.equal(bearerBoot.statusCode, 200);
    assert.equal(bearerBoot.json.sessionUser.email, 'admin@kondo.co.ao');
  });

  it('bloqueia alteracao de condominio diferente do contexto ativo (X-Kondo-Active-Condo -> 409)', async () => {
    const mw = createTestMiddleware();

    const adminLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' } }),
      adminLogin
    );
    assert.equal(adminLogin.statusCode, 200);
    const adminCookie = String(adminLogin.headers['set-cookie'] || '').split(';')[0];

    const activeCondoId = '22222222-2222-4222-8222-222222222201';
    const otherCondoId = '22222222-2222-4222-8222-222222222202';

    // 1. Tentar alternar modulo no condominio NAO selecionado -> 409
    const blockedMod = mockRes();
    await mw(
      mockReq({
        method: 'PATCH',
        url: `/condominiums/${otherCondoId}/modules`,
        headers: { cookie: adminCookie, 'x-kondo-active-condo': activeCondoId },
        body: { moduleKey: 'pay' },
      }),
      blockedMod
    );
    assert.equal(blockedMod.statusCode, 409);
    assert.match(String(blockedMod.json.error || ''), /alterne primeiro/i);

    // 2. Tentar editar condominio NAO selecionado -> 409
    const blockedEdit = mockRes();
    await mw(
      mockReq({
        method: 'PATCH',
        url: `/condominiums/${otherCondoId}`,
        headers: { cookie: adminCookie, 'x-kondo-active-condo': activeCondoId },
        body: { name: 'Miramar Alterado', code: 'RMP-02', location: 'Miramar' },
      }),
      blockedEdit
    );
    assert.equal(blockedEdit.statusCode, 409);

    // 3. Tentar arquivar condominio NAO selecionado -> 409
    const blockedArch = mockRes();
    await mw(
      mockReq({
        method: 'PATCH',
        url: `/condominiums/${otherCondoId}/archive`,
        headers: { cookie: adminCookie, 'x-kondo-active-condo': activeCondoId },
      }),
      blockedArch
    );
    assert.equal(blockedArch.statusCode, 409);
  });

  it('lista, atualiza estado e remove Solicitacoes (GundjaTech) apenas para TENANT_ADMIN', async () => {
    const mw = createTestMiddleware();
    const pool = getDb();
    let createdLeadId = null;

    try {
      const leadRes = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/public/leads',
          body: {
            name: 'Cliente Comercial GundjaTech',
            email: `comercial_${Date.now()}@empresa.ao`,
            phone: '+244 923 555 666',
            roleTitle: 'Administradora',
            source: 'landing_modal',
          },
        }),
        leadRes
      );
      assert.equal(leadRes.statusCode, 201);
      createdLeadId = leadRes.json.id;

      // Síndico e TENANT_ADMIN NÃO podem aceder a /leads GundjaTech (403 — isolamento multi-tenant)
      const synLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'sindico@atlanticosul.co.ao', password: 'kondo123' } }),
        synLogin
      );
      const synCookie = String(synLogin.headers['set-cookie'] || '').split(';')[0];

      const forbiddenLeads = mockRes();
      await mw(mockReq({ method: 'GET', url: '/leads', headers: { cookie: synCookie } }), forbiddenLeads);
      assert.equal(forbiddenLeads.statusCode, 403);

      const adminLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' } }),
        adminLogin
      );
      const adminCookie = String(adminLogin.headers['set-cookie'] || '').split(';')[0];
      const tenantForbiddenLeads = mockRes();
      await mw(mockReq({ method: 'GET', url: '/leads', headers: { cookie: adminCookie } }), tenantForbiddenLeads);
      assert.equal(tenantForbiddenLeads.statusCode, 403, 'TENANT_ADMIN cliente não pode ler leads/DPO globais da GundjaTech');

      // SUPER_ADMIN (GundjaTech) lista, atualiza estado + notas e remove
      const superLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'superadmin@kondo.co.ao', password: 'kondo123' } }),
        superLogin
      );
      const superCookie = String(superLogin.headers['set-cookie'] || '').split(';')[0];

      const listRes = mockRes();
      await mw(mockReq({ method: 'GET', url: '/leads', headers: { cookie: superCookie } }), listRes);
      assert.equal(listRes.statusCode, 200);
      assert.ok(listRes.json.leads.some((l) => l.id === createdLeadId));

      const patchRes = mockRes();
      await mw(
        mockReq({
          method: 'PATCH',
          url: `/leads/${createdLeadId}/status`,
          headers: { cookie: superCookie },
          body: { status: 'Em contacto', notes: 'Demonstração agendada para sexta às 10h WAT' },
        }),
        patchRes
      );
      assert.equal(patchRes.statusCode, 200);
      assert.equal(patchRes.json.lead.status, 'Em contacto');
      assert.equal(patchRes.json.lead.notes, 'Demonstração agendada para sexta às 10h WAT');

      const delRes = mockRes();
      await mw(
        mockReq({ method: 'DELETE', url: `/leads/${createdLeadId}`, headers: { cookie: superCookie } }),
        delRes
      );
      assert.equal(delRes.statusCode, 200);
      createdLeadId = null;
    } finally {
      if (createdLeadId) await pool.query('DELETE FROM leads WHERE id = $1', [createdLeadId]).catch(() => {});
    }
  });

  it('permite apenas SUPER_ADMIN (GundjaTech) gerir Administradoras (Tenants) e bloqueia TENANT_ADMIN com 403', async () => {
    const mw = createTestMiddleware();
    const pool = getDb();
    let createdOrgId = null;

    try {
      // 1. TENANT_ADMIN NAO pode criar nova Administradora (403)
      const tenantLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' } }),
        tenantLogin
      );
      const tenantCookie = String(tenantLogin.headers['set-cookie'] || '').split(';')[0];

      const forbiddenOrg = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/organizations',
          headers: { cookie: tenantCookie },
          body: { name: 'Tentativa Invalida', nif: '5499999999', email: 'inv@test.ao' },
        }),
        forbiddenOrg
      );
      assert.equal(forbiddenOrg.statusCode, 403);

      // 2. SUPER_ADMIN autentica e ve TODAS as organizacoes no /bootstrap
      const superLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'superadmin@kondo.co.ao', password: 'kondo123' } }),
        superLogin
      );
      assert.equal(superLogin.statusCode, 200);
      assert.equal(superLogin.json.user.role, 'SUPER_ADMIN');
      const superCookie = String(superLogin.headers['set-cookie'] || '').split(';')[0];

      const superBoot = mockRes();
      await mw(mockReq({ method: 'GET', url: '/bootstrap', headers: { cookie: superCookie } }), superBoot);
      assert.equal(superBoot.statusCode, 200);
      assert.ok(superBoot.json.organizations.length >= 2, 'Super Admin deve ver todas as administradoras');

      // 3. SUPER_ADMIN cria nova Administradora + 1o Condominio + 1o Admin
      const ts = Date.now();
      const createOrg = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/organizations',
          headers: { cookie: superCookie },
          body: {
            name: `Benguela Gestão Teste ${ts}`,
            nif: `548${String(ts).slice(-7)}`,
            city: 'Benguela',
            email: `gestao_${ts}@benguela.co.ao`,
            phone: '+244 923 700 800',
            plan: 'KONDO Pro Multi-Condomínio',
            firstCondoName: 'Residencial Lobito Sul',
            firstCondoCode: 'RLS-01',
            adminEmail: `admin_${ts}@benguela.co.ao`,
            adminPassword: 'senha123',
          },
        }),
        createOrg
      );
      assert.equal(createOrg.statusCode, 201);
      createdOrgId = createOrg.json.organization.id;
      assert.ok(createOrg.json.condominium?.id);
      assert.equal(createOrg.json.adminUser?.role, 'TENANT_ADMIN');

      // 4. SUPER_ADMIN edita o plano da Administradora
      const patchOrg = mockRes();
      await mw(
        mockReq({
          method: 'PATCH',
          url: `/organizations/${createdOrgId}`,
          headers: { cookie: superCookie },
          body: {
            name: createOrg.json.organization.name,
            nif: createOrg.json.organization.nif,
            city: 'Lobito',
            email: createOrg.json.organization.email,
            phone: '+244 923 700 800',
            plan: 'KONDO Enterprise Multi-Condomínio',
          },
        }),
        patchOrg
      );
      assert.equal(patchOrg.statusCode, 200);
      assert.equal(patchOrg.json.organization.city, 'Lobito');
      assert.equal(patchOrg.json.organization.plan, 'KONDO Enterprise Multi-Condomínio');

      // 5. SUPER_ADMIN opera dentro da 2a Administradora (Kilamba) via X-Kondo-Active-Org
      const kilambaOrgId = '11111111-1111-4111-8111-111111111102';
      const kilambaCondoId = '22222222-2222-4222-8222-222222222204';
      const superTicket = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/tickets',
          headers: { cookie: superCookie, 'x-kondo-active-org': kilambaOrgId },
          body: {
            condominiumId: kilambaCondoId,
            title: `Inspeção Super Admin ${ts}`,
            category: 'Infraestrutura',
            priority: 'Normal',
          },
        }),
        superTicket
      );
      assert.equal(superTicket.statusCode, 201);
      assert.equal(superTicket.json.ticket.organization_id, kilambaOrgId);
      assert.equal(superTicket.json.ticket.condominium_id, kilambaCondoId);
      await pool.query('DELETE FROM tickets WHERE id = $1', [superTicket.json.ticket.id]).catch(() => {});

      // 6. TENANT_ADMIN da Org 1 tentando forjar X-Kondo-Active-Org para Org 2 e bloqueado (header ignorado -> 403/404)
      const forgedTicket = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/tickets',
          headers: { cookie: tenantCookie, 'x-kondo-active-org': kilambaOrgId },
          body: {
            condominiumId: kilambaCondoId,
            title: 'Tentativa Cross-Tenant',
            category: 'Segurança',
          },
        }),
        forgedTicket
      );
      assert.ok(
        forgedTicket.statusCode === 403 || forgedTicket.statusCode === 404,
        `TENANT_ADMIN não pode escapar do seu tenant via header (recebido ${forgedTicket.statusCode})`
      );
    } finally {
      if (createdOrgId) {
        await pool.query('DELETE FROM audit_logs WHERE entity_id = $1', [createdOrgId]).catch(() => {});
        await pool.query('DELETE FROM organizations WHERE id = $1', [createdOrgId]).catch(() => {});
      }
    }
  });

  it('suporta SUPER_ADMIN, matching flexível de fracção em encomendas e 409 em voto duplicado de assembleia', async () => {
    const mw = createTestMiddleware();
    const pool = getDb();
    let parcelId = null;
    let assemblyId = null;
    let docId = null;

    const superLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'superadmin@kondo.co.ao', password: 'kondo123' } }),
      superLogin
    );
    assert.equal(superLogin.statusCode, 200);
    const superCookie = String(superLogin.headers['set-cookie'] || '').split(';')[0];

    const resLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'nadia.tchissola@kondo.co.ao', password: 'kondo123' } }),
      resLogin
    );
    assert.equal(resLogin.statusCode, 200);
    const resCookie = String(resLogin.headers['set-cookie'] || '').split(';')[0];

    try {
      // 1. SUPER_ADMIN cria encomenda com formatação alternativa da fracção ("Bloco A - Apt 204")
      const parcelRes = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/parcels',
          headers: { cookie: superCookie },
          body: {
            condominiumId: '22222222-2222-4222-8222-222222222201',
            unit: 'Bloco A - Apt 204',
            recipientName: 'Nádia Tchissola',
            carrier: 'DHL',
            description: 'Caixa teste normalização',
          },
        }),
        parcelRes
      );
      assert.equal(parcelRes.statusCode, 201);
      parcelId = parcelRes.json.parcel.id;
      assert.equal(parcelRes.json.parcel.resident_id, '33333333-3333-4333-8333-333333333301');
      assert.ok(String(parcelRes.json.parcel.createdAt || '').endsWith('Z'));

      // 2. Morador vê a encomenda no bootstrap e SUPER_ADMIN entrega com PIN válido
      const resBoot = mockRes();
      await mw(mockReq({ method: 'GET', url: '/bootstrap', headers: { cookie: resCookie } }), resBoot);
      assert.equal(resBoot.statusCode, 200);
      assert.ok(resBoot.json.parcels.some((p) => p.id === parcelId));

      const deliverRes = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: `/parcels/${parcelId}/deliver`,
          headers: { cookie: superCookie },
          body: { pickupCode: parcelRes.json.parcel.pickupCode },
        }),
        deliverRes
      );
      assert.equal(deliverRes.statusCode, 200);
      assert.equal(deliverRes.json.parcel.status, 'Entregue');
      assert.ok(String(deliverRes.json.parcel.deliveredAt || '').endsWith('Z'));

      // 3. SUPER_ADMIN cria assembleia, morador vota 1x (200) e 2ª tentativa devolve 409 amigável
      const asmRes = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/assemblies',
          headers: { cookie: superCookie },
          body: {
            condominiumId: '22222222-2222-4222-8222-222222222201',
            title: 'Teste Assembleia Super Admin',
            description: 'Ordem de trabalhos de teste',
            options: ['A favor', 'Contra'],
          },
        }),
        asmRes
      );
      assert.equal(asmRes.statusCode, 201);
      assemblyId = asmRes.json.assembly.id;

      const vote1 = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: `/assemblies/${assemblyId}/vote`,
          headers: { cookie: resCookie },
          body: { choice: 'A favor' },
        }),
        vote1
      );
      assert.equal(vote1.statusCode, 200);

      const voteDup = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: `/assemblies/${assemblyId}/vote`,
          headers: { cookie: resCookie },
          body: { choice: 'Contra' },
        }),
        voteDup
      );
      assert.equal(voteDup.statusCode, 409);

      const closeRes = mockRes();
      await mw(
        mockReq({ method: 'POST', url: `/assemblies/${assemblyId}/close`, headers: { cookie: superCookie } }),
        closeRes
      );
      assert.equal(closeRes.statusCode, 200);
      assert.equal(closeRes.json.assembly.status, 'Encerrada');

      // 4. SUPER_ADMIN publica e remove documento
      const docCreate = mockRes();
      await mw(
        mockReq({
          method: 'POST',
          url: '/documents',
          headers: { cookie: superCookie },
          body: {
            condominiumId: '22222222-2222-4222-8222-222222222201',
            title: 'Regulamento Teste Super Admin',
            category: 'Regulamento',
          },
        }),
        docCreate
      );
      assert.equal(docCreate.statusCode, 201);
      docId = docCreate.json.document.id;

      const docDel = mockRes();
      await mw(
        mockReq({ method: 'DELETE', url: `/documents/${docId}`, headers: { cookie: superCookie } }),
        docDel
      );
      assert.equal(docDel.statusCode, 200);
      docId = null;
    } finally {
      if (parcelId) await pool.query('DELETE FROM parcels WHERE id = $1', [parcelId]).catch(() => {});
      if (assemblyId) await pool.query('DELETE FROM assemblies WHERE id = $1', [assemblyId]).catch(() => {});
      if (docId) await pool.query('DELETE FROM condo_documents WHERE id = $1', [docId]).catch(() => {});
    }
  });

  it('oculta e protege contas SUPER_ADMIN contra leitura ou modificação por TENANT_ADMIN', async () => {
    const mw = createTestMiddleware();

    const adminLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' } }),
      adminLogin
    );
    assert.equal(adminLogin.statusCode, 200);
    const adminCookie = String(adminLogin.headers['set-cookie'] || '').split(';')[0];

    const boot = mockRes();
    await mw(mockReq({ method: 'GET', url: '/bootstrap', headers: { cookie: adminCookie } }), boot);
    assert.equal(boot.statusCode, 200);
    assert.equal(
      boot.json.teamUsers.some((u) => u.role === 'SUPER_ADMIN'),
      false,
      'TENANT_ADMIN não pode ver contas SUPER_ADMIN na equipa'
    );

    const superId = '55555555-5555-4555-8555-555555555500';
    for (const reqCfg of [
      { method: 'PATCH', url: `/team/${superId}/status` },
      { method: 'PATCH', url: `/team/${superId}/password`, body: { password: 'hacked123' } },
      { method: 'PATCH', url: `/team/${superId}`, body: { name: 'Alterado', email: 'superadmin@kondo.co.ao' } },
      { method: 'DELETE', url: `/team/${superId}` },
    ]) {
      const r = mockRes();
      await mw(mockReq({ ...reqCfg, headers: { cookie: adminCookie } }), r);
      assert.equal(r.statusCode, 403, `TENANT_ADMIN não pode executar ${reqCfg.method} ${reqCfg.url} sobre SUPER_ADMIN`);
    }
  });
});
