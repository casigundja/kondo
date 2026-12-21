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
  Phone,
  Plus,
  QrCode,
  Receipt,
  Share2,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { KpiCard } from '../components/KpiCard';
import { KondoQrCode, downloadQrPassPng } from '../components/KondoQrCode';
import { Pagination } from '../components/Pagination';
import { formatKz } from '../data/mockTenants';
import { usePagination } from '../hooks/usePagination';
import { useKondoStore } from '../store/useKondoStore';
import { formatAngolaDateTime, formatAngolaTime } from '../utils/angolaTime';

export function ResidentPortalView({ activeTab, onNavigate, onOpenModal }) {
  const {
    activeCondo,
    activeResident,
    invoices,
    accessLogs,
    reservations,
    tickets,
    announcements,
    providers,
    markInvoiceStatus,
    notify,
  } = useKondoStore();

  const [selectedPassId, setSelectedPassId] = useState(null);
  const [communityTab, setCommunityTab] = useState('reservations');

  const myInvoices = useMemo(() => {
    if (!activeResident) return [];
    return invoices.filter(
      (inv) => inv.unit === activeResident.unit || inv.residentName === activeResident.name
    );
  }, [invoices, activeResident]);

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

  const invoicesPg = usePagination(myInvoices, { defaultPageSize: 8, pageSizeOptions: [5, 8, 12, 25] });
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
  const openBalanceKz = unpaidInvoices.reduce((sum, i) => sum + i.amountKz, 0);
  const paidBalanceKz = myInvoices
    .filter((i) => i.status === 'Pago')
    .reduce((sum, i) => sum + i.amountKz, 0);
  const activePassesCount = myPasses.filter((p) => p.status !== 'Saída registada').length;
  const activePass = myPasses.find((p) => p.id === selectedPassId) || myPasses[0] || null;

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
    const safe = (v) => String(v || '').replace(/[<>&"]/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[ch]));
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
              <button
                type="button"
                className="ka-btn ka-btn-mint"
                onClick={() => onNavigate('resident_pay')}
              >
                <CreditCard size={15} />
                Pagar Quota Multicaixa
              </button>
              <button
                type="button"
                className="ka-btn"
                style={{ background: 'rgba(255,255,255,0.14)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.24)' }}
                onClick={() => onOpenModal('access')}
              >
                <KeyRound size={15} />
                Convidar Visitante (QR)
              </button>
              <button
                type="button"
                className="ka-btn"
                style={{ background: 'rgba(255,255,255,0.08)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.2)' }}
                onClick={() => onOpenModal('reservation')}
              >
                <Calendar size={15} />
                Reservar Espaço
              </button>
            </div>
          </section>

          {/* 3 Personal Unit KPIs */}
          <div className="ka-kpi-grid ka-kpi-grid-3">
            <KpiCard
              label="Minhas Quotas em Aberto"
              value={formatKz(openBalanceKz)}
              icon={<CreditCard />}
              tone={openBalanceKz > 0 ? 'warn' : 'ok'}
              meta={
                unpaidInvoices.length > 0
                  ? `${unpaidInvoices.length} referência(s) por pagar`
                  : 'Todas as quotas em dia'
              }
              actionLabel="Abrir KONDO Pay →"
              onAction={() => onNavigate('resident_pay')}
            />

            <KpiCard
              label="Meus Passes QR (Visitas)"
              value={`${activePassesCount} ativos`}
              icon={<QrCode />}
              tone="teal"
              meta={`${myPasses.length} registo(s) na minha fracção`}
              actionLabel="Gerir Passes →"
              onAction={() => onNavigate('resident_access')}
            />

            <KpiCard
              label="Reservas & Comunicados"
              value={`${myReservations.length} reserva(s)`}
              icon={<Calendar />}
              tone="mint"
              meta={`${announcements.length} avisos oficiais ativos`}
              actionLabel="Ver Comunidade →"
              onAction={() => onNavigate('resident_community')}
            />
          </div>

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
                {myInvoices.slice(0, 3).map((inv) => (
                  <div
                    key={inv.id}
                    style={{
                      padding: '13px 15px',
                      borderRadius: '12px',
                      border: '1px solid #DCE5EE',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div className="ka-cell-main">{inv.description}</div>
                      <div className="ka-cell-sub ka-tabular">
                        Ref. Multicaixa: {inv.reference} • Vence em {inv.dueDate}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <strong className="ka-tabular" style={{ color: '#142B4A', fontSize: '14px' }}>
                        {formatKz(inv.amountKz)}
                      </strong>
                      {inv.status !== 'Pago' ? (
                        <button
                          type="button"
                          className="ka-btn ka-btn-sm ka-btn-mint"
                          onClick={() => markInvoiceStatus(inv.id, 'Pago')}
                        >
                          Pagar Agora
                        </button>
                      ) : (
                        <span className="ka-badge ka-badge-ok">Pago</span>
                      )}
                    </div>
                  </div>
                ))}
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
                      <span style={{ fontSize: '11.5px', color: '#637792', fontWeight: 600 }}>{a.date}</span>
                    </div>
                    <h3 style={{ fontSize: '13.5px', fontWeight: 800, color: '#142B4A', marginTop: '8px' }}>{a.title}</h3>
                    <p style={{ fontSize: '12.5px', color: '#424F60', lineHeight: 1.5, marginTop: '4px' }}>{a.body}</p>
                  </article>
                ))}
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
          </div>

          <div className="ka-kpi-grid ka-kpi-grid-3">
            <KpiCard
              label="Total em Aberto"
              value={formatKz(openBalanceKz)}
              icon={<Clock />}
              tone={openBalanceKz > 0 ? 'warn' : 'ok'}
              badge={openBalanceKz > 0 ? 'Por pagar' : 'Liquidado'}
              badgeTone={openBalanceKz > 0 ? 'warn' : 'ok'}
              meta="Multicaixa Express"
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
            />
          </div>

          <section className="ka-card">
            <div className="ka-card-head">
              <div>
                <div className="ka-card-title">Lançamentos da Fracção {activeResident.unit}</div>
                <div className="ka-card-sub">
                  Ao pagar aqui, o estado é reconciliado automaticamente no painel do Síndico e da Administradora
                </div>
              </div>
              <span className="ka-badge ka-badge-teal">{myInvoices.length} faturas</span>
            </div>
            <div className="ka-table-wrap">
              <table className="ka-table">
                <thead>
                  <tr>
                    <th>Descrição</th>
                    <th>Referência Multicaixa</th>
                    <th>Montante (Kz)</th>
                    <th>Vencimento</th>
                    <th>Estado</th>
                    <th>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {invoicesPg.paginatedItems.map((inv) => (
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
                      <td className="ka-tabular">{inv.dueDate}</td>
                      <td>
                        <span
                          className={`ka-badge ${
                            inv.status === 'Pago'
                              ? 'ka-badge-ok'
                              : inv.status === 'Em atraso'
                              ? 'ka-badge-err'
                              : 'ka-badge-warn'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td>
                        {inv.status !== 'Pago' ? (
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-mint"
                            onClick={() => markInvoiceStatus(inv.id, 'Pago')}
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
                  ))}
                  {myInvoices.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '28px', color: '#637792' }}>
                        Sem cobranças pendentes ou pagas para a sua unidade.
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
                <span className="ka-badge ka-badge-mint">{myPasses.length} passes</span>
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
              <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('reservation')}>
                <Plus size={15} /> Pedir Reserva
              </button>
            </div>
          </div>

          <div className="ka-tabs" role="tablist" style={{ alignSelf: 'flex-start' }}>
            <button
              type="button"
              className={`ka-tab${communityTab === 'reservations' ? ' active' : ''}`}
              onClick={() => setCommunityTab('reservations')}
            >
              Minhas Reservas ({myReservations.length})
            </button>
            <button
              type="button"
              className={`ka-tab${communityTab === 'announcements' ? ' active' : ''}`}
              onClick={() => setCommunityTab('announcements')}
            >
              Comunicados ({announcements.length})
            </button>
            <button
              type="button"
              className={`ka-tab${communityTab === 'tickets' ? ' active' : ''}`}
              onClick={() => setCommunityTab('tickets')}
            >
              Minhas Ocorrências ({myTickets.length})
            </button>
            {activeCondo?.modules?.services !== false && (
              <button
                type="button"
                className={`ka-tab${communityTab === 'services' ? ' active' : ''}`}
                onClick={() => setCommunityTab('services')}
              >
                KONDO Services ({providers.length})
              </button>
            )}
          </div>

          {communityTab === 'reservations' && (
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

          {communityTab === 'announcements' && (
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

          {communityTab === 'tickets' && (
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

          {communityTab === 'services' && (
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
    </>
  );
}
