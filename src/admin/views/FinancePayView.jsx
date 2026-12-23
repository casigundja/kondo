import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Copy,
  FileSpreadsheet,
  Layers,
  Plus,
  Receipt,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { KpiCard } from '../components/KpiCard';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';
import { formatKz } from '../data/mockTenants';
import { resolveEffectiveInvoiceStatus } from '../rbac/permissions';
import { useKondoStore } from '../store/useKondoStore';
import { downloadKondoExcel } from '../utils/kondoExcel';

const PAYMENT_CHANNELS = [
  'Multicaixa Express',
  'Transferência Bancária',
  'Referência ATM',
  'Numerário (Tesouraria)',
];

const PT_MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

function formatDatePt(isoDate) {
  const raw = String(isoDate || '').trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return raw || '—';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function getNextBillingPeriodDefaults(existingInvoices = []) {
  const wat = new Date(Date.now() + 60 * 60 * 1000);
  const existingDescs = new Set(
    existingInvoices
      .filter((i) => i.status !== 'Cancelado')
      .map((i) => String(i.description || '').trim().toLowerCase())
  );

  // Avança a partir do mês seguinte até encontrar o próximo mês ainda não faturado
  for (let offset = 1; offset <= 12; offset += 1) {
    const dt = new Date(Date.UTC(wat.getUTCFullYear(), wat.getUTCMonth() + offset, 10));
    const desc = `Quota Ordinária • ${PT_MONTHS[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
    const due = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-10`;
    if (!existingDescs.has(desc.toLowerCase())) {
      return { description: desc, dueDate: due };
    }
  }

  const fallback = new Date(Date.UTC(wat.getUTCFullYear(), wat.getUTCMonth() + 1, 10));
  return {
    description: `Quota Ordinária • ${PT_MONTHS[fallback.getUTCMonth()]} ${fallback.getUTCFullYear()}`,
    dueDate: `${fallback.getUTCFullYear()}-${String(fallback.getUTCMonth() + 1).padStart(2, '0')}-10`,
  };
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
  const [periodFilter, setPeriodFilter] = useState('Todos');

  // Batch Billing Modal state
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchForm, setBatchForm] = useState({ description: '', dueDate: '', amountKz: '' });
  const [batchErr, setBatchErr] = useState('');
  const [emittingBatch, setEmittingBatch] = useState(false);

  // Confirm Payment Modal state (select real payment channel)
  const [confirmPayTarget, setConfirmPayTarget] = useState(null);
  const [confirmPayMethod, setConfirmPayMethod] = useState('Multicaixa Express');
  const [confirmingPay, setConfirmingPay] = useState(false);

  // Refund & Cancel Confirmation Modals
  const [refundTarget, setRefundTarget] = useState(null);
  const [refunding, setRefunding] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!batchModalOpen && !confirmPayTarget) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (batchModalOpen && !emittingBatch) setBatchModalOpen(false);
        if (confirmPayTarget && !confirmingPay) setConfirmPayTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [batchModalOpen, emittingBatch, confirmPayTarget, confirmingPay]);

  const normalizedInvoices = useMemo(
    () =>
      invoices.map((inv) => {
        const effectiveStatus = resolveEffectiveInvoiceStatus(inv);
        return effectiveStatus === inv.status ? inv : { ...inv, status: effectiveStatus };
      }),
    [invoices]
  );

  const periodOptions = useMemo(() => {
    const seen = new Set();
    const list = [];
    normalizedInvoices.forEach((inv) => {
      const desc = String(inv.description || '').trim();
      if (desc && !seen.has(desc)) {
        seen.add(desc);
        list.push(desc);
      }
    });
    return list;
  }, [normalizedInvoices]);

  const totals = useMemo(() => {
    let paid = 0;
    let pending = 0;
    let overdue = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;
    let cancelledCount = 0;
    let validatingCount = 0;

    normalizedInvoices.forEach((i) => {
      if (i.pendingTransaction && i.status !== 'Pago' && i.status !== 'Cancelado') {
        validatingCount += 1;
      }
      if (i.status === 'Cancelado') {
        cancelledCount += 1;
        return;
      }
      if (i.status === 'Pago') {
        paid += Number(i.amountKz || 0);
        paidCount += 1;
      } else if (i.status === 'Em atraso') {
        overdue += Number(i.amountKz || 0);
        overdueCount += 1;
      } else {
        pending += Number(i.amountKz || 0);
        pendingCount += 1;
      }
    });

    const total = paid + pending + overdue;
    const collectionRate = total > 0 ? Math.round((paid / total) * 100) : 0;

    return {
      paid,
      pending,
      overdue,
      total,
      collectionRate,
      paidCount,
      pendingCount,
      overdueCount,
      cancelledCount,
      validatingCount,
    };
  }, [normalizedInvoices]);

  const filtered = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return normalizedInvoices.filter((i) => {
      if (statusFilter === 'Em validação') {
        if (!(i.pendingTransaction && i.status !== 'Pago' && i.status !== 'Cancelado')) return false;
      } else if (statusFilter !== 'Todos' && i.status !== statusFilter) {
        return false;
      }
      if (periodFilter !== 'Todos' && i.description !== periodFilter) return false;
      if (!q) return true;
      return (
        i.residentName.toLowerCase().includes(q) ||
        i.unit.toLowerCase().includes(q) ||
        i.reference.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q)
      );
    });
  }, [normalizedInvoices, statusFilter, periodFilter, searchQuery]);

  const pagination = usePagination(filtered, { defaultPageSize: 8, pageSizeOptions: [5, 8, 12, 25] });

  const copyReference = (inv) => {
    const text = `KONDO Pay • Entidade: ${inv.entity} | Referência: ${inv.reference} | Montante: ${formatKz(inv.amountKz)}`;
    try {
      navigator.clipboard?.writeText(text);
    } catch {}
    notify(`Referência Multicaixa ${inv.reference} copiada.`);
  };

  const openBatchModal = () => {
    const defaults = getNextBillingPeriodDefaults(normalizedInvoices);
    setBatchForm({
      description: defaults.description,
      dueDate: defaults.dueDate,
      amountKz: String(activeCondo.monthlyFeeKz || 85000),
    });
    setBatchErr('');
    setBatchModalOpen(true);
  };

  const handleSubmitBatch = async (e) => {
    e.preventDefault();
    if (emittingBatch) return;
    setBatchErr('');
    const desc = batchForm.description.trim();
    const due = batchForm.dueDate.trim();
    const amount = Number(batchForm.amountKz);

    if (!desc) {
      setBatchErr('Indique a descrição do lote mensal (ex.: Quota Ordinária • Fevereiro 2027).');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) {
      setBatchErr('Indique uma data de vencimento válida.');
      return;
    }
    if (!Number.isFinite(amount) || amount < 100) {
      setBatchErr('O montante unitário deve ser no mínimo 100 Kz.');
      return;
    }

    setEmittingBatch(true);
    try {
      const res = await emitMonthlyBatch({
        description: desc,
        dueDate: due,
        amountKz: Math.round(amount),
      });
      if (res?.ok) {
        setBatchModalOpen(false);
      } else {
        setBatchErr(res?.error || 'Não foi possível emitir o lote de quotas.');
      }
    } finally {
      setEmittingBatch(false);
    }
  };

  const openConfirmPayModal = (inv) => {
    setConfirmPayTarget(inv);
    setConfirmPayMethod('Multicaixa Express');
  };

  const handleConfirmPaySubmit = async (e) => {
    e.preventDefault();
    if (!confirmPayTarget || confirmingPay) return;
    setConfirmingPay(true);
    try {
      const res = await markInvoiceStatus(confirmPayTarget.id, 'Pago', confirmPayMethod);
      if (res?.ok) {
        setConfirmPayTarget(null);
      }
    } finally {
      setConfirmingPay(false);
    }
  };

  const openReceiptPdf = (inv) => {
    const win = window.open('', '_blank', 'width=680,height=780');
    if (!win) {
      notify('Ative pop-ups no navegador para abrir o recibo imprimível.', 'info');
      return;
    }
    win.opener = null;
    const safe = (v) =>
      String(v || '').replace(/[<>&"']/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[ch]));
    win.document.write(`<!doctype html><html lang="pt-AO"><head><meta charset="utf-8" /><title>Recibo KONDO Pay — ${safe(inv.reference)}</title>
      <style>body{font-family:Manrope,system-ui,sans-serif;color:#142B4A;padding:36px;max-width:600px;margin:0 auto}
      .top{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #167C80;padding-bottom:16px;margin-bottom:24px}
      .badge{color:#0E8A5F;font-weight:800;font-size:13px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;background:#F4F7FA;padding:18px;border-radius:12px}
      .lbl{font-size:11px;color:#536379;text-transform:uppercase;font-weight:700}.val{font-size:14px;font-weight:700;margin-top:4px}
      .amt{font-size:26px;font-weight:800;color:#167C80;margin:22px 0}.foot{margin-top:28px;font-size:12px;color:#637792;border-top:1px solid #DCE5EE;padding-top:12px}
      </style></head><body>
      <div class="top"><div><strong style="font-size:20px">KONDO Pay</strong><div style="font-size:12px;color:#536379">${safe(activeCondo.name)}</div></div><span class="badge">PAGAMENTO CONFIRMADO</span></div>
      <div class="amt">${safe(formatKz(inv.amountKz))}</div>
      <div class="grid">
        <div><div class="lbl">Morador</div><div class="val">${safe(inv.residentName)}</div></div>
        <div><div class="lbl">Fracção / Unidade</div><div class="val">${safe(inv.unit)}</div></div>
        <div><div class="lbl">Descrição</div><div class="val">${safe(inv.description)}</div></div>
        <div><div class="lbl">Canal de Pagamento</div><div class="val">${safe(inv.method || 'Multicaixa Express')}</div></div>
        <div><div class="lbl">Entidade / Referência</div><div class="val">Ent. ${safe(inv.entity)} • ${safe(inv.reference)}</div></div>
        <div><div class="lbl">Data de Pagamento</div><div class="val">${safe(formatDatePt(inv.paidAt || inv.dueDate))}</div></div>
      </div>
      <div class="foot">Comprovativo emitido eletronicamente pela administração via plataforma KONDO — Gestão Inteligente de Comunidades (Angola).</div>
      <script>window.onload=function(){window.print();};</script></body></html>`);
    win.document.close();
  };

  const sendWhatsAppReminder = async (inv) => {
    const msg = [
      `Olá ${inv.residentName}, lembrete de pagamento KONDO Pay (${activeCondo.name}):`,
      `• Fração: ${inv.unit}`,
      `• Descrição: ${inv.description}`,
      `• Montante: ${formatKz(inv.amountKz)}`,
      `• Vencimento: ${formatDatePt(inv.dueDate)}${inv.status === 'Em atraso' ? ' (Em atraso)' : ''}`,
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

    const filterParts = [
      `Entidade Multicaixa ${activeCondo.multicaixaEntity}`,
      `Estado: ${statusFilter}`,
      periodFilter !== 'Todos' ? `Período: ${periodFilter}` : '',
    ].filter(Boolean);

    downloadKondoExcel({
      filename: `kondo-pay-${String(activeCondo.code || 'kondo').toLowerCase()}-${new Date().toISOString().slice(0, 10)}.xlsx`,
      sheetName: 'KONDO Pay',
      title: `KONDO Pay — Extrato Financeiro (${activeCondo.name})`,
      subtitle: filterParts.join('  •  '),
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

  const tabItems = [
    { id: 'Todos', label: 'Todos', count: normalizedInvoices.length },
    { id: 'Pago', label: 'Pago', count: totals.paidCount },
    { id: 'Pendente', label: 'Pendente', count: totals.pendingCount },
    { id: 'Em atraso', label: 'Em atraso', count: totals.overdueCount },
    ...(totals.validatingCount > 0
      ? [{ id: 'Em validação', label: 'Em validação', count: totals.validatingCount }]
      : []),
    { id: 'Cancelado', label: 'Cancelado', count: totals.cancelledCount },
  ];

  const batchPreviewTotal = residents.length * (Number(batchForm.amountKz) || 0);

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
              onClick={openBatchModal}
            >
              <Layers size={15} />
              Emitir Quotas em Lote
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
          badge={`${totals.collectionRate}% cobrado`}
          badgeTone="ok"
          meta={`${totals.paidCount} quota(s) paga(s)`}
        />

        <KpiCard
          label="A Receber (A vencer)"
          value={formatKz(totals.pending)}
          icon={<Clock />}
          tone="warn"
          badge={`${totals.pendingCount} pendente(s)`}
          badgeTone="warn"
          meta="Referências ativas no KONDO Morador"
        />

        <KpiCard
          label="Em Atraso"
          value={formatKz(totals.overdue)}
          valueColor={totals.overdue > 0 ? '#B42318' : '#0E8A5F'}
          icon={<AlertTriangle />}
          tone={totals.overdue > 0 ? 'danger' : 'ok'}
          badge={totals.overdueCount > 0 ? `${totals.overdueCount} vencida(s)` : 'Em dia'}
          badgeTone={totals.overdueCount > 0 ? 'err' : 'ok'}
          meta={
            totals.validatingCount > 0
              ? `${totals.validatingCount} comprovativo(s) em validação`
              : 'Sincronizado com data WAT e WhatsApp'
          }
        />
      </div>

      <section className="ka-card">
        <div className="ka-card-head" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div className="ka-filter-bar">
            <div className="ka-tabs" role="tablist">
              {tabItems.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`ka-tab${statusFilter === t.id ? ' active' : ''}`}
                  onClick={() => {
                    setStatusFilter(t.id);
                    pagination.setPage(1);
                  }}
                >
                  {t.label} ({t.count})
                </button>
              ))}
            </div>

            {periodOptions.length > 1 && (
              <select
                className="ka-select"
                style={{ height: '36px', fontSize: '12.5px', maxWidth: '250px' }}
                value={periodFilter}
                onChange={(e) => {
                  setPeriodFilter(e.target.value);
                  pagination.setPage(1);
                }}
                aria-label="Filtrar por período ou descrição"
              >
                <option value="Todos">Todos os períodos</option>
                {periodOptions.map((desc) => (
                  <option key={desc} value={desc}>
                    {desc}
                  </option>
                ))}
              </select>
            )}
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
                            onClick={() => openConfirmPayModal(inv)}
                          >
                            Confirmar Pago
                          </button>
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-outline"
                            onClick={() => sendWhatsAppReminder(inv)}
                            title="Enviar lembrete via WhatsApp"
                            aria-label={`Enviar lembrete WhatsApp para ${inv.residentName}`}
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
                      ) : (
                        <>
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-outline"
                            onClick={() => openReceiptPdf(inv)}
                            title="Imprimir ou guardar recibo oficial em PDF"
                          >
                            <Receipt size={12} /> Recibo
                          </button>
                          {roleConfig.canRefundInvoice && (
                            <button
                              type="button"
                              className="ka-btn ka-btn-sm ka-btn-outline"
                              onClick={() => setRefundTarget(inv)}
                              title="Estornar pagamento conciliado"
                            >
                              <RotateCcw size={12} /> Estornar
                            </button>
                          )}
                        </>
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

      {/* Modal: Emitir Quotas em Lote */}
      {batchModalOpen && (
        <div
          className="ka-modal-backdrop"
          onClick={() => !emittingBatch && setBatchModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Emitir Quotas em Lote"
        >
          <div className="ka-modal" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <div>
                <h3>Emitir Quotas em Lote</h3>
                <div style={{ fontSize: '12px', color: '#637792', marginTop: '2px' }}>
                  {activeCondo.name} • Entidade Multicaixa {activeCondo.multicaixaEntity}
                </div>
              </div>
              <button
                type="button"
                className="ka-modal-close"
                disabled={emittingBatch}
                onClick={() => setBatchModalOpen(false)}
                aria-label="Fechar janela"
              >
                <X size={16} />
              </button>
            </div>
            <form className="ka-modal-form" onSubmit={handleSubmitBatch}>
              <div className="ka-field">
                <label>Descrição do Período</label>
                <input
                  className="ka-input"
                  required
                  value={batchForm.description}
                  onChange={(e) => setBatchForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Ex.: Quota Ordinária • Fevereiro 2027"
                />
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Data de Vencimento</label>
                  <input
                    type="date"
                    className="ka-input"
                    required
                    value={batchForm.dueDate}
                    onChange={(e) => setBatchForm((f) => ({ ...f, dueDate: e.target.value }))}
                  />
                </div>
                <div className="ka-field">
                  <label>Montante por Fracção (Kz)</label>
                  <input
                    type="number"
                    min={100}
                    step={500}
                    className="ka-input"
                    required
                    value={batchForm.amountKz}
                    onChange={(e) => setBatchForm((f) => ({ ...f, amountKz: e.target.value }))}
                  />
                </div>
              </div>

              <div
                style={{
                  background: '#F4F7FA',
                  border: '1px solid #DCE5EE',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ fontSize: '12.5px', color: '#424F60' }}>
                  Serão geradas referências Multicaixa para{' '}
                  <strong>{residents.length} fracção(ões) ativa(s)</strong>.
                </div>
                <div className="ka-tabular" style={{ fontSize: '14px', fontWeight: 800, color: '#142B4A' }}>
                  Total: {formatKz(batchPreviewTotal)}
                </div>
              </div>

              {batchErr && (
                <div
                  role="alert"
                  style={{
                    padding: '9px 12px',
                    borderRadius: '10px',
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: '#B42318',
                  }}
                >
                  {batchErr}
                </div>
              )}

              <div className="ka-modal-foot">
                <button
                  type="button"
                  className="ka-btn ka-btn-outline"
                  disabled={emittingBatch}
                  onClick={() => setBatchModalOpen(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="ka-btn ka-btn-teal"
                  disabled={emittingBatch || residents.length === 0}
                >
                  {emittingBatch ? 'A emitir lote...' : `Emitir ${residents.length} Quotas`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Confirmar Pagamento com Canal Real */}
      {confirmPayTarget && (
        <div
          className="ka-modal-backdrop"
          onClick={() => !confirmingPay && setConfirmPayTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar Pagamento"
        >
          <div className="ka-modal" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <div>
                <h3>Confirmar Pagamento — KONDO Pay</h3>
                <div style={{ fontSize: '12px', color: '#637792', marginTop: '2px' }}>
                  {confirmPayTarget.unit} • {confirmPayTarget.residentName}
                </div>
              </div>
              <button
                type="button"
                className="ka-modal-close"
                disabled={confirmingPay}
                onClick={() => setConfirmPayTarget(null)}
                aria-label="Fechar janela"
              >
                <X size={16} />
              </button>
            </div>
            <form className="ka-modal-form" onSubmit={handleConfirmPaySubmit}>
              <div
                style={{
                  background: '#142B4A',
                  color: '#FFFFFF',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <div>
                  <div style={{ fontSize: '11.5px', color: '#42B8A5', fontWeight: 700, textTransform: 'uppercase' }}>
                    {confirmPayTarget.description}
                  </div>
                  <div className="ka-tabular" style={{ fontSize: '21px', fontWeight: 800, marginTop: '2px' }}>
                    {formatKz(confirmPayTarget.amountKz)}
                  </div>
                  <div className="ka-tabular" style={{ fontSize: '11.5px', color: '#CBD5E1', marginTop: '2px' }}>
                    Ent. {confirmPayTarget.entity} • Ref. {confirmPayTarget.reference}
                  </div>
                </div>
                <CheckCircle2 size={26} color="#42B8A5" />
              </div>

              <div className="ka-field">
                <label>Canal de Pagamento Recebido</label>
                <select
                  className="ka-select"
                  value={confirmPayMethod}
                  onChange={(e) => setConfirmPayMethod(e.target.value)}
                >
                  {PAYMENT_CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ka-modal-foot">
                <button
                  type="button"
                  className="ka-btn ka-btn-outline"
                  disabled={confirmingPay}
                  onClick={() => setConfirmPayTarget(null)}
                >
                  Cancelar
                </button>
                <button type="submit" className="ka-btn ka-btn-teal" disabled={confirmingPay}>
                  {confirmingPay ? 'A reconciliar...' : 'Confirmar Liquidação'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Confirmação de Estorno */}
      <ConfirmDeleteModal
        open={Boolean(refundTarget)}
        title="Estornar Pagamento"
        subject={refundTarget ? `${refundTarget.description} — ${refundTarget.unit} (${formatKz(refundTarget.amountKz)})` : ''}
        description="Tem a certeza de que pretende estornar este pagamento já conciliado? A data de liquidação será removida e a quota voltará a constar em aberto."
        rules={[
          'Se a data de vencimento já passou (WAT), a quota volta automaticamente para "Em atraso".',
          'O estado financeiro do morador em Unidades & Moradores será recalculado de imediato.',
          'Ação auditada permanentemente em audit_logs.',
        ]}
        submitting={refunding}
        confirmLabel="Confirmar Estorno"
        onCancel={() => !refunding && setRefundTarget(null)}
        onConfirm={async () => {
          if (!refundTarget || refunding) return;
          setRefunding(true);
          try {
            await markInvoiceStatus(refundTarget.id, 'Pendente');
            setRefundTarget(null);
          } finally {
            setRefunding(false);
          }
        }}
      />

      {/* Modal: Confirmação de Cancelamento */}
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
