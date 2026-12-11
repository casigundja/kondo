import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  INITIAL_ACCESS_LOGS,
  INITIAL_CONDOMINIUMS,
  INITIAL_INVOICES,
  INITIAL_ORGANIZATIONS,
  INITIAL_RESIDENTS,
  INITIAL_TICKETS,
} from '../src/admin/data/mockTenants.js';
import {
  buildLiveConversationalFallback,
  computeLiveCondoSnapshot,
} from '../src/components/kondoAiEngine.js';

const baseState = {
  organizations: INITIAL_ORGANIZATIONS,
  condominiums: INITIAL_CONDOMINIUMS,
  residents: INITIAL_RESIDENTS,
  invoices: INITIAL_INVOICES,
  accessLogs: INITIAL_ACCESS_LOGS,
  tickets: INITIAL_TICKETS,
  activeOrgId: 'org_luanda_prime',
  activeCondoId: 'condo_atlantico',
  activeResidentId: 'res_01',
};

describe('Privacidade & Isolamento de Dados no KONDO AI', () => {
  it('NÃO vaza dados financeiros internos para visitantes não autenticados em / ou /login', () => {
    const stateLoggedOut = { ...baseState, sessionUser: null, activeRole: 'TENANT_ADMIN' };
    assert.equal(computeLiveCondoSnapshot(stateLoggedOut, 'site'), null);
    assert.equal(computeLiveCondoSnapshot(stateLoggedOut, 'login'), null);
    assert.equal(computeLiveCondoSnapshot(stateLoggedOut, 'admin'), null);
  });

  it('limita o snapshot do Morador exclusivamente à sua própria fracção', () => {
    const stateResident = {
      ...baseState,
      activeRole: 'RESIDENT_OWNER',
      sessionUser: { id: 'usr_res_01', role: 'RESIDENT_OWNER', resident_id: 'res_01' },
    };
    const snap = computeLiveCondoSnapshot(stateResident, 'admin');
    assert.equal(snap.scope, 'resident');
    assert.equal(snap.unit, 'Bloco A • Apt 204');
    assert.equal(snap.myOpenKz, 85000);
    assert.equal('paidKz' in snap, false, 'Morador não pode receber receita global do condomínio');
    assert.equal('overdueKz' in snap, false, 'Morador não pode receber inadimplência de vizinhos');

    const reply = buildLiveConversationalFallback('Qual o resumo da minha situação hoje?', [], 'admin', snap);
    assert.match(reply.text, /Bloco A • Apt 204/);
  });

  it('remove completamente dados financeiros do snapshot da Portaria', () => {
    const stateConcierge = {
      ...baseState,
      activeRole: 'STAFF_CONCIERGE',
      sessionUser: { id: 'usr_portaria_atlantico', role: 'STAFF_CONCIERGE' },
    };
    const snap = computeLiveCondoSnapshot(stateConcierge, 'admin');
    assert.equal(snap.scope, 'concierge');
    assert.equal('paidKz' in snap, false);
    assert.equal('overdueKz' in snap, false);
    assert.equal('monthlyFeeKz' in snap, false);
    assert.equal(typeof snap.insideNow, 'number');
  });

  it('entrega resumo completo de gestão apenas para Admin / Síndico autenticados em /admin', () => {
    const stateAdmin = {
      ...baseState,
      activeRole: 'TENANT_ADMIN',
      sessionUser: { id: 'usr_admin_luanda', role: 'TENANT_ADMIN' },
    };
    const snap = computeLiveCondoSnapshot(stateAdmin, 'admin');
    assert.equal(snap.scope, 'management');
    assert.equal(snap.condoName, 'Residencial Atlântico Sul');
    assert.ok(snap.paidKz > 0);
  });

  it('NÃO menciona "Criar conta" nem senha de demonstração na resposta do chat em /login', () => {
    const reply = buildLiveConversationalFallback('Como faço login ou recupero minha senha?', [], 'login', null);
    assert.doesNotMatch(reply.text, /criar conta/i);
    assert.doesNotMatch(reply.text, /kondo123/i);
    assert.match(reply.text, /e-mail|telemóvel|Síndico|Administradora/i);
  });
});
