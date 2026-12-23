import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  INITIAL_INVOICES,
  INITIAL_RESIDENTS,
  formatKz,
  generateMulticaixaRef,
  generateQrCode,
} from '../src/admin/data/mockTenants.js';
import {
  normalizeInvoicesStatus,
  reconcileResidentsFinancialStatus,
  resolveEffectiveInvoiceStatus,
} from '../src/admin/rbac/permissions.js';

describe('Integrações Internas — Sincronização Financeira KONDO Pay <-> Moradores', () => {
  it('atualiza o estado financeiro do morador de "Em atraso" para "Em dia" assim que a quota é paga', () => {
    const before = reconcileResidentsFinancialStatus(INITIAL_RESIDENTS, INITIAL_INVOICES);
    const patriciaBefore = before.find((r) => r.id === 'res_03');
    assert.equal(patriciaBefore.financialStatus, 'Em atraso');

    const paidInvoices = INITIAL_INVOICES.map((inv) =>
      inv.id === 'inv_103' ? { ...inv, status: 'Pago', paidAt: '2026-12-11' } : inv
    );

    const after = reconcileResidentsFinancialStatus(INITIAL_RESIDENTS, paidInvoices);
    const patriciaAfter = after.find((r) => r.id === 'res_03');
    assert.equal(patriciaAfter.financialStatus, 'Em dia');
  });

  it('marca morador como "A vencer" quando possui apenas faturas pendentes (não vencidas) e "Em atraso" quando vencida', () => {
    const synced = reconcileResidentsFinancialStatus(INITIAL_RESIDENTS, INITIAL_INVOICES, '2026-12-23');
    const nadia = synced.find((r) => r.id === 'res_01');
    // Nádia tem inv_101 (Pago) + inv_106 (Pendente, vence 2027-01-10)
    assert.equal(nadia.financialStatus, 'A vencer');

    const overdueTest = reconcileResidentsFinancialStatus(
      INITIAL_RESIDENTS,
      [
        {
          id: 'inv_overdue_pending',
          organization_id: 'org_luanda_prime',
          condominium_id: 'condo_atlantico',
          unit: 'Bloco A • Apt 204',
          residentName: 'Nádia Tchissola',
          status: 'Pendente',
          dueDate: '2026-12-10',
        },
      ],
      '2026-12-23'
    );
    assert.equal(overdueTest.find((r) => r.id === 'res_01').financialStatus, 'Em atraso');
  });

  it('respeita isolamento multi-condomínio ao reconciliar faturas', () => {
    const residents = [
      { id: 'r1', organization_id: 'org_a', condominium_id: 'c1', unit: 'Apt 101', name: 'Ana', financialStatus: 'Em dia' },
      { id: 'r2', organization_id: 'org_b', condominium_id: 'c2', unit: 'Apt 101', name: 'Ana', financialStatus: 'Em dia' },
    ];
    const invoices = [
      { id: 'i1', organization_id: 'org_a', condominium_id: 'c1', unit: 'Apt 101', residentName: 'Ana', status: 'Em atraso' },
    ];

    const synced = reconcileResidentsFinancialStatus(residents, invoices);
    assert.equal(synced[0].financialStatus, 'Em atraso');
    assert.equal(synced[1].financialStatus, 'Em dia', 'Fatura de outro tenant/condomínio nunca deve afetar morador');
  });

  it('promove automaticamente faturas Pendente vencidas (WAT) para "Em atraso" sem afetar Pago ou Cancelado', () => {
    const sample = [
      { id: '1', status: 'Pendente', dueDate: '2026-12-18' },
      { id: '2', status: 'Pendente', dueDate: '2027-01-10' },
      { id: '3', status: 'Pago', dueDate: '2026-12-10' },
      { id: '4', status: 'Cancelado', dueDate: '2026-12-10' },
    ];

    assert.equal(resolveEffectiveInvoiceStatus(sample[0], '2026-12-23'), 'Em atraso');
    assert.equal(resolveEffectiveInvoiceStatus(sample[1], '2026-12-23'), 'Pendente');
    assert.equal(resolveEffectiveInvoiceStatus(sample[2], '2026-12-23'), 'Pago');
    assert.equal(resolveEffectiveInvoiceStatus(sample[3], '2026-12-23'), 'Cancelado');

    const normalized = normalizeInvoicesStatus(sample, '2026-12-23');
    assert.deepEqual(
      normalized.map((i) => i.status),
      ['Em atraso', 'Pendente', 'Pago', 'Cancelado']
    );
  });

  it('formata valores em Kwanzas (Kz), referências Multicaixa e Passes QR válidos', () => {
    assert.match(formatKz(85000), /85.*000 Kz$/);
    assert.match(generateMulticaixaRef(), /^\d{3} \d{3} \d{3}$/);
    assert.match(generateQrCode('RAS-01'), /^KND-RAS-\d{4}$/);
  });
});
