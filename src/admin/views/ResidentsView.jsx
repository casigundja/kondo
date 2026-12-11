import React, { useEffect, useMemo, useState } from 'react';
import { Car, CheckCircle2, Clock, Pencil, Plus, ScanFace, Trash2, UserCheck, X } from 'lucide-react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { KpiCard } from '../components/KpiCard';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';
import { useKondoStore } from '../store/useKondoStore';

export function ResidentsView({ searchQuery, onOpenModal }) {
  const {
    activeCondo,
    roleConfig,
    residents,
    toggleResidentBiometric,
    updateResident,
    deleteResident,
  } = useKondoStore();
  const canManage = roleConfig.canManageBiometrics;
  const [roleFilter, setRoleFilter] = useState('Todos');
  const [bioFilter, setBioFilter] = useState('Todos');

  // Edit Resident Modal state
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editErr, setEditErr] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    if (!editing) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !savingEdit) setEditing(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editing, savingEdit]);

  // Delete Resident Confirmation Modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteErr, setDeleteErr] = useState('');
  const [deleting, setDeleting] = useState(false);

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

  const pagination = usePagination(filtered, { defaultPageSize: 8, pageSizeOptions: [5, 8, 12, 25] });

  const validatedCount = residents.filter((r) => r.biometricStatus === 'Validada').length;
  const overdueCount = residents.filter((r) => r.financialStatus === 'Em atraso').length;

  const openEditModal = (r) => {
    setEditing(r);
    setEditForm({
      name: r.name || '',
      unit: r.unit || '',
      role: r.role || 'Proprietário',
      bi: r.bi || '',
      phone: r.phone || '',
      email: r.email || '',
      vehicle: r.vehicle || 'Sem viatura',
      biometricStatus: r.biometricStatus || 'Pendente',
    });
    setEditErr('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setEditErr('');
    if (!editForm.name?.trim() || !editForm.unit?.trim()) {
      setEditErr('Nome completo e fracção são obrigatórios.');
      return;
    }
    setSavingEdit(true);
    try {
      const res = await updateResident(editing.id, editForm);
      if (res?.ok) {
        setEditing(null);
      } else {
        setEditErr(res?.error || 'Não foi possível guardar as alterações.');
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteErr('');
    setDeleting(true);
    try {
      const res = await deleteResident(deleteTarget.id);
      if (res?.ok) {
        setDeleteTarget(null);
      } else {
        setDeleteErr(res?.error || 'Eliminação bloqueada pelas regras de integridade.');
      }
    } finally {
      setDeleting(false);
    }
  };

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
                Registo integrado entre <strong>KONDO Morador</strong>, <strong>KONDO Admin</strong> e biometria{' '}
                <strong>KONDO Access</strong> ({validatedCount}/{residents.length} com biometria validada).
              </>
            ) : (
              <>
                Lista de unidades, moradores, BI, viaturas e validação biométrica para apoio rápido à portaria.
              </>
            )}
          </p>
        </div>
        {canManage && (
          <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('resident')}>
            <Plus size={16} />
            Adicionar Morador / Fracção
          </button>
        )}
      </div>

      {canManage && (
        <div className="ka-kpi-grid ka-kpi-grid-3">
          <KpiCard
            label="Moradores Registados"
            value={residents.length}
            icon={<UserCheck />}
            tone="navy"
            meta={`Fracções ativas em ${activeCondo.name}`}
          />
          <KpiCard
            label="Biometria Facial Validada"
            value={`${validatedCount}/${residents.length}`}
            icon={<ScanFace />}
            tone="teal"
            badge={residents.length > 0 ? `${Math.round((validatedCount / residents.length) * 100)}%` : '0%'}
            badgeTone="ok"
            meta="Sincronizado com KONDO Access"
          />
          <KpiCard
            label="Com Quotas em Atraso"
            value={overdueCount}
            icon={<Clock />}
            tone={overdueCount > 0 ? 'danger' : 'ok'}
            meta={overdueCount > 0 ? 'Eliminação bloqueada até quitação' : 'Todas as fracções regulares'}
          />
        </div>
      )}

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
                    onClick={() => {
                      setRoleFilter(tab);
                      pagination.setPage(1);
                    }}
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
              onChange={(e) => {
                setBioFilter(e.target.value);
                pagination.setPage(1);
              }}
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
                {canManage && <th>Ações</th>}
              </tr>
            </thead>
            <tbody>
              {pagination.paginatedItems.map((r) => (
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
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="ka-btn ka-btn-sm ka-btn-outline"
                          onClick={() => toggleResidentBiometric(r.id)}
                          title="Alternar validação biométrica"
                        >
                          {r.biometricStatus === 'Validada' ? <UserCheck size={12} /> : <ScanFace size={12} />}
                          {r.biometricStatus === 'Validada' ? 'Revalidar' : 'Aprovar'}
                        </button>
                        <button
                          type="button"
                          className="ka-btn ka-btn-sm ka-btn-outline"
                          onClick={() => openEditModal(r)}
                          title={`Editar dados de ${r.name}`}
                        >
                          <Pencil size={12} /> Editar
                        </button>
                        <button
                          type="button"
                          className="ka-btn ka-btn-sm ka-btn-danger-outline"
                          onClick={() => {
                            setDeleteTarget(r);
                            setDeleteErr('');
                          }}
                          title={`Eliminar morador ${r.name}`}
                        >
                          <Trash2 size={12} /> Eliminar
                        </button>
                      </div>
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

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          startIndex={pagination.startIndex}
          endIndex={pagination.endIndex}
          pageSize={pagination.pageSize}
          pageSizeOptions={pagination.pageSizeOptions}
          itemLabel="moradores"
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
        />
      </section>

      {/* Edit Resident Modal */}
      {editing && (
        <div
          className="ka-modal-backdrop"
          onClick={savingEdit ? undefined : () => setEditing(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Editar Morador"
        >
          <div className="ka-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <h2>Editar Morador — {editing.unit}</h2>
              <button
                type="button"
                className="ka-modal-close"
                onClick={() => setEditing(null)}
                disabled={savingEdit}
                aria-label="Fechar janela"
              >
                <X size={18} />
              </button>
            </div>
            <form className="ka-modal-form" onSubmit={handleSaveEdit}>
              <div className="ka-field">
                <label>Nome Completo</label>
                <input
                  className="ka-input"
                  required
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Fracção / Unidade</label>
                  <input
                    className="ka-input"
                    required
                    value={editForm.unit || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, unit: e.target.value }))}
                  />
                </div>
                <div className="ka-field">
                  <label>Vínculo</label>
                  <select
                    className="ka-select"
                    value={editForm.role || 'Proprietário'}
                    onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}
                  >
                    <option value="Proprietário">Proprietário</option>
                    <option value="Proprietária">Proprietária</option>
                    <option value="Inquilino">Inquilino</option>
                    <option value="Inquilina">Inquilina</option>
                  </select>
                </div>
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>E-mail (também atualiza o login)</label>
                  <input
                    type="email"
                    className="ka-input"
                    required
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                  />
                </div>
                <div className="ka-field">
                  <label>Telemóvel (+244)</label>
                  <input
                    className="ka-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                  />
                </div>
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Bilhete de Identidade (BI)</label>
                  <input
                    className="ka-input"
                    value={editForm.bi || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, bi: e.target.value }))}
                  />
                </div>
                <div className="ka-field">
                  <label>Viatura / Matrícula</label>
                  <input
                    className="ka-input"
                    value={editForm.vehicle || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, vehicle: e.target.value }))}
                  />
                </div>
              </div>

              <div className="ka-field">
                <label>Estado Biométrico (KONDO Access)</label>
                <select
                  className="ka-select"
                  value={editForm.biometricStatus || 'Pendente'}
                  onChange={(e) => setEditForm((f) => ({ ...f, biometricStatus: e.target.value }))}
                >
                  <option value="Validada">Validada</option>
                  <option value="Pendente">Pendente</option>
                  <option value="Expirada">Expirada</option>
                </select>
              </div>

              {editErr && (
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
                  {editErr}
                </div>
              )}

              <div className="ka-modal-foot">
                <button type="button" className="ka-btn ka-btn-outline" onClick={() => setEditing(null)} disabled={savingEdit}>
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

      {/* Delete Resident Confirmation Modal */}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Eliminar Morador"
        subject={deleteTarget ? `${deleteTarget.name} — ${deleteTarget.unit} (${deleteTarget.email})` : ''}
        description="Tem a certeza de que pretende remover este morador do condomínio? Esta ação é auditada no Cloudflare D1."
        rules={[
          'Bloqueado automaticamente se existirem quotas Pendentes ou Em atraso em KONDO Pay.',
          'Bloqueado se houver visita ou prestador desta fracção atualmente dentro do condomínio.',
          'O login KONDO Morador vinculado será revogado na hora; faturas já pagas mantêm-se no histórico contábil.',
        ]}
        errorMsg={deleteErr}
        submitting={deleting}
        confirmLabel="Eliminar Morador"
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteErr('');
        }}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
