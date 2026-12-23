import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canPerformAction, getEffectiveAllowedTabs } from '../src/admin/rbac/permissions.js';
import { KONDO_ROLES, getRoleConfig } from '../src/admin/rbac/roles.js';

describe('RBAC — Separação de Perfis e Módulos KONDO', () => {
  it('garante isolamento de tenant: apenas SUPER_ADMIN troca de organização e TENANT_ADMIN gere a sua carteira', () => {
    assert.equal(canPerformAction('SUPER_ADMIN', 'manage_tenants'), true);
    assert.equal(canPerformAction('SUPER_ADMIN', 'switch_org'), true);
    assert.equal(canPerformAction('TENANT_ADMIN', 'manage_tenants'), false);
    assert.equal(canPerformAction('TENANT_ADMIN', 'switch_org'), false);
    assert.equal(canPerformAction('TENANT_ADMIN', 'switch_condo'), true);
    assert.equal(canPerformAction('TENANT_ADMIN', 'create_condo'), true);
    assert.equal(canPerformAction('TENANT_ADMIN', 'edit_condo'), true);
    assert.equal(canPerformAction('TENANT_ADMIN', 'archive_condo'), true);
    assert.equal(canPerformAction('TENANT_ADMIN', 'delete_condo'), true);
    assert.equal(canPerformAction('TENANT_ADMIN', 'view_audit'), true);
    assert.equal(canPerformAction('TENANT_ADMIN', 'toggle_module'), true);
    assert.equal(canPerformAction('TENANT_ADMIN', 'manage_team'), true);

    for (const role of ['CONDO_MANAGER', 'RESIDENT_OWNER', 'STAFF_CONCIERGE']) {
      assert.equal(canPerformAction(role, 'switch_org'), false, `${role} não deve trocar org`);
      assert.equal(canPerformAction(role, 'switch_condo'), false, `${role} não deve trocar condomínio`);
      assert.equal(canPerformAction(role, 'create_condo'), false, `${role} não deve criar condomínio`);
      assert.equal(canPerformAction(role, 'edit_condo'), false, `${role} não deve editar condomínio`);
      assert.equal(canPerformAction(role, 'archive_condo'), false, `${role} não deve arquivar condomínio`);
      assert.equal(canPerformAction(role, 'delete_condo'), false, `${role} não deve excluir condomínio`);
      assert.equal(canPerformAction(role, 'view_audit'), false, `${role} não deve ver auditoria`);
      assert.equal(canPerformAction(role, 'toggle_module'), false, `${role} não deve alternar módulos`);
      assert.equal(canPerformAction(role, 'manage_team'), false, `${role} não deve gerir equipa`);
    }
  });

  it('bloqueia emissão em lote e estorno para Síndico, Morador e Portaria', () => {
    assert.equal(canPerformAction('TENANT_ADMIN', 'emit_batch_billing'), true);
    assert.equal(canPerformAction('TENANT_ADMIN', 'refund_invoice'), true);

    for (const role of ['CONDO_MANAGER', 'RESIDENT_OWNER', 'STAFF_CONCIERGE']) {
      assert.equal(canPerformAction(role, 'emit_batch_billing'), false);
      assert.equal(canPerformAction(role, 'refund_invoice'), false);
    }
  });

  it('impede o Morador de conciliar faturas diretamente (pay_invoice), permitindo apenas submeter comprovativo da própria fracção', () => {
    const activeResident = { id: 'res_01', name: 'Nádia Tchissola', unit: 'Bloco A • Apt 204' };
    const ownInvoice = { id: 'inv_106', unit: 'Bloco A • Apt 204', residentName: 'Nádia Tchissola' };
    const neighborInvoice = { id: 'inv_103', unit: 'Bloco C • Vivenda 12', residentName: 'Patrícia Van-Dúnem' };

    assert.equal(
      canPerformAction('RESIDENT_OWNER', 'pay_invoice', { invoice: ownInvoice, activeResident }),
      false
    );
    assert.equal(
      canPerformAction('RESIDENT_OWNER', 'submit_payment_proof', { invoice: ownInvoice, activeResident }),
      true
    );
    assert.equal(
      canPerformAction('RESIDENT_OWNER', 'submit_payment_proof', { invoice: neighborInvoice, activeResident }),
      false
    );
    assert.equal(canPerformAction('STAFF_CONCIERGE', 'pay_invoice', { invoice: ownInvoice, activeResident }), false);
    assert.equal(
      canPerformAction('STAFF_CONCIERGE', 'submit_payment_proof', { invoice: ownInvoice, activeResident }),
      false
    );
  });

  it('restringe a Portaria exclusivamente à operação de guarita (sem finanças nem aprovação de reservas)', () => {
    assert.equal(canPerformAction('STAFF_CONCIERGE', 'operate_gate'), true);
    assert.equal(canPerformAction('STAFF_CONCIERGE', 'create_invoice'), false);
    assert.equal(canPerformAction('STAFF_CONCIERGE', 'manage_residents'), false);
    assert.equal(canPerformAction('STAFF_CONCIERGE', 'approve_reservation'), false);
    assert.equal(canPerformAction('STAFF_CONCIERGE', 'create_announcement'), false);
    assert.equal(canPerformAction('STAFF_CONCIERGE', 'request_service'), false);
  });

  it('respeita os módulos ativados/desativados por condomínio em getEffectiveAllowedTabs', () => {
    const allModulesOff = { pay: false, access: false, services: false };

    const adminTabs = getEffectiveAllowedTabs('TENANT_ADMIN', allModulesOff);
    assert.equal(adminTabs.includes('finance'), false);
    assert.equal(adminTabs.includes('access'), false);
    assert.equal(adminTabs.includes('services'), false);
    assert.equal(adminTabs.includes('condominiums'), true);

    const residentTabs = getEffectiveAllowedTabs('RESIDENT_OWNER', { pay: true, access: false, services: false });
    assert.deepEqual(residentTabs, ['resident_home', 'resident_pay', 'resident_community', 'community_hub']);
  });

  it('aplica regras de edição e exclusão de moradores e utilizadores por perfil RBAC', () => {
    assert.equal(canPerformAction('TENANT_ADMIN', 'edit_resident'), true);
    assert.equal(canPerformAction('TENANT_ADMIN', 'delete_resident'), true);
    assert.equal(canPerformAction('CONDO_MANAGER', 'edit_resident'), true);
    assert.equal(canPerformAction('CONDO_MANAGER', 'delete_resident'), true);

    assert.equal(canPerformAction('STAFF_CONCIERGE', 'edit_resident'), false);
    assert.equal(canPerformAction('STAFF_CONCIERGE', 'delete_resident'), false);
    assert.equal(canPerformAction('RESIDENT_OWNER', 'edit_resident'), false);
    assert.equal(canPerformAction('RESIDENT_OWNER', 'delete_resident'), false);

    assert.equal(canPerformAction('TENANT_ADMIN', 'edit_team_user'), true);
    assert.equal(
      canPerformAction('TENANT_ADMIN', 'delete_team_user', { targetUserId: 'u2', sessionUserId: 'u1' }),
      true
    );
    assert.equal(
      canPerformAction('TENANT_ADMIN', 'delete_team_user', { targetUserId: 'u1', sessionUserId: 'u1' }),
      false
    );
    assert.equal(canPerformAction('CONDO_MANAGER', 'edit_team_user'), false);
    assert.equal(canPerformAction('CONDO_MANAGER', 'delete_team_user', { targetUserId: 'u2', sessionUserId: 'u1' }), false);
  });

  it('falha fechado (fail-closed) em getRoleConfig quando role é desconhecido', () => {
    const cfg = getRoleConfig('INVALID_ROLE');
    assert.equal(cfg.id, 'UNKNOWN');
    assert.equal(cfg.canManageTeam, false);
    assert.equal(cfg.canCreateCondo, false);
    assert.deepEqual(cfg.allowedTabs, []);
    assert.equal(canPerformAction('INVALID_ROLE', 'manage_team'), false);
    assert.equal(KONDO_ROLES.SUPER_ADMIN.canManageTenants, true);
  });
});
