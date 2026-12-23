import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Building2,
  CreditCard,
  Lock,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { KpiCard } from '../components/KpiCard';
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

export function CondominiumsView({ searchQuery = '', onOpenModal, onNavigate }) {
  const {
    activeOrg,
    orgCondominiums,
    activeCondo,
    allResidents = [],
    teamUsers = [],
    switchCondominium,
    toggleCondoModule,
    updateCondominium,
    toggleArchiveCondominium,
    deleteCondominium,
  } = useKondoStore();

  const [statusTab, setStatusTab] = useState('active'); // 'active' | 'archived' | 'all'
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

  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiveErr, setArchiveErr] = useState('');
  const [archiving, setArchiving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteErr, setDeleteErr] = useState('');
  const [deleting, setDeleting] = useState(false);

  const activeList = useMemo(() => orgCondominiums.filter((c) => !c.isArchived), [orgCondominiums]);
  const archivedList = useMemo(() => orgCondominiums.filter((c) => c.isArchived), [orgCondominiums]);

  const visibleCondos = useMemo(() => {
    const base =
      statusTab === 'active'
        ? activeList
        : statusTab === 'archived'
        ? archivedList
        : orgCondominiums;
    const q = (searchQuery || '').trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (c) =>
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.code || '').toLowerCase().includes(q) ||
        String(c.location || '').toLowerCase().includes(q) ||
        String(c.syndicName || '').toLowerCase().includes(q) ||
        String(c.multicaixaEntity || '').toLowerCase().includes(q)
    );
  }, [statusTab, activeList, archivedList, orgCondominiums, searchQuery]);

  const totalUnits = activeList.reduce((sum, c) => sum + c.totalUnits, 0);
  const occupiedUnits = activeList.reduce((sum, c) => sum + c.occupiedUnits, 0);
  const totalRevenuePotential = activeList.reduce((sum, c) => sum + c.occupiedUnits * c.monthlyFeeKz, 0);

  const openEditModal = (c) => {
    setEditing(c);
    setEditForm({
      name: c.name || '',
      code: c.code || '',
      location: c.location || '',
      nif: c.nif || '',
      totalUnits: c.totalUnits || 40,
      occupiedUnits: c.occupiedUnits || 0,
      monthlyFeeKz: c.monthlyFeeKz || 0,
      multicaixaEntity: c.multicaixaEntity || '',
      syndicName: c.syndicName || '',
      syndicPhone: c.syndicPhone || '',
    });
    setEditErr('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setEditErr('');
    if (Number(editForm.occupiedUnits) > Number(editForm.totalUnits)) {
      setEditErr('As fracções ocupadas não podem ultrapassar o total de fracções.');
      return;
    }
    setSavingEdit(true);
    try {
      const res = await updateCondominium(editing.id, editForm);
      if (res?.ok) {
        setEditing(null);
      } else {
        setEditErr(res?.error || 'Não foi possível guardar as alterações.');
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setArchiveErr('');
    setArchiving(true);
    try {
      const res = await toggleArchiveCondominium(archiveTarget.id);
      if (res?.ok) {
        setArchiveTarget(null);
      } else {
        setArchiveErr(res?.error || 'Arquivamento bloqueado pelas regras de integridade.');
      }
    } finally {
      setArchiving(false);
    }
  };

  const handleConfirmDelete = async (typedCode) => {
    if (!deleteTarget) return;
    setDeleteErr('');
    setDeleting(true);
    try {
      const res = await deleteCondominium(deleteTarget.id, typedCode);
      if (res?.ok) {
        setDeleteTarget(null);
      } else {
        setDeleteErr(res?.error || 'Eliminação bloqueada pelas regras fiscais/integridade.');
      }
    } finally {
      setDeleting(false);
    }
  };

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

      {/* 4 Standardized Compact KPI Cards */}
      <div className="ka-kpi-grid">
        <KpiCard
          label="Condomínios Ativos"
          value={activeList.length}
          icon={<Building2 />}
          tone="teal"
          meta={`Carteira ativa de ${activeOrg.name}`}
        />
        <KpiCard
          label="Arquivados (Histórico)"
          value={archivedList.length}
          icon={<Archive />}
          tone={archivedList.length > 0 ? 'warn' : 'navy'}
          meta="Dados preservados p/ auditoria fiscal"
        />
        <KpiCard
          label="Total de Fracções"
          value={`${occupiedUnits}/${totalUnits}`}
          icon={<Users />}
          tone="mint"
          badge={totalUnits > 0 ? `${Math.round((occupiedUnits / totalUnits) * 100)}%` : '0%'}
          badgeTone="ok"
          meta="Ocupação global da carteira"
        />
        <KpiCard
          label="Receita Prevista (Mês)"
          value={formatKz(totalRevenuePotential)}
          icon={<CreditCard />}
          tone="navy"
          meta="Potencial mensal em Kwanzas (Kz)"
        />
      </div>

      <div className="ka-tabs" role="tablist" style={{ alignSelf: 'flex-start' }}>
        <button
          type="button"
          className={`ka-tab${statusTab === 'active' ? ' active' : ''}`}
          onClick={() => setStatusTab('active')}
        >
          Ativos ({activeList.length})
        </button>
        <button
          type="button"
          className={`ka-tab${statusTab === 'archived' ? ' active' : ''}`}
          onClick={() => setStatusTab('archived')}
        >
          Arquivados ({archivedList.length})
        </button>
        <button
          type="button"
          className={`ka-tab${statusTab === 'all' ? ' active' : ''}`}
          onClick={() => setStatusTab('all')}
        >
          Todos ({orgCondominiums.length})
        </button>
      </div>

      {visibleCondos.length === 0 ? (
        <section className="ka-card">
          <div className="ka-card-body" style={{ textAlign: 'center', padding: '32px', color: '#637792' }}>
            {statusTab === 'archived'
              ? 'Nenhum condomínio arquivado. Condomínios arquivados preservam todo o histórico fiscal sem aparecerem na operação diária.'
              : 'Nenhum condomínio encontrado nesta categoria.'}
          </div>
        </section>
      ) : (
        <div className="ka-grid-3">
          {visibleCondos.map((c) => {
            const occ = Math.round((c.occupiedUnits / Math.max(1, c.totalUnits)) * 100);
            const isCurrent = activeCondo && c.id === activeCondo.id && !c.isArchived;
            const isLocked = !c.isArchived && !isCurrent;
            const monthlyPotential = c.occupiedUnits * c.monthlyFeeKz;
            const condoResidentsCount = allResidents.filter((r) => r.condominium_id === c.id).length;
            const hasActiveSyndicLogin = teamUsers.some(
              (u) => u.condominium_id === c.id && u.role === 'CONDO_MANAGER' && u.isActive
            );

            return (
              <article
                key={c.id}
                className={`ka-card ka-card-interactive${isCurrent ? ' ka-card-selected' : ''}`}
                style={{ opacity: c.isArchived ? 0.8 : 1 }}
              >
                <div className="ka-card-head" style={{ background: isCurrent ? '#EDF9F6' : c.isArchived ? '#F4F7FA' : '#FFFFFF' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span className="ka-badge ka-badge-navy">{c.code}</span>
                      {isCurrent && (
                        <span className="ka-badge ka-badge-mint">Selecionado</span>
                      )}
                      {c.isArchived && <span className="ka-badge ka-badge-warn">Arquivado</span>}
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
                      <span style={{ color: '#536379' }}>
                        Ocupação ({condoResidentsCount} {condoResidentsCount === 1 ? 'morador' : 'moradores'} no D1)
                      </span>
                      <span className="ka-tabular" style={{ color: '#142B4A' }}>
                        {c.occupiedUnits}/{c.totalUnits} ({occ}%)
                      </span>
                    </div>
                    <div className="ka-bar-track">
                      <div className="ka-bar-fill" style={{ width: `${occ}%` }} />
                    </div>
                  </div>

                  <div style={{ fontSize: '12.5px', color: '#424F60', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Shield size={13} color="#167C80" />
                        <strong>Síndico:</strong> {c.syndicName}
                      </span>
                      {hasActiveSyndicLogin ? (
                        <span className="ka-badge ka-badge-ok" style={{ fontSize: '11px' }}>
                          Login ativo
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onNavigate('team')}
                          className="ka-badge ka-badge-warn"
                          style={{ border: 0, cursor: 'pointer', fontSize: '11px' }}
                          title="Criar acesso de Síndico em Equipa & Acessos"
                        >
                          Sem login →
                        </button>
                      )}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Phone size={13} color="#167C80" />
                      {c.syndicPhone} • Entidade MCX: <strong>{c.multicaixaEntity}</strong>
                    </span>
                  </div>

                  {!c.isArchived && (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '8px', minHeight: '18px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#637792' }}>
                          Módulos Ativos
                        </span>
                        {isLocked && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '11px',
                              fontWeight: 700,
                              color: '#637792',
                              whiteSpace: 'nowrap',
                            }}
                            title="Alterne para este condomínio para desbloquear edições"
                          >
                            <Lock size={11} /> Bloqueado
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                        {MODULE_LABELS.map((m) => {
                          const on = !!c.modules[m.key];
                          return (
                            <button
                              key={m.key}
                              type="button"
                              className={`ka-toggle${on ? ' on' : ''}`}
                              disabled={isLocked}
                              title={isLocked ? `Alterne para ${c.name} para alterar módulos` : `${on ? 'Desativar' : 'Ativar'} ${m.label}`}
                              onClick={() => {
                                if (!isLocked) toggleCondoModule(c.id, m.key);
                              }}
                              aria-pressed={on}
                            >
                              <span>{m.label}</span>
                              <span className="ka-switch-pill" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Management Actions Row: Edit / Archive-Restore / Delete */}
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', paddingTop: '4px' }}>
                    <button
                      type="button"
                      className="ka-btn ka-btn-sm ka-btn-outline"
                      style={{ flex: '1 1 auto' }}
                      disabled={isLocked}
                      title={isLocked ? `Alterne para ${c.name} para editar` : `Editar ${c.name}`}
                      onClick={() => {
                        if (!isLocked) openEditModal(c);
                      }}
                    >
                      <Pencil size={12} /> Editar
                    </button>
                    <button
                      type="button"
                      className={`ka-btn ka-btn-sm ${c.isArchived ? 'ka-btn-mint' : 'ka-btn-outline'}`}
                      style={{ flex: '1 1 auto' }}
                      disabled={isLocked}
                      title={isLocked ? `Alterne para ${c.name} para arquivar` : c.isArchived ? `Reativar ${c.name}` : `Arquivar ${c.name}`}
                      onClick={() => {
                        if (isLocked) return;
                        setArchiveTarget(c);
                        setArchiveErr('');
                      }}
                    >
                      {c.isArchived ? <RotateCcw size={12} /> : <Archive size={12} />}
                      {c.isArchived ? 'Reativar' : 'Arquivar'}
                    </button>
                    <button
                      type="button"
                      className="ka-btn ka-btn-sm ka-btn-danger-outline"
                      disabled={isLocked}
                      onClick={() => {
                        if (isLocked) return;
                        setDeleteTarget(c);
                        setDeleteErr('');
                      }}
                      title={isLocked ? `Alterne para ${c.name} para eliminar` : `Eliminar definitivamente ${c.name} (apenas se vazio)`}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  {!c.isArchived && (
                    <div style={{ marginTop: 'auto', paddingTop: '4px' }}>
                      <button
                        type="button"
                        className={`ka-btn ${isCurrent ? 'ka-btn-mint' : 'ka-btn-navy'}`}
                        style={{ width: '100%' }}
                        onClick={() => {
                          if (isCurrent) {
                            onNavigate('dashboard');
                          } else {
                            switchCondominium(c.id);
                          }
                        }}
                      >
                        <Building2 size={15} />
                        {isCurrent ? 'Abrir Painel deste Condomínio' : 'Alternar para este Condomínio'}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Edit Condominium Modal */}
      {editing && (
        <div
          className="ka-modal-backdrop"
          onClick={savingEdit ? undefined : () => setEditing(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Editar Condomínio"
        >
          <div className="ka-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <h2>Editar Condomínio — {editing.code}</h2>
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
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Nome do Condomínio</label>
                  <input
                    className="ka-input"
                    required
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="ka-field">
                  <label>Código Interno</label>
                  <input
                    className="ka-input"
                    required
                    value={editForm.code || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  />
                </div>
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Localização (Angola)</label>
                  <input
                    className="ka-input"
                    required
                    value={editForm.location || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, location: e.target.value }))}
                  />
                </div>
                <div className="ka-field">
                  <label>NIF do Condomínio</label>
                  <input
                    className="ka-input"
                    value={editForm.nif || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, nif: e.target.value }))}
                  />
                </div>
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Total de Fracções</label>
                  <input
                    type="number"
                    min="1"
                    className="ka-input"
                    required
                    value={editForm.totalUnits || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, totalUnits: Number(e.target.value) }))}
                  />
                </div>
                <div className="ka-field">
                  <label>Fracções Ocupadas</label>
                  <input
                    type="number"
                    min="0"
                    className="ka-input"
                    required
                    value={editForm.occupiedUnits ?? ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, occupiedUnits: Number(e.target.value) }))}
                  />
                </div>
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Quota Mensal Padrão (Kz)</label>
                  <input
                    type="number"
                    min="0"
                    className="ka-input"
                    required
                    value={editForm.monthlyFeeKz ?? ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, monthlyFeeKz: Number(e.target.value) }))}
                  />
                </div>
                <div className="ka-field">
                  <label>Entidade Multicaixa (5 dígitos)</label>
                  <input
                    className="ka-input"
                    maxLength={5}
                    required
                    value={editForm.multicaixaEntity || ''}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, multicaixaEntity: e.target.value.replace(/\D/g, '').slice(0, 5) }))
                    }
                  />
                </div>
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Síndico Responsável</label>
                  <input
                    className="ka-input"
                    value={editForm.syndicName || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, syndicName: e.target.value }))}
                  />
                </div>
                <div className="ka-field">
                  <label>Contacto do Síndico (+244)</label>
                  <input
                    className="ka-input"
                    value={editForm.syndicPhone || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, syndicPhone: e.target.value }))}
                  />
                </div>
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
                <button
                  type="button"
                  className="ka-btn ka-btn-outline"
                  onClick={() => setEditing(null)}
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

      {/* Archive / Restore Confirmation Modal */}
      <ConfirmDeleteModal
        open={Boolean(archiveTarget)}
        title={archiveTarget?.isArchived ? 'Reativar Condomínio' : 'Arquivar Condomínio'}
        subject={archiveTarget ? `${archiveTarget.name} (${archiveTarget.code})` : ''}
        description={
          archiveTarget?.isArchived
            ? 'O condomínio voltará a aparecer no seletor ativo da carteira e nos painéis operacionais.'
            : 'Arquivar (eliminação lógica) retira o condomínio da operação diária sem destruir faturas, moradores nem auditorias.'
        }
        rules={
          archiveTarget?.isArchived
            ? ['A reativação fica registada no histórico de Auditoria.']
            : [
                'A administradora precisa manter pelo menos 1 condomínio ativo.',
                'Bloqueado automaticamente se existirem quotas Pendentes ou Em atraso.',
                'Bloqueado se houver visitante com entrada aberta na portaria.',
              ]
        }
        errorMsg={archiveErr}
        submitting={archiving}
        confirmLabel={archiveTarget?.isArchived ? 'Reativar Agora' : 'Confirmar Arquivamento'}
        onCancel={() => {
          setArchiveTarget(null);
          setArchiveErr('');
        }}
        onConfirm={handleConfirmArchive}
      />

      {/* Permanent Delete Modal (with required code confirmation) */}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Eliminar Condomínio Definitivamente"
        subject={deleteTarget ? `${deleteTarget.name} — Código: ${deleteTarget.code}` : ''}
        description="Eliminação definitiva só é permitida para condomínios vazios (sem histórico). Para condomínios já utilizados, utilize sempre “Arquivar”."
        rules={[
          'Bloqueado se existir qualquer fatura no histórico contábil (mesmo já paga).',
          'Bloqueado se existirem moradores ou contas de Síndico/Portaria vinculadas.',
          'Exige confirmação digitando exatamente o código interno do condomínio.',
        ]}
        requiredCode={deleteTarget?.code || ''}
        errorMsg={deleteErr}
        submitting={deleting}
        confirmLabel="Eliminar Definitivamente"
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteErr('');
        }}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
