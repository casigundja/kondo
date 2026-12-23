import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  CreditCard,
  Globe,
  Pencil,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { KpiCard } from '../components/KpiCard';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';
import { formatKz } from '../data/mockTenants';
import { useKondoStore } from '../store/useKondoStore';

const PLAN_OPTIONS = [
  'KONDO Starter (Até 3 Condomínios)',
  'KONDO Pro Multi-Condomínio',
  'KONDO Enterprise Multi-Condomínio',
];

const EMPTY_CREATE = {
  name: '',
  nif: '',
  city: 'Luanda',
  email: '',
  phone: '+244 923 000 000',
  plan: 'KONDO Enterprise Multi-Condomínio',
  firstCondoName: '',
  firstCondoCode: 'KND-01',
  firstCondoUnits: 60,
  firstCondoFeeKz: 75000,
  firstCondoEntity: '00500',
  adminName: '',
  adminEmail: '',
  adminPassword: '',
};

export function OrganizationsView({ searchQuery, onNavigate }) {
  const {
    organizations,
    condominiums,
    activeOrg,
    switchOrganization,
    addOrganization,
    updateOrganization,
  } = useKondoStore();

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE);
  const [createErr, setCreateErr] = useState('');
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editErr, setEditErr] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    if (!createOpen && !editTarget) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !creating && !savingEdit) {
        if (createOpen) setCreateOpen(false);
        if (editTarget) setEditTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen, editTarget, creating, savingEdit]);

  const enrichedOrgs = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return (organizations || [])
      .map((org) => {
        const orgCondos = (condominiums || []).filter((c) => c.organization_id === org.id);
        const activeCondos = orgCondos.filter((c) => !c.isArchived);
        const totalUnits = activeCondos.reduce((s, c) => s + (Number(c.totalUnits) || 0), 0);
        const occupiedUnits = activeCondos.reduce((s, c) => s + (Number(c.occupiedUnits) || 0), 0);
        const monthlyRevenueKz = activeCondos.reduce(
          (s, c) => s + (Number(c.occupiedUnits) || 0) * (Number(c.monthlyFeeKz) || 0),
          0
        );
        return {
          ...org,
          condoCount: activeCondos.length,
          totalUnits,
          occupiedUnits,
          monthlyRevenueKz,
        };
      })
      .filter((org) => {
        if (!q) return true;
        return (
          org.name.toLowerCase().includes(q) ||
          org.nif.toLowerCase().includes(q) ||
          org.city.toLowerCase().includes(q) ||
          org.email.toLowerCase().includes(q) ||
          org.plan.toLowerCase().includes(q)
        );
      });
  }, [organizations, condominiums, searchQuery]);

  const totals = useMemo(() => {
    const activeCondos = (condominiums || []).filter((c) => !c.isArchived);
    return {
      tenants: (organizations || []).length,
      condos: activeCondos.length,
      units: activeCondos.reduce((s, c) => s + (Number(c.totalUnits) || 0), 0),
      revenueKz: activeCondos.reduce(
        (s, c) => s + (Number(c.occupiedUnits) || 0) * (Number(c.monthlyFeeKz) || 0),
        0
      ),
    };
  }, [organizations, condominiums]);

  const pagination = usePagination(enrichedOrgs, { defaultPageSize: 8, pageSizeOptions: [5, 8, 12, 25] });

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (creating) return;
    setCreateErr('');
    setCreating(true);
    try {
      const res = await addOrganization(createForm);
      if (!res?.ok) {
        setCreateErr(res?.error || 'Não foi possível registar a administradora.');
        return;
      }
      setCreateOpen(false);
      setCreateForm(EMPTY_CREATE);
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (org) => {
    setEditTarget(org);
    setEditForm({
      name: org.name,
      nif: org.nif,
      city: org.city || 'Luanda',
      email: org.email || '',
      phone: org.phone || '',
      plan: org.plan || PLAN_OPTIONS[2],
    });
    setEditErr('');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (savingEdit || !editTarget) return;
    setEditErr('');
    setSavingEdit(true);
    try {
      const res = await updateOrganization(editTarget.id, editForm);
      if (!res?.ok) {
        setEditErr(res?.error || 'Não foi possível atualizar a administradora.');
        return;
      }
      setEditTarget(null);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>Administradoras (Tenants) — Super Admin GundjaTech</h1>
          <p>
            Gestão central da plataforma KONDO: registe novas administradoras clientes com isolamento
            total de dados, primeiro condomínio e credenciais de acesso imediato.
          </p>
        </div>
        <div className="ka-actions-row">
          <button
            type="button"
            className="ka-btn ka-btn-teal"
            onClick={() => {
              setCreateErr('');
              setCreateOpen(true);
            }}
          >
            <Plus size={15} />
            Nova Administradora (Tenant)
          </button>
        </div>
      </div>

      {/* Global SaaS KPI Strip */}
      <div className="ka-kpi-grid">
        <KpiCard
          label="Administradoras (Tenants)"
          value={totals.tenants}
          icon={<Globe />}
          tone="navy"
          badge="Isoladas"
          badgeTone="ok"
          meta="Empresas ativas na KONDO"
        />
        <KpiCard
          label="Condomínios Ativos"
          value={totals.condos}
          icon={<Building2 />}
          tone="teal"
          meta="Em toda a plataforma"
        />
        <KpiCard
          label="Fracções Geridas"
          value={totals.units}
          icon={<Users />}
          tone="mint"
          meta="Unidades habitacionais"
        />
        <KpiCard
          label="Volume Mensal (Kz)"
          value={formatKz(totals.revenueKz)}
          valueColor="#167C80"
          icon={<CreditCard />}
          tone="ok"
          meta="Potencial global KONDO Pay"
        />
      </div>

      <section className="ka-card">
        <div className="ka-card-head">
          <div>
            <div className="ka-card-title">Carteira de Administradoras Clientes ({enrichedOrgs.length})</div>
            <div className="ka-card-sub">
              Cada administradora opera num tenant isolado (organization_id) com equipa, condomínios e balancete próprios.
            </div>
          </div>
        </div>

        <div className="ka-table-wrap">
          <table className="ka-table">
            <thead>
              <tr>
                <th>Administradora (Tenant)</th>
                <th>NIF / Cidade</th>
                <th>Contacto</th>
                <th>Plano KONDO</th>
                <th>Condomínios</th>
                <th>Volume Mensal</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {pagination.paginatedItems.map((org) => {
                const isActive = activeOrg?.id === org.id;
                return (
                  <tr key={org.id}>
                    <td>
                      <div className="ka-cell-main" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>{org.name}</span>
                        {isActive && <span className="ka-badge ka-badge-mint">Ativa</span>}
                      </div>
                      <div className="ka-cell-sub">slug: {org.slug}</div>
                    </td>
                    <td>
                      <div className="ka-tabular" style={{ fontWeight: 700 }}>{org.nif}</div>
                      <div className="ka-cell-sub">{org.city}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{org.email}</div>
                      <div className="ka-cell-sub ka-tabular">{org.phone}</div>
                    </td>
                    <td>
                      <span className="ka-badge ka-badge-teal">{org.plan}</span>
                    </td>
                    <td className="ka-tabular">
                      <strong>{org.condoCount}</strong> ({org.occupiedUnits}/{org.totalUnits} fracções)
                    </td>
                    <td className="ka-tabular" style={{ fontWeight: 800 }}>
                      {formatKz(org.monthlyRevenueKz)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="ka-btn ka-btn-sm ka-btn-outline"
                          onClick={() => openEdit(org)}
                          title="Editar dados e plano"
                        >
                          <Pencil size={12} /> Editar
                        </button>
                        <button
                          type="button"
                          className={`ka-btn ka-btn-sm ${isActive ? 'ka-btn-mint' : 'ka-btn-navy'}`}
                          onClick={() => {
                            switchOrganization(org.id);
                            onNavigate('condominiums');
                          }}
                        >
                          <ArrowUpRight size={13} />
                          {isActive ? 'Ver Carteira' : 'Entrar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          startIndex={pagination.startIndex}
          endIndex={pagination.endIndex}
          pageSizeOptions={pagination.pageSizeOptions}
          itemLabel="administradoras"
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
        />
      </section>

      {/* Modal: Criar Nova Administradora (Tenant) + 1º Condomínio + 1º Admin */}
      {createOpen && (
        <div
          className="ka-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Registar Nova Administradora"
          onClick={() => !creating && setCreateOpen(false)}
        >
          <div className="ka-modal" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <h2>Registar Nova Administradora (Tenant)</h2>
              <button
                type="button"
                className="ka-modal-close"
                onClick={() => setCreateOpen(false)}
                aria-label="Fechar"
              >
                <X size={17} />
              </button>
            </div>
            <form className="ka-modal-form" onSubmit={handleCreateSubmit}>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Nome da Administradora *</label>
                  <input
                    className="ka-input"
                    required
                    placeholder="Ex.: Benguela Gestão Condominial Lda."
                    value={createForm.name}
                    onChange={(e) => setCreateForm((c) => ({ ...c, name: e.target.value }))}
                  />
                </div>
                <div className="ka-field">
                  <label>NIF (Angola) *</label>
                  <input
                    className="ka-input ka-tabular"
                    required
                    placeholder="Ex.: 5417901234"
                    value={createForm.nif}
                    onChange={(e) => setCreateForm((c) => ({ ...c, nif: e.target.value }))}
                  />
                </div>
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>E-mail Institucional *</label>
                  <input
                    className="ka-input"
                    type="email"
                    required
                    placeholder="gestao@administradora.co.ao"
                    value={createForm.email}
                    onChange={(e) => setCreateForm((c) => ({ ...c, email: e.target.value }))}
                  />
                </div>
                <div className="ka-field">
                  <label>Telemóvel (+244)</label>
                  <input
                    className="ka-input"
                    placeholder="+244 923 000 000"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm((c) => ({ ...c, phone: e.target.value }))}
                  />
                </div>
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Cidade / Província</label>
                  <input
                    className="ka-input"
                    placeholder="Luanda"
                    value={createForm.city}
                    onChange={(e) => setCreateForm((c) => ({ ...c, city: e.target.value }))}
                  />
                </div>
                <div className="ka-field">
                  <label>Plano Subscrito</label>
                  <select
                    className="ka-select"
                    value={createForm.plan}
                    onChange={(e) => setCreateForm((c) => ({ ...c, plan: e.target.value }))}
                  >
                    {PLAN_OPTIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                style={{
                  background: 'var(--kondo-bg-subtle)',
                  border: '1px solid var(--kondo-border)',
                  borderRadius: '12px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <strong style={{ fontSize: '12px', color: 'var(--kondo-text-primary)' }}>
                  Onboarding Opcional: 1º Condomínio + Conta de Login do Admin da Administradora
                </strong>
                <div className="ka-form-grid">
                  <div className="ka-field">
                    <label>Nome do 1º Condomínio (opcional)</label>
                    <input
                      className="ka-input"
                      placeholder="Ex.: Residencial Baía Azul"
                      value={createForm.firstCondoName}
                      onChange={(e) => setCreateForm((c) => ({ ...c, firstCondoName: e.target.value }))}
                    />
                  </div>
                  <div className="ka-field">
                    <label>Código do Condomínio</label>
                    <input
                      className="ka-input"
                      placeholder="RBA-01"
                      value={createForm.firstCondoCode}
                      onChange={(e) => setCreateForm((c) => ({ ...c, firstCondoCode: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="ka-form-grid">
                  <div className="ka-field">
                    <label>E-mail do Admin Cliente (opcional)</label>
                    <input
                      className="ka-input"
                      type="email"
                      placeholder="diretor@administradora.co.ao"
                      value={createForm.adminEmail}
                      onChange={(e) => setCreateForm((c) => ({ ...c, adminEmail: e.target.value }))}
                    />
                  </div>
                  <div className="ka-field">
                    <label>Palavra-passe Inicial (mín. 6)</label>
                    <input
                      className="ka-input"
                      type="password"
                      placeholder="••••••"
                      value={createForm.adminPassword}
                      onChange={(e) => setCreateForm((c) => ({ ...c, adminPassword: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              {createErr && (
                <div style={{ color: '#B42318', fontSize: '12.5px', fontWeight: 700 }}>{createErr}</div>
              )}

              <div className="ka-modal-foot">
                <button type="button" className="ka-btn ka-btn-outline" onClick={() => setCreateOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="ka-btn ka-btn-teal" disabled={creating}>
                  {creating ? 'A criar Tenant...' : 'Criar Administradora'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Editar Administradora */}
      {editTarget && (
        <div
          className="ka-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Editar Administradora"
          onClick={() => !savingEdit && setEditTarget(null)}
        >
          <div className="ka-modal" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <h2>Editar Administradora</h2>
              <button
                type="button"
                className="ka-modal-close"
                onClick={() => setEditTarget(null)}
                aria-label="Fechar"
              >
                <X size={17} />
              </button>
            </div>
            <form className="ka-modal-form" onSubmit={handleEditSubmit}>
              <div className="ka-field">
                <label>Nome da Administradora *</label>
                <input
                  className="ka-input"
                  required
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm((c) => ({ ...c, name: e.target.value }))}
                />
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>NIF *</label>
                  <input
                    className="ka-input ka-tabular"
                    required
                    value={editForm.nif || ''}
                    onChange={(e) => setEditForm((c) => ({ ...c, nif: e.target.value }))}
                  />
                </div>
                <div className="ka-field">
                  <label>Cidade</label>
                  <input
                    className="ka-input"
                    value={editForm.city || ''}
                    onChange={(e) => setEditForm((c) => ({ ...c, city: e.target.value }))}
                  />
                </div>
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>E-mail *</label>
                  <input
                    className="ka-input"
                    type="email"
                    required
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm((c) => ({ ...c, email: e.target.value }))}
                  />
                </div>
                <div className="ka-field">
                  <label>Telemóvel</label>
                  <input
                    className="ka-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm((c) => ({ ...c, phone: e.target.value }))}
                  />
                </div>
              </div>
              <div className="ka-field">
                <label>Plano KONDO</label>
                <select
                  className="ka-select"
                  value={editForm.plan || PLAN_OPTIONS[2]}
                  onChange={(e) => setEditForm((c) => ({ ...c, plan: e.target.value }))}
                >
                  {PLAN_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              {editErr && (
                <div style={{ color: '#B42318', fontSize: '12.5px', fontWeight: 700 }}>{editErr}</div>
              )}
              <div className="ka-modal-foot">
                <button type="button" className="ka-btn ka-btn-outline" onClick={() => setEditTarget(null)}>
                  Cancelar
                </button>
                <button type="submit" className="ka-btn ka-btn-teal" disabled={savingEdit}>
                  {savingEdit ? 'A guardar...' : 'Guardar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
