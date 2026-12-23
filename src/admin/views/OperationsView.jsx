import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Megaphone,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { KpiCard } from '../components/KpiCard';
import { Pagination } from '../components/Pagination';
import { formatKz } from '../data/mockTenants';
import { usePagination } from '../hooks/usePagination';
import { useKondoStore } from '../store/useKondoStore';
import { downloadKondoExcel } from '../utils/kondoExcel';

const PRIORITY_RANK = { Alta: 0, Média: 1, Baixa: 2 };

function formatDatePt(isoDate) {
  const raw = String(isoDate || '').trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return raw || '—';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function OperationsView({ searchQuery, onOpenModal }) {
  const {
    activeRole,
    activeCondo,
    roleConfig,
    reservations,
    tickets,
    announcements,
    updateReservationStatus,
    cycleTicketStatus,
    deleteTicket,
    notify,
  } = useKondoStore();

  const isConcierge = activeRole === 'STAFF_CONCIERGE';
  const canDeleteTicket =
    activeRole === 'SUPER_ADMIN' ||
    activeRole === 'TENANT_ADMIN' ||
    activeRole === 'CONDO_MANAGER';

  const [subTab, setSubTab] = useState('tickets');
  // Padrão limpo: fila diária mostra apenas ordens Ativas (Aberta + Em andamento);
  // ordens Concluídas ficam preservadas no Histórico ("Concluída" / "Todas").
  const [ticketStatusFilter, setTicketStatusFilter] = useState('Ativas');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState('Todas');
  const [resStatusFilter, setResStatusFilter] = useState('Todas');

  const [reopenTarget, setReopenTarget] = useState(null);
  const [reopening, setReopening] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteErr, setDeleteErr] = useState('');
  const [deleting, setDeleting] = useState(false);

  const reservationsEnabled = activeCondo?.modules?.reservations !== false;
  const effectiveSubTab = !reservationsEnabled && subTab === 'reservations' ? 'tickets' : subTab;

  const q = (searchQuery || '').trim().toLowerCase();

  const ticketStats = useMemo(() => {
    const open = tickets.filter((t) => t.status === 'Aberta').length;
    const inProgress = tickets.filter((t) => t.status === 'Em andamento').length;
    const done = tickets.filter((t) => t.status === 'Concluída').length;
    const highActive = tickets.filter((t) => t.status !== 'Concluída' && t.priority === 'Alta').length;
    return {
      total: tickets.length,
      active: open + inProgress,
      open,
      inProgress,
      done,
      highActive,
    };
  }, [tickets]);

  const resStats = useMemo(() => {
    return {
      total: reservations.length,
      pending: reservations.filter((r) => r.status === 'Pendente').length,
      confirmed: reservations.filter((r) => r.status === 'Confirmada').length,
      rejected: reservations.filter((r) => r.status === 'Recusada').length,
    };
  }, [reservations]);

  const filteredTickets = useMemo(() => {
    const list = tickets.filter((t) => {
      if (ticketStatusFilter === 'Ativas') {
        if (t.status === 'Concluída') return false;
      } else if (ticketStatusFilter !== 'Todas' && t.status !== ticketStatusFilter) {
        return false;
      }
      if (ticketPriorityFilter !== 'Todas' && t.priority !== ticketPriorityFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q) ||
        t.assignee.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q)
      );
    });
    // Na fila ativa, prioriza urgência (Alta → Média → Baixa)
    if (ticketStatusFilter === 'Ativas') {
      return [...list].sort(
        (a, b) => (PRIORITY_RANK[a.priority] ?? 3) - (PRIORITY_RANK[b.priority] ?? 3)
      );
    }
    return list;
  }, [tickets, ticketStatusFilter, ticketPriorityFilter, q]);

  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      if (resStatusFilter !== 'Todas' && r.status !== resStatusFilter) return false;
      if (!q) return true;
      return (
        r.area.toLowerCase().includes(q) ||
        r.residentName.toLowerCase().includes(q) ||
        r.unit.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
      );
    });
  }, [reservations, resStatusFilter, q]);

  const filteredAnnouncements = useMemo(() => {
    if (!q) return announcements;
    return announcements.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.body.toLowerCase().includes(q) ||
        a.channel.toLowerCase().includes(q)
    );
  }, [announcements, q]);

  const ticketsPg = usePagination(filteredTickets, { defaultPageSize: 8, pageSizeOptions: [5, 8, 12, 25] });
  const reservationsPg = usePagination(filteredReservations, { defaultPageSize: 8, pageSizeOptions: [5, 8, 12, 25] });

  const handleExportExcel = () => {
    if (effectiveSubTab === 'reservations' && reservationsEnabled) {
      if (filteredReservations.length === 0) {
        notify?.('Nenhuma reserva para exportar no filtro atual.', 'info');
        return;
      }
      downloadKondoExcel({
        filename: `kondo-reservas-${String(activeCondo.code || 'kondo').toLowerCase()}-${new Date().toISOString().slice(0, 10)}.xlsx`,
        sheetName: 'Reservas KONDO',
        title: `Reservas de Áreas Comuns — ${activeCondo.name}`,
        subtitle: `Estado: ${resStatusFilter}`,
        summary: [
          { label: 'Reservas Exportadas', value: filteredReservations.length, tone: 'navy' },
          { label: 'Pendentes', value: filteredReservations.filter((r) => r.status === 'Pendente').length, tone: 'warn' },
          { label: 'Confirmadas', value: filteredReservations.filter((r) => r.status === 'Confirmada').length, tone: 'ok' },
          { label: 'Recusadas', value: filteredReservations.filter((r) => r.status === 'Recusada').length, tone: 'navy' },
        ],
        columns: [
          { header: 'Área Comum', bold: true, minWidth: 24, maxWidth: 30 },
          { header: 'Morador', bold: true, minWidth: 22, maxWidth: 28 },
          { header: 'Fracção', minWidth: 18, maxWidth: 24 },
          { header: 'Data', align: 'center', minWidth: 14, maxWidth: 16 },
          { header: 'Horário', align: 'center', minWidth: 16, maxWidth: 20 },
          { header: 'Taxa (Kz)', type: 'currency', sum: true, minWidth: 20, maxWidth: 26 },
          { header: 'Estado', align: 'center', minWidth: 15, maxWidth: 18 },
        ],
        rows: filteredReservations.map((r) => [
          r.area,
          r.residentName,
          r.unit,
          formatDatePt(r.date),
          r.slot,
          Number(r.feeKz || 0),
          { value: r.status, tone: r.status === 'Confirmada' ? 'ok' : r.status === 'Pendente' ? 'warn' : 'navy' },
        ]),
        totalsLabel: `TOTAL TAXAS (${filteredReservations.length} reservas)`,
      });
      notify?.(`${filteredReservations.length} reserva(s) exportadas em Excel (.xlsx).`, 'info');
      return;
    }

    if (filteredTickets.length === 0) {
      notify?.('Nenhuma ordem de manutenção para exportar no filtro atual.', 'info');
      return;
    }
    downloadKondoExcel({
      filename: `kondo-manutencoes-${String(activeCondo.code || 'kondo').toLowerCase()}-${new Date().toISOString().slice(0, 10)}.xlsx`,
      sheetName: 'Manutenções KONDO',
      title: `Ordens de Manutenção & Ocorrências — ${activeCondo.name}`,
      subtitle: `Filtro: ${ticketStatusFilter}  •  Prioridade: ${ticketPriorityFilter}`,
      summary: [
        { label: 'Ordens Exportadas', value: filteredTickets.length, tone: 'navy' },
        { label: 'Abertas', value: filteredTickets.filter((t) => t.status === 'Aberta').length, tone: 'teal' },
        { label: 'Em Andamento', value: filteredTickets.filter((t) => t.status === 'Em andamento').length, tone: 'warn' },
        { label: 'Concluídas', value: filteredTickets.filter((t) => t.status === 'Concluída').length, tone: 'ok' },
      ],
      columns: [
        { header: 'Descrição', bold: true, minWidth: 28, maxWidth: 38 },
        { header: 'Local', minWidth: 22, maxWidth: 30 },
        { header: 'Categoria', minWidth: 18, maxWidth: 24 },
        { header: 'Responsável', minWidth: 22, maxWidth: 28 },
        { header: 'Abertura', align: 'center', minWidth: 14, maxWidth: 16 },
        { header: 'Prioridade', align: 'center', minWidth: 14, maxWidth: 18 },
        { header: 'Estado', align: 'center', minWidth: 16, maxWidth: 20 },
      ],
      rows: filteredTickets.map((t) => [
        t.title,
        t.location,
        t.category,
        t.assignee,
        formatDatePt(t.createdAt),
        { value: t.priority, tone: t.priority === 'Alta' ? 'navy' : 'warn' },
        { value: t.status, tone: t.status === 'Concluída' ? 'ok' : t.status === 'Em andamento' ? 'warn' : 'teal' },
      ]),
    });
    notify?.(`${filteredTickets.length} ordem(ns) de manutenção exportadas em Excel (.xlsx).`, 'info');
  };

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>{isConcierge ? 'KONDO Access — Ocorrências & Reservas' : 'KONDO Síndico — Gestão Operacional'}</h1>
          <p>
            Manutenções preventivas, reservas de áreas comuns e comunicados oficiais de{' '}
            <strong>{activeCondo.name}</strong>.
          </p>
        </div>
        {/* 1 única ação primária contextual para a aba ativa */}
        <div className="ka-actions-row">
          {effectiveSubTab === 'tickets' && (
            <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('ticket')}>
              <Plus size={15} /> Nova Manutenção
            </button>
          )}
          {effectiveSubTab === 'reservations' && roleConfig.canApproveReservations && reservationsEnabled && (
            <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('reservation')}>
              <Plus size={15} /> Nova Reserva
            </button>
          )}
          {effectiveSubTab === 'announcements' && roleConfig.canCreateAnnouncement && (
            <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('announcement')}>
              <Plus size={15} /> Novo Comunicado
            </button>
          )}
        </div>
      </div>

      {/* 4 KPIs Executivos com atalho silencioso */}
      <div className="ka-kpi-grid">
        <KpiCard
          label="Manutenções Ativas"
          value={ticketStats.active}
          icon={<Wrench />}
          tone="navy"
          badge={ticketStats.highActive > 0 ? `${ticketStats.highActive} alta` : 'Controlado'}
          badgeTone={ticketStats.highActive > 0 ? 'err' : 'ok'}
          meta={`${ticketStats.open} aberta(s) • ${ticketStats.inProgress} em andamento`}
          actionLabel={effectiveSubTab !== 'tickets' ? 'Ver →' : undefined}
          onAction={
            effectiveSubTab !== 'tickets'
              ? () => {
                  setSubTab('tickets');
                  setTicketStatusFilter('Ativas');
                }
              : undefined
          }
        />
        <KpiCard
          label="Concluídas (Histórico)"
          value={ticketStats.done}
          icon={<CheckCircle2 />}
          tone="teal"
          badge={ticketStats.total > 0 ? `${Math.round((ticketStats.done / ticketStats.total) * 100)}%` : '0%'}
          badgeTone="ok"
          meta="Preservadas para auditoria"
          actionLabel={ticketStats.done > 0 ? 'Consultar →' : undefined}
          onAction={
            ticketStats.done > 0
              ? () => {
                  setSubTab('tickets');
                  setTicketStatusFilter('Concluída');
                  ticketsPg.setPage(1);
                }
              : undefined
          }
        />
        {reservationsEnabled ? (
          <KpiCard
            label="Reservas Pendentes"
            value={resStats.pending}
            icon={<Calendar />}
            tone="warn"
            badge={`${resStats.confirmed} confirmada(s)`}
            badgeTone="ok"
            meta="Áreas comuns do condomínio"
            actionLabel={effectiveSubTab !== 'reservations' ? 'Abrir →' : undefined}
            onAction={effectiveSubTab !== 'reservations' ? () => setSubTab('reservations') : undefined}
          />
        ) : (
          <KpiCard
            label="Em Andamento"
            value={ticketStats.inProgress}
            icon={<Clock />}
            tone="warn"
            meta="Equipas internas e KONDO Services"
          />
        )}
        <KpiCard
          label="Comunicados Ativos"
          value={announcements.length}
          icon={<Megaphone />}
          tone="mint"
          meta="Entregues no app KONDO Morador"
          actionLabel={effectiveSubTab !== 'announcements' ? 'Abrir →' : undefined}
          onAction={effectiveSubTab !== 'announcements' ? () => setSubTab('announcements') : undefined}
        />
      </div>

      {/* Única barra de abas da tela */}
      <div className="ka-tabs" role="tablist" style={{ alignSelf: 'flex-start' }}>
        <button type="button" className={`ka-tab${effectiveSubTab === 'tickets' ? ' active' : ''}`} onClick={() => setSubTab('tickets')}>
          Manutenções &amp; Ocorrências ({ticketStats.active} ativas)
        </button>
        {reservationsEnabled && (
          <button type="button" className={`ka-tab${effectiveSubTab === 'reservations' ? ' active' : ''}`} onClick={() => setSubTab('reservations')}>
            Reservas de Espaços ({reservations.length})
          </button>
        )}
        <button type="button" className={`ka-tab${effectiveSubTab === 'announcements' ? ' active' : ''}`} onClick={() => setSubTab('announcements')}>
          Comunicados ({announcements.length})
        </button>
      </div>

      {effectiveSubTab === 'tickets' && (
        <section className="ka-card">
          <div className="ka-card-head" style={{ flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div className="ka-card-title">
                {ticketStatusFilter === 'Ativas'
                  ? 'Fila Ativa de Manutenções'
                  : ticketStatusFilter === 'Concluída'
                  ? 'Histórico de Manutenções Concluídas'
                  : 'Ordens de Manutenção & Ocorrências'}
              </div>
              <div className="ka-card-sub">
                {ticketStatusFilter === 'Ativas'
                  ? 'Mostrando apenas pendentes e em andamento (concluídas arquivam automaticamente no Histórico).'
                  : 'Registo auditável preservado para prestação de contas e garantias.'}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <select
                className="ka-select"
                style={{ height: '34px', fontSize: '12.5px' }}
                value={ticketStatusFilter}
                onChange={(e) => {
                  setTicketStatusFilter(e.target.value);
                  ticketsPg.setPage(1);
                }}
                aria-label="Filtrar manutenções por estado"
              >
                <option value="Ativas">Ativas ({ticketStats.active})</option>
                <option value="Aberta">Apenas Abertas ({ticketStats.open})</option>
                <option value="Em andamento">Em andamento ({ticketStats.inProgress})</option>
                <option value="Concluída">Concluídas — Histórico ({ticketStats.done})</option>
                <option value="Todas">Todas ({ticketStats.total})</option>
              </select>

              <select
                className="ka-select"
                style={{ height: '34px', fontSize: '12.5px' }}
                value={ticketPriorityFilter}
                onChange={(e) => {
                  setTicketPriorityFilter(e.target.value);
                  ticketsPg.setPage(1);
                }}
                aria-label="Filtrar manutenções por prioridade"
              >
                <option value="Todas">Prioridade: Todas</option>
                <option value="Alta">Alta</option>
                <option value="Média">Média</option>
                <option value="Baixa">Baixa</option>
              </select>

              <button type="button" className="ka-btn ka-btn-sm ka-btn-outline" onClick={handleExportExcel} style={{ height: '34px' }}>
                <FileSpreadsheet size={14} /> Excel
              </button>
            </div>
          </div>

          <div className="ka-table-wrap">
            <table className="ka-table">
              <thead>
                <tr>
                  <th>Descrição &amp; Local</th>
                  <th>Categoria</th>
                  <th>Responsável</th>
                  <th>Prioridade</th>
                  <th>Estado</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {ticketsPg.paginatedItems.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div className="ka-cell-main">{t.title}</div>
                      <div className="ka-cell-sub">
                        {t.location} • Aberta em {formatDatePt(t.createdAt)}
                      </div>
                    </td>
                    <td>
                      <span className="ka-badge ka-badge-navy">{t.category}</span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{t.assignee}</td>
                    <td>
                      <span
                        className={`ka-badge ${
                          t.priority === 'Alta'
                            ? 'ka-badge-err'
                            : t.priority === 'Média'
                            ? 'ka-badge-warn'
                            : 'ka-badge-teal'
                        }`}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`ka-badge ${
                          t.status === 'Concluída'
                            ? 'ka-badge-ok'
                            : t.status === 'Em andamento'
                            ? 'ka-badge-warn'
                            : 'ka-badge-teal'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                        {t.status === 'Aberta' && (
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-outline"
                            onClick={() => cycleTicketStatus(t.id)}
                          >
                            <Play size={12} /> Iniciar
                          </button>
                        )}
                        {t.status === 'Em andamento' && (
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-teal"
                            onClick={() => cycleTicketStatus(t.id)}
                          >
                            <Check size={12} /> Concluir
                          </button>
                        )}
                        {t.status === 'Concluída' && !isConcierge && (
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-outline"
                            onClick={() => setReopenTarget(t)}
                            title="Reabrir ordem concluída"
                          >
                            <RotateCcw size={12} /> Reabrir
                          </button>
                        )}
                        {canDeleteTicket && (
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-danger-outline"
                            onClick={() => {
                              setDeleteErr('');
                              setDeleteTarget(t);
                            }}
                            title="Eliminar ordem (ex.: registo de teste ou duplicado)"
                            aria-label={`Eliminar ordem ${t.title}`}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredTickets.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: '#637792' }}>
                      {ticketStatusFilter === 'Ativas' && ticketStats.done > 0 ? (
                        <div>
                          <div style={{ fontWeight: 700, color: '#142B4A', marginBottom: '6px' }}>
                            Tudo em dia! Nenhuma manutenção ativa pendente.
                          </div>
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-outline"
                            onClick={() => setTicketStatusFilter('Concluída')}
                          >
                            Ver {ticketStats.done} concluída(s) no histórico
                          </button>
                        </div>
                      ) : (
                        'Nenhuma ordem de manutenção encontrada para os filtros aplicados.'
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={ticketsPg.page}
            totalPages={ticketsPg.totalPages}
            totalItems={ticketsPg.totalItems}
            startIndex={ticketsPg.startIndex}
            endIndex={ticketsPg.endIndex}
            pageSize={ticketsPg.pageSize}
            pageSizeOptions={ticketsPg.pageSizeOptions}
            itemLabel="ocorrências"
            onPageChange={ticketsPg.setPage}
            onPageSizeChange={ticketsPg.setPageSize}
          />
        </section>
      )}

      {effectiveSubTab === 'reservations' && reservationsEnabled && (
        <section className="ka-card">
          <div className="ka-card-head" style={{ flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div className="ka-card-title">Reservas de Áreas Comuns</div>
              <div className="ka-card-sub">Sincronizado com o calendário da aplicação KONDO Morador</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <select
                className="ka-select"
                style={{ height: '34px', fontSize: '12.5px' }}
                value={resStatusFilter}
                onChange={(e) => {
                  setResStatusFilter(e.target.value);
                  reservationsPg.setPage(1);
                }}
                aria-label="Filtrar reservas por estado"
              >
                <option value="Todas">Todas ({resStats.total})</option>
                <option value="Pendente">Pendentes ({resStats.pending})</option>
                <option value="Confirmada">Confirmadas ({resStats.confirmed})</option>
                <option value="Recusada">Recusadas ({resStats.rejected})</option>
              </select>
              <button type="button" className="ka-btn ka-btn-sm ka-btn-outline" onClick={handleExportExcel} style={{ height: '34px' }}>
                <FileSpreadsheet size={14} /> Excel
              </button>
            </div>
          </div>
          <div className="ka-table-wrap">
            <table className="ka-table">
              <thead>
                <tr>
                  <th>Área Comum</th>
                  <th>Morador &amp; Fracção</th>
                  <th>Data &amp; Horário</th>
                  {roleConfig.canApproveReservations && <th>Taxa (Kz)</th>}
                  <th>Estado</th>
                  {roleConfig.canApproveReservations && <th>Decisão</th>}
                </tr>
              </thead>
              <tbody>
                {reservationsPg.paginatedItems.map((r) => (
                  <tr key={r.id}>
                    <td className="ka-cell-main">{r.area}</td>
                    <td>
                      <div className="ka-cell-main">{r.residentName}</div>
                      <div className="ka-cell-sub">{r.unit}</div>
                    </td>
                    <td className="ka-tabular">
                      {formatDatePt(r.date)} • {r.slot}
                    </td>
                    {roleConfig.canApproveReservations && (
                      <td className="ka-tabular" style={{ fontWeight: 700, color: '#142B4A' }}>
                        {r.feeKz > 0 ? formatKz(r.feeKz) : 'Isento'}
                      </td>
                    )}
                    <td>
                      <span
                        className={`ka-badge ${
                          r.status === 'Confirmada'
                            ? 'ka-badge-ok'
                            : r.status === 'Recusada'
                            ? 'ka-badge-err'
                            : 'ka-badge-warn'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    {roleConfig.canApproveReservations && (
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {r.status !== 'Confirmada' && (
                            <button
                              type="button"
                              className="ka-btn ka-btn-sm ka-btn-mint"
                              onClick={() => updateReservationStatus(r.id, 'Confirmada')}
                            >
                              <Check size={12} /> Aprovar
                            </button>
                          )}
                          {r.status !== 'Recusada' && (
                            <button
                              type="button"
                              className="ka-btn ka-btn-sm ka-btn-outline"
                              onClick={() => updateReservationStatus(r.id, 'Recusada')}
                            >
                              <X size={12} /> Recusar
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {filteredReservations.length === 0 && (
                  <tr>
                    <td colSpan={roleConfig.canApproveReservations ? 6 : 4} style={{ textAlign: 'center', padding: '28px', color: '#637792' }}>
                      Nenhuma reserva encontrada para os filtros aplicados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={reservationsPg.page}
            totalPages={reservationsPg.totalPages}
            totalItems={reservationsPg.totalItems}
            startIndex={reservationsPg.startIndex}
            endIndex={reservationsPg.endIndex}
            pageSize={reservationsPg.pageSize}
            pageSizeOptions={reservationsPg.pageSizeOptions}
            itemLabel="reservas"
            onPageChange={reservationsPg.setPage}
            onPageSizeChange={reservationsPg.setPageSize}
          />
        </section>
      )}

      {effectiveSubTab === 'announcements' && (
        <div className="ka-grid-2">
          {filteredAnnouncements.map((a) => (
            <article key={a.id} className="ka-card">
              <div className="ka-card-head">
                <div>
                  <span className="ka-badge ka-badge-teal">{a.channel}</span>
                  <h2 className="ka-card-title" style={{ marginTop: '8px' }}>{a.title}</h2>
                  <div className="ka-card-sub">
                    {a.audience} • Enviado em {formatDatePt(a.date)}
                  </div>
                </div>
                <span className="ka-badge ka-badge-mint">{a.readRate}% lido</span>
              </div>
              <div className="ka-card-body">
                <p style={{ fontSize: '13.5px', lineHeight: 1.6, color: '#323B49' }}>{a.body}</p>
                <div style={{ marginTop: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', fontWeight: 700, color: '#637792', marginBottom: '5px' }}>
                    <span>Taxa de leitura no KONDO Morador</span>
                    <span>{a.readRate}%</span>
                  </div>
                  <div className="ka-bar-track">
                    <div className="ka-bar-fill" style={{ width: `${a.readRate}%` }} />
                  </div>
                </div>
              </div>
            </article>
          ))}
          {filteredAnnouncements.length === 0 && (
            <section className="ka-card">
              <div className="ka-card-body" style={{ textAlign: 'center', padding: '28px', color: '#637792' }}>
                Nenhum comunicado encontrado para a pesquisa atual.
              </div>
            </section>
          )}
        </div>
      )}

      {/* Modal de confirmação ao reabrir ordem concluída */}
      <ConfirmDeleteModal
        open={Boolean(reopenTarget)}
        title="Reabrir Ordem de Manutenção"
        subject={reopenTarget ? `${reopenTarget.title} (${reopenTarget.location})` : ''}
        description="Esta ordem já estava marcada como Concluída. Pretende reabri-la para a fila ativa (Aberta)?"
        rules={[
          'A alteração fica registada no histórico de auditoria do condomínio.',
        ]}
        submitting={reopening}
        confirmLabel="Confirmar Reabertura"
        onCancel={() => !reopening && setReopenTarget(null)}
        onConfirm={async () => {
          if (!reopenTarget || reopening) return;
          setReopening(true);
          try {
            await cycleTicketStatus(reopenTarget.id);
            setReopenTarget(null);
          } finally {
            setReopening(false);
          }
        }}
      />

      {/* Modal de confirmação de eliminação (para testes ou registos por engano) */}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Eliminar Ordem de Manutenção"
        subject={deleteTarget ? `${deleteTarget.title} (${deleteTarget.location})` : ''}
        description="Use esta opção apenas para limpar registos de teste ou lançados por engano. Para manutenções reais concluídas, prefira mantê-las no Histórico."
        rules={[
          'A eliminação fica gravada em audit_logs no Cloudflare D1.',
          'Esta ação não pode ser desfeita.',
        ]}
        errorMsg={deleteErr}
        submitting={deleting}
        confirmLabel="Eliminar Ordem"
        onCancel={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteErr('');
          }
        }}
        onConfirm={async () => {
          if (!deleteTarget || deleting) return;
          setDeleting(true);
          setDeleteErr('');
          const res = await deleteTicket(deleteTarget.id);
          setDeleting(false);
          if (res?.ok) {
            setDeleteTarget(null);
          } else {
            setDeleteErr(res?.error || 'Não foi possível eliminar a ordem.');
          }
        }}
      />
    </>
  );
}
