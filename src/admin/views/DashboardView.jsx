import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Lock,
  Megaphone,
  Plus,
  Shield,
  Users,
  Wrench,
} from 'lucide-react';
import { MONTHLY_REVENUE_SERIES, formatKz } from '../data/mockTenants';
import { useKondoStore } from '../store/useKondoStore';

export function DashboardView({ onNavigate, onOpenModal }) {
  const {
    activeOrg,
    orgCondominiums,
    activeCondo,
    roleConfig,
    residents,
    invoices,
    accessLogs,
    tickets,
    reservations,
    switchCondominium,
  } = useKondoStore();

  const paidTotal = invoices
    .filter((i) => i.status === 'Pago')
    .reduce((sum, i) => sum + i.amountKz, 0);
  const overdueTotal = invoices
    .filter((i) => i.status === 'Em atraso')
    .reduce((sum, i) => sum + i.amountKz, 0);
  const totalBilled = invoices.reduce((sum, i) => sum + i.amountKz, 0) || 1;
  const collectionRate = Math.round((paidTotal / totalBilled) * 100);
  const occupancyRate = activeCondo
    ? Math.round((activeCondo.occupiedUnits / Math.max(1, activeCondo.totalUnits)) * 100)
    : 0;
  const insideCount = accessLogs.filter((a) => a.status === 'No condomínio').length;
  const openTickets = tickets.filter((t) => t.status !== 'Concluída');

  const maxChartVal = 12;

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>
            {roleConfig.canSwitchCondo ? 'Painel Geral' : 'Painel do Síndico'} — {activeCondo.name}
          </h1>
          <p>
            Administradora <strong>{activeOrg.name}</strong> (NIF {activeOrg.nif}) • Entidade Multicaixa{' '}
            <strong>{activeCondo.multicaixaEntity}</strong>
          </p>
        </div>
        <div className="ka-actions-row">
          <button type="button" className="ka-btn ka-btn-outline" onClick={() => onOpenModal('access')}>
            <KeyRound size={15} />
            Gerar Passe QR
          </button>
          {roleConfig.canEmitBatchBilling ? (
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
        <div className="ka-kpi">
          <div className="ka-kpi-top">
            <span className="ka-kpi-label">Receita KONDO Pay (Mês)</span>
            <span className="ka-kpi-icon" style={{ background: '#E8F4F4', color: '#167C80' }}>
              <CreditCard size={18} />
            </span>
          </div>
          <div className="ka-kpi-val ka-tabular">{formatKz(paidTotal)}</div>
          <div className="ka-kpi-meta">
            <span className="ka-badge ka-badge-ok">{collectionRate}% cobrado</span>
            <span>Multicaixa Express</span>
          </div>
        </div>

        <div className="ka-kpi">
          <div className="ka-kpi-top">
            <span className="ka-kpi-label">Ocupação &amp; Fracções</span>
            <span className="ka-kpi-icon" style={{ background: '#EBF3F9', color: '#142B4A' }}>
              <Building2 size={18} />
            </span>
          </div>
          <div className="ka-kpi-val ka-tabular">{occupancyRate}%</div>
          <div className="ka-kpi-meta">
            <span>
              {activeCondo.occupiedUnits} / {activeCondo.totalUnits} fracções
            </span>
            <span>• {residents.length} cadastros ativos</span>
          </div>
        </div>

        <div className="ka-kpi">
          <div className="ka-kpi-top">
            <span className="ka-kpi-label">Em Atraso (Inadimplência)</span>
            <span className="ka-kpi-icon" style={{ background: '#FEE2E2', color: '#B42318' }}>
              <AlertTriangle size={18} />
            </span>
          </div>
          <div className="ka-kpi-val ka-tabular">{formatKz(overdueTotal)}</div>
          <div className="ka-kpi-meta">
            <span>{invoices.filter((i) => i.status === 'Em atraso').length} quotas vencidas</span>
            <button
              type="button"
              onClick={() => onNavigate('finance')}
              style={{ border: 0, background: 'none', color: '#167C80', fontWeight: 700, cursor: 'pointer', padding: 0 }}
            >
              Cobrar →
            </button>
          </div>
        </div>

        <div className="ka-kpi">
          <div className="ka-kpi-top">
            <span className="ka-kpi-label">Portaria &amp; Operação Hoje</span>
            <span className="ka-kpi-icon" style={{ background: '#D6F1EC', color: '#142B4A' }}>
              <KeyRound size={18} />
            </span>
          </div>
          <div className="ka-kpi-val ka-tabular">{insideCount} no local</div>
          <div className="ka-kpi-meta">
            <span>{openTickets.length} manutenções abertas</span>
            <span>• {reservations.length} reservas</span>
          </div>
        </div>
      </div>

      {/* Main Analytics + Portfolio Isolation Overview */}
      <div className="ka-grid-2">
        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Desempenho Financeiro — KONDO Pay (Milhões Kz)</div>
              <div className="ka-card-sub">Comparativo mensal faturado vs arrecadado via Multicaixa Express</div>
            </div>
            <span className="ka-badge ka-badge-teal">Últimos 6 meses</span>
          </div>
          <div className="ka-card-body">
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '14px', height: '190px', paddingTop: '12px' }}>
              {MONTHLY_REVENUE_SERIES.map((m) => (
                <div key={m.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', height: '100%' }}>
                  <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: '5px' }}>
                    <div
                      title={`Faturado: ${m.billed}M Kz`}
                      style={{
                        width: '18px',
                        height: `${(m.billed / maxChartVal) * 100}%`,
                        borderRadius: '6px 6px 2px 2px',
                        background: '#142B4A',
                        opacity: 0.2,
                      }}
                    />
                    <div
                      title={`Recebido: ${m.collected}M Kz`}
                      style={{
                        width: '18px',
                        height: `${(m.collected / maxChartVal) * 100}%`,
                        borderRadius: '6px 6px 2px 2px',
                        background: 'linear-gradient(180deg, #42B8A5 0%, #167C80 100%)',
                      }}
                    />
                  </div>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#536379' }}>{m.month}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '20px', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #DCE5EE', fontSize: '12px', fontWeight: 600, color: '#536379' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <i style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#167C80', display: 'inline-block' }} />
                Arrecadado (KONDO Pay)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <i style={{ width: '10px', height: '10px', borderRadius: '3px', background: 'rgba(20,43,74,0.22)', display: 'inline-block' }} />
                Emitido em Quotas
              </span>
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
              {orgCondominiums.map((c) => {
                const occ = Math.round((c.occupiedUnits / Math.max(1, c.totalUnits)) * 100);
                const isCurrent = c.id === activeCondo.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => switchCondominium(c.id)}
                    style={{
                      textAlign: 'left',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      border: `1.5px solid ${isCurrent ? '#42B8A5' : '#DCE5EE'}`,
                      background: isCurrent ? '#EDF9F6' : '#FFFFFF',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                    }}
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
                <div className="ka-card-title">Condomínio Sob Sua Gestão</div>
                <div className="ka-card-sub">Escopo exclusivo do perfil KONDO Síndico</div>
              </div>
              <span className="ka-badge ka-badge-teal">
                <Lock size={11} /> Local
              </span>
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
                  Módulos Ativos pela Administradora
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
            <button type="button" className="ka-btn ka-btn-sm ka-btn-outline" onClick={() => onNavigate('access')}>
              Abrir Portaria
            </button>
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
                  {t.status === 'Concluída' ? <CheckCircle2 size={12} /> : <Wrench size={12} />}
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
