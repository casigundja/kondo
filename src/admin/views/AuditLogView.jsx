import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  FileSpreadsheet,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { KpiCard } from '../components/KpiCard';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';
import { getRoleConfig } from '../rbac/roles';
import { useKondoStore } from '../store/useKondoStore';
import { normalizeUtcIso } from '../utils/angolaTime';
import { downloadKondoExcel } from '../utils/kondoExcel';

const ACTION_META = {
  LOGIN: { label: 'Login autenticado', category: 'auth', tone: 'teal' },
  REGISTER_RESIDENT: { label: 'Auto-registo de morador', category: 'team', tone: 'mint' },
  CREATE_ORGANIZATION: { label: 'Administradora criada', category: 'condos', tone: 'ok' },
  UPDATE_ORGANIZATION: { label: 'Administradora editada', category: 'condos', tone: 'teal' },
  CREATE_CONDOMINIUM: { label: 'Condomínio criado', category: 'condos', tone: 'ok' },
  UPDATE_CONDOMINIUM: { label: 'Condomínio editado', category: 'condos', tone: 'teal' },
  ARCHIVE_CONDOMINIUM: { label: 'Condomínio arquivado', category: 'condos', tone: 'warn' },
  RESTORE_CONDOMINIUM: { label: 'Condomínio reativado', category: 'condos', tone: 'ok' },
  DELETE_CONDOMINIUM: { label: 'Condomínio eliminado', category: 'condos', tone: 'err' },
  TOGGLE_MODULE: { label: 'Módulo alterado', category: 'condos', tone: 'navy' },
  CREATE_TEAM_USER: { label: 'Utilizador criado', category: 'team', tone: 'ok' },
  UPDATE_TEAM_USER: { label: 'Utilizador editado', category: 'team', tone: 'teal' },
  TOGGLE_USER_ACTIVE: { label: 'Estado da conta alterado', category: 'team', tone: 'warn' },
  RESET_USER_PASSWORD: { label: 'Palavra-passe redefinida', category: 'auth', tone: 'warn' },
  DELETE_TEAM_USER: { label: 'Utilizador eliminado', category: 'team', tone: 'err' },
  CREATE_RESIDENT: { label: 'Morador registado', category: 'team', tone: 'ok' },
  UPDATE_RESIDENT: { label: 'Morador editado', category: 'team', tone: 'teal' },
  TOGGLE_BIOMETRIC: { label: 'Biometria atualizada', category: 'team', tone: 'mint' },
  DELETE_RESIDENT: { label: 'Morador eliminado', category: 'team', tone: 'err' },
  CREATE_INVOICE: { label: 'Cobrança Kz emitida', category: 'finance', tone: 'teal' },
  EMIT_BATCH_BILLING: { label: 'Lote mensal emitido', category: 'finance', tone: 'navy' },
  EMIT_BATCH_INVOICES: { label: 'Lote mensal emitido', category: 'finance', tone: 'navy' },
  UPDATE_INVOICE_STATUS: { label: 'Estado de quota alterado', category: 'finance', tone: 'ok' },
  EMIS_GPO_INITIATE: { label: 'Pedido EMIS GPO iniciado', category: 'finance', tone: 'teal' },
  EMIS_GPO_WEBHOOK_PAID: { label: 'Pagamento EMIS GPO confirmado', category: 'finance', tone: 'ok' },
  SUBMIT_PAYMENT_PROOF: { label: 'Comprovativo submetido', category: 'finance', tone: 'warn' },
  APPROVE_PAYMENT_PROOF: { label: 'Pagamento validado', category: 'finance', tone: 'ok' },
  REJECT_PAYMENT_PROOF: { label: 'Comprovativo rejeitado', category: 'finance', tone: 'err' },
  CREATE_ACCESS_PASS: { label: 'Passe QR gerado', category: 'ops', tone: 'mint' },
  UPDATE_ACCESS_STATUS: { label: 'Movimento na portaria', category: 'ops', tone: 'teal' },
  CREATE_ACCESS_TERMINAL: { label: 'Terminal físico registado', category: 'ops', tone: 'navy' },
  CREATE_RESERVATION: { label: 'Reserva criada', category: 'ops', tone: 'teal' },
  UPDATE_RESERVATION_STATUS: { label: 'Decisão em reserva', category: 'ops', tone: 'ok' },
  CREATE_TICKET: { label: 'Manutenção aberta', category: 'ops', tone: 'warn' },
  CYCLE_TICKET: { label: 'Estado de manutenção alterado', category: 'ops', tone: 'teal' },
  CYCLE_TICKET_STATUS: { label: 'Estado de manutenção alterado', category: 'ops', tone: 'teal' },
  DELETE_TICKET: { label: 'Manutenção eliminada', category: 'ops', tone: 'err' },
  CREATE_ANNOUNCEMENT: { label: 'Comunicado publicado', category: 'ops', tone: 'navy' },
  REQUEST_SERVICE: { label: 'Ordem KONDO Services', category: 'ops', tone: 'teal' },
  CREATE_SERVICE_PROVIDER: { label: 'Fornecedor adicionado', category: 'ops', tone: 'ok' },
  UPDATE_SERVICE_PROVIDER: { label: 'Fornecedor editado', category: 'ops', tone: 'teal' },
  DELETE_SERVICE_PROVIDER: { label: 'Fornecedor removido', category: 'ops', tone: 'err' },
  SEND_WHATSAPP_AUTO: { label: 'WhatsApp automático enviado', category: 'ops', tone: 'mint' },
  CREATE_PARCEL: { label: 'Encomenda registada', category: 'ops', tone: 'teal' },
  DELIVER_PARCEL: { label: 'Encomenda entregue', category: 'ops', tone: 'ok' },
  CREATE_ASSEMBLY: { label: 'Assembleia criada', category: 'condos', tone: 'navy' },
  VOTE_ASSEMBLY: { label: 'Voto em assembleia', category: 'condos', tone: 'mint' },
  CLOSE_ASSEMBLY: { label: 'Assembleia encerrada', category: 'condos', tone: 'warn' },
  CREATE_DOCUMENT: { label: 'Documento publicado', category: 'condos', tone: 'ok' },
  DELETE_DOCUMENT: { label: 'Documento removido', category: 'condos', tone: 'err' },
  UPDATE_LEAD_STATUS: { label: 'Solicitação atualizada', category: 'ops', tone: 'teal' },
  DELETE_LEAD: { label: 'Solicitação removida', category: 'ops', tone: 'err' },
};

const ENTITY_LABELS = {
  user_profiles: 'Utilizadores',
  residents: 'Moradores',
  condominiums: 'Condomínios',
  organizations: 'Administradoras',
  invoices: 'Quotas & KONDO Pay',
  payment_transactions: 'Transações Pay',
  access_logs: 'Portaria & Acessos',
  access_terminals: 'Terminais Físicos',
  parcels: 'Encomendas',
  reservations: 'Reservas',
  tickets: 'Manutenção',
  announcements: 'Comunicados',
  assemblies: 'Assembleias',
  condo_documents: 'Documentos',
  service_providers: 'KONDO Services',
  notifications: 'Notificações',
  leads: 'Solicitações GundjaTech',
};

const CATEGORY_TABS = [
  { id: 'ALL', label: 'Todos' },
  { id: 'team', label: 'Equipa & Moradores' },
  { id: 'condos', label: 'Condomínios' },
  { id: 'finance', label: 'KONDO Pay' },
  { id: 'auth', label: 'Segurança & Login' },
  { id: 'ops', label: 'Operação' },
];

function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function formatAngolaAuditDateTime(value) {
  const iso = normalizeUtcIso(value);
  if (!iso) return String(value || '—');
  const wat = new Date(new Date(iso).getTime() + 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(wat.getUTCDate())}/${pad(wat.getUTCMonth() + 1)}/${wat.getUTCFullYear()} ${pad(wat.getUTCHours())}:${pad(wat.getUTCMinutes())}`;
}

function summarizeMetadata(meta) {
  if (!meta || typeof meta !== 'object') return '—';
  const parts = [];
  if (meta.name) parts.push(meta.name);
  if (meta.code) parts.push(`Cód. ${meta.code}`);
  if (meta.unit) parts.push(meta.unit);
  if (meta.email) parts.push(meta.email);
  if (meta.role) parts.push(getRoleConfig(meta.role).shortLabel);
  if (meta.moduleKey) parts.push(`Módulo: ${meta.moduleKey} (${meta.enabled ? 'Ativo' : 'Desativado'})`);
  if (meta.status) parts.push(`Estado: ${meta.status}`);
  if (meta.paymentMethod) parts.push(`Canal: ${meta.paymentMethod}`);
  if (meta.reference) parts.push(`Ref.: ${meta.reference}`);
  if (meta.biometricStatus) parts.push(`Biometria: ${meta.biometricStatus}`);
  if (typeof meta.isActive === 'boolean') parts.push(meta.isActive ? 'Conta reativada' : 'Conta bloqueada');
  if (meta.count) parts.push(`${meta.count} faturas`);
  if (meta.amountKz) parts.push(`${Number(meta.amountKz).toLocaleString('pt-PT')} Kz`);
  else if (meta.monthlyFeeKz) parts.push(`Quota ${Number(meta.monthlyFeeKz).toLocaleString('pt-PT')} Kz`);
  return parts.length > 0 ? parts.join(' • ') : 'Registo de auditoria gravado';
}

export function AuditLogView({ searchQuery }) {
  const { activeOrg, activeRole, orgCondominiums, auditLogs, refreshAuditLogs, notify } = useKondoStore();
  const isSuperAdmin = activeRole === 'SUPER_ADMIN';

  const [catFilter, setCatFilter] = useState('ALL');
  const [condoFilter, setCondoFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [periodFilter, setPeriodFilter] = useState('ALL'); // 'ALL' | 'TODAY' | '7D' | '30D'
  const [refreshing, setRefreshing] = useState(false);

  // Pull fresh events silently from Cloudflare D1 whenever opening Auditoria
  useEffect(() => {
    refreshAuditLogs({ silent: true });
  }, [refreshAuditLogs]);

  const enriched = useMemo(() => {
    const visible = isSuperAdmin
      ? auditLogs
      : auditLogs.filter((l) => l.actorRole !== 'SUPER_ADMIN');
    return visible.map((log) => {
      const meta = ACTION_META[log.action] || {
        label: log.action,
        category: 'ops',
        tone: 'navy',
      };
      const normIso = normalizeUtcIso(log.createdAt);
      return {
        ...log,
        normIso,
        tsMs: normIso ? new Date(normIso).getTime() : 0,
        actionLabel: meta.label,
        entityLabel: ENTITY_LABELS[log.entityType] || log.entityType,
        category: meta.category,
        tone: meta.tone,
        details: summarizeMetadata(log.metadata),
      };
    });
  }, [auditLogs, isSuperAdmin]);

  const counts = useMemo(() => {
    const map = { ALL: enriched.length, team: 0, condos: 0, finance: 0, auth: 0, ops: 0 };
    enriched.forEach((l) => {
      if (map[l.category] !== undefined) map[l.category] += 1;
    });
    return map;
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    const nowMs = Date.now();
    const watNow = new Date(nowMs + 60 * 60 * 1000);
    const todayStartUtcMs =
      Date.UTC(watNow.getUTCFullYear(), watNow.getUTCMonth(), watNow.getUTCDate()) - 60 * 60 * 1000;

    return enriched.filter((l) => {
      if (catFilter !== 'ALL' && l.category !== catFilter) return false;
      if (condoFilter !== 'ALL' && l.condominium_id !== condoFilter) return false;
      if (roleFilter !== 'ALL' && l.actorRole !== roleFilter) return false;
      if (periodFilter === 'TODAY' && l.tsMs < todayStartUtcMs) return false;
      if (periodFilter === '7D' && l.tsMs < nowMs - 7 * 86400 * 1000) return false;
      if (periodFilter === '30D' && l.tsMs < nowMs - 30 * 86400 * 1000) return false;
      if (!q) return true;
      return (
        l.actionLabel.toLowerCase().includes(q) ||
        l.entityLabel.toLowerCase().includes(q) ||
        l.actorName.toLowerCase().includes(q) ||
        l.actorEmail.toLowerCase().includes(q) ||
        l.condoName.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q)
      );
    });
  }, [enriched, catFilter, condoFilter, roleFilter, periodFilter, searchQuery]);

  const pagination = usePagination(filtered, { defaultPageSize: 10, pageSizeOptions: [8, 10, 20, 50] });

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAuditLogs({ silent: false });
    } finally {
      setRefreshing(false);
    }
  };

  const handleExportExcel = () => {
    if (filtered.length === 0) {
      notify?.('Nenhum evento de auditoria para exportar no filtro atual.', 'info');
      return;
    }

    const catLabel = CATEGORY_TABS.find((t) => t.id === catFilter)?.label || 'Todos';
    const condoLabel =
      condoFilter === 'ALL'
        ? 'Todos os condomínios'
        : orgCondominiums.find((c) => c.id === condoFilter)?.name || 'Condomínio';
    const periodLabel =
      periodFilter === 'TODAY'
        ? 'Hoje (WAT)'
        : periodFilter === '7D'
        ? 'Últimos 7 dias'
        : periodFilter === '30D'
        ? 'Últimos 30 dias'
        : 'Todo o histórico';

    const expTeam = filtered.filter((l) => l.category === 'team').length;
    const expCondos = filtered.filter((l) => l.category === 'condos').length;
    const expFinAuth = filtered.filter((l) => l.category === 'finance' || l.category === 'auth').length;

    downloadKondoExcel({
      filename: `kondo-auditoria-${String(activeOrg.slug || 'kondo')}-${new Date().toISOString().slice(0, 10)}.xlsx`,
      sheetName: 'Auditoria KONDO',
      title: `Registo de Auditoria — ${activeOrg.name}`,
      subtitle: `${condoLabel}  •  Categoria: ${catLabel}  •  Período: ${periodLabel}`,
      summary: [
        { label: 'Eventos Exportados', value: filtered.length, tone: 'navy' },
        { label: 'Equipa & Moradores', value: expTeam, tone: 'teal' },
        { label: 'Condomínios & Módulos', value: expCondos, tone: 'mint' },
        { label: 'Financeiro & Segurança', value: expFinAuth, tone: 'ok' },
      ],
      columns: [
        { header: 'Data & Hora (WAT)', align: 'center', minWidth: 19, maxWidth: 21 },
        { header: 'Ação Executada', minWidth: 24, maxWidth: 30 },
        { header: 'Módulo', minWidth: 18, maxWidth: 22 },
        { header: 'Responsável', bold: true, minWidth: 22, maxWidth: 28 },
        { header: 'Perfil', align: 'center', minWidth: 16, maxWidth: 20 },
        { header: 'E-mail', minWidth: 26, maxWidth: 32 },
        { header: 'Condomínio / Escopo', minWidth: 24, maxWidth: 30 },
        { header: 'Detalhes Registados', minWidth: 28, maxWidth: 46 },
      ],
      rows: filtered.map((l) => [
        formatAngolaAuditDateTime(l.createdAt),
        { value: l.actionLabel, tone: l.tone },
        l.entityLabel,
        l.actorName,
        getRoleConfig(l.actorRole).shortLabel,
        l.actorEmail || '—',
        l.condoName,
        l.details,
      ]),
    });

    notify?.(`${pluralize(filtered.length, 'evento exportado', 'eventos exportados')} em Excel (.xlsx) com identidade KONDO.`, 'info');
  };

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>Registo de Auditoria — {activeOrg.name}</h1>
          <p>
            Rastro completo e imutável no Cloudflare D1 (Hora de Angola • <strong>WAT</strong>) de quem criou, editou, bloqueou, liquidou ou excluiu dados.
          </p>
        </div>
        <div className="ka-actions-row">
          <button type="button" className="ka-btn ka-btn-outline" onClick={handleExportExcel}>
            <FileSpreadsheet size={15} />
            Exportar Excel
          </button>
          <button type="button" className="ka-btn ka-btn-outline" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw size={15} />
            {refreshing ? 'A atualizar...' : 'Atualizar Registos'}
          </button>
        </div>
      </div>

      {/* 4 Standardized Compact KPI Cards */}
      <div className="ka-kpi-grid">
        <KpiCard
          label="Eventos Registados"
          value={counts.ALL}
          icon={<ScrollText />}
          tone="navy"
          meta="Últimos 200 eventos da administradora"
        />
        <KpiCard
          label="Equipa & Moradores"
          value={counts.team}
          icon={<Users />}
          tone="teal"
          meta="Cadastros, edições, bloqueios e eliminações"
        />
        <KpiCard
          label="Condomínios & Módulos"
          value={counts.condos}
          icon={<Building2 />}
          tone="mint"
          meta="Criação, edição, arquivamento e módulos"
        />
        <KpiCard
          label="Financeiro & Segurança"
          value={counts.finance + counts.auth}
          icon={<ShieldCheck />}
          tone="ok"
          meta={`${counts.finance} Pay • ${counts.auth} acessos/palavras-passe`}
        />
      </div>

      <section className="ka-card">
        <div className="ka-card-head" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div className="ka-filter-bar">
            <div className="ka-tabs" role="tablist">
              {CATEGORY_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`ka-tab${catFilter === t.id ? ' active' : ''}`}
                  onClick={() => {
                    setCatFilter(t.id);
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
              aria-label="Filtrar auditoria por condomínio"
            >
              <option value="ALL">Todos os condomínios</option>
              {orgCondominiums.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              className="ka-select"
              style={{ height: '36px', fontSize: '12.5px' }}
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                pagination.setPage(1);
              }}
              aria-label="Filtrar auditoria por perfil"
            >
              <option value="ALL">Todos os perfis</option>
              {isSuperAdmin && <option value="SUPER_ADMIN">Super Admin</option>}
              <option value="TENANT_ADMIN">KONDO Admin</option>
              <option value="CONDO_MANAGER">KONDO Síndico</option>
              <option value="STAFF_CONCIERGE">Portaria (Access)</option>
              <option value="RESIDENT_OWNER">KONDO Morador</option>
            </select>

            <select
              className="ka-select"
              style={{ height: '36px', fontSize: '12.5px' }}
              value={periodFilter}
              onChange={(e) => {
                setPeriodFilter(e.target.value);
                pagination.setPage(1);
              }}
              aria-label="Filtrar auditoria por período"
            >
              <option value="ALL">Todo o histórico</option>
              <option value="TODAY">Hoje (WAT)</option>
              <option value="7D">Últimos 7 dias</option>
              <option value="30D">Últimos 30 dias</option>
            </select>
          </div>
          <span className="ka-badge ka-badge-navy">
            {pluralize(filtered.length, 'evento', 'eventos')}
          </span>
        </div>

        <div className="ka-table-wrap">
          <table className="ka-table">
            <thead>
              <tr>
                <th>Data &amp; Hora (WAT)</th>
                <th>Ação Executada</th>
                <th>Responsável &amp; Perfil</th>
                <th>Condomínio / Escopo</th>
                <th>Detalhes Registados</th>
              </tr>
            </thead>
            <tbody>
              {pagination.paginatedItems.map((l) => {
                const roleCfg = getRoleConfig(l.actorRole);
                return (
                  <tr key={l.id}>
                    <td className="ka-tabular" style={{ whiteSpace: 'nowrap', fontSize: '12px', fontWeight: 700, color: '#536379' }}>
                      {formatAngolaAuditDateTime(l.createdAt)}
                    </td>
                    <td>
                      <span className={`ka-badge ka-badge-${l.tone}`}>{l.actionLabel}</span>
                      <div className="ka-cell-sub">{l.entityLabel}</div>
                    </td>
                    <td>
                      <div className="ka-cell-main" style={{ fontSize: '13px' }}>{l.actorName}</div>
                      <div className="ka-cell-sub">
                        {roleCfg.shortLabel}
                        {l.actorEmail ? ` • ${l.actorEmail}` : ''}
                      </div>
                    </td>
                    <td>
                      <div className="ka-cell-main" style={{ fontSize: '12.5px' }}>{l.condoName}</div>
                    </td>
                    <td style={{ fontSize: '12.5px', color: '#424F60', maxWidth: '300px' }}>
                      {l.details}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: '#637792' }}>
                    Nenhum evento de auditoria encontrado para os filtros aplicados.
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
          itemLabel="eventos"
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
        />
      </section>
    </>
  );
}
