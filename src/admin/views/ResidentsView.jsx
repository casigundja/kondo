import React, { useEffect, useMemo, useState } from 'react';
import {
  Car,
  Clock,
  FileSpreadsheet,
  MessageCircle,
  Pencil,
  Plus,
  ScanFace,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { KpiCard } from '../components/KpiCard';
import { Pagination } from '../components/Pagination';
import { formatKz } from '../data/mockTenants';
import { usePagination } from '../hooks/usePagination';
import { useKondoStore } from '../store/useKondoStore';
import { downloadKondoExcel } from '../utils/kondoExcel';

function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function ResidentsView({ searchQuery, onOpenModal }) {
  const {
    activeCondo,
    roleConfig,
    residents,
    invoices = [],
    toggleResidentBiometric,
    updateResident,
    deleteResident,
    sendWhatsAppAuto,
    notify,
  } = useKondoStore();
  const canManage = roleConfig.canManageBiometrics;
  const [roleFilter, setRoleFilter] = useState('Todos');
  const [bioFilter, setBioFilter] = useState('Todos');
  const [finFilter, setFinFilter] = useState('Todos');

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

  const openBalanceByResident = useMemo(() => {
    const map = new Map();
    residents.forEach((r) => {
      const openKz = invoices
        .filter(
          (inv) =>
            inv.status !== 'Pago' &&
            inv.status !== 'Cancelado' &&
            (inv.unit === r.unit || inv.residentName === r.name)
        )
        .reduce((sum, inv) => sum + Number(inv.amountKz || 0), 0);
      map.set(r.id, openKz);
    });
    return map;
  }, [residents, invoices]);

  const roleCounts = useMemo(() => {
    return {
      Todos: residents.length,
      Proprietári: residents.filter((r) => r.role.toLowerCase().startsWith('proprietári')).length,
      Inquilin: residents.filter((r) => r.role.toLowerCase().startsWith('inquilin')).length,
    };
  }, [residents]);

  const filtered = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return residents.filter((r) => {
      if (roleFilter !== 'Todos' && !r.role.toLowerCase().startsWith(roleFilter.toLowerCase())) return false;
      if (bioFilter !== 'Todos' && r.biometricStatus !== bioFilter) return false;
      if (canManage && finFilter !== 'Todos' && r.financialStatus !== finFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.unit.toLowerCase().includes(q) ||
        r.bi.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        String(r.email || '').toLowerCase().includes(q) ||
        r.vehicle.toLowerCase().includes(q)
      );
    });
  }, [residents, roleFilter, bioFilter, finFilter, canManage, searchQuery]);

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

  const handleWhatsAppContact = async (r) => {
    const openKz = openBalanceByResident.get(r.id) || 0;
    const text =
      openKz > 0
        ? `Olá ${r.name} (${r.unit} • ${activeCondo.name}). Lembramos que a sua fracção possui ${formatKz(openKz)} em aberto no KONDO Pay (Entidade Multicaixa ${activeCondo.multicaixaEntity}).`
        : `Olá ${r.name} (${r.unit} • ${activeCondo.name}), aqui é a administração do condomínio via KONDO.`;
    const dispatch = await sendWhatsAppAuto({
      residentId: r.id,
      phone: r.phone || '',
      text,
    });
    if (!dispatch?.sent) {
      const url = dispatch?.fallbackUrl || `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      notify?.(`WhatsApp aberto para contactar ${r.name}.`, 'info');
    }
  };

  const handleExportExcel = () => {
    if (filtered.length === 0) {
      notify?.('Nenhum morador para exportar no filtro atual.', 'info');
      return;
    }

    const filteredValidated = filtered.filter((r) => r.biometricStatus === 'Validada').length;
    const filteredOverdue = filtered.filter((r) => r.financialStatus === 'Em atraso').length;
    const filteredOpenKz = filtered.reduce((sum, r) => sum + (openBalanceByResident.get(r.id) || 0), 0);

    const filterParts = [
      `Condomínio ${activeCondo.code || ''}`.trim(),
      activeCondo.multicaixaEntity ? `Entidade Multicaixa ${activeCondo.multicaixaEntity}` : '',
      bioFilter !== 'Todos' ? `Biometria: ${bioFilter}` : '',
      finFilter !== 'Todos' ? `Finanças: ${finFilter}` : '',
    ].filter(Boolean);

    downloadKondoExcel({
      filename: `kondo-moradores-${String(activeCondo.code || 'kondo').toLowerCase()}-${new Date().toISOString().slice(0, 10)}.xlsx`,
      sheetName: 'Unidades & Moradores',
      title: `Unidades & Moradores — ${activeCondo.name}`,
      subtitle: filterParts.join('  •  '),
      summary: [
        { label: 'Moradores Exportados', value: filtered.length, tone: 'navy' },
        { label: 'Biometria Validada', value: `${filteredValidated}/${filtered.length}`, tone: 'teal' },
        { label: 'Com Quotas em Atraso', value: filteredOverdue, tone: filteredOverdue > 0 ? 'err' : 'ok' },
        { label: 'Saldo em Aberto (Kz)', value: formatKz(filteredOpenKz), tone: filteredOpenKz > 0 ? 'warn' : 'ok' },
      ],
      columns: [
        { header: 'Morador', bold: true, minWidth: 24, maxWidth: 30 },
        { header: 'Fracção', bold: true, minWidth: 18, maxWidth: 24 },
        { header: 'Vínculo', align: 'center', minWidth: 14, maxWidth: 18 },
        { header: 'Documento (BI)', align: 'center', minWidth: 18, maxWidth: 22 },
        { header: 'Viatura', align: 'center', minWidth: 15, maxWidth: 20 },
        { header: 'Telemóvel', minWidth: 18, maxWidth: 22 },
        { header: 'E-mail', minWidth: 24, maxWidth: 32 },
        { header: 'Biometria (Access)', align: 'center', minWidth: 17, maxWidth: 20 },
        { header: 'Situação Financeira', align: 'center', minWidth: 18, maxWidth: 22 },
        { header: 'Saldo em Aberto (Kz)', type: 'currency', sum: true, minWidth: 25, maxWidth: 28 },
      ],
      rows: filtered.map((r) => {
        const openKz = openBalanceByResident.get(r.id) || 0;
        const bioTone =
          r.biometricStatus === 'Validada' ? 'ok' : r.biometricStatus === 'Expirada' ? 'err' : 'warn';
        const finTone =
          r.financialStatus === 'Em dia' ? 'ok' : r.financialStatus === 'Em atraso' ? 'err' : 'warn';
        return [
          r.name,
          r.unit,
          r.role,
          r.bi || '—',
          r.vehicle || 'Sem viatura',
          r.phone || '—',
          r.email || '—',
          { value: r.biometricStatus, tone: bioTone },
          { value: r.financialStatus, tone: finTone },
          { value: openKz, tone: r.financialStatus === 'Em atraso' && openKz > 0 ? 'err' : null },
        ];
      }),
      totalsLabel: `TOTAL (${filtered.length} fracções)`,
    });

    notify?.(`${pluralize(filtered.length, 'morador exportado', 'moradores exportados')} em Excel (.xlsx) com identidade KONDO.`, 'info');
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
          <div className="ka-actions-row">
            <button type="button" className="ka-btn ka-btn-outline" onClick={handleExportExcel}>
              <FileSpreadsheet size={15} />
              Exportar Excel
            </button>
            <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('resident')}>
              <Plus size={16} />
              Adicionar Morador / Fracção
            </button>
          </div>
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
        <div className="ka-card-head" style={{ flexWrap: 'wrap', gap: '12px' }}>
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
                    {label} ({roleCounts[tab] || 0})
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
              <option value="Expirada">Biometria Expirada</option>
            </select>

            {canManage && (
              <select
                className="ka-select"
                style={{ height: '36px', fontSize: '12.5px' }}
                value={finFilter}
                onChange={(e) => {
                  setFinFilter(e.target.value);
                  pagination.setPage(1);
                }}
                aria-label="Filtrar por situação financeira"
              >
                <option value="Todos">Finanças: Todas</option>
                <option value="Em atraso">Em atraso</option>
                <option value="A vencer">A vencer</option>
                <option value="Em dia">Em dia</option>
              </select>
            )}
          </div>
          <span className="ka-badge ka-badge-navy">
            {pluralize(filtered.length, 'registo', 'registos')}
          </span>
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
              {pagination.paginatedItems.map((r) => {
                const openKz = openBalanceByResident.get(r.id) || 0;
                return (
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
                      <span
                        className={`ka-badge ${
                          r.biometricStatus === 'Validada'
                            ? 'ka-badge-ok'
                            : r.biometricStatus === 'Expirada'
                            ? 'ka-badge-err'
                            : 'ka-badge-warn'
                        }`}
                      >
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
                        {openKz > 0 && (
                          <div className="ka-cell-sub ka-tabular" style={{ fontWeight: 700, color: '#536379' }}>
                            {formatKz(openKz)} em aberto
                          </div>
                        )}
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
                            onClick={() => handleWhatsAppContact(r)}
                            title={`Contactar ${r.name} via WhatsApp`}
                            aria-label={`Contactar ${r.name} via WhatsApp`}
                          >
                            <MessageCircle size={12} />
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
                );
              })}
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
