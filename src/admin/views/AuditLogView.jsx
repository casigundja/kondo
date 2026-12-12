import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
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

const ACTION_META = {
  LOGIN: { label: 'Login autenticado', category: 'auth', tone: 'teal' },
  REGISTER_RESIDENT: { label: 'Auto-registo de morador', category: 'team', tone: 'mint' },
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
  CREATE_ACCESS_PASS: { label: 'Passe QR gerado', category: 'ops', tone: 'mint' },
  UPDATE_ACCESS_STATUS: { label: 'Movimento na portaria', category: 'ops', tone: 'teal' },
  CREATE_RESERVATION: { label: 'Reserva criada', category: 'ops', tone: 'teal' },
  UPDATE_RESERVATION_STATUS: { label: 'Decisão em reserva', category: 'ops', tone: 'ok' },
  CREATE_TICKET: { label: 'Manutenção aberta', category: 'ops', tone: 'warn' },
  CYCLE_TICKET: { label: 'Estado de manutenção alterado', category: 'ops', tone: 'teal' },
  CYCLE_TICKET_STATUS: { label: 'Estado de manutenção alterado', category: 'ops', tone: 'teal' },
  CREATE_ANNOUNCEMENT: { label: 'Comunicado publicado', category: 'ops', tone: 'navy' },
  REQUEST_SERVICE: { label: 'Ordem KONDO Services', category: 'ops', tone: 'teal' },
  UPDATE_SERVICE_PROVIDER: { label: 'Fornecedor editado', category: 'ops', tone: 'teal' },
  CREATE_PARCEL: { label: 'Encomenda registada', category: 'ops', tone: 'teal' },
  DELIVER_PARCEL: { label: 'Encomenda entregue', category: 'ops', tone: 'ok' },
  CREATE_ASSEMBLY: { label: 'Assembleia criada', category: 'condos', tone: 'navy' },
  VOTE_ASSEMBLY: { label: 'Voto em assembleia', category: 'condos', tone: 'mint' },
  CLOSE_ASSEMBLY: { label: 'Assembleia encerrada', category: 'condos', tone: 'warn' },
  CREATE_DOCUMENT: { label: 'Documento publicado', category: 'condos', tone: 'ok' },
  DELETE_DOCUMENT: { label: 'Documento removido', category: 'condos', tone: 'err' },
};

const CATEGORY_TABS = [
  { id: 'ALL', label: 'Todos' },
  { id: 'team', label: 'Equipa & Moradores' },
  { id: 'condos', label: 'Condomínios' },
  { id: 'finance', label: 'KONDO Pay' },
  { id: 'auth', label: 'Segurança & Login' },
  { id: 'ops', label: 'Operação' },
];

function formatDateTime(iso) {
  try {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return String(iso || '');
  }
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
  if (meta.biometricStatus) parts.push(`Biometria: ${meta.biometricStatus}`);
  if (typeof meta.isActive === 'boolean') parts.push(meta.isActive ? 'Conta reativada' : 'Conta bloqueada');
  if (meta.count) parts.push(`${meta.count} faturas`);
  if (meta.monthlyFeeKz) parts.push(`Quota ${Number(meta.monthlyFeeKz).toLocaleString('pt-PT')} Kz`);
  return parts.length > 0 ? parts.join(' • ') : 'Registo de auditoria gravado';
}

export function AuditLogView({ searchQuery }) {
  const { activeOrg, orgCondominiums, auditLogs, refreshAuditLogs } = useKondoStore();
  const [catFilter, setCatFilter] = useState('ALL');
  const [condoFilter, setCondoFilter] = useState('ALL');
  const [refreshing, setRefreshing] = useState(false);

  // Pull fresh events from Cloudflare D1 whenever opening Auditoria
  useEffect(() => {
    refreshAuditLogs();
  }, [refreshAuditLogs]);

  const enriched = useMemo(
    () =>
      auditLogs.map((log) => {
        const meta = ACTION_META[log.action] || {
          label: log.action,
          category: 'ops',
          tone: 'navy',
        };
        return {
          ...log,
          actionLabel: meta.label,
          category: meta.category,
          tone: meta.tone,
          details: summarizeMetadata(log.metadata),
        };
      }),
    [auditLogs]
  );

  const counts = useMemo(() => {
    const map = { ALL: enriched.length, team: 0, condos: 0, finance: 0, auth: 0, ops: 0 };
    enriched.forEach((l) => {
      if (map[l.category] !== undefined) map[l.category] += 1;
    });
    return map;
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return enriched.filter((l) => {
      if (catFilter !== 'ALL' && l.category !== catFilter) return false;
      if (condoFilter !== 'ALL' && l.condominium_id !== condoFilter) return false;
      if (!q) return true;
      return (
        l.actionLabel.toLowerCase().includes(q) ||
        l.actorName.toLowerCase().includes(q) ||
        l.actorEmail.toLowerCase().includes(q) ||
        l.condoName.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q)
      );
    });
  }, [enriched, catFilter, condoFilter, searchQuery]);

  const pagination = usePagination(filtered, { defaultPageSize: 10, pageSizeOptions: [8, 10, 20, 50] });

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAuditLogs();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>Registo de Auditoria — {activeOrg.name}</h1>
          <p>
            Rastro completo e imutável no Cloudflare D1 de quem criou, editou, bloqueou, liquidou ou excluiu dados na plataforma.
          </p>
        </div>
        <button type="button" className="ka-btn ka-btn-outline" onClick={handleRefresh} disabled={refreshing}>
          <RefreshCw size={15} />
          {refreshing ? 'A atualizar...' : 'Atualizar Registos'}
        </button>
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
        <div className="ka-card-head">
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
          </div>
          <span className="ka-badge ka-badge-navy">{filtered.length} eventos</span>
        </div>

        <div className="ka-table-wrap">
          <table className="ka-table">
            <thead>
              <tr>
                <th>Data &amp; Hora</th>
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
                      {formatDateTime(l.createdAt)}
                    </td>
                    <td>
                      <span className={`ka-badge ka-badge-${l.tone}`}>{l.actionLabel}</span>
                      <div className="ka-cell-sub">{l.entityType}</div>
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
