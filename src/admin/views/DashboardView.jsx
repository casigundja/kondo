import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CreditCard,
  KeyRound,
  Megaphone,
  Plus,
  Shield,
  Users,
} from 'lucide-react';
import { KpiCard } from '../components/KpiCard';
import { formatKz } from '../data/mockTenants';
import { useKondoStore } from '../store/useKondoStore';

const MONTH_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function buildRealMonthlySeries(invoices) {
  const byMonth = new Map();
  for (const inv of invoices) {
    if (inv.status === 'Cancelado') continue;
    const key = String(inv.dueDate || '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(key)) continue;
    const cur = byMonth.get(key) || { key, billed: 0, collected: 0 };
    const amt = Number(inv.amountKz || 0);
    cur.billed += amt;
    if (inv.status === 'Pago') cur.collected += amt;
    byMonth.set(key, cur);
  }
  const sorted = Array.from(byMonth.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-6);

  return sorted.map((item) => {
    const [yr, mo] = item.key.split('-');
    const label = `${MONTH_PT[Math.max(0, Number(mo) - 1)] || mo}/${yr.slice(2)}`;
    return { ...item, month: label };
  });
}

export function DashboardView({ onNavigate, onOpenModal }) {
  const {
    activeOrg,
    activeOrgCondominiums,
    activeCondo,
    roleConfig,
    residents,
    invoices,
    accessLogs,
    tickets,
    reservations,
    switchCondominium,
  } = useKondoStore();

  const activeInvoices = invoices.filter((i) => i.status !== 'Cancelado');
  const paidTotal = activeInvoices
    .filter((i) => i.status === 'Pago')
    .reduce((sum, i) => sum + i.amountKz, 0);
  const overdueTotal = activeInvoices
    .filter((i) => i.status === 'Em atraso')
    .reduce((sum, i) => sum + i.amountKz, 0);
  const totalBilled = activeInvoices.reduce((sum, i) => sum + i.amountKz, 0) || 1;
  const collectionRate = Math.round((paidTotal / totalBilled) * 100);
  const payEnabled = activeCondo?.modules?.pay !== false;
  const accessEnabled = activeCondo?.modules?.access !== false;
  const occupancyRate = activeCondo
    ? Math.round((activeCondo.occupiedUnits / Math.max(1, activeCondo.totalUnits)) * 100)
    : 0;
  const insideCount = accessLogs.filter((a) => a.status === 'No condomínio').length;
  const openTickets = tickets.filter((t) => t.status !== 'Concluída');

  const monthlySeries = useMemo(() => buildRealMonthlySeries(invoices), [invoices]);
  const [focusedMonthKey, setFocusedMonthKey] = useState(null);
  const [showBilled, setShowBilled] = useState(true);
  const [showCollected, setShowCollected] = useState(true);

  const activeMonth =
    monthlySeries.find((m) => m.key === focusedMonthKey) ||
    monthlySeries[monthlySeries.length - 1] ||
    null;

  const maxChartVal = useMemo(() => {
    const vals = monthlySeries.map((m) =>
      Math.max(showBilled ? m.billed : 0, showCollected ? m.collected : 0)
    );
    return Math.max(1, ...vals);
  }, [monthlySeries, showBilled, showCollected]);

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>
            {roleConfig.canSwitchCondo ? 'Painel Geral' : 'Painel do Síndico'} — {activeCondo.name}
          </h1>
          <p>
            {roleConfig.canSwitchCondo ? (
              <>
                Administradora <strong>{activeOrg.name}</strong> (NIF {activeOrg.nif}) • Entidade Multicaixa{' '}
                <strong>{activeCondo.multicaixaEntity}</strong>
              </>
            ) : (
              <>
                {activeCondo.location} • Síndico <strong>{activeCondo.syndicName}</strong> • Entidade Multicaixa{' '}
                <strong>{activeCondo.multicaixaEntity}</strong>
              </>
            )}
          </p>
        </div>
        <div className="ka-actions-row">
          {accessEnabled && (
            <button type="button" className="ka-btn ka-btn-outline" onClick={() => onOpenModal('access')}>
              <KeyRound size={15} />
              Gerar Passe QR
            </button>
          )}
          {roleConfig.canEmitBatchBilling && payEnabled ? (
            <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('invoice')}>
              <Plus size={15} />
              Nova Cobrança Kz
            </button>
          ) : (
            <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('announcement')}>
              <Megaphone size={15} />
              Novo Comunicado
            </button>
          )}
        </div>
      </div>

      {/* 4 Executive KPIs */}
      <div className="ka-kpi-grid">
        <KpiCard
          label="Receita KONDO Pay (Total)"
          value={formatKz(paidTotal)}
          icon={<CreditCard />}
          tone="teal"
          badge={`${collectionRate}% cobrado`}
          badgeTone="ok"
          meta="Multicaixa Express (excl. canceladas)"
        />

        <KpiCard
          label="Ocupação & Fracções"
          value={`${occupancyRate}%`}
          icon={<Building2 />}
          tone="navy"
          meta={`${activeCondo.occupiedUnits} / ${activeCondo.totalUnits} fracções • ${residents.length} registos ativos`}
        />

        <KpiCard
          label="Em Atraso (Inadimplência)"
          value={formatKz(overdueTotal)}
          icon={<AlertTriangle />}
          tone="danger"
          meta={`${activeInvoices.filter((i) => i.status === 'Em atraso').length} quotas vencidas`}
          actionLabel={payEnabled ? 'Cobrar →' : undefined}
          onAction={payEnabled ? () => onNavigate('finance') : undefined}
        />

        <KpiCard
          label="Portaria & Operação Hoje"
          value={`${insideCount} no local`}
          icon={<KeyRound />}
          tone="mint"
          meta={`${openTickets.length} manutenções abertas • ${reservations.length} reservas`}
        />
      </div>

      {/* Main Analytics + Portfolio Isolation Overview */}
      <div className="ka-grid-2">
        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Desempenho Financeiro — KONDO Pay (Dados Reais em Kz)</div>
              <div className="ka-card-sub">Comparativo mensal faturado vs arrecadado diretamente do banco</div>
            </div>
            <span className="ka-badge ka-badge-teal">
              {monthlySeries.length} {monthlySeries.length === 1 ? 'mês' : 'meses'}
            </span>
          </div>
          <div className="ka-card-body">
            {monthlySeries.length > 0 ? (
              <>
                {activeMonth && (
                  <div className="ka-chart-inspector">
                    <span className="ka-chart-insp-month">{activeMonth.month}</span>
                    <span className="ka-chart-insp-stat">
                      Emitido: <strong className="ka-tabular">{formatKz(activeMonth.billed)}</strong>
                    </span>
                    <span className="ka-chart-insp-stat">
                      Arrecadado:{' '}
                      <strong className="ka-tabular" style={{ color: '#167C80' }}>
                        {formatKz(activeMonth.collected)}
                      </strong>
                    </span>
                    <span className="ka-badge ka-badge-ok ka-tabular" style={{ marginLeft: 'auto' }}>
                      {activeMonth.billed > 0
                        ? Math.round((activeMonth.collected / activeMonth.billed) * 100)
                        : 0}
                      % cobrado
                    </span>
                  </div>
                )}

                <div className="ka-chart-stage" role="img" aria-label="Gráfico interativo mensal KONDO Pay">
                  {monthlySeries.map((m, idx) => {
                    const isFocused = activeMonth && activeMonth.key === m.key;
                    const billedPct = Math.max(8, Math.round((m.billed / maxChartVal) * 100));
                    const collectedPct =
                      m.collected > 0 ? Math.max(8, Math.round((m.collected / maxChartVal) * 100)) : 4;
                    const rate = m.billed > 0 ? Math.round((m.collected / m.billed) * 100) : 0;

                    return (
                      <button
                        key={m.key}
                        type="button"
                        className={`ka-chart-col${isFocused ? ' active' : ''}`}
                        style={{ '--bar-delay': `${idx * 65}ms` }}
                        onMouseEnter={() => setFocusedMonthKey(m.key)}
                        onFocus={() => setFocusedMonthKey(m.key)}
                        onClick={() => setFocusedMonthKey(m.key)}
                        aria-label={`${m.month}: Emitido ${formatKz(m.billed)}, Arrecadado ${formatKz(m.collected)} (${rate}%)`}
                      >
                        <div className="ka-chart-tooltip">
                          <span className="ka-tabular">{rate}%</span>
                        </div>
                        <div className="ka-chart-bars">
                          {showBilled && (
                            <span
                              className="ka-chart-bar ka-chart-bar-billed"
                              style={{ height: `${billedPct}%` }}
                            />
                          )}
                          {showCollected && (
                            <span
                              className={`ka-chart-bar ka-chart-bar-collected${m.collected === 0 ? ' empty' : ''}`}
                              style={{ height: `${collectedPct}%` }}
                            />
                          )}
                        </div>
                        <span className="ka-chart-label">{m.month}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <p style={{ fontSize: '13px', color: '#637792', padding: '24px 0' }}>
                Ainda não existem cobranças emitidas para este condomínio. Emita a primeira quota em KONDO Pay.
              </p>
            )}
            <div className="ka-chart-legend">
              <button
                type="button"
                className={`ka-legend-pill${showCollected ? ' on' : ''}`}
                onClick={() => {
                  if (showCollected && !showBilled) return;
                  setShowCollected((v) => !v);
                }}
                aria-pressed={showCollected}
              >
                <i style={{ background: '#167C80' }} />
                <span>Arrecadado (KONDO Pay)</span>
              </button>
              <button
                type="button"
                className={`ka-legend-pill${showBilled ? ' on' : ''}`}
                onClick={() => {
                  if (showBilled && !showCollected) return;
                  setShowBilled((v) => !v);
                }}
                aria-pressed={showBilled}
              >
                <i style={{ background: 'rgba(20,43,74,0.3)' }} />
                <span>Emitido em Quotas</span>
              </button>
              <span className="ka-chart-hint">Passe o cursor ou clique num mês</span>
            </div>
          </div>
        </section>

        {roleConfig.canSwitchCondo ? (
          <section className="ka-card">
            <div className="ka-card-head">
              <div>
                <div className="ka-card-title">Carteira Multi-Condomínio</div>
                <div className="ka-card-sub">Tenant: {activeOrg.name}</div>
              </div>
              <button type="button" className="ka-btn ka-btn-sm ka-btn-outline" onClick={() => onNavigate('condominiums')}>
                Gerir todos
                <ArrowUpRight size={13} />
              </button>
            </div>
            <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {activeOrgCondominiums.map((c) => {
                const occ = Math.round((c.occupiedUnits / Math.max(1, c.totalUnits)) * 100);
                const isCurrent = c.id === activeCondo.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`ka-portfolio-item${isCurrent ? ' active' : ''}`}
                    onClick={() => switchCondominium(c.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '13.5px', fontWeight: 800, color: '#142B4A' }}>{c.name}</span>
                      {isCurrent && <span className="ka-badge ka-badge-mint">Ativo</span>}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#536379' }}>
                      <span>{c.location}</span>
                      <span className="ka-tabular" style={{ fontWeight: 700, color: '#167C80' }}>
                        {formatKz(c.monthlyFeeKz)}/mês
                      </span>
                    </div>
                    <div className="ka-bar-track">
                      <div className="ka-bar-fill" style={{ width: `${occ}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <section className="ka-card">
            <div className="ka-card-head">
              <div>
                <div className="ka-card-title">Ficha do Condomínio</div>
                <div className="ka-card-sub">Dados principais e módulos ativos</div>
              </div>
              <span className="ka-badge ka-badge-teal">{activeCondo.code}</span>
            </div>
            <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ padding: '14px', borderRadius: '12px', background: '#F4F7FA', border: '1px solid #DCE5EE' }}>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#142B4A' }}>{activeCondo.name}</div>
                <div style={{ fontSize: '12px', color: '#536379', marginTop: '3px' }}>{activeCondo.location}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '10px', fontSize: '12.5px', color: '#142B4A' }}>
                  <Shield size={13} color="#167C80" />
                  <span>
                    <strong>Síndico:</strong> {activeCondo.syndicName} ({activeCondo.syndicPhone})
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #DCE5EE' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#637792' }}>Quota Padrão</div>
                  <div className="ka-tabular" style={{ fontSize: '15px', fontWeight: 800, color: '#142B4A', marginTop: '2px' }}>
                    {formatKz(activeCondo.monthlyFeeKz)}
                  </div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #DCE5EE' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#637792' }}>Entidade Multicaixa</div>
                  <div className="ka-tabular" style={{ fontSize: '15px', fontWeight: 800, color: '#167C80', marginTop: '2px' }}>
                    {activeCondo.multicaixaEntity}
                  </div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#637792', marginBottom: '6px' }}>
                  Módulos Ativos no Condomínio
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {Object.entries(activeCondo.modules)
                    .filter(([, enabled]) => enabled)
                    .map(([key]) => (
                      <span key={key} className="ka-badge ka-badge-mint">
                        {key === 'pay'
                          ? 'KONDO Pay'
                          : key === 'access'
                          ? 'KONDO Access'
                          : key === 'services'
                          ? 'KONDO Services'
                          : key === 'reservations'
                          ? 'Reservas'
                          : key === 'assemblies'
                          ? 'Assembleias'
                          : 'KONDO AI'}
                      </span>
                    ))}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Bottom Operational Feed */}
      <div className="ka-grid-2">
        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Acessos Recentes — KONDO Access</div>
              <div className="ka-card-sub">Registos sincronizados da portaria biométrica e Passes QR</div>
            </div>
            {accessEnabled && (
              <button type="button" className="ka-btn ka-btn-sm ka-btn-outline" onClick={() => onNavigate('access')}>
                Abrir Portaria
              </button>
            )}
          </div>
          <div className="ka-table-wrap">
            <table className="ka-table">
              <thead>
                <tr>
                  <th>Visitante / Prestador</th>
                  <th>Destino</th>
                  <th>Hora</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {accessLogs.slice(0, 4).map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div className="ka-cell-main">{log.visitorName}</div>
                      <div className="ka-cell-sub">{log.type} • {log.qrCode}</div>
                    </td>
                    <td>{log.unit}</td>
                    <td className="ka-tabular">{log.time}</td>
                    <td>
                      <span
                        className={`ka-badge ${
                          log.status === 'No condomínio'
                            ? 'ka-badge-mint'
                            : log.status === 'Autorizado'
                            ? 'ka-badge-teal'
                            : 'ka-badge-navy'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Manutenções &amp; Pendências — KONDO Síndico</div>
              <div className="ka-card-sub">Acompanhamento técnico de {activeCondo.name}</div>
            </div>
            <button type="button" className="ka-btn ka-btn-sm ka-btn-outline" onClick={() => onNavigate('operations')}>
              Ver Todas
            </button>
          </div>
          <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {tickets.slice(0, 4).map((t) => (
              <div
                key={t.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid #DCE5EE',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div>
                  <div className="ka-cell-main" style={{ fontSize: '13px' }}>{t.title}</div>
                  <div className="ka-cell-sub">
                    {t.location} • {t.assignee}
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
            <button
              type="button"
              className="ka-btn ka-btn-outline"
              style={{ marginTop: '4px', width: '100%' }}
              onClick={() => onOpenModal('announcement')}
            >
              <Users size={15} />
              Enviar Comunicado aos Moradores
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
