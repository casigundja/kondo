import React, { useMemo, useState } from 'react';
import { AlertTriangle, Ban, CheckCircle2, Clock, Copy, FileSpreadsheet, Layers, Plus, Send } from 'lucide-react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { KpiCard } from '../components/KpiCard';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';
import { formatKz } from '../data/mockTenants';
import { useKondoStore } from '../store/useKondoStore';
import { downloadKondoExcel } from '../utils/kondoExcel';

function formatDatePt(isoDate) {
  const raw = String(isoDate || '').trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return raw || '—';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function FinancePayView({ searchQuery, onOpenModal }) {
  const {
    activeCondo,
    roleConfig,
    residents,
    invoices,
    emitMonthlyBatch,
    markInvoiceStatus,
    reviewPaymentTransaction,
    sendWhatsAppAuto,
    notify,
  } = useKondoStore();
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [emittingBatch, setEmittingBatch] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const totals = useMemo(() => {
    let paid = 0;
    let pending = 0;
    let overdue = 0;
    invoices.forEach((i) => {
      if (i.status === 'Cancelado') return;
      if (i.status === 'Pago') paid += i.amountKz;
      else if (i.status === 'Em atraso') overdue += i.amountKz;
      else pending += i.amountKz;
    });
    return { paid, pending, overdue, total: paid + pending + overdue };
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return invoices.filter((i) => {
      if (statusFilter !== 'Todos' && i.status !== statusFilter) return false;
      if (!q) return true;
      return (
        i.residentName.toLowerCase().includes(q) ||
        i.unit.toLowerCase().includes(q) ||
        i.reference.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q)
      );
    });
  }, [invoices, statusFilter, searchQuery]);

  const pagination = usePagination(filtered, { defaultPageSize: 8, pageSizeOptions: [5, 8, 12, 25] });

  const copyReference = (inv) => {
    const text = `KONDO Pay • Entidade: ${inv.entity} | Referência: ${inv.reference} | Montante: ${formatKz(inv.amountKz)}`;
    try {
      navigator.clipboard?.writeText(text);
    } catch {}
    notify(`Referência Multicaixa ${inv.reference} copiada.`);
  };

  const handleEmitBatch = async () => {
    if (emittingBatch) return;
    const confirmed = window.confirm(
      `Emitir quotas ordinárias em lote para todos os moradores ativos de ${activeCondo.name}?`
    );
    if (!confirmed) return;
    setEmittingBatch(true);
    try {
      await emitMonthlyBatch();
    } finally {
      setEmittingBatch(false);
    }
  };

  const sendWhatsAppReminder = async (inv) => {
    const msg = [
      `Olá ${inv.residentName}, lembrete de pagamento KONDO Pay (${activeCondo.name}):`,
      `• Fração: ${inv.unit}`,
      `• Descrição: ${inv.description}`,
      `• Montante: ${formatKz(inv.amountKz)}`,
      `• Vencimento: ${formatDatePt(inv.dueDate)}`,
      `• Multicaixa Express — Entidade: ${inv.entity} | Referência: ${inv.reference}`,
    ].join('\n');
    const matchedRes = residents.find((r) => r.unit === inv.unit || r.name === inv.residentName);
    const dispatch = await sendWhatsAppAuto({
      residentId: matchedRes?.id,
      phone: matchedRes?.phone || '',
      text: msg,
    });
    if (!dispatch?.sent) {
      const url = dispatch?.fallbackUrl || `https://wa.me/?text=${encodeURIComponent(msg)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      notify(`WhatsApp aberto com lembrete Multicaixa para ${inv.residentName}.`, 'info');
    }
  };

  const handleExportExcel = () => {
    if (filtered.length === 0) {
      notify?.('Nenhum lançamento financeiro para exportar no filtro atual.', 'info');
      return;
    }

    let expPaid = 0;
    let expPending = 0;
    let expOverdue = 0;
    filtered.forEach((inv) => {
      if (inv.status === 'Cancelado') return;
      if (inv.status === 'Pago') expPaid += Number(inv.amountKz || 0);
      else if (inv.status === 'Em atraso') expOverdue += Number(inv.amountKz || 0);
      else expPending += Number(inv.amountKz || 0);
    });

    downloadKondoExcel({
      filename: `kondo-pay-${String(activeCondo.code || 'kondo').toLowerCase()}-${new Date().toISOString().slice(0, 10)}.xlsx`,
      sheetName: 'KONDO Pay',
      title: `KONDO Pay — Extrato Financeiro (${activeCondo.name})`,
      subtitle: `Entidade Multicaixa ${activeCondo.multicaixaEntity}  •  Filtro: ${statusFilter}`,
      summary: [
        { label: 'Recebido (Pago)', value: formatKz(expPaid), tone: 'ok' },
        { label: 'A Receber (Pendente)', value: formatKz(expPending), tone: 'warn' },
        { label: 'Em Atraso', value: formatKz(expOverdue), tone: expOverdue > 0 ? 'err' : 'ok' },
        { label: 'Lançamentos', value: filtered.length, tone: 'navy' },
      ],
      columns: [
        { header: 'Fracção', bold: true, minWidth: 18, maxWidth: 24 },
        { header: 'Condómino', minWidth: 22, maxWidth: 28 },
        { header: 'Descrição', minWidth: 26, maxWidth: 34 },
        { header: 'Canal', minWidth: 18, maxWidth: 24 },
        { header: 'Entidade', align: 'center', minWidth: 11, maxWidth: 14 },
        { header: 'Referência Multicaixa', align: 'center', minWidth: 20, maxWidth: 24 },
        { header: 'Vencimento', align: 'center', minWidth: 14, maxWidth: 16 },
        { header: 'Data Pagamento', align: 'center', minWidth: 15, maxWidth: 18 },
        { header: 'Estado', align: 'center', minWidth: 15, maxWidth: 18 },
        {
          header: 'Montante (Kz)',
          type: 'currency',
          sum: true,
          sumExclude: { colIndex: 8, value: 'Cancelado' },
          minWidth: 22,
          maxWidth: 26,
        },
      ],
      rows: filtered.map((inv) => {
        const displayStatus = inv.pendingTransaction ? inv.pendingTransaction.status : inv.status;
        const statusTone =
          inv.status === 'Pago'
            ? 'ok'
            : inv.pendingTransaction
            ? 'teal'
            : inv.status === 'Em atraso'
            ? 'err'
            : inv.status === 'Cancelado'
            ? 'navy'
            : 'warn';
        return [
          inv.unit,
          inv.residentName,
          inv.description,
          inv.method || 'Multicaixa Express',
          inv.entity || activeCondo.multicaixaEntity,
          inv.reference,
          formatDatePt(inv.dueDate),
          inv.status === 'Pago' && inv.paidAt ? formatDatePt(inv.paidAt) : '—',
          { value: displayStatus, tone: statusTone },
          { value: Number(inv.amountKz || 0), tone: inv.status === 'Em atraso' ? 'err' : null },
        ];
      }),
      totalsLabel: `TOTAL ATIVO (${filtered.filter((i) => i.status !== 'Cancelado').length} lançamentos)`,
    });

    notify?.(`${filtered.length} lançamento(s) exportados em Excel (.xlsx) com identidade KONDO.`, 'info');
  };

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>KONDO Pay — Finanças &amp; Multicaixa Express</h1>
          <p>
            Gestão de quotas em Kwanzas (<strong>Kz</strong>) • Entidade Multicaixa{' '}
            <strong>{activeCondo.multicaixaEntity}</strong> ({activeCondo.name})
          </p>
        </div>
        <div className="ka-actions-row">
          <button type="button" className="ka-btn ka-btn-outline" onClick={handleExportExcel}>
            <FileSpreadsheet size={15} />
            Exportar Excel
          </button>
          {roleConfig.canEmitBatchBilling && (
            <button
              type="button"
              className="ka-btn ka-btn-outline"
              disabled={emittingBatch}
              onClick={handleEmitBatch}
            >
              <Layers size={15} />
              {emittingBatch ? 'A emitir lote...' : 'Emitir Quotas em Lote'}
            </button>
          )}
          <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('invoice')}>
            <Plus size={15} />
            Nova Cobrança Individual
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="ka-kpi-grid ka-kpi-grid-3">
        <KpiCard
          label="Recebido (Reconciliado)"
          value={formatKz(totals.paid)}
          valueColor="#167C80"
          icon={<CheckCircle2 />}
          tone="teal"
          badge="Pago"
          badgeTone="ok"
          meta="Multicaixa Express"
        />

        <KpiCard
          label="A Receber (A vencer)"
          value={formatKz(totals.pending)}
          icon={<Clock />}
          tone="warn"
          badge="Pendente"
          badgeTone="warn"
          meta="Referências ativas no KONDO Morador"
        />

        <KpiCard
          label="Em Atraso"
          value={formatKz(totals.overdue)}
          valueColor="#B42318"
          icon={<AlertTriangle />}
          tone="danger"
          badge="Atenção"
          badgeTone="err"
          meta="Notificação disponível via WhatsApp"
        />
      </div>

      <section className="ka-card">
        <div className="ka-card-head">
          <div className="ka-tabs" role="tablist">
            {['Todos', 'Pago', 'Pendente', 'Em atraso', 'Cancelado'].map((st) => (
              <button
                key={st}
                type="button"
                className={`ka-tab${statusFilter === st ? ' active' : ''}`}
                onClick={() => {
                  setStatusFilter(st);
                  pagination.setPage(1);
                }}
              >
                {st}
              </button>
            ))}
          </div>
          <span className="ka-badge ka-badge-teal">{filtered.length} lançamentos</span>
        </div>

        <div className="ka-table-wrap">
          <table className="ka-table">
            <thead>
              <tr>
                <th>Fracção &amp; Condómino</th>
                <th>Descrição</th>
                <th>Referência Multicaixa</th>
                <th>Montante (Kz)</th>
                <th>Vencimento</th>
                <th>Estado</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {pagination.paginatedItems.map((inv) => (
                <tr key={inv.id}>
                  <td>
                    <div className="ka-cell-main">{inv.unit}</div>
                    <div className="ka-cell-sub">{inv.residentName}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{inv.description}</div>
                    <div className="ka-cell-sub">{inv.method}</div>
                  </td>
                  <td>
                    <div className="ka-tabular" style={{ fontWeight: 700, color: '#142B4A', fontSize: '12.5px' }}>
                      Ent. {inv.entity} • {inv.reference}
                    </div>
                    <button
                      type="button"
                      onClick={() => copyReference(inv)}
                      style={{
                        border: 0,
                        background: 'none',
                        padding: 0,
                        marginTop: '2px',
                        color: '#167C80',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        cursor: 'pointer',
                      }}
                    >
                      <Copy size={11} /> Copiar ref.
                    </button>
                  </td>
                  <td className="ka-tabular" style={{ fontWeight: 800, color: '#142B4A' }}>
                    {formatKz(inv.amountKz)}
                  </td>
                  <td>
                    <div className="ka-tabular">{formatDatePt(inv.dueDate)}</div>
                    {inv.status === 'Pago' && inv.paidAt && (
                      <div className="ka-cell-sub ka-tabular" style={{ color: '#0E8A5F', fontWeight: 700 }}>
                        Pago em {formatDatePt(inv.paidAt)}
                      </div>
                    )}
                  </td>
                  <td>
                    <span
                      className={`ka-badge ${
                        inv.status === 'Pago'
                          ? 'ka-badge-ok'
                          : inv.pendingTransaction
                          ? 'ka-badge-teal'
                          : inv.status === 'Em atraso'
                          ? 'ka-badge-err'
                          : inv.status === 'Cancelado'
                          ? 'ka-badge-navy'
                          : 'ka-badge-warn'
                      }`}
                    >
                      {inv.pendingTransaction ? inv.pendingTransaction.status : inv.status}
                    </span>
                    {inv.pendingTransaction && (
                      <div className="ka-cell-sub" style={{ maxWidth: '170px' }}>
                        {inv.pendingTransaction.proofNote || inv.pendingTransaction.phone || inv.pendingTransaction.externalReference}
                      </div>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {inv.status === 'Cancelado' ? (
                        <span style={{ fontSize: '12px', color: '#7789A3', fontWeight: 600 }}>Cancelada</span>
                      ) : inv.pendingTransaction && inv.status !== 'Pago' ? (
                        <>
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-teal"
                            onClick={() => reviewPaymentTransaction(inv.pendingTransaction.id, 'approve')}
                          >
                            Aprovar Pago
                          </button>
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-outline"
                            style={{ color: '#B42318', borderColor: '#F6C2BE' }}
                            onClick={() => reviewPaymentTransaction(inv.pendingTransaction.id, 'reject')}
                          >
                            Rejeitar
                          </button>
                        </>
                      ) : inv.status !== 'Pago' ? (
                        <>
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-mint"
                            onClick={() => markInvoiceStatus(inv.id, 'Pago')}
                          >
                            Confirmar Pago
                          </button>
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-outline"
                            onClick={() => sendWhatsAppReminder(inv)}
                            title="Enviar lembrete via WhatsApp"
                          >
                            <Send size={12} />
                          </button>
                          {roleConfig.canRefundInvoice && (
                            <button
                              type="button"
                              className="ka-btn ka-btn-sm ka-btn-outline"
                              style={{ color: '#B42318', borderColor: '#F6C2BE' }}
                              onClick={() => setCancelTarget(inv)}
                              title="Cancelar cobrança duplicada ou emitida por engano"
                              aria-label={`Cancelar cobrança ${inv.reference}`}
                            >
                              <Ban size={12} />
                            </button>
                          )}
                        </>
                      ) : roleConfig.canRefundInvoice ? (
                        <button
                          type="button"
                          className="ka-btn ka-btn-sm ka-btn-outline"
                          onClick={() => markInvoiceStatus(inv.id, 'Pendente')}
                        >
                          Estornar
                        </button>
                      ) : (
                        <span style={{ fontSize: '12px', color: '#0E8A5F', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <CheckCircle2 size={13} /> Conciliado
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#637792' }}>
                    Nenhum lançamento encontrado para os filtros aplicados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          startIndex={pagination.startIndex}
          endIndex={pagination.endIndex}
          pageSize={pagination.pageSize}
          pageSizeOptions={pagination.pageSizeOptions}
          itemLabel="lançamentos"
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
        />
      </section>

      <ConfirmDeleteModal
        open={Boolean(cancelTarget)}
        title="Cancelar Cobrança"
        subject={cancelTarget ? `${cancelTarget.description} — ${cancelTarget.unit} (${formatKz(cancelTarget.amountKz)})` : ''}
        description="Esta cobrança será marcada como Cancelada e removida imediatamente do saldo em aberto do morador, mantendo o registo no histórico de auditoria."
        rules={[
          `Referência Multicaixa: ${cancelTarget?.reference || '—'}`,
          'Ação registada permanentemente em audit_logs.',
        ]}
        submitting={cancelling}
        confirmLabel="Confirmar Cancelamento"
        onCancel={() => !cancelling && setCancelTarget(null)}
        onConfirm={async () => {
          if (!cancelTarget || cancelling) return;
          setCancelling(true);
          try {
            await markInvoiceStatus(cancelTarget.id, 'Cancelado');
            setCancelTarget(null);
          } finally {
            setCancelling(false);
          }
        }}
      />
    </>
  );
}
