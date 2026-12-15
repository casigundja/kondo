import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Inbox,
  MessageCircle,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Webhook,
} from 'lucide-react';
import { KpiCard } from '../components/KpiCard';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';
import { useKondoStore } from '../store/useKondoStore';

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

function buildWhatsAppUrl(lead) {
  const digits = String(lead.phone || '').replace(/\D/g, '');
  const normalized = digits.startsWith('244') ? digits : digits.length === 9 ? `244${digits}` : digits;
  const text = [
    `Olá ${lead.name}! Aqui é a equipa comercial da GundjaTech / KONDO.`,
    `Recebemos a sua solicitação na plataforma KONDO${lead.roleTitle ? ` (${lead.roleTitle})` : ''}.`,
    'Quando podemos agendar uma demonstração rápida para o seu condomínio?',
  ].join('\n');
  return normalized
    ? `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function LeadsRequestsView({ searchQuery }) {
  const {
    leads,
    gundjaTechWebhookConfigured,
    refreshLeads,
    updateLeadStatus,
    deleteLead,
    notify,
  } = useKondoStore();

  const [statusFilter, setStatusFilter] = useState('Todos');
  const [sourceFilter, setSourceFilter] = useState('Todas');
  const [refreshing, setRefreshing] = useState(false);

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
        String(l.roleTitle || '').toLowerCase().includes(q)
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

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>Solicitações &amp; Leads — Painel GundjaTech</h1>
          <p>
            Todos os pedidos recebidos pelo formulário <strong>“Quero ter o KONDO!”</strong> e pelo{' '}
            <strong>Canal de Privacidade / DPO</strong> chegam aqui em tempo real.
          </p>
        </div>
        <div className="ka-actions-row">
          <span
            className={`ka-badge ${gundjaTechWebhookConfigured ? 'ka-badge-ok' : 'ka-badge-teal'}`}
            style={{ fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            title="Defina GUNDJATECH_WEBHOOK_URL no Cloudflare Worker para encaminhar automaticamente"
          >
            <Webhook size={14} style={{ display: 'inline' }} />
            {gundjaTechWebhookConfigured
              ? 'Webhook GundjaTech: Ativo'
              : 'Webhook externo: Pronto p/ configurar'}
          </span>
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
        <div className="ka-card-head">
          <div>
            <div className="ka-card-title">Caixa de Entrada de Solicitações ({filtered.length})</div>
            <div className="ka-card-sub">
              Acompanhe leads comerciais e reportes de privacidade, responda via WhatsApp e atualize o estado.
            </div>
          </div>
          <div className="ka-tabs">
            {['Todos', ...LEAD_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                className={`ka-tab${statusFilter === st ? ' active' : ''}`}
                onClick={() => setStatusFilter(st)}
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
              onClick={() => setSourceFilter(src.id)}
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
                <th>Cargo / Assunto</th>
                <th>Origem</th>
                <th>Data</th>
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
                    {String(lead.createdAt || '').slice(0, 16).replace('T', ' ')}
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
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <a
                        href={buildWhatsAppUrl(lead)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ka-btn ka-btn-sm ka-btn-mint"
                        style={{ textDecoration: 'none' }}
                        onClick={() => notify(`WhatsApp aberto para responder a ${lead.name}.`, 'info')}
                        title="Responder via WhatsApp"
                      >
                        <MessageCircle size={13} /> WhatsApp
                      </a>
                      <button
                        type="button"
                        className="ka-btn ka-btn-sm ka-btn-danger-outline"
                        aria-label={`Remover solicitação de ${lead.name}`}
                        title="Remover solicitação"
                        onClick={() => {
                          if (window.confirm(`Remover permanentemente a solicitação de ${lead.name}?`)) {
                            deleteLead(lead.id);
                          }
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
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          pageSizeOptions={pagination.pageSizeOptions}
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
        />
      </section>
    </>
  );
}
