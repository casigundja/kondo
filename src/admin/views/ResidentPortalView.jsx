import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  KeyRound,
  Megaphone,
  Package,
  Phone,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Share2,
  ShieldCheck,
  Vote,
  Wrench,
  X,
} from 'lucide-react';
import { KpiCard } from '../components/KpiCard';
import { KondoQrCode, downloadQrPassPng } from '../components/KondoQrCode';
import { Pagination } from '../components/Pagination';
import { formatKz } from '../data/mockTenants';
import { usePagination } from '../hooks/usePagination';
import { useKondoStore } from '../store/useKondoStore';
import { formatAngolaDateTime, formatAngolaTime } from '../utils/angolaTime';

function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function formatDatePt(isoDate) {
  const raw = String(isoDate || '').trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return raw || '—';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function normalizeUnitKey(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function getTodayAngolaIso() {
  const wat = new Date(Date.now() + 60 * 60 * 1000);
  return `${wat.getUTCFullYear()}-${String(wat.getUTCMonth() + 1).padStart(2, '0')}-${String(wat.getUTCDate()).padStart(2, '0')}`;
}

function getEffectiveInvoiceStatus(inv, todayIso) {
  if (!inv) return 'Pendente';
  if (inv.status === 'Pago') return 'Pago';
  if (inv.pendingTransaction?.status === 'Em validação' || inv.pendingTransaction?.status === 'Pendente GPO') {
    return inv.pendingTransaction.status;
  }
  if (inv.status === 'Em atraso') return 'Em atraso';
  if (inv.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(inv.dueDate) && inv.dueDate < todayIso) {
    return 'Em atraso';
  }
  return inv.status || 'Pendente';
}

export function ResidentPortalView({ activeTab, onNavigate, onOpenModal }) {
  const {
    activeCondo,
    activeResident,
    invoices,
    accessLogs,
    reservations,
    tickets,
    announcements,
    parcels = [],
    assemblies = [],
    providers,
    integrationsStatus = {},
    markInvoiceStatus,
    initiateGpoPayment,
    notify,
  } = useKondoStore();

  const [selectedPassId, setSelectedPassId] = useState(null);
  const [communityTab, setCommunityTab] = useState('reservations');
  const payEnabled = activeCondo?.modules?.pay !== false;
  const accessEnabled = activeCondo?.modules?.access !== false;
  const servicesEnabled = activeCondo?.modules?.services !== false;
  const reservationsEnabled = activeCondo?.modules?.reservations !== false;
  const assembliesEnabled = activeCondo?.modules?.assemblies !== false;
  const effectiveCommunityTab =
    (!reservationsEnabled && communityTab === 'reservations') ||
    (!servicesEnabled && communityTab === 'services')
      ? 'announcements'
      : communityTab;
  const [payStatusFilter, setPayStatusFilter] = useState('all'); // 'all' | 'open' | 'overdue' | 'paid'
  const [payingInvoice, setPayingInvoice] = useState(null);
  const [payMethod, setPayMethod] = useState('Multicaixa Express');
  const [payPhone, setPayPhone] = useState('');
  const [payProofNote, setPayProofNote] = useState('');
  const [payBusy, setPayBusy] = useState(false);
  const [paidReceipt, setPaidReceipt] = useState(null);
  const [submittedValidation, setSubmittedValidation] = useState(null);
  const [qrParcel, setQrParcel] = useState(null);

  const todayAngolaIso = getTodayAngolaIso();

  const myInvoices = useMemo(() => {
    if (!activeResident) return [];
    const list = invoices.filter(
      (inv) =>
        inv.status !== 'Cancelado' &&
        (inv.unit === activeResident.unit || inv.residentName === activeResident.name)
    );
    const rank = (inv) => {
      const eff = getEffectiveInvoiceStatus(inv, todayAngolaIso);
      if (eff === 'Em atraso') return 0;
      if (eff !== 'Pago') return 1;
      return 2;
    };
    return [...list].sort((a, b) => {
      const ra = rank(a);
      const rb = rank(b);
      if (ra !== rb) return ra - rb;
      if (ra < 2) return String(a.dueDate || '').localeCompare(String(b.dueDate || ''));
      return String(b.paidAt || b.dueDate || '').localeCompare(String(a.paidAt || a.dueDate || ''));
    });
  }, [invoices, activeResident, todayAngolaIso]);

  const filteredMyInvoices = useMemo(() => {
    if (payStatusFilter === 'all') return myInvoices;
    return myInvoices.filter((inv) => {
      const eff = getEffectiveInvoiceStatus(inv, todayAngolaIso);
      if (payStatusFilter === 'open') return eff !== 'Pago';
      if (payStatusFilter === 'overdue') return eff === 'Em atraso';
      if (payStatusFilter === 'paid') return eff === 'Pago';
      return true;
    });
  }, [myInvoices, payStatusFilter, todayAngolaIso]);

  const myWaitingParcels = useMemo(() => {
    if (!activeResident) return [];
    const myKey = normalizeUnitKey(activeResident.unit);
    return parcels.filter(
      (p) =>
        p.status !== 'Entregue' &&
        (p.resident_id === activeResident.id || (myKey && normalizeUnitKey(p.unit) === myKey))
    );
  }, [parcels, activeResident]);

  const openAssemblies = useMemo(
    () => (assembliesEnabled ? assemblies.filter((a) => a.status === 'Aberta') : []),
    [assemblies, assembliesEnabled]
  );

  const myPasses = useMemo(() => {
    if (!activeResident) return [];
    return accessLogs.filter(
      (log) => log.unit === activeResident.unit || log.authorizedBy === activeResident.name
    );
  }, [accessLogs, activeResident]);

  const myReservations = useMemo(() => {
    if (!activeResident) return [];
    return reservations.filter(
      (rsv) => rsv.unit === activeResident.unit || rsv.residentName === activeResident.name
    );
  }, [reservations, activeResident]);

  const myTickets = useMemo(() => {
    if (!activeResident) return [];
    return tickets.filter(
      (t) =>
        t.resident_id === activeResident.id ||
        (t.location && t.location.toLowerCase().includes(activeResident.unit.toLowerCase())) ||
        (t.assignee && t.assignee.toLowerCase().includes(activeResident.name.toLowerCase()))
    );
  }, [tickets, activeResident]);

  const invoicesPg = usePagination(filteredMyInvoices, { defaultPageSize: 8, pageSizeOptions: [5, 8, 12, 25] });
  const passesPg = usePagination(myPasses, { defaultPageSize: 6, pageSizeOptions: [5, 6, 12, 25] });
  const reservationsPg = usePagination(myReservations, { defaultPageSize: 6, pageSizeOptions: [5, 6, 12, 25] });

  if (!activeResident) {
    return (
      <div className="ka-card">
        <div className="ka-card-body">
          <p>Nenhum morador registado neste condomínio para iniciar a sessão KONDO Morador.</p>
        </div>
      </div>
    );
  }

  const unpaidInvoices = myInvoices.filter((i) => i.status !== 'Pago');
  const overdueCount = unpaidInvoices.filter(
    (i) => getEffectiveInvoiceStatus(i, todayAngolaIso) === 'Em atraso'
  ).length;
  const openBalanceKz = unpaidInvoices.reduce((sum, i) => sum + i.amountKz, 0);
  const paidBalanceKz = myInvoices
    .filter((i) => i.status === 'Pago')
    .reduce((sum, i) => sum + i.amountKz, 0);
  const activePassesCount = myPasses.filter((p) => p.status !== 'Saída registada').length;
  const activePass = myPasses.find((p) => p.id === selectedPassId) || myPasses[0] || null;
  const openTicketsCount = myTickets.filter((t) => t.status !== 'Concluída').length;

  const openPayModal = (inv) => {
    setPaidReceipt(null);
    setSubmittedValidation(null);
    setPayMethod('Multicaixa Express');
    setPayPhone(activeResident?.phone || '+244 923 000 000');
    setPayProofNote('');
    setPayingInvoice(inv);
  };

  const handleConfirmPayment = async () => {
    if (!payingInvoice || payBusy) return;
    setPayBusy(true);
    try {
      const res = await initiateGpoPayment({
        invoiceId: payingInvoice.id,
        paymentMethod: payMethod,
        phone: payPhone,
        proofNote: payProofNote,
      });
      if (res?.ok) {
        if (res.mode === 'emis_gpo' && res.frameUrl) {
          window.open(res.frameUrl, '_blank', 'noopener,noreferrer');
        }
        setSubmittedValidation({
          mode: res.mode,
          frameUrl: res.frameUrl || '',
          transaction: res.transaction,
          invoice: payingInvoice,
        });
      }
    } finally {
      setPayBusy(false);
    }
  };

  const copyEntity = () => {
    const entity = String(activeCondo?.multicaixaEntity || '').trim();
    if (!entity) return;
    try {
      navigator.clipboard?.writeText(entity);
    } catch {}
    notify(`Entidade Multicaixa ${entity} copiada.`, 'info');
  };

  const openStatementPdf = () => {
    const win = window.open('', '_blank', 'width=800,height=780');
    if (!win) {
      notify('Ative pop-ups no navegador para abrir o extrato imprimível.', 'info');
      return;
    }
    win.opener = null;
    const safe = (v) =>
      String(v || '').replace(/[<>&"']/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[ch]));
    const rowsHtml = myInvoices
      .map((inv) => {
        const eff = getEffectiveInvoiceStatus(inv, todayAngolaIso);
        const color = eff === 'Pago' ? '#0E8A5F' : eff === 'Em atraso' ? '#B42318' : '#B45309';
        return `<tr>
          <td><strong>${safe(inv.description)}</strong><div style="font-size:11px;color:#637792">${safe(inv.method)}</div></td>
          <td style="font-variant-numeric:tabular-nums">Ent. ${safe(inv.entity)} • ${safe(inv.reference)}</td>
          <td style="text-align:right;font-weight:700;font-variant-numeric:tabular-nums">${safe(formatKz(inv.amountKz))}</td>
          <td style="font-variant-numeric:tabular-nums">${safe(formatDatePt(inv.dueDate))}${inv.paidAt ? `<div style="font-size:11px;color:#0E8A5F">Pago: ${safe(formatDatePt(inv.paidAt))}</div>` : ''}</td>
          <td style="font-weight:700;color:${color}">${safe(eff)}</td>
        </tr>`;
      })
      .join('');
    win.document.write(`<!doctype html><html lang="pt-AO"><head><meta charset="utf-8" /><title>Extrato KONDO Pay — ${safe(activeResident.unit)}</title>
      <style>
        body{font-family:Manrope,system-ui,sans-serif;color:#142B4A;padding:34px;max-width:760px;margin:0 auto;line-height:1.45}
        .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #167C80;padding-bottom:14px;margin-bottom:20px}
        .brand{font-size:11.5px;font-weight:800;letter-spacing:.08em;color:#167C80;text-transform:uppercase}
        h1{margin:4px 0;font-size:21px}
        .sub{font-size:12.5px;color:#536379}
        .kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px}
        .kpi{background:#F4F7FA;border:1px solid #DCE5EE;border-radius:10px;padding:12px 14px}
        .kpi span{font-size:11px;font-weight:700;color:#536379;text-transform:uppercase}
        .kpi strong{display:block;font-size:18px;margin-top:4px;font-variant-numeric:tabular-nums}
        table{width:100%;border-collapse:collapse;font-size:12.5px}
        th,td{padding:10px 8px;border-bottom:1px solid #DCE5EE;text-align:left;vertical-align:top}
        th{font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:#536379}
        .foot{margin-top:26px;font-size:11.5px;color:#637792;display:flex;justify-content:space-between;border-top:1px solid #DCE5EE;padding-top:10px}
      </style></head><body>
      <div class="head">
        <div>
          <div class="brand">KONDO Pay • Extrato Financeiro da Fracção</div>
          <h1>${safe(activeCondo.name)}</h1>
          <div class="sub">${safe(activeResident.name)} • ${safe(activeResident.unit)} • BI: ${safe(activeResident.bi)}</div>
        </div>
        <div style="text-align:right;font-size:12px;color:#536379">
          <div>Entidade Multicaixa</div>
          <strong style="font-size:16px;color:#142B4A">${safe(activeCondo.multicaixaEntity)}</strong>
        </div>
      </div>
      <div class="kpis">
        <div class="kpi"><span>Total em Aberto</span><strong style="color:${openBalanceKz > 0 ? '#B42318' : '#0E8A5F'}">${safe(formatKz(openBalanceKz))}</strong></div>
        <div class="kpi"><span>Total Liquidado</span><strong style="color:#167C80">${safe(formatKz(paidBalanceKz))}</strong></div>
        <div class="kpi"><span>Situação</span><strong style="color:${overdueCount > 0 ? '#B42318' : openBalanceKz > 0 ? '#B45309' : '#0E8A5F'}">${overdueCount > 0 ? `${overdueCount} em atraso` : openBalanceKz > 0 ? 'A vencer' : 'Em dia'}</strong></div>
      </div>
      <table>
        <thead><tr><th>Descrição</th><th>Referência Multicaixa</th><th style="text-align:right">Montante</th><th>Vencimento / Pagamento</th><th>Estado</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="foot">
        <span>Emitido em ${safe(formatAngolaDateTime(new Date().toISOString()))} WAT</span>
        <span>KONDO — Gestão Inteligente de Comunidades (Angola)</span>
      </div>
      <script>window.onload=function(){window.print();};</script></body></html>`);
    win.document.close();
  };

  const copyParcelPin = (parcel) => {
    const code = String(parcel?.pickupCode || '').trim();
    if (!code) return;
    try {
      navigator.clipboard?.writeText(code);
    } catch {}
    notify(`Código PIN ${code} copiado para apresentar na guarita.`, 'info');
  };

  const copyReference = (inv) => {
    const text = `KONDO Pay • Entidade: ${inv.entity} | Referência: ${inv.reference} | Montante: ${formatKz(inv.amountKz)}`;
    try {
      navigator.clipboard?.writeText(text);
    } catch {}
    notify(`Referência Multicaixa ${inv.reference} copiada para o telemóvel.`);
  };

  const shareQrPass = (pass) => {
    const text = `KONDO Access • Passe QR ${pass.qrCode} para ${pass.visitorName} (${activeCondo.name} — ${pass.unit})`;
    try {
      navigator.clipboard?.writeText(text);
    } catch {}
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    notify(`Passe QR ${pass.qrCode} aberto no WhatsApp e copiado.`, 'info');
  };

  const openReceiptPdf = (inv) => {
    const win = window.open('', '_blank', 'width=680,height=780');
    if (!win) {
      notify('Ative pop-ups no navegador para abrir o recibo imprimível.', 'info');
      return;
    }
    win.opener = null;
    const safe = (v) => String(v || '').replace(/[<>&"']/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[ch]));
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
        <div><div class="lbl">Fração / Unidade</div><div class="val">${safe(inv.unit)}</div></div>
        <div><div class="lbl">Descrição</div><div class="val">${safe(inv.description)}</div></div>
        <div><div class="lbl">Método</div><div class="val">${safe(inv.method)}</div></div>
        <div><div class="lbl">Entidade / Referência</div><div class="val">Ent. ${safe(inv.entity)} • ${safe(inv.reference)}</div></div>
        <div><div class="lbl">Data de Pagamento</div><div class="val">${safe(inv.paidAt || inv.dueDate)}</div></div>
      </div>
      <div class="foot">Comprovativo emitido eletronicamente pela plataforma KONDO — Gestão Inteligente de Comunidades (Angola).</div>
      <script>window.onload=function(){window.print();};</script></body></html>`);
    win.document.close();
  };

  return (
    <>
      {/* TAB 1: INÍCIO DA UNIDADE */}
      {activeTab === 'resident_home' && (
        <>
          <section className="ka-resident-hero">
            <div className="ka-resident-hero-main">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <span className="ka-badge ka-badge-mint">KONDO Morador</span>
                <span style={{ color: 'rgba(255,255,255,0.35)' }}>•</span>
                <span className="ka-badge">Biometria Facial: {activeResident.biometricStatus}</span>
              </div>
              <h1>Olá, {activeResident.name}</h1>
              <p>
                <strong>{activeResident.unit}</strong> • {activeCondo.name} ({activeResident.role})
              </p>
              <div className="ka-resident-meta-strip">
                <span>BI: {activeResident.bi}</span>
                <span>•</span>
                <span>Viatura: {activeResident.vehicle}</span>
                <span>•</span>
                <span>Síndico: {activeCondo.syndicName}</span>
              </div>
            </div>

            <div className="ka-resident-hero-actions">
              {payEnabled && (
                <button
                  type="button"
                  className="ka-btn ka-btn-mint"
                  onClick={() => onNavigate('resident_pay')}
                >
                  <CreditCard size={15} />
                  Pagar Quota Multicaixa
                </button>
              )}
              {accessEnabled && (
                <button
                  type="button"
                  className="ka-btn"
                  style={{ background: 'rgba(255,255,255,0.14)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.24)' }}
                  onClick={() => onOpenModal('access')}
                >
                  <KeyRound size={15} />
                  Convidar Visitante (QR)
                </button>
              )}
              {reservationsEnabled && (
                <button
                  type="button"
                  className="ka-btn"
                  style={{ background: 'rgba(255,255,255,0.08)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.2)' }}
                  onClick={() => onOpenModal('reservation')}
                >
                  <Calendar size={15} />
                  Reservar Espaço
                </button>
              )}
            </div>
          </section>

          {/* 3 Personal Unit KPIs */}
          <div className="ka-kpi-grid ka-kpi-grid-3">
            {payEnabled && (
              <KpiCard
                label="Minhas Quotas em Aberto"
                value={formatKz(openBalanceKz)}
                icon={<CreditCard />}
                tone={overdueCount > 0 ? 'danger' : openBalanceKz > 0 ? 'warn' : 'ok'}
                badge={overdueCount > 0 ? pluralize(overdueCount, 'em atraso', 'em atraso') : undefined}
                badgeTone={overdueCount > 0 ? 'err' : undefined}
                meta={
                  unpaidInvoices.length > 0
                    ? `${pluralize(unpaidInvoices.length, 'referência por pagar', 'referências por pagar')}`
                    : 'Todas as quotas em dia'
                }
                actionLabel="Abrir KONDO Pay →"
                onAction={() => onNavigate('resident_pay')}
              />
            )}

            {accessEnabled && (
              <KpiCard
                label="Meus Passes QR (Visitas)"
                value={pluralize(activePassesCount, 'ativo', 'ativos')}
                icon={<QrCode />}
                tone="teal"
                meta={`${pluralize(myPasses.length, 'registo', 'registos')} na minha fracção`}
                actionLabel="Gerir Passes →"
                onAction={() => onNavigate('resident_access')}
              />
            )}

            <KpiCard
              label="Reservas & Comunicados"
              value={pluralize(myReservations.length, 'reserva', 'reservas')}
              icon={<Calendar />}
              tone="mint"
              meta={`${pluralize(announcements.length, 'aviso oficial ativo', 'avisos oficiais ativos')}`}
              actionLabel="Ver Comunidade →"
              onAction={() => onNavigate('resident_community')}
            />
          </div>

          {/* Actionable Alerts Strip: Encomendas na Portaria & Assembleias Abertas */}
          {(myWaitingParcels.length > 0 || openAssemblies.length > 0) && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  myWaitingParcels.length > 0 && openAssemblies.length > 0
                    ? 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))'
                    : '1fr',
                gap: '14px',
              }}
            >
              {myWaitingParcels.length > 0 && (
                <section className="ka-card ka-resident-alert-warn">
                  <div
                    className="ka-card-body"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap',
                      padding: '14px 18px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                      <span
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '10px',
                          background: '#FEF3C7',
                          color: '#B45309',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Package size={19} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#142B4A' }}>
                          {myWaitingParcels.length === 1
                            ? 'Tem 1 encomenda a aguardar levantamento na Portaria'
                            : `Tem ${myWaitingParcels.length} encomendas a aguardar na Portaria`}
                        </div>
                        <div style={{ fontSize: '12px', color: '#536379', marginTop: '2px' }}>
                          <strong>{myWaitingParcels[0].description}</strong> ({myWaitingParcels[0].carrier}) • PIN:{' '}
                          <strong className="ka-tabular" style={{ color: '#167C80' }}>
                            {myWaitingParcels[0].pickupCode}
                          </strong>
                          {myWaitingParcels[0].createdAt
                            ? ` • Chegou ${formatAngolaDateTime(myWaitingParcels[0].createdAt)} WAT`
                            : ''}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="ka-btn ka-btn-sm ka-btn-outline"
                        onClick={() => copyParcelPin(myWaitingParcels[0])}
                      >
                        <Copy size={12} /> Copiar PIN
                      </button>
                      <button
                        type="button"
                        className="ka-btn ka-btn-sm ka-btn-teal"
                        onClick={() => setQrParcel(myWaitingParcels[0])}
                      >
                        <QrCode size={12} /> Ver QR do PIN
                      </button>
                      <button
                        type="button"
                        className="ka-btn ka-btn-sm ka-btn-outline"
                        onClick={() => onNavigate('community_hub')}
                      >
                        Ver todas →
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {openAssemblies.length > 0 && (
                <section className="ka-card ka-resident-alert-teal">
                  <div
                    className="ka-card-body"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap',
                      padding: '14px 18px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                      <span
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '10px',
                          background: '#D9F5EF',
                          color: '#0F766E',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Vote size={19} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#142B4A' }}>
                          Assembleia Digital Aberta — {openAssemblies[0].title}
                        </div>
                        <div style={{ fontSize: '12px', color: '#536379', marginTop: '2px' }}>
                          {openAssemblies[0].myVote
                            ? `O seu voto (${openAssemblies[0].myVote}) já foi registado • Sessão ${formatDatePt(openAssemblies[0].meetingDate)}`
                            : `Votação aberta até à sessão de ${formatDatePt(openAssemblies[0].meetingDate)} • 1 voto por fracção`}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="ka-btn ka-btn-sm ka-btn-teal"
                      onClick={() => onNavigate('community_hub')}
                    >
                      {openAssemblies[0].myVote ? 'Ver Resultados →' : 'Votar Agora →'}
                    </button>
                  </div>
                </section>
              )}
            </div>
          )}

          <div className="ka-grid-2">
            {/* Personal Pay Snapshot */}
            <section className="ka-card">
              <div className="ka-card-head">
                <div>
                  <div className="ka-card-title">Resumo das Minhas Quotas — KONDO Pay</div>
                  <div className="ka-card-sub">Entidade Multicaixa {activeCondo.multicaixaEntity} • Apenas {activeResident.unit}</div>
                </div>
                <button type="button" className="ka-btn ka-btn-sm ka-btn-outline" onClick={() => onNavigate('resident_pay')}>
                  Ver Histórico
                </button>
              </div>
              <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {myInvoices.slice(0, 3).map((inv) => {
                  const effStatus = getEffectiveInvoiceStatus(inv, todayAngolaIso);
                  return (
                    <div
                      key={inv.id}
                      style={{
                        padding: '13px 15px',
                        borderRadius: '12px',
                        border: effStatus === 'Em atraso' ? '1px solid #FECDCA' : '1px solid #DCE5EE',
                        background: effStatus === 'Em atraso' ? '#FFFBFB' : '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span className="ka-cell-main">{inv.description}</span>
                          <span
                            className={`ka-badge ${
                              effStatus === 'Pago'
                                ? 'ka-badge-ok'
                                : effStatus === 'Em validação' || effStatus === 'Pendente GPO'
                                ? 'ka-badge-teal'
                                : effStatus === 'Em atraso'
                                ? 'ka-badge-err'
                                : 'ka-badge-warn'
                            }`}
                          >
                            {effStatus}
                          </span>
                        </div>
                        <div className="ka-cell-sub ka-tabular" style={{ marginTop: '2px' }}>
                          Ref. Multicaixa: {inv.reference} • Vence em {formatDatePt(inv.dueDate)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong className="ka-tabular" style={{ color: '#142B4A', fontSize: '14px' }}>
                          {formatKz(inv.amountKz)}
                        </strong>
                        {effStatus === 'Em validação' || effStatus === 'Pendente GPO' ? (
                          <span style={{ fontSize: '12px', color: '#167C80', fontWeight: 700 }}>
                            Aguardando validação
                          </span>
                        ) : effStatus !== 'Pago' ? (
                          <>
                            <button
                              type="button"
                              className="ka-btn ka-btn-sm ka-btn-outline"
                              onClick={() => copyReference(inv)}
                              title="Copiar Entidade e Referência Multicaixa"
                            >
                              <Copy size={12} /> Ref.
                            </button>
                            <button
                              type="button"
                              className="ka-btn ka-btn-sm ka-btn-mint"
                              onClick={() => openPayModal(inv)}
                            >
                              Pagar Agora
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-outline"
                            onClick={() => openReceiptPdf(inv)}
                          >
                            <Receipt size={12} /> Recibo
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {myInvoices.length === 0 && (
                  <p style={{ fontSize: '13px', color: '#637792' }}>Sem quotas emitidas para a sua fracção.</p>
                )}
              </div>
            </section>

            {/* Official Announcements Read-only */}
            <section className="ka-card">
              <div className="ka-card-head">
                <div>
                  <div className="ka-card-title">Avisos Oficiais da Gestão</div>
                  <div className="ka-card-sub">Comunicados enviados pelo Síndico de {activeCondo.name}</div>
                </div>
                <Megaphone size={17} color="#167C80" />
              </div>
              <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {announcements.slice(0, 3).map((a) => (
                  <article
                    key={a.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      background: '#F4F7FA',
                      border: '1px solid #DCE5EE',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center' }}>
                      <span className="ka-badge ka-badge-teal">{a.channel}</span>
                      <span className="ka-tabular" style={{ fontSize: '11.5px', color: '#637792', fontWeight: 600 }}>
                        {formatDatePt(a.date)}
                      </span>
                    </div>
                    <h3 style={{ fontSize: '13.5px', fontWeight: 800, color: '#142B4A', marginTop: '8px' }}>{a.title}</h3>
                    <p style={{ fontSize: '12.5px', color: '#424F60', lineHeight: 1.5, marginTop: '4px' }}>{a.body}</p>
                  </article>
                ))}
                {myTickets.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: '#F4F7FA',
                      border: '1px solid #DCE5EE',
                      fontSize: '12px',
                      color: '#424F60',
                    }}
                  >
                    <span>
                      Manutenção da fracção:{' '}
                      <strong style={{ color: '#142B4A' }}>
                        {pluralize(openTicketsCount, 'ocorrência aberta', 'ocorrências abertas')}
                      </strong>{' '}
                      ({pluralize(myTickets.length, 'registo', 'registos')})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCommunityTab('tickets');
                        onNavigate('resident_community');
                      }}
                      style={{
                        border: 0,
                        background: 'none',
                        color: '#167C80',
                        fontWeight: 800,
                        fontSize: '12px',
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      Acompanhar →
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  className="ka-btn ka-btn-outline"
                  style={{ width: '100%', marginTop: '2px' }}
                  onClick={() => onOpenModal('ticket')}
                >
                  <Wrench size={14} /> Reportar Ocorrência na Minha Fracção
                </button>
              </div>
            </section>
          </div>
        </>
      )}

      {/* TAB 2: MINHAS QUOTAS (KONDO PAY) */}
      {activeTab === 'resident_pay' && (
        <>
          <div className="ka-page-head">
            <div>
              <h1>Minhas Quotas — KONDO Pay</h1>
              <p>
                Extrato exclusivo de <strong>{activeResident.unit}</strong> ({activeResident.name}) • Entidade Multicaixa{' '}
                <strong>{activeCondo.multicaixaEntity}</strong>
              </p>
            </div>
            <button type="button" className="ka-btn ka-btn-outline" onClick={openStatementPdf}>
              <Printer size={15} />
              Exportar Extrato (PDF)
            </button>
          </div>

          <div className="ka-kpi-grid ka-kpi-grid-3">
            <KpiCard
              label="Total em Aberto"
              value={formatKz(openBalanceKz)}
              icon={<Clock />}
              tone={overdueCount > 0 ? 'danger' : openBalanceKz > 0 ? 'warn' : 'ok'}
              badge={
                overdueCount > 0
                  ? `${overdueCount} em atraso`
                  : openBalanceKz > 0
                  ? 'Por pagar'
                  : 'Liquidado'
              }
              badgeTone={overdueCount > 0 ? 'err' : openBalanceKz > 0 ? 'warn' : 'ok'}
              meta={
                unpaidInvoices.length > 0
                  ? `${pluralize(unpaidInvoices.length, 'referência ativa', 'referências ativas')}`
                  : 'Sem quotas pendentes'
              }
            />

            <KpiCard
              label="Total Pago (Histórico)"
              value={formatKz(paidBalanceKz)}
              valueColor="#167C80"
              icon={<CheckCircle2 />}
              tone="teal"
              badge="Reconciliado"
              badgeTone="ok"
              meta="Comprovativos digitais guardados"
            />

            <KpiCard
              label="Entidade Multicaixa"
              value={activeCondo.multicaixaEntity}
              icon={<ShieldCheck />}
              tone="navy"
              badge="Angola"
              badgeTone="navy"
              meta={activeCondo.name}
              actionLabel="Copiar Entidade →"
              onAction={copyEntity}
            />
          </div>

          <section className="ka-card">
            <div className="ka-card-head" style={{ flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div className="ka-card-title">Lançamentos da Fracção {activeResident.unit}</div>
                <div className="ka-card-sub">
                  Ao pagar aqui, o estado é reconciliado automaticamente no painel do Síndico e da Administradora
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <div className="ka-tabs" style={{ marginBottom: 0 }}>
                  {[
                    { id: 'all', label: `Todas (${myInvoices.length})` },
                    { id: 'open', label: `Em aberto (${unpaidInvoices.length})` },
                    { id: 'overdue', label: `Em atraso (${overdueCount})` },
                    { id: 'paid', label: `Pagas (${myInvoices.length - unpaidInvoices.length})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`ka-tab${payStatusFilter === tab.id ? ' active' : ''}`}
                      onClick={() => {
                        setPayStatusFilter(tab.id);
                        invoicesPg.setPage(1);
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <span className="ka-badge ka-badge-teal">
                  {pluralize(filteredMyInvoices.length, 'fatura', 'faturas')}
                </span>
              </div>
            </div>
            <div className="ka-table-wrap">
              <table className="ka-table">
                <thead>
                  <tr>
                    <th>Descrição</th>
                    <th>Referência Multicaixa</th>
                    <th>Montante (Kz)</th>
                    <th>Vencimento / Pagamento</th>
                    <th>Estado</th>
                    <th>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {invoicesPg.paginatedItems.map((inv) => {
                    const effStatus = getEffectiveInvoiceStatus(inv, todayAngolaIso);
                    return (
                      <tr key={inv.id}>
                        <td>
                          <div className="ka-cell-main">{inv.description}</div>
                          <div className="ka-cell-sub">{inv.method}</div>
                        </td>
                        <td>
                          <div className="ka-tabular" style={{ fontWeight: 700, color: '#142B4A' }}>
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
                            <Copy size={11} /> Copiar referência
                          </button>
                        </td>
                        <td className="ka-tabular" style={{ fontWeight: 800, color: '#142B4A' }}>
                          {formatKz(inv.amountKz)}
                        </td>
                        <td>
                          <div className="ka-tabular" style={{ fontWeight: 600, color: '#142B4A' }}>
                            {formatDatePt(inv.dueDate)}
                          </div>
                          {effStatus === 'Pago' && inv.paidAt && (
                            <div className="ka-cell-sub ka-tabular" style={{ color: '#0E8A5F', fontWeight: 700 }}>
                              Pago em {formatDatePt(inv.paidAt)}
                            </div>
                          )}
                        </td>
                        <td>
                          <span
                            className={`ka-badge ${
                              effStatus === 'Pago'
                                ? 'ka-badge-ok'
                                : effStatus === 'Em validação' || effStatus === 'Pendente GPO'
                                ? 'ka-badge-teal'
                                : effStatus === 'Em atraso'
                                ? 'ka-badge-err'
                                : 'ka-badge-warn'
                            }`}
                          >
                            {effStatus}
                          </span>
                        </td>
                        <td>
                          {effStatus === 'Em validação' || effStatus === 'Pendente GPO' ? (
                            <span style={{ fontSize: '12px', color: '#167C80', fontWeight: 700 }}>
                              Aguardando validação
                            </span>
                          ) : effStatus !== 'Pago' ? (
                            <button
                              type="button"
                              className="ka-btn ka-btn-sm ka-btn-mint"
                              onClick={() => openPayModal(inv)}
                            >
                              <CreditCard size={12} /> Pagar Multicaixa Express
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="ka-btn ka-btn-sm ka-btn-outline"
                              onClick={() => openReceiptPdf(inv)}
                            >
                              <Receipt size={12} /> Recibo PDF
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredMyInvoices.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '28px', color: '#637792' }}>
                        Nenhuma fatura encontrada para o filtro selecionado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              page={invoicesPg.page}
              totalPages={invoicesPg.totalPages}
              totalItems={invoicesPg.totalItems}
              startIndex={invoicesPg.startIndex}
              endIndex={invoicesPg.endIndex}
              pageSize={invoicesPg.pageSize}
              pageSizeOptions={invoicesPg.pageSizeOptions}
              itemLabel="faturas"
              onPageChange={invoicesPg.setPage}
              onPageSizeChange={invoicesPg.setPageSize}
            />
          </section>
        </>
      )}

      {/* TAB 3: MEUS PASSES QR (KONDO ACCESS) */}
      {activeTab === 'resident_access' && (
        <>
          <div className="ka-page-head">
            <div>
              <h1>Meus Passes QR &amp; Visitantes — KONDO Access</h1>
              <p>
                Autorize visitas, familiares e entregas diretamente para <strong>{activeResident.unit}</strong> sem ligar para a guarita.
              </p>
            </div>
            <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('access')}>
              <Plus size={16} />
              Gerar Passe QR para Visita
            </button>
          </div>

          <div className="ka-grid-2">
            <section className="ka-card">
              <div className="ka-card-head">
                <div>
                  <div className="ka-card-title">Autorizações da Minha Fracção</div>
                  <div className="ka-card-sub">Apresente ou partilhe o QR Code para entrada rápida na portaria</div>
                </div>
                <span className="ka-badge ka-badge-mint">{pluralize(myPasses.length, 'passe', 'passes')}</span>
              </div>
              <div className="ka-table-wrap">
                <table className="ka-table">
                  <thead>
                    <tr>
                      <th>Visitante / Prestador</th>
                      <th>Código QR</th>
                      <th>Hora</th>
                      <th>Estado na Guarita</th>
                    </tr>
                  </thead>
                  <tbody>
                    {passesPg.paginatedItems.map((item) => (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedPassId(item.id)}
                        style={{
                          cursor: 'pointer',
                          background: activePass && activePass.id === item.id ? '#EDF9F6' : undefined,
                        }}
                      >
                        <td>
                          <div className="ka-cell-main">{item.visitorName}</div>
                          <div className="ka-cell-sub">
                            {item.type} • BI: {item.documentBi}
                          </div>
                        </td>
                        <td className="ka-tabular" style={{ fontWeight: 800, color: '#167C80', fontSize: '12px' }}>
                          {item.qrCode}
                        </td>
                        <td className="ka-tabular">
                          {item.createdAt ? formatAngolaTime(item.createdAt) : item.time}
                        </td>
                        <td>
                          <span
                            className={`ka-badge ${
                              item.status === 'No condomínio'
                                ? 'ka-badge-mint'
                                : item.status === 'Autorizado'
                                ? 'ka-badge-teal'
                                : 'ka-badge-navy'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {myPasses.length === 0 && (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', padding: '28px', color: '#637792' }}>
                          Ainda não gerou nenhum Passe QR para esta unidade. Clique em “Gerar Passe QR para Visita”.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={passesPg.page}
                totalPages={passesPg.totalPages}
                totalItems={passesPg.totalItems}
                startIndex={passesPg.startIndex}
                endIndex={passesPg.endIndex}
                pageSize={passesPg.pageSize}
                pageSizeOptions={passesPg.pageSizeOptions}
                itemLabel="passes"
                onPageChange={passesPg.setPage}
                onPageSizeChange={passesPg.setPageSize}
              />
            </section>

            <section className="ka-card">
              <div className="ka-card-head">
                <div>
                  <div className="ka-card-title">Convite Digital — Passe QR</div>
                  <div className="ka-card-sub">Partilhe este cartão com o seu convidado antes da chegada</div>
                </div>
                <QrCode size={18} color="#167C80" />
              </div>
              <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {activePass ? (
                  <>
                    <div className="ka-qr-card">
                      <div className={`ka-qr-box${activePass.status !== 'Saída registada' ? ' scanning' : ''}`}>
                        <KondoQrCode
                          value={activePass.qrCode}
                          size={86}
                          quietZone={3}
                          label={`Passe QR ${activePass.qrCode} para ${activePass.visitorName}`}
                        />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <span className="ka-badge ka-badge-mint" style={{ marginBottom: '6px' }}>
                          {activePass.qrCode}
                        </span>
                        <div style={{ fontSize: '16px', fontWeight: 800 }}>{activePass.visitorName}</div>
                        <div style={{ fontSize: '12px', color: '#CBE7E8', marginTop: '3px' }}>
                          {activePass.unit} • {activePass.type}
                        </div>
                      </div>
                    </div>

                    <div className="ka-qr-timeline">
                      <div className="ka-qr-timeline-cell">
                        <span>Criado (WAT)</span>
                        <strong className="ka-tabular">
                          {activePass.createdAt ? formatAngolaDateTime(activePass.createdAt) : activePass.time || '—'}
                        </strong>
                      </div>
                      <div className="ka-qr-timeline-cell">
                        <span>Entrada</span>
                        <strong className="ka-tabular" style={{ color: activePass.enteredAt ? '#0E8A5F' : '#7789A3' }}>
                          {activePass.enteredAt ? formatAngolaTime(activePass.enteredAt) : '—'}
                        </strong>
                      </div>
                      <div className="ka-qr-timeline-cell">
                        <span>Saída</span>
                        <strong className="ka-tabular" style={{ color: activePass.exitedAt ? '#142B4A' : '#7789A3' }}>
                          {activePass.exitedAt ? formatAngolaTime(activePass.exitedAt) : '—'}
                        </strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="ka-btn ka-btn-teal"
                        style={{ flex: 1 }}
                        onClick={() => shareQrPass(activePass)}
                      >
                        <Share2 size={15} /> Partilhar via WhatsApp
                      </button>
                      <button
                        type="button"
                        className="ka-btn ka-btn-outline"
                        onClick={() => {
                          if (downloadQrPassPng(activePass, activeCondo?.name)) {
                            notify(`Cartão QR ${activePass.qrCode} guardado em PNG.`, 'info');
                          }
                        }}
                      >
                        <Download size={15} /> Baixar QR
                      </button>
                    </div>
                  </>
                ) : (
                  <p style={{ color: '#637792', fontSize: '13px' }}>
                    Gere o seu primeiro Passe QR para o mostrar aqui.
                  </p>
                )}
              </div>
            </section>
          </div>
        </>
      )}

      {/* TAB 4: RESERVAS, AVISOS, OCORRÊNCIAS & SERVIÇOS */}
      {activeTab === 'resident_community' && (
        <>
          <div className="ka-page-head">
            <div>
              <h1>Reservas, Avisos &amp; Serviços</h1>
              <p>
                Espaço do condómino em <strong>{activeCondo.name}</strong> • Pedidos enviados diretamente ao{' '}
                <strong>KONDO Síndico</strong>.
              </p>
            </div>
            <div className="ka-actions-row">
              <button type="button" className="ka-btn ka-btn-outline" onClick={() => onOpenModal('ticket')}>
                <Wrench size={15} /> Abrir Ocorrência
              </button>
              {reservationsEnabled && (
                <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('reservation')}>
                  <Plus size={15} /> Pedir Reserva
                </button>
              )}
            </div>
          </div>

          <div className="ka-tabs" role="tablist" style={{ alignSelf: 'flex-start' }}>
            {reservationsEnabled && (
              <button
                type="button"
                className={`ka-tab${effectiveCommunityTab === 'reservations' ? ' active' : ''}`}
                onClick={() => setCommunityTab('reservations')}
              >
                Minhas Reservas ({myReservations.length})
              </button>
            )}
            <button
              type="button"
              className={`ka-tab${effectiveCommunityTab === 'announcements' ? ' active' : ''}`}
              onClick={() => setCommunityTab('announcements')}
            >
              Comunicados ({announcements.length})
            </button>
            <button
              type="button"
              className={`ka-tab${effectiveCommunityTab === 'tickets' ? ' active' : ''}`}
              onClick={() => setCommunityTab('tickets')}
            >
              Minhas Ocorrências ({myTickets.length})
            </button>
            {activeCondo?.modules?.services !== false && (
              <button
                type="button"
                className={`ka-tab${effectiveCommunityTab === 'services' ? ' active' : ''}`}
                onClick={() => setCommunityTab('services')}
              >
                KONDO Services ({providers.length})
              </button>
            )}
          </div>

          {effectiveCommunityTab === 'reservations' && reservationsEnabled && (
            <section className="ka-card">
              <div className="ka-card-head">
                <div>
                  <div className="ka-card-title">Minhas Reservas de Áreas Comuns</div>
                  <div className="ka-card-sub">Novos pedidos ficam “Pendentes” até aprovação do Síndico</div>
                </div>
              </div>
              <div className="ka-table-wrap">
                <table className="ka-table">
                  <thead>
                    <tr>
                      <th>Área Comum</th>
                      <th>Data &amp; Horário</th>
                      <th>Taxa (Kz)</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reservationsPg.paginatedItems.map((r) => (
                      <tr key={r.id}>
                        <td className="ka-cell-main">{r.area}</td>
                        <td className="ka-tabular">
                          {r.date} • {r.slot}
                        </td>
                        <td className="ka-tabular" style={{ fontWeight: 700, color: '#142B4A' }}>
                          {r.feeKz > 0 ? formatKz(r.feeKz) : 'Isento'}
                        </td>
                        <td>
                          <span
                            className={`ka-badge ${
                              r.status === 'Confirmada'
                                ? 'ka-badge-ok'
                                : r.status === 'Recusada'
                                ? 'ka-badge-err'
                                : 'ka-badge-warn'
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {myReservations.length === 0 && (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', padding: '28px', color: '#637792' }}>
                          Ainda não tem reservas registadas para {activeResident.unit}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={reservationsPg.page}
                totalPages={reservationsPg.totalPages}
                totalItems={reservationsPg.totalItems}
                startIndex={reservationsPg.startIndex}
                endIndex={reservationsPg.endIndex}
                pageSize={reservationsPg.pageSize}
                pageSizeOptions={reservationsPg.pageSizeOptions}
                itemLabel="reservas"
                onPageChange={reservationsPg.setPage}
                onPageSizeChange={reservationsPg.setPageSize}
              />
            </section>
          )}

          {effectiveCommunityTab === 'announcements' && (
            <div className="ka-grid-2">
              {announcements.map((a) => (
                <article key={a.id} className="ka-card">
                  <div className="ka-card-head">
                    <div>
                      <span className="ka-badge ka-badge-teal">{a.channel}</span>
                      <h2 className="ka-card-title" style={{ marginTop: '8px' }}>
                        {a.title}
                      </h2>
                      <div className="ka-card-sub">Publicado em {a.date} • {a.audience}</div>
                    </div>
                  </div>
                  <div className="ka-card-body">
                    <p style={{ fontSize: '13.5px', lineHeight: 1.6, color: '#323B49' }}>{a.body}</p>
                  </div>
                </article>
              ))}
            </div>
          )}

          {effectiveCommunityTab === 'tickets' && (
            <section className="ka-card">
              <div className="ka-card-head">
                <div>
                  <div className="ka-card-title">Ocorrências Reportadas por {activeResident.unit}</div>
                  <div className="ka-card-sub">Acompanhe o estado resolvido pela equipa técnica do condomínio</div>
                </div>
                <button type="button" className="ka-btn ka-btn-sm ka-btn-teal" onClick={() => onOpenModal('ticket')}>
                  <Plus size={13} /> Nova Ocorrência
                </button>
              </div>
              <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {myTickets.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      border: '1px solid #DCE5EE',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div className="ka-cell-main">{t.title}</div>
                      <div className="ka-cell-sub">
                        {t.category} • {t.location} • Aberta em {t.createdAt}
                      </div>
                    </div>
                    <span
                      className={`ka-badge ${
                        t.status === 'Concluída'
                          ? 'ka-badge-ok'
                          : t.status === 'Em andamento'
                          ? 'ka-badge-warn'
                          : 'ka-badge-teal'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                ))}
                {myTickets.length === 0 && (
                  <p style={{ fontSize: '13px', color: '#637792' }}>
                    Nenhuma ocorrência aberta para a sua fracção. Se precisar de manutenção ou suporte, clique em “Nova Ocorrência”.
                  </p>
                )}
              </div>
            </section>
          )}

          {effectiveCommunityTab === 'services' && (
            <div className="ka-grid-3">
              {providers.map((p) => (
                <article key={p.id} className="ka-card">
                  <div className="ka-card-head">
                    <div>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <span className="ka-badge ka-badge-teal">{p.category}</span>
                        {p.verified && (
                          <span className="ka-badge ka-badge-ok">Verificado</span>
                        )}
                      </div>
                      <h2 className="ka-card-title" style={{ marginTop: '8px' }}>{p.name}</h2>
                    </div>
                  </div>
                  <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontSize: '12.5px', color: '#424F60' }}>{p.city} • SLA {p.responseSla}</div>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#142B4A' }}>{p.priceHint}</div>
                    <button
                      type="button"
                      className="ka-btn ka-btn-sm ka-btn-outline"
                      style={{ marginTop: '6px' }}
                      onClick={() => notify(`Contacto de ${p.name}: ${p.phone} (KONDO Services)`, 'info')}
                    >
                      <Phone size={13} /> {p.phone}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* Modal KONDO Pay — Confirmação Multicaixa Express */}
      {payingInvoice && (
        <div
          className="ka-modal-backdrop"
          onClick={() => !payBusy && setPayingInvoice(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Pagamento KONDO Pay Multicaixa Express"
        >
          <div className="ka-modal" style={{ maxWidth: '490px' }} onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                <span
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: '#E8F4F4',
                    color: '#167C80',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CreditCard size={18} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <h3>KONDO Pay — Multicaixa Express</h3>
                  <div style={{ fontSize: '12px', color: '#637792', marginTop: '2px' }}>
                    {activeCondo.name} • {payingInvoice.unit}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="ka-modal-close"
                disabled={payBusy}
                onClick={() => setPayingInvoice(null)}
                aria-label="Fechar janela de pagamento"
              >
                <X size={16} />
              </button>
            </div>

            <div className="ka-modal-body">
              {submittedValidation ? (
                <>
                  <div
                    style={{
                      padding: '18px',
                      borderRadius: '14px',
                      background: '#EDF9F6',
                      border: '1px solid #B8E5DD',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <CheckCircle2 size={32} color="#167C80" />
                    <div style={{ fontSize: '16px', fontWeight: 800, color: '#142B4A' }}>
                      {submittedValidation.mode === 'emis_gpo'
                        ? 'Pedido EMIS Multicaixa Express Iniciado'
                        : 'Pagamento Enviado para Validação'}
                    </div>
                    <div className="ka-tabular" style={{ fontSize: '20px', fontWeight: 800, color: '#167C80' }}>
                      {formatKz(submittedValidation.invoice.amountKz)}
                    </div>
                    <div style={{ fontSize: '12px', color: '#424F60', lineHeight: 1.45 }}>
                      {submittedValidation.mode === 'emis_gpo'
                        ? 'Conclua o pagamento no ecrã seguro da EMIS. Assim que o banco confirmar, a quota muda automaticamente para Pago.'
                        : 'O seu comprovativo foi registado como "Em validação". Assim que o Síndico ou a Administração confirmar a entrada bancária, o Recibo PDF ficará disponível.'}
                    </div>
                    {submittedValidation.transaction?.externalReference && (
                      <div className="ka-tabular" style={{ fontSize: '11.5px', fontWeight: 700, color: '#142B4A' }}>
                        Protocolo: {submittedValidation.transaction.externalReference}
                      </div>
                    )}
                  </div>
                  <div className="ka-pay-foot">
                    {submittedValidation.frameUrl && (
                      <a
                        href={submittedValidation.frameUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ka-btn ka-btn-teal"
                        style={{ flex: 1, textDecoration: 'none' }}
                      >
                        Abrir Ecrã EMIS GPO
                      </a>
                    )}
                    <button
                      type="button"
                      className="ka-btn ka-btn-outline"
                      onClick={() => setPayingInvoice(null)}
                    >
                      Fechar
                    </button>
                  </div>
                </>
              ) : paidReceipt ? (
                <>
                  <div
                    style={{
                      padding: '18px',
                      borderRadius: '14px',
                      background: '#EDF9F6',
                      border: '1px solid #B8E5DD',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <CheckCircle2 size={32} color="#0E8A5F" />
                    <div style={{ fontSize: '16px', fontWeight: 800, color: '#142B4A' }}>
                      Pagamento Confirmado!
                    </div>
                    <div className="ka-tabular" style={{ fontSize: '20px', fontWeight: 800, color: '#167C80' }}>
                      {formatKz(paidReceipt.amountKz)}
                    </div>
                    <div style={{ fontSize: '12px', color: '#424F60' }}>
                      {paidReceipt.description} • Ref. {paidReceipt.reference}
                    </div>
                  </div>
                  <div className="ka-pay-foot">
                    <button
                      type="button"
                      className="ka-btn ka-btn-outline"
                      onClick={() => setPayingInvoice(null)}
                    >
                      Concluir
                    </button>
                    <button
                      type="button"
                      className="ka-btn ka-btn-teal"
                      onClick={() => openReceiptPdf(paidReceipt)}
                    >
                      <Receipt size={15} /> Emitir Recibo PDF
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Resumo da Quota */}
                  <div className="ka-pay-hero">
                    <div>
                      <div className="ka-pay-hero-label">{payingInvoice.description}</div>
                      <div className="ka-pay-hero-amount ka-tabular">{formatKz(payingInvoice.amountKz)}</div>
                      <div className="ka-pay-hero-meta">
                        Vencimento: <strong className="ka-tabular">{formatDatePt(payingInvoice.dueDate)}</strong>
                      </div>
                    </div>
                    <ShieldCheck size={30} color="#42B8A5" style={{ flexShrink: 0 }} />
                  </div>

                  {/* Referência Multicaixa + Cópia inline */}
                  <div className="ka-pay-ref-card">
                    <div className="ka-pay-ref-items">
                      <div className="ka-pay-ref-item">
                        <span>Entidade</span>
                        <strong className="ka-tabular">{payingInvoice.entity}</strong>
                      </div>
                      <div className="ka-pay-ref-item">
                        <span>Referência Multicaixa</span>
                        <strong className="ka-tabular is-teal">{payingInvoice.reference}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="ka-btn ka-btn-sm ka-btn-outline"
                      onClick={() => copyReference(payingInvoice)}
                    >
                      <Copy size={13} /> Copiar
                    </button>
                  </div>

                  {/* Canal & Telemóvel organizados em grelha limpa */}
                  <div className={payMethod === 'Multicaixa Express' ? 'ka-pay-grid' : undefined}>
                    <div className="ka-field">
                      <label>Canal de Pagamento</label>
                      <select
                        className="ka-select"
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value)}
                      >
                        <option value="Multicaixa Express">Multicaixa Express (Telemóvel)</option>
                        <option value="Referência ATM">Multicaixa ATM / Internet Banking</option>
                        <option value="Transferência Bancária">Transferência Bancária (IBAN)</option>
                      </select>
                    </div>

                    {payMethod === 'Multicaixa Express' && (
                      <div className="ka-field">
                        <label>Telemóvel MCX (Angola)</label>
                        <input
                          className="ka-input ka-tabular"
                          value={payPhone}
                          onChange={(e) => setPayPhone(e.target.value)}
                          placeholder="+244 923 000 000"
                        />
                      </div>
                    )}
                  </div>

                  <div className="ka-field">
                    <label>Nº Comprovativo / Nota Bancária (opcional)</label>
                    <input
                      className="ka-input"
                      value={payProofNote}
                      onChange={(e) => setPayProofNote(e.target.value)}
                      placeholder="Ex.: Transação MCX #884120 ou referência do talão"
                    />
                  </div>

                  <div className="ka-pay-foot">
                    <button
                      type="button"
                      className="ka-btn ka-btn-outline"
                      disabled={payBusy}
                      onClick={() => setPayingInvoice(null)}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      className="ka-btn ka-btn-teal"
                      style={{ flex: 1 }}
                      disabled={payBusy}
                      onClick={handleConfirmPayment}
                    >
                      <CheckCircle2 size={15} />
                      {payBusy
                        ? 'A processar…'
                        : integrationsStatus?.emisGpo
                        ? `Pagar via EMIS GPO • ${formatKz(payingInvoice.amountKz)}`
                        : `Submeter para Validação • ${formatKz(payingInvoice.amountKz)}`}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal QR do PIN da Encomenda (atalho direto do Início) */}
      {qrParcel && (
        <div
          className="ka-modal-backdrop"
          onClick={() => setQrParcel(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`QR Code de levantamento ${qrParcel.pickupCode}`}
        >
          <div className="ka-modal" style={{ maxWidth: '380px' }} onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <div>
                <h3>Encomenda na Portaria — PIN {qrParcel.pickupCode}</h3>
                <div style={{ fontSize: '12px', color: '#637792', marginTop: '2px' }}>
                  {qrParcel.description} • {qrParcel.carrier}
                </div>
              </div>
              <button type="button" className="ka-modal-close" onClick={() => setQrParcel(null)} aria-label="Fechar">
                <X size={16} />
              </button>
            </div>
            <div
              className="ka-modal-body"
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}
            >
              <div
                style={{
                  background: '#FFFFFF',
                  padding: '14px',
                  borderRadius: '14px',
                  border: '1px solid #DCE5EE',
                  boxShadow: '0 8px 24px rgba(20, 43, 74, 0.08)',
                }}
              >
                <KondoQrCode value={qrParcel.pickupCode} size={210} quietZone={4} />
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11.5px', color: '#637792', fontWeight: 700, textTransform: 'uppercase' }}>
                  Código PIN de Levantamento
                </div>
                <div className="ka-tabular" style={{ fontSize: '26px', fontWeight: 800, color: '#142B4A', letterSpacing: '0.12em' }}>
                  {qrParcel.pickupCode}
                </div>
              </div>
              <button
                type="button"
                className="ka-btn ka-btn-teal"
                style={{ width: '100%' }}
                onClick={() => copyParcelPin(qrParcel)}
              >
                <Copy size={15} /> Copiar Código PIN
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
