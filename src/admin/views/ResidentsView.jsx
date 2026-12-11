import React, { useMemo, useState } from 'react';
import { Car, CheckCircle2, Clock, Lock, Plus, ScanFace, UserCheck } from 'lucide-react';
import { useKondoStore } from '../store/useKondoStore';

export function ResidentsView({ searchQuery, onOpenModal }) {
  const { activeCondo, roleConfig, residents, toggleResidentBiometric } = useKondoStore();
  const canManage = roleConfig.canManageBiometrics;
  const [roleFilter, setRoleFilter] = useState('Todos');
  const [bioFilter, setBioFilter] = useState('Todos');

  const filtered = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return residents.filter((r) => {
      if (roleFilter !== 'Todos' && !r.role.toLowerCase().startsWith(roleFilter.toLowerCase())) return false;
      if (bioFilter !== 'Todos' && r.biometricStatus !== bioFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.unit.toLowerCase().includes(q) ||
        r.bi.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.vehicle.toLowerCase().includes(q)
      );
    });
  }, [residents, roleFilter, bioFilter, searchQuery]);

  const validatedCount = residents.filter((r) => r.biometricStatus === 'Validada').length;

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>
            {canManage ? 'Unidades & Moradores' : 'Consulta de Moradores (Portaria)'} — {activeCondo.name}
          </h1>
          <p>
            {canManage ? (
              <>
                Cadastro integrado entre <strong>KONDO Morador</strong>, <strong>KONDO Admin</strong> e biometria{' '}
                <strong>KONDO Access</strong> ({validatedCount}/{residents.length} com biometria validada).
              </>
            ) : (
              <>
                Vista de consulta rápida para guarita: unidades, viaturas e validação biométrica (dados financeiros ocultos por privacidade).
              </>
            )}
          </p>
        </div>
        {canManage ? (
          <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('resident')}>
            <Plus size={16} />
            Adicionar Morador / Fracção
          </button>
        ) : (
          <span className="ka-badge ka-badge-navy">
            <Lock size={12} /> Somente leitura (Portaria)
          </span>
        )}
      </div>

      <section className="ka-card">
        <div className="ka-card-head">
          <div className="ka-filter-bar">
            <div className="ka-tabs" role="tablist">
              {['Todos', 'Proprietári', 'Inquilin'].map((tab) => {
                const label = tab === 'Todos' ? 'Todos' : tab === 'Proprietári' ? 'Proprietários' : 'Inquilinos';
                return (
                  <button
                    key={tab}
                    type="button"
                    className={`ka-tab${roleFilter === tab ? ' active' : ''}`}
                    onClick={() => setRoleFilter(tab)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <select
              className="ka-select"
              style={{ height: '36px', fontSize: '12.5px' }}
              value={bioFilter}
              onChange={(e) => setBioFilter(e.target.value)}
              aria-label="Filtrar por estado biométrico"
            >
              <option value="Todos">Biometria: Todos</option>
              <option value="Validada">Biometria Validada</option>
              <option value="Pendente">Biometria Pendente</option>
            </select>
          </div>
          <span className="ka-badge ka-badge-navy">{filtered.length} registos</span>
        </div>

        <div className="ka-table-wrap">
          <table className="ka-table">
            <thead>
              <tr>
                <th>Morador &amp; Contacto</th>
                <th>Fracção</th>
                <th>Documento (BI) &amp; Viatura</th>
                <th>KONDO Access (Facial)</th>
                {canManage && <th>Situação Financeira</th>}
                {canManage && <th>Ação</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="ka-cell-main">{r.name}</div>
                    <div className="ka-cell-sub">
                      {r.phone} • {r.email}
                    </div>
                  </td>
                  <td>
                    <div className="ka-cell-main">{r.unit}</div>
                    <div className="ka-cell-sub">{r.role}</div>
                  </td>
                  <td>
                    <div className="ka-tabular" style={{ fontWeight: 600, fontSize: '12.5px' }}>
                      BI: {r.bi}
                    </div>
                    <div className="ka-cell-sub" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Car size={11} /> {r.vehicle}
                    </div>
                  </td>
                  <td>
                    <span className={`ka-badge ${r.biometricStatus === 'Validada' ? 'ka-badge-ok' : 'ka-badge-warn'}`}>
                      {r.biometricStatus === 'Validada' ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                      {r.biometricStatus}
                    </span>
                  </td>
                  {canManage && (
                    <td>
                      <span
                        className={`ka-badge ${
                          r.financialStatus === 'Em dia'
                            ? 'ka-badge-ok'
                            : r.financialStatus === 'Em atraso'
                            ? 'ka-badge-err'
                            : 'ka-badge-warn'
                        }`}
                      >
                        {r.financialStatus}
                      </span>
                    </td>
                  )}
                  {canManage && (
                    <td>
                      <button
                        type="button"
                        className="ka-btn ka-btn-sm ka-btn-outline"
                        onClick={() => toggleResidentBiometric(r.id)}
                      >
                        {r.biometricStatus === 'Validada' ? <UserCheck size={13} /> : <ScanFace size={13} />}
                        {r.biometricStatus === 'Validada' ? 'Revalidar BI' : 'Aprovar Facial'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 6 : 4} style={{ textAlign: 'center', padding: '32px', color: '#637792' }}>
                    Nenhum morador encontrado para os filtros aplicados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
