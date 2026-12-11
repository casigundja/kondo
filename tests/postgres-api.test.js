import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { after, describe, it } from 'node:test';
import { closePool, getPool, getServerConfig } from '../server/db.js';
import { createKondoApiMiddleware, signSessionToken, verifySessionToken } from '../server/kondoApiHandler.js';

const hasDb = Boolean(getServerConfig().databaseUrl);

function mockReq({ method = 'GET', url = '/health', body = null, headers = {} } = {}) {
  const payload = body !== null ? [Buffer.from(JSON.stringify(body), 'utf8')] : [];
  const stream = Readable.from(payload);
  stream.method = method;
  stream.url = url;
  stream.headers = headers;
  stream.socket = { remoteAddress: '127.0.0.1' };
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

describe('Sessões Assinadas HMAC & API PostgreSQL KONDO (/api/kondo/*)', () => {
  after(async () => {
    await closePool();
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

  it('responde /health conectado ao PostgreSQL real com todas as tabelas criadas', { skip: !hasDb }, async () => {
    const mw = createKondoApiMiddleware();
    const res = mockRes();
    await mw(mockReq({ method: 'GET', url: '/health' }), res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.json.connected, true);
    assert.ok(res.json.tables_count >= 10);
  });

  it('bloqueia /bootstrap sem cookie autenticado (401)', { skip: !hasDb }, async () => {
    const mw = createKondoApiMiddleware();
    const res = mockRes();
    await mw(mockReq({ method: 'GET', url: '/bootstrap' }), res);
    assert.equal(res.statusCode, 401);
  });

  it('identifica e autentica Morador no PostgreSQL com isolamento estrito à própria fracção', { skip: !hasDb }, async () => {
    const mw = createKondoApiMiddleware();

    // 1. Identificar morador
    const idRes = mockRes();
    await mw(mockReq({ method: 'POST', url: '/auth/identify', body: { identifier: 'nadia.tchissola@gmail.com' } }), idRes);
    assert.equal(idRes.statusCode, 200);
    assert.equal(idRes.json.user.role, 'RESIDENT_OWNER');
    assert.equal(idRes.json.user.unit, 'Bloco A • Apt 204');

    // 2. Rejeitar senha errada
    const badLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'nadia.tchissola@gmail.com', password: 'errada' } }),
      badLogin
    );
    assert.equal(badLogin.statusCode, 401);

    // 3. Autenticar com senha correta
    const okLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'nadia.tchissola@gmail.com', password: 'kondo123' } }),
      okLogin
    );
    assert.equal(okLogin.statusCode, 200);
    assert.equal(okLogin.json.ok, true);
    const cookie = String(okLogin.headers['set-cookie'] || '').split(';')[0];
    assert.ok(cookie.startsWith('kondo_sid='));

    // 4. Bootstrap do Morador devolve APENAS a sua fracção e faturas
    const boot = mockRes();
    await mw(mockReq({ method: 'GET', url: '/bootstrap', headers: { cookie } }), boot);
    assert.equal(boot.statusCode, 200);
    assert.equal(boot.json.residents.length, 1);
    assert.equal(boot.json.residents[0].email, 'nadia.tchissola@gmail.com');
    assert.ok(boot.json.invoices.every((inv) => inv.unit === 'Bloco A • Apt 204'));

    // 5. Morador tentando criar condomínio recebe 403 Forbidden no servidor
    const forbiddenCondo = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/condominiums', headers: { cookie }, body: { name: 'Condo Invasor' } }),
      forbiddenCondo
    );
    assert.equal(forbiddenCondo.statusCode, 403);
  });

  it('garante que Portaria autenticada no PostgreSQL recebe ZERO faturas em /bootstrap', { skip: !hasDb }, async () => {
    const mw = createKondoApiMiddleware();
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
    assert.equal(boot.json.invoices.length, 0, 'Portaria não pode receber nenhuma fatura do PostgreSQL');
    assert.ok(boot.json.accessLogs.length >= 1);
  });

  it('permite ao Admin cadastrar novo Síndico no PostgreSQL, fazer login com ele e depois bloquear o acesso', { skip: !hasDb }, async () => {
    const mw = createKondoApiMiddleware();
    const adminLogin = mockRes();
    await mw(
      mockReq({ method: 'POST', url: '/auth/login', body: { identifier: 'admin@kondo.co.ao', password: 'kondo123' } }),
      adminLogin
    );
    assert.equal(adminLogin.statusCode, 200);
    const adminCookie = String(adminLogin.headers['set-cookie'] || '').split(';')[0];

    const uniqueEmail = `sindico.teste.${Date.now()}@kondo.co.ao`;
    let createdId = null;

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

      // 2. Novo Síndico faz login real no PostgreSQL
      const syndicLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: uniqueEmail, password: 'teste1234' } }),
        syndicLogin
      );
      assert.equal(syndicLogin.statusCode, 200);
      const syndicCookie = String(syndicLogin.headers['set-cookie'] || '').split(';')[0];

      // 3. Síndico só recebe o condomínio vinculado e NÃO pode criar equipa (403)
      const syndicBoot = mockRes();
      await mw(mockReq({ method: 'GET', url: '/bootstrap', headers: { cookie: syndicCookie } }), syndicBoot);
      assert.equal(syndicBoot.statusCode, 200);
      assert.equal(syndicBoot.json.condominiums.length, 1);
      assert.equal(syndicBoot.json.condominiums[0].id, '22222222-2222-4222-8222-222222222203');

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

      // 4. Admin bloqueia o Síndico -> login subsequente falha com 401
      const toggleRes = mockRes();
      await mw(
        mockReq({ method: 'PATCH', url: `/team/${createdId}/status`, headers: { cookie: adminCookie } }),
        toggleRes
      );
      assert.equal(toggleRes.statusCode, 200);
      assert.equal(toggleRes.json.user.isActive, false);

      const blockedLogin = mockRes();
      await mw(
        mockReq({ method: 'POST', url: '/auth/login', body: { identifier: uniqueEmail, password: 'teste1234' } }),
        blockedLogin
      );
      assert.equal(blockedLogin.statusCode, 401);
    } finally {
      if (createdId) {
        const pool = getPool();
        await pool.query('DELETE FROM audit_logs WHERE entity_id = $1 OR actor_user_id = $2', [createdId, createdId]).catch(() => {});
        await pool.query('DELETE FROM user_profiles WHERE id = $1', [createdId]).catch(() => {});
      }
    }
  });

  it('aplica todas as regras ao editar e excluir Moradores e Utilizadores no PostgreSQL', async () => {
    const mw = createKondoApiMiddleware();
    const pool = getPool();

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

      // 3. Criar Morador -> Editar Morador (sincronizando login) -> Bloquear exclusão com fatura aberta -> Liquidar -> Excluir com sucesso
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

  it('aplica regras de Editar, Arquivar, Excluir Condomínio e Registo de Auditoria no PostgreSQL', async () => {
    const mw = createKondoApiMiddleware();
    const pool = getPool();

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

      // 2. Admin cria condomínio vazio -> edita -> arquiva -> reativa -> falha delete sem código -> exclui com código exato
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
        .query("DELETE FROM audit_logs WHERE metadata->>'code' = $1", [condoCode])
        .catch(() => {});
    }
  });
});
