import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Inbox,
  MessageCircle,
  RefreshCw,
  ShieldAlert,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { KpiCard } from '../components/KpiCard';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';
import { useKondoStore } from '../store/useKondoStore';
import { formatAngolaDateTime } from '../utils/angolaTime';
import { downloadKondoExcel } from '../utils/kondoExcel';

const LEAD_STATUSES = ['Novo', 'Em contacto', 'Qualificado', 'Concluído', 'Arquivado'];

function sourceLabel(source) {
  if (source === 'privacy_channel') return 'Canal Privacidade / DPO';
  return 'Site • Quero o KONDO';
}

function statusBadgeClass(status) {
  if (status === 'Concluído' || status === 'Qualificado') return 'ka-badge-ok';
  if (status === 'Em contacto') return 'ka-badge-teal';
  if (status === 'Arquivado') return 'ka-badge-navy';
  return 'ka-badge-warn';
}

function buildLeadWhatsAppText(lead) {
  return [
    `Olá ${lead.name}! Aqui é a equipa comercial da GundjaTech / KONDO.`,
    `Recebemos a sua solicitação na plataforma KONDO${lead.roleTitle ? ` (${lead.roleTitle})` : ''}.`,
    'Quando podemos agendar uma demonstração rápida para o seu condomínio?',
  ].join('\n');
}

function statusExcelTone(status) {
  if (status === 'Concluído' || status === 'Qualificado') return 'ok';
  if (status === 'Em contacto') return 'teal';
  if (status === 'Arquivado') return 'navy';
  return 'warn';
}

export function LeadsRequestsView({ searchQuery }) {
  const {
    leads,
    gundjaTechWebhookConfigured,
    refreshLeads,
    updateLeadStatus,
    deleteLead,
    sendWhatsAppAuto,
    notify,
  } = useKondoStore();

  const [statusFilter, setStatusFilter] = useState('Todos');
  const [sourceFilter, setSourceFilter] = useState('Todas');
  const [refreshing, setRefreshing] = useState(false);

  // Notes Modal state
  const [notesTarget, setNotesTarget] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [notesStatus, setNotesStatus] = useState('Em contacto');
  const [savingNotes, setSavingNotes] = useState(false);

  // Delete Confirmation Modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteErr, setDeleteErr] = useState('');
  const [deleting, setDeleting] = useState(false);

  const stats = useMemo(() => {
    const list = leads || [];
    return {
      total: list.length,
      novo: list.filter((l) => (l.status || 'Novo') === 'Novo').length,
      inProgress: list.filter((l) => l.status === 'Em contacto' || l.status === 'Qualificado').length,
      privacy: list.filter((l) => l.source === 'privacy_channel').length,
    };
  }, [leads]);

  const filtered = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return (leads || []).filter((l) => {
      if (statusFilter !== 'Todos' && (l.status || 'Novo') !== statusFilter) return false;
      if (sourceFilter !== 'Todas' && l.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        String(l.name || '').toLowerCase().includes(q) ||
        String(l.email || '').toLowerCase().includes(q) ||
        String(l.phone || '').toLowerCase().includes(q) ||
        String(l.roleTitle || '').toLowerCase().includes(q) ||
        String(l.notes || '').toLowerCase().includes(q)
      );
    });
  }, [leads, statusFilter, sourceFilter, searchQuery]);

  const pagination = usePagination(filtered, { defaultPageSize: 8, pageSizeOptions: [5, 8, 12, 25] });

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshLeads();
    } finally {
      setRefreshing(false);
    }
  };

  const handleWhatsAppReply = async (lead) => {
    const text = buildLeadWhatsAppText(lead);
    const dispatch = await sendWhatsAppAuto({
      phone: lead.phone || '',
      text,
    });
    if (!dispatch?.sent) {
      const url = dispatch?.fallbackUrl || `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      notify(`WhatsApp aberto para responder a ${lead.name}.`, 'info');
    }
  };

  const openNotesModal = (lead) => {
    setNotesTarget(lead);
    setNotesDraft(lead.notes || '');
    setNotesStatus(lead.status || 'Novo');
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    if (!notesTarget || savingNotes) return;
    setSavingNotes(true);
    try {
      const res = await updateLeadStatus(notesTarget.id, notesStatus, notesDraft.trim());
      if (res?.ok) {
        setNotesTarget(null);
      }
    } finally {
      setSavingNotes(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteErr('');
    try {
      const res = await deleteLead(deleteTarget.id);
      if (res?.ok) {
        setDeleteTarget(null);
      } else {
        setDeleteErr(res?.error || 'Não foi possível remover a solicitação.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleExportExcel = () => {
    if (filtered.length === 0) {
      notify('Nenhuma solicitação para exportar no filtro atual.', 'info');
      return;
    }

    const expNew = filtered.filter((l) => (l.status || 'Novo') === 'Novo').length;
    const expInProg = filtered.filter((l) => l.status === 'Em contacto' || l.status === 'Qualificado').length;
    const expPrivacy = filtered.filter((l) => l.source === 'privacy_channel').length;

    downloadKondoExcel({
      filename: `kondo-solicitacoes-gundjatech-${new Date().toISOString().slice(0, 10)}.xlsx`,
      sheetName: 'Solicitações GundjaTech',
      title: 'Solicitações & Leads — Painel GundjaTech',
      subtitle: `Estado: ${statusFilter}  •  Origem: ${sourceFilter === 'Todas' ? 'Todas as origens' : sourceLabel(sourceFilter)}`,
      summary: [
        { label: 'Solicitações Exportadas', value: filtered.length, tone: 'navy' },
        { label: 'Novas (Por Atender)', value: expNew, tone: expNew > 0 ? 'warn' : 'ok' },
        { label: 'Em Contacto / Qualificadas', value: expInProg, tone: 'teal' },
        { label: 'Canal Privacidade / DPO', value: expPrivacy, tone: 'mint' },
      ],
      columns: [
        { header: 'Solicitante', bold: true, minWidth: 22, maxWidth: 28 },
        { header: 'E-mail', minWidth: 24, maxWidth: 32 },
        { header: 'Telefone', minWidth: 18, maxWidth: 22 },
        { header: 'Cargo / Assunto', minWidth: 22, maxWidth: 30 },
        { header: 'Origem', align: 'center', minWidth: 22, maxWidth: 26 },
        { header: 'Data (WAT)', align: 'center', minWidth: 17, maxWidth: 20 },
        { header: 'Estado', align: 'center', minWidth: 15, maxWidth: 18 },
        { header: 'Notas Internas', minWidth: 26, maxWidth: 44 },
      ],
      rows: filtered.map((l) => [
        l.name,
        l.email || '—',
        l.phone || '—',
        l.roleTitle || 'Não especificado',
        { value: sourceLabel(l.source), tone: l.source === 'privacy_channel' ? 'navy' : 'teal' },
        l.createdAt ? formatAngolaDateTime(l.createdAt) : '—',
        { value: l.status || 'Novo', tone: statusExcelTone(l.status || 'Novo') },
        l.notes || '—',
      ]),
    });

    notify(`${filtered.length} solicitação(ões) exportadas em Excel (.xlsx) com identidade KONDO.`, 'info');
  };

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>Solicitações &amp; Leads — Painel GundjaTech</h1>
          <p>
            Exclusivo <strong>Super Admin (GundjaTech)</strong> • Pedidos do formulário{' '}
            <strong>“Quero ter o KONDO!”</strong> e do <strong>Canal de Privacidade / DPO</strong>.
          </p>
        </div>
        <div className="ka-actions-row">
          <span
            className={`ka-badge ${gundjaTechWebhookConfigured ? 'ka-badge-ok' : 'ka-badge-teal'}`}
            style={{ fontSize: '12px' }}
            title="Defina GUNDJATECH_WEBHOOK_URL no Cloudflare Worker para encaminhar automaticamente"
          >
            {gundjaTechWebhookConfigured
              ? 'Webhook GundjaTech: Ativo'
              : 'Webhook externo: Pronto p/ configurar'}
          </span>
          <button type="button" className="ka-btn ka-btn-outline" onClick={handleExportExcel}>
            <FileSpreadsheet size={15} />
            Exportar Excel
          </button>
          <button
            type="button"
            className="ka-btn ka-btn-outline"
            disabled={refreshing}
            onClick={handleRefresh}
          >
            <RefreshCw size={15} />
            {refreshing ? 'A atualizar...' : 'Atualizar'}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="ka-kpi-grid">
        <KpiCard
          label="Total de Solicitações"
          value={stats.total}
          icon={<Inbox />}
          tone="navy"
          meta="Capturadas no Cloudflare D1"
        />
        <KpiCard
          label="Novas (Por Atender)"
          value={stats.novo}
          valueColor={stats.novo > 0 ? '#B45309' : undefined}
          icon={<Clock />}
          tone="warn"
          badge={stats.novo > 0 ? 'Prioridade' : 'Em dia'}
          badgeTone={stats.novo > 0 ? 'warn' : 'ok'}
          meta="Aguardando primeiro contacto"
        />
        <KpiCard
          label="Em Contacto / Qualificadas"
          value={stats.inProgress}
          valueColor="#167C80"
          icon={<CheckCircle2 />}
          tone="teal"
          meta="Funil comercial GundjaTech"
        />
        <KpiCard
          label="Canal Privacidade / DPO"
          value={stats.privacy}
          icon={<ShieldAlert />}
          tone="mint"
          meta="Pedidos Lei n.º 22/11 (APD)"
        />
      </div>

      <section className="ka-card">
        <div className="ka-card-head" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div className="ka-card-title">Caixa de Entrada de Solicitações ({filtered.length})</div>
            <div className="ka-card-sub">
              Acompanhe leads comerciais e reportes de privacidade, registe notas e responda via WhatsApp.
            </div>
          </div>
          <div className="ka-tabs">
            {['Todos', ...LEAD_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                className={`ka-tab${statusFilter === st ? ' active' : ''}`}
                onClick={() => {
                  setStatusFilter(st);
                  pagination.setPage(1);
                }}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            padding: '10px 20px',
            borderBottom: '1px solid var(--kondo-border)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--kondo-text-secondary)' }}>
            Origem:
          </span>
          {[
            { id: 'Todas', label: 'Todas as origens' },
            { id: 'landing_modal', label: 'Site • Quero o KONDO' },
            { id: 'privacy_channel', label: 'Canal Privacidade / DPO' },
          ].map((src) => (
            <button
              key={src.id}
              type="button"
              className={`ka-tab${sourceFilter === src.id ? ' active' : ''}`}
              onClick={() => {
                setSourceFilter(src.id);
                pagination.setPage(1);
              }}
            >
              {src.label}
            </button>
          ))}
        </div>

        <div className="ka-table-wrap">
          <table className="ka-table">
            <thead>
              <tr>
                <th>Solicitante</th>
                <th>Contacto</th>
                <th>Cargo / Assunto &amp; Notas</th>
                <th>Origem</th>
                <th>Data (WAT)</th>
                <th>Estado</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {pagination.paginatedItems.map((lead) => (
                <tr key={lead.id}>
                  <td>
                    <div className="ka-cell-main">{lead.name}</div>
                    <div className="ka-cell-sub">{lead.email}</div>
                  </td>
                  <td className="ka-tabular" style={{ fontWeight: 600 }}>
                    {lead.phone}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, maxWidth: '240px' }}>
                      {lead.roleTitle || 'Não especificado'}
                    </div>
                    {lead.notes && (
                      <div className="ka-cell-sub" style={{ maxWidth: '240px', color: '#167C80' }}>
                        Nota: {lead.notes}
                      </div>
                    )}
                  </td>
                  <td>
                    <span
                      className={`ka-badge ${
                        lead.source === 'privacy_channel' ? 'ka-badge-navy' : 'ka-badge-teal'
                      }`}
                    >
                      {sourceLabel(lead.source)}
                    </span>
                  </td>
                  <td className="ka-tabular" style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                    {lead.createdAt ? formatAngolaDateTime(lead.createdAt) : '—'}
                  </td>
                  <td>
                    <select
                      className="ka-select"
                      aria-label={`Estado de ${lead.name}`}
                      style={{ height: '32px', fontSize: '12px', padding: '0 8px', minWidth: '126px' }}
                      value={lead.status || 'Novo'}
                      onChange={(e) => updateLeadStatus(lead.id, e.target.value)}
                    >
                      {LEAD_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <div style={{ marginTop: '3px' }}>
                      <span className={`ka-badge ${statusBadgeClass(lead.status || 'Novo')}`}>
                        {lead.status || 'Novo'}
                      </span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="ka-btn ka-btn-sm ka-btn-outline"
                        onClick={() => openNotesModal(lead)}
                        title="Registar ou editar notas internas"
                      >
                        <StickyNote size={13} /> Notas
                      </button>
                      <button
                        type="button"
                        className="ka-btn ka-btn-sm ka-btn-mint"
                        onClick={() => handleWhatsAppReply(lead)}
                        title="Responder via WhatsApp"
                      >
                        <MessageCircle size={13} /> WhatsApp
                      </button>
                      <button
                        type="button"
                        className="ka-btn ka-btn-sm ka-btn-danger-outline"
                        aria-label={`Remover solicitação de ${lead.name}`}
                        title="Remover solicitação"
                        onClick={() => {
                          setDeleteErr('');
                          setDeleteTarget(lead);
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: 'var(--kondo-text-secondary)' }}>
                    Nenhuma solicitação recebida neste filtro ainda. Envie um teste pelo botão “Quero o KONDO agora” na Home.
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
          itemLabel="solicitações"
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
        />
      </section>

      {/* Modal de Notas Internas (Comercial / DPO) */}
      {notesTarget && (
        <div
          className="ka-modal-backdrop"
          onClick={() => !savingNotes && setNotesTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Notas de ${notesTarget.name}`}
        >
          <div className="ka-modal" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <div>
                <h3>Notas de Atendimento — {notesTarget.name}</h3>
                <div style={{ fontSize: '12px', color: '#637792', marginTop: '2px' }}>
                  {notesTarget.email} • {notesTarget.phone}
                </div>
              </div>
              <button
                type="button"
                className="ka-modal-close"
                disabled={savingNotes}
                onClick={() => setNotesTarget(null)}
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </div>
            <form className="ka-modal-form" onSubmit={handleSaveNotes}>
              <div className="ka-field">
                <label>Estado do Funil</label>
                <select
                  className="ka-select"
                  value={notesStatus}
                  onChange={(e) => setNotesStatus(e.target.value)}
                >
                  {LEAD_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ka-field">
                <label>Notas internas (GundjaTech / DPO — máx. 400 caracteres)</label>
                <textarea
                  className="ka-input"
                  rows={4}
                  maxLength={400}
                  style={{ height: 'auto', paddingTop: '10px' }}
                  placeholder="Registe detalhes da demonstração, proposta comercial ou resposta ao pedido de privacidade..."
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="ka-modal-foot">
                <button
                  type="button"
                  className="ka-btn ka-btn-outline"
                  disabled={savingNotes}
                  onClick={() => setNotesTarget(null)}
                >
                  Cancelar
                </button>
                <button type="submit" className="ka-btn ka-btn-teal" disabled={savingNotes}>
                  {savingNotes ? 'A guardar...' : 'Guardar Notas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal oficial de confirmação de remoção */}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Remover Solicitação"
        subject={deleteTarget ? `${deleteTarget.name} (${sourceLabel(deleteTarget.source)})` : ''}
        description="Esta solicitação será removida permanentemente da caixa de entrada GundjaTech no Cloudflare D1."
        rules={[
          'A remoção fica registada em audit_logs.',
          'Se preferir manter histórico sem poluir a caixa ativa, altere o estado para “Arquivado”.',
        ]}
        errorMsg={deleteErr}
        submitting={deleting}
        confirmLabel="Remover Solicitação"
        onCancel={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteErr('');
          }
        }}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
