import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  KeyRound,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { KpiCard } from '../components/KpiCard';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';
import { getRoleConfig } from '../rbac/roles';
import { useKondoStore } from '../store/useKondoStore';

const ROLE_TABS = [
  { id: 'ALL', label: 'Todos' },
  { id: 'CONDO_MANAGER', label: 'Síndicos' },
  { id: 'STAFF_CONCIERGE', label: 'Portaria' },
  { id: 'TENANT_ADMIN', label: 'Admins' },
  { id: 'RESIDENT_OWNER', label: 'Moradores' },
];

export function TeamUsersView({ searchQuery, onOpenModal }) {
  const {
    activeOrg,
    orgCondominiums,
    teamUsers,
    sessionUser,
    updateTeamUser,
    deleteTeamUser,
    toggleTeamUserActive,
    resetTeamUserPassword,
  } = useKondoStore();

  const [roleFilter, setRoleFilter] = useState('ALL');
  const [condoFilter, setCondoFilter] = useState('ALL');
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetErr, setResetErr] = useState('');

  // Edit User Modal state
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editErr, setEditErr] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    if (!editingUser) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !savingEdit) setEditingUser(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingUser, savingEdit]);

  // Delete User Confirmation Modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteErr, setDeleteErr] = useState('');
  const [deleting, setDeleting] = useState(false);

  const counts = useMemo(() => {
    const map = { ALL: teamUsers.length, CONDO_MANAGER: 0, STAFF_CONCIERGE: 0, TENANT_ADMIN: 0, RESIDENT_OWNER: 0 };
    teamUsers.forEach((u) => {
      if (map[u.role] !== undefined) map[u.role] += 1;
    });
    return map;
  }, [teamUsers]);

  const filtered = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return teamUsers.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (condoFilter !== 'ALL' && u.condominium_id !== condoFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.condominiumName || '').toLowerCase().includes(q) ||
        (u.unit || '').toLowerCase().includes(q)
      );
    });
  }, [teamUsers, roleFilter, condoFilter, searchQuery]);

  const pagination = usePagination(filtered, { defaultPageSize: 8, pageSizeOptions: [5, 8, 12, 25] });

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setResetErr('');
    if (newPassword.trim().length < 6) {
      setResetErr('A nova palavra-passe deve ter pelo menos 6 caracteres.');
      return;
    }
    const res = await resetTeamUserPassword(resetTarget.id, newPassword.trim());
    if (res?.ok) {
      setResetTarget(null);
      setNewPassword('');
    } else if (res?.error) {
      setResetErr(res.error);
    }
  };

  const openEditUser = (u) => {
    setEditingUser(u);
    setEditForm({
      name: u.name || '',
      email: u.email || '',
      phone: u.phone || '',
      title: u.title || '',
      role: u.role,
      condominiumId: u.condominium_id || orgCondominiums[0]?.id || '',
      setAsPrimarySyndic: false,
    });
    setEditErr('');
  };

  const handleSaveEditUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditErr('');
    if (!editForm.name?.trim() || !editForm.email?.trim()) {
      setEditErr('Nome completo e e-mail são obrigatórios.');
      return;
    }
    setSavingEdit(true);
    try {
      const res = await updateTeamUser(editingUser.id, editForm);
      if (res?.ok) {
        setEditingUser(null);
      } else {
        setEditErr(res?.error || 'Não foi possível atualizar o utilizador.');
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeleteErr('');
    setDeleting(true);
    try {
      const res = await deleteTeamUser(deleteTarget.id);
      if (res?.ok) {
        setDeleteTarget(null);
      } else {
        setDeleteErr(res?.error || 'Eliminação bloqueada pelas regras de segurança.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const isEditingSelf = editingUser && sessionUser && editingUser.id === sessionUser.id;
  const isEditingLinkedResident = Boolean(editingUser?.resident_id);

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>Equipa &amp; Acessos — {activeOrg.name}</h1>
          <p>
            Registe, edite e gira logins de <strong>Síndicos</strong>, <strong>Portaria</strong> e{' '}
            <strong>Administradores</strong> sincronizados em tempo real no Cloudflare D1.
          </p>
        </div>
        <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('team_user')}>
          <Plus size={16} />
          Registar Síndico / Equipa
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="ka-kpi-grid">
        <KpiCard
          label="Síndicos Ativos"
          value={counts.CONDO_MANAGER}
          icon={<ShieldCheck />}
          tone="teal"
          meta="Acesso KONDO Síndico por condomínio"
        />

        <KpiCard
          label="Operadores de Portaria"
          value={counts.STAFF_CONCIERGE}
          icon={<KeyRound />}
          tone="navy"
          meta="Acesso exclusivo KONDO Access (Guarita)"
        />

        <KpiCard
          label="Administradores"
          value={counts.TENANT_ADMIN}
          icon={<Building2 />}
          tone="mint"
          meta="Gestão global da administradora"
        />

        <KpiCard
          label="Contas de Moradores"
          value={counts.RESIDENT_OWNER}
          icon={<Users />}
          tone="teal"
          meta="Acesso privado KONDO Morador"
        />
      </div>

      {/* Inline Password Reset Banner */}
      {resetTarget && (
        <section className="ka-card" style={{ borderColor: '#167C80' }}>
          <div className="ka-card-head" style={{ background: '#EDF9F6' }}>
            <div>
              <div className="ka-card-title">Redefinir Palavra-passe — {resetTarget.name}</div>
              <div className="ka-card-sub">
                Conta: {resetTarget.email} ({getRoleConfig(resetTarget.role).product})
              </div>
            </div>
            <button
              type="button"
              className="ka-btn ka-btn-sm ka-btn-outline"
              onClick={() => {
                setResetTarget(null);
                setNewPassword('');
                setResetErr('');
              }}
            >
              Cancelar
            </button>
          </div>
          <form className="ka-card-body" onSubmit={handleConfirmReset} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              className="ka-input"
              style={{ flex: '1 1 240px' }}
              placeholder="Nova palavra-passe (mínimo 6 caracteres)"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (resetErr) setResetErr('');
              }}
              autoFocus
            />
            <button type="submit" className="ka-btn ka-btn-teal">
              Guardar Nova Palavra-passe
            </button>
            {resetErr && (
              <span style={{ width: '100%', fontSize: '12px', fontWeight: 700, color: '#B42318' }}>
                {resetErr}
              </span>
            )}
          </form>
        </section>
      )}

      {/* Users Table */}
      <section className="ka-card">
        <div className="ka-card-head">
          <div className="ka-filter-bar">
            <div className="ka-tabs" role="tablist">
              {ROLE_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`ka-tab${roleFilter === t.id ? ' active' : ''}`}
                  onClick={() => {
                    setRoleFilter(t.id);
                    pagination.setPage(1);
                  }}
                >
                  {t.label} ({counts[t.id] || 0})
                </button>
              ))}
            </div>

            <select
              className="ka-select"
              style={{ height: '36px', fontSize: '12.5px' }}
              value={condoFilter}
              onChange={(e) => {
                setCondoFilter(e.target.value);
                pagination.setPage(1);
              }}
              aria-label="Filtrar por condomínio"
            >
              <option value="ALL">Todos os condomínios</option>
              {orgCondominiums.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <span className="ka-badge ka-badge-navy">{filtered.length} utilizadores</span>
        </div>

        <div className="ka-table-wrap">
          <table className="ka-table">
            <thead>
              <tr>
                <th>Utilizador &amp; E-mail de Login</th>
                <th>Perfil / Produto</th>
                <th>Condomínio / Escopo</th>
                <th>Estado</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {pagination.paginatedItems.map((u) => {
                const cfg = getRoleConfig(u.role);
                const isSelf = sessionUser && u.id === sessionUser.id;
                return (
                  <tr key={u.id} style={{ opacity: u.isActive ? 1 : 0.65 }}>
                    <td>
                      <div className="ka-cell-main">
                        {u.name} {isSelf && <span className="ka-badge ka-badge-mint" style={{ marginLeft: '6px' }}>• Eu</span>}
                      </div>
                      <div className="ka-cell-sub">
                        {u.email} {u.phone ? `• ${u.phone}` : ''}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`ka-badge ${
                          u.role === 'TENANT_ADMIN'
                            ? 'ka-badge-navy'
                            : u.role === 'CONDO_MANAGER'
                            ? 'ka-badge-teal'
                            : u.role === 'RESIDENT_OWNER'
                            ? 'ka-badge-mint'
                            : 'ka-badge-warn'
                        }`}
                      >
                        {cfg.shortLabel}
                      </span>
                      <div className="ka-cell-sub">{u.title}</div>
                    </td>
                    <td>
                      <div className="ka-cell-main" style={{ fontSize: '13px' }}>
                        {u.condominiumName}
                      </div>
                      {u.unit && <div className="ka-cell-sub">{u.unit}</div>}
                    </td>
                    <td>
                      <span className={`ka-badge ${u.isActive ? 'ka-badge-ok' : 'ka-badge-err'}`}>
                        {u.isActive ? <CheckCircle2 size={12} /> : <UserX size={12} />}
                        {u.isActive ? 'Ativo' : 'Bloqueado'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="ka-btn ka-btn-sm ka-btn-outline"
                          onClick={() => openEditUser(u)}
                          title={`Editar ${u.name}`}
                        >
                          <Pencil size={12} /> Editar
                        </button>
                        <button
                          type="button"
                          className="ka-btn ka-btn-sm ka-btn-outline"
                          onClick={() => {
                            setResetTarget(u);
                            setNewPassword('');
                            setResetErr('');
                          }}
                          title="Redefinir palavra-passe"
                        >
                          <KeyRound size={12} /> Palavra-passe
                        </button>
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              className={`ka-btn ka-btn-sm ${u.isActive ? 'ka-btn-outline' : 'ka-btn-mint'}`}
                              onClick={() => toggleTeamUserActive(u.id)}
                            >
                              {u.isActive ? <UserX size={12} /> : <UserCheck size={12} />}
                              {u.isActive ? 'Bloquear' : 'Ativar'}
                            </button>
                            <button
                              type="button"
                              className="ka-btn ka-btn-sm ka-btn-danger-outline"
                              onClick={() => {
                                setDeleteTarget(u);
                                setDeleteErr('');
                              }}
                              title={`Eliminar conta de ${u.name}`}
                            >
                              <Trash2 size={12} /> Eliminar
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: '#637792' }}>
                    Nenhum utilizador encontrado para os filtros aplicados.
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
          itemLabel="utilizadores"
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
        />
      </section>

      {/* Edit User Modal */}
      {editingUser && (
        <div
          className="ka-modal-backdrop"
          onClick={savingEdit ? undefined : () => setEditingUser(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Editar Utilizador"
        >
          <div className="ka-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <h2>Editar Utilizador — {editingUser.name}</h2>
              <button
                type="button"
                className="ka-modal-close"
                onClick={() => setEditingUser(null)}
                disabled={savingEdit}
                aria-label="Fechar janela"
              >
                <X size={18} />
              </button>
            </div>
            <form className="ka-modal-form" onSubmit={handleSaveEditUser}>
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
                  <label>E-mail de Login</label>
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
                  <label>Perfil de Acesso (RBAC)</label>
                  <select
                    className="ka-select"
                    value={editForm.role || 'CONDO_MANAGER'}
                    disabled={isEditingSelf || isEditingLinkedResident}
                    onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}
                  >
                    {isEditingLinkedResident ? (
                      <option value="RESIDENT_OWNER">KONDO Morador (Vinculado à Fracção)</option>
                    ) : (
                      <>
                        <option value="CONDO_MANAGER">KONDO Síndico</option>
                        <option value="STAFF_CONCIERGE">Portaria (KONDO Access)</option>
                        <option value="TENANT_ADMIN">KONDO Admin (Administradora)</option>
                      </>
                    )}
                  </select>
                </div>
                <div className="ka-field">
                  <label>Cargo / Função</label>
                  <input
                    className="ka-input"
                    value={editForm.title || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </div>
              </div>

              {isEditingSelf && (
                <p style={{ margin: 0, fontSize: '12px', color: '#637792' }}>
                  Por segurança, não é possível alterar o seu próprio nível KONDO Admin enquanto estiver autenticado.
                </p>
              )}

              {isEditingLinkedResident && (
                <p style={{ margin: 0, fontSize: '12px', color: '#167C80', fontWeight: 600 }}>
                  Alterações de nome, e-mail e telemóvel são sincronizadas automaticamente na ficha do morador ({editingUser.unit}).
                </p>
              )}

              {editForm.role !== 'TENANT_ADMIN' && !isEditingLinkedResident && (
                <div className="ka-field">
                  <label>Condomínio Vinculado</label>
                  <select
                    className="ka-select"
                    value={editForm.condominiumId || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, condominiumId: e.target.value }))}
                  >
                    {orgCondominiums.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {editForm.role === 'CONDO_MANAGER' && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: '#142B4A',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(editForm.setAsPrimarySyndic)}
                    onChange={(e) => setEditForm((f) => ({ ...f, setAsPrimarySyndic: e.target.checked }))}
                  />
                  Atualizar também como Síndico titular no cartão do condomínio
                </label>
              )}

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
                <button
                  type="button"
                  className="ka-btn ka-btn-outline"
                  onClick={() => setEditingUser(null)}
                  disabled={savingEdit}
                >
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

      {/* Delete User Confirmation Modal */}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Eliminar Conta de Utilizador"
        subject={
          deleteTarget
            ? `${deleteTarget.name} (${getRoleConfig(deleteTarget.role).shortLabel}) — ${deleteTarget.email}`
            : ''
        }
        description={
          deleteTarget?.resident_id
            ? 'Esta ação remove apenas o acesso de login deste morador. O registo da fracção e as faturas permanecem em Unidades & Moradores.'
            : 'Esta ação remove permanentemente o acesso de login deste utilizador no Cloudflare D1 e fica registada na auditoria.'
        }
        rules={[
          'Não é permitido eliminar a própria conta ativa nem o último KONDO Admin da administradora.',
          'Não é permitido eliminar o único Síndico ativo de um condomínio sem registar substituto antes.',
          'Para suspensão temporária reversível, prefira o botão “Bloquear”.',
        ]}
        errorMsg={deleteErr}
        submitting={deleting}
        confirmLabel="Eliminar Utilizador"
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteErr('');
        }}
        onConfirm={handleConfirmDeleteUser}
      />
    </>
  );
}
