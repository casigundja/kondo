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

function formatDatePt(isoDate) {
  const raw = String(isoDate || '').trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return raw || '—';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function OperationsView({ searchQuery, onOpenModal }) {
  const {
    activeCondo,
    roleConfig,
    reservations,
    tickets,
    announcements,
    updateReservationStatus,
    cycleTicketStatus,
    notify,
  } = useKondoStore();

  const [subTab, setSubTab] = useState('tickets');
  const [ticketStatusFilter, setTicketStatusFilter] = useState('Todas');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState('Todas');
  const [resStatusFilter, setResStatusFilter] = useState('Todas');
  const [reopenTarget, setReopenTarget] = useState(null);
  const [reopening, setReopening] = useState(false);

  const reservationsEnabled = activeCondo?.modules?.reservations !== false;
  const effectiveSubTab = !reservationsEnabled && subTab === 'reservations' ? 'tickets' : subTab;

  const q = (searchQuery || '').trim().toLowerCase();

  const ticketStats = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((t) => t.status === 'Aberta').length,
      inProgress: tickets.filter((t) => t.status === 'Em andamento').length,
      done: tickets.filter((t) => t.status === 'Concluída').length,
      highOpen: tickets.filter((t) => t.status !== 'Concluída' && t.priority === 'Alta').length,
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
    return tickets.filter((t) => {
      if (ticketStatusFilter !== 'Todas' && t.status !== ticketStatusFilter) return false;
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
          { header: 'Taxa (Kz)', type: 'currency', sum: true, minWidth: 18, maxWidth: 24 },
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
      subtitle: `Estado: ${ticketStatusFilter}  •  Prioridade: ${ticketPriorityFilter}`,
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
          <h1>KONDO Síndico — Gestão Operacional</h1>
          <p>
            Manutenções preventivas, reservas de áreas comuns e comunicados oficiais de{' '}
            <strong>{activeCondo.name}</strong>.
          </p>
        </div>
        <div className="ka-actions-row">
          {effectiveSubTab !== 'announcements' && (
            <button type="button" className="ka-btn ka-btn-outline" onClick={handleExportExcel}>
              <FileSpreadsheet size={15} /> Exportar Excel
            </button>
          )}
          {roleConfig.canApproveReservations && reservationsEnabled && (
            <button type="button" className="ka-btn ka-btn-outline" onClick={() => onOpenModal('reservation')}>
              <Calendar size={15} /> Nova Reserva
            </button>
          )}
          {roleConfig.canCreateAnnouncement && (
            <button type="button" className="ka-btn ka-btn-outline" onClick={() => onOpenModal('announcement')}>
              <Megaphone size={15} /> Novo Comunicado
            </button>
          )}
          <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('ticket')}>
            <Plus size={15} /> Nova Manutenção
          </button>
        </div>
      </div>

      {/* 4 Standardized Executive KPI Cards */}
      <div className="ka-kpi-grid">
        <KpiCard
          label="Manutenções Abertas"
          value={ticketStats.open}
          icon={<Wrench />}
          tone="navy"
          badge={ticketStats.highOpen > 0 ? `${ticketStats.highOpen} alta` : 'Controlado'}
          badgeTone={ticketStats.highOpen > 0 ? 'err' : 'ok'}
          meta={`${ticketStats.total} ordem(ns) no histórico`}
        />
        <KpiCard
          label="Em Andamento"
          value={ticketStats.inProgress}
          icon={<Clock />}
          tone="warn"
          badge={`${ticketStats.done} concluída(s)`}
          badgeTone="ok"
          meta="Equipas internas e KONDO Services"
        />
        {reservationsEnabled ? (
          <KpiCard
            label="Reservas Pendentes"
            value={resStats.pending}
            icon={<Calendar />}
            tone="teal"
            badge={`${resStats.confirmed} confirmada(s)`}
            badgeTone="ok"
            meta="Sincronizado com KONDO Morador"
          />
        ) : (
          <KpiCard
            label="Ordens Concluídas"
            value={ticketStats.done}
            icon={<CheckCircle2 />}
            tone="teal"
            meta="Taxa de resolução operacional"
          />
        )}
        <KpiCard
          label="Comunicados Ativos"
          value={announcements.length}
          icon={<Megaphone />}
          tone="mint"
          meta="Entregues no app KONDO Morador"
        />
      </div>

      <div className="ka-tabs" role="tablist" style={{ alignSelf: 'flex-start' }}>
        <button type="button" className={`ka-tab${effectiveSubTab === 'tickets' ? ' active' : ''}`} onClick={() => setSubTab('tickets')}>
          Manutenções &amp; Ocorrências ({tickets.length})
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
            <div className="ka-filter-bar">
              <div className="ka-tabs" role="tablist">
                {[
                  { id: 'Todas', count: ticketStats.total },
                  { id: 'Aberta', count: ticketStats.open },
                  { id: 'Em andamento', count: ticketStats.inProgress },
                  { id: 'Concluída', count: ticketStats.done },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`ka-tab${ticketStatusFilter === tab.id ? ' active' : ''}`}
                    onClick={() => {
                      setTicketStatusFilter(tab.id);
                      ticketsPg.setPage(1);
                    }}
                  >
                    {tab.id} ({tab.count})
                  </button>
                ))}
              </div>

              <select
                className="ka-select"
                style={{ height: '36px', fontSize: '12.5px' }}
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
            </div>
            <span className="ka-badge ka-badge-navy">{filteredTickets.length} ordens</span>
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
                      {t.status === 'Concluída' && (
                        <button
                          type="button"
                          className="ka-btn ka-btn-sm ka-btn-outline"
                          onClick={() => setReopenTarget(t)}
                          title="Reabrir ordem concluída"
                        >
                          <RotateCcw size={12} /> Reabrir
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredTickets.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '28px', color: '#637792' }}>
                      Nenhuma ordem de manutenção encontrada para os filtros aplicados.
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
            <div className="ka-tabs" role="tablist">
              {[
                { id: 'Todas', count: resStats.total },
                { id: 'Pendente', count: resStats.pending },
                { id: 'Confirmada', count: resStats.confirmed },
                { id: 'Recusada', count: resStats.rejected },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`ka-tab${resStatusFilter === tab.id ? ' active' : ''}`}
                  onClick={() => {
                    setResStatusFilter(tab.id);
                    reservationsPg.setPage(1);
                  }}
                >
                  {tab.id} ({tab.count})
                </button>
              ))}
            </div>
            <span className="ka-badge ka-badge-navy">{filteredReservations.length} reservas</span>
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
        description="Esta ordem já estava marcada como Concluída. Pretende reabri-la para o estado Aberta?"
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
    </>
  );
}
