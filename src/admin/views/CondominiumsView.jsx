import React from 'react';
import { Building2, CheckCircle2, MapPin, Phone, Plus, Shield } from 'lucide-react';
import { formatKz } from '../data/mockTenants';
import { useKondoStore } from '../store/useKondoStore';

const MODULE_LABELS = [
  { key: 'pay', label: 'KONDO Pay' },
  { key: 'access', label: 'KONDO Access' },
  { key: 'services', label: 'KONDO Services' },
  { key: 'reservations', label: 'Reservas' },
  { key: 'assemblies', label: 'Assembleias' },
  { key: 'aiAssist', label: 'KONDO AI' },
];

export function CondominiumsView({ onOpenModal, onNavigate }) {
  const { activeOrg, orgCondominiums, activeCondo, switchCondominium, toggleCondoModule } = useKondoStore();

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>Condomínios da Administradora</h1>
          <p>
            Isolamento multiempresa ativo para <strong>{activeOrg.name}</strong> ({activeOrg.plan}) • NIF {activeOrg.nif}
          </p>
        </div>
        <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('condo')}>
          <Plus size={16} />
          Registar Novo Condomínio
        </button>
      </div>

      <div className="ka-grid-3">
        {orgCondominiums.map((c) => {
          const occ = Math.round((c.occupiedUnits / Math.max(1, c.totalUnits)) * 100);
          const isCurrent = activeCondo && c.id === activeCondo.id;
          const monthlyPotential = c.occupiedUnits * c.monthlyFeeKz;

          return (
            <article
              key={c.id}
              className="ka-card"
              style={{
                borderColor: isCurrent ? '#42B8A5' : undefined,
                boxShadow: isCurrent ? '0 8px 24px rgba(66,184,165,0.16)' : undefined,
              }}
            >
              <div className="ka-card-head" style={{ background: isCurrent ? '#EDF9F6' : '#FFFFFF' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="ka-badge ka-badge-navy">{c.code}</span>
                    {isCurrent && (
                      <span className="ka-badge ka-badge-mint">
                        <CheckCircle2 size={12} /> Selecionado
                      </span>
                    )}
                  </div>
                  <h2 className="ka-card-title" style={{ marginTop: '8px', fontSize: '16px' }}>
                    {c.name}
                  </h2>
                  <div className="ka-card-sub" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin size={12} /> {c.location}
                  </div>
                </div>
              </div>

              <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', background: '#F4F7FA', padding: '12px', borderRadius: '12px' }}>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#637792' }}>Quota Mensal</div>
                    <div className="ka-tabular" style={{ fontSize: '15px', fontWeight: 800, color: '#142B4A' }}>
                      {formatKz(c.monthlyFeeKz)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#637792' }}>Receita Prevista</div>
                    <div className="ka-tabular" style={{ fontSize: '15px', fontWeight: 800, color: '#167C80' }}>
                      {formatKz(monthlyPotential)}
                    </div>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>
                    <span style={{ color: '#536379' }}>Ocupação das fracções</span>
                    <span className="ka-tabular" style={{ color: '#142B4A' }}>
                      {c.occupiedUnits}/{c.totalUnits} ({occ}%)
                    </span>
                  </div>
                  <div className="ka-bar-track">
                    <div className="ka-bar-fill" style={{ width: `${occ}%` }} />
                  </div>
                </div>

                <div style={{ fontSize: '12.5px', color: '#424F60', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Shield size={13} color="#167C80" />
                    <strong>Síndico:</strong> {c.syndicName}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Phone size={13} color="#167C80" />
                    {c.syndicPhone} • Entidade MCX: <strong>{c.multicaixaEntity}</strong>
                  </span>
                </div>

                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#637792', marginBottom: '8px' }}>
                    Módulos Ativos (Personalizável por Condomínio)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    {MODULE_LABELS.map((m) => {
                      const on = !!c.modules[m.key];
                      return (
                        <button
                          key={m.key}
                          type="button"
                          className={`ka-toggle${on ? ' on' : ''}`}
                          onClick={() => toggleCondoModule(c.id, m.key)}
                          aria-pressed={on}
                        >
                          <span>{m.label}</span>
                          <span className="ka-switch-pill" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ marginTop: 'auto', paddingTop: '8px', display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className={`ka-btn ${isCurrent ? 'ka-btn-mint' : 'ka-btn-navy'}`}
                    style={{ width: '100%' }}
                    onClick={() => {
                      switchCondominium(c.id);
                      onNavigate('dashboard');
                    }}
                  >
                    <Building2 size={15} />
                    {isCurrent ? 'Abrir Painel deste Condomínio' : 'Alternar para este Condomínio'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
