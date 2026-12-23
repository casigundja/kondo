import React, { useMemo, useState } from 'react';
import { Calendar, Check, Megaphone, Plus, RefreshCw, X } from 'lucide-react';
import { Pagination } from '../components/Pagination';
import { formatKz } from '../data/mockTenants';
import { usePagination } from '../hooks/usePagination';
import { useKondoStore } from '../store/useKondoStore';

export function OperationsView({ searchQuery, onOpenModal }) {
  const {
    activeCondo,
    roleConfig,
    reservations,
    tickets,
    announcements,
    updateReservationStatus,
    cycleTicketStatus,
  } = useKondoStore();
  const [subTab, setSubTab] = useState('tickets');
  const reservationsEnabled = activeCondo?.modules?.reservations !== false;
  const effectiveSubTab = !reservationsEnabled && subTab === 'reservations' ? 'tickets' : subTab;

  const q = (searchQuery || '').trim().toLowerCase();

  const filteredTickets = useMemo(() => {
    if (!q) return tickets;
    return tickets.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q) ||
        t.assignee.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q)
    );
  }, [tickets, q]);

  const filteredReservations = useMemo(() => {
    if (!q) return reservations;
    return reservations.filter(
      (r) =>
        r.area.toLowerCase().includes(q) ||
        r.residentName.toLowerCase().includes(q) ||
        r.unit.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
    );
  }, [reservations, q]);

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

      <div className="ka-tabs" role="tablist" style={{ alignSelf: 'flex-start' }}>
        <button type="button" className={`ka-tab${effectiveSubTab === 'tickets' ? ' active' : ''}`} onClick={() => setSubTab('tickets')}>
          Manutenções &amp; Ocorrências ({filteredTickets.length})
        </button>
        {reservationsEnabled && (
          <button type="button" className={`ka-tab${effectiveSubTab === 'reservations' ? ' active' : ''}`} onClick={() => setSubTab('reservations')}>
            Reservas de Espaços ({filteredReservations.length})
          </button>
        )}
        <button type="button" className={`ka-tab${effectiveSubTab === 'announcements' ? ' active' : ''}`} onClick={() => setSubTab('announcements')}>
          Comunicados ({filteredAnnouncements.length})
        </button>
      </div>

      {effectiveSubTab === 'tickets' && (
        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Ordens de Manutenção &amp; Ocorrências</div>
              <div className="ka-card-sub">Clique em “Avançar Estado” para mover entre Aberta → Em andamento → Concluída</div>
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
                        {t.location} • Aberta em {t.createdAt}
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
                      <button
                        type="button"
                        className="ka-btn ka-btn-sm ka-btn-outline"
                        onClick={() => cycleTicketStatus(t.id)}
                      >
                        <RefreshCw size={12} /> Avançar Estado
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredTickets.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '28px', color: '#637792' }}>
                      Nenhuma ordem de manutenção encontrada para a pesquisa atual.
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
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Reservas de Áreas Comuns</div>
              <div className="ka-card-sub">Sincronizado com o calendário da aplicação KONDO Morador</div>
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
                      {r.date} • {r.slot}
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
                      Nenhuma reserva encontrada para a pesquisa atual.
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
                    {a.audience} • Enviado em {a.date}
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
    </>
  );
}
