import React, { useState } from 'react';
import { Calendar, Check, Megaphone, Plus, RefreshCw, Wrench, X } from 'lucide-react';
import { formatKz } from '../data/mockTenants';
import { useKondoStore } from '../store/useKondoStore';

export function OperationsView({ onOpenModal }) {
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
          {roleConfig.canApproveReservations && (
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
        <button type="button" className={`ka-tab${subTab === 'tickets' ? ' active' : ''}`} onClick={() => setSubTab('tickets')}>
          Manutenções &amp; Ocorrências ({tickets.length})
        </button>
        <button type="button" className={`ka-tab${subTab === 'reservations' ? ' active' : ''}`} onClick={() => setSubTab('reservations')}>
          Reservas de Espaços ({reservations.length})
        </button>
        <button type="button" className={`ka-tab${subTab === 'announcements' ? ' active' : ''}`} onClick={() => setSubTab('announcements')}>
          Comunicados ({announcements.length})
        </button>
      </div>

      {subTab === 'tickets' && (
        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Ordens de Manutenção &amp; Ocorrências</div>
              <div className="ka-card-sub">Clique em “Avançar Estado” para mover entre Aberta → Em andamento → Concluída</div>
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
                {tickets.map((t) => (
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
                        <Wrench size={11} /> {t.status}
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
              </tbody>
            </table>
          </div>
        </section>
      )}

      {subTab === 'reservations' && (
        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Reservas de Áreas Comuns</div>
              <div className="ka-card-sub">Sincronizado com o calendário do aplicativo KONDO Morador</div>
            </div>
          </div>
          <div className="ka-table-wrap">
            <table className="ka-table">
              <thead>
                <tr>
                  <th>Área Comum</th>
                  <th>Morador &amp; Fracção</th>
                  <th>Data &amp; Horário</th>
                  <th>Taxa (Kz)</th>
                  <th>Estado</th>
                  <th>Decisão</th>
                </tr>
              </thead>
              <tbody>
                {reservations.map((r) => (
                  <tr key={r.id}>
                    <td className="ka-cell-main">{r.area}</td>
                    <td>
                      <div className="ka-cell-main">{r.residentName}</div>
                      <div className="ka-cell-sub">{r.unit}</div>
                    </td>
                    <td className="ka-tabular">
                      {r.date} • {r.slot}
                    </td>
                    <td className="ka-tabular" style={{ fontWeight: 700, color: '#142B4A' }}>
                      {r.feeKz > 0 ? formatKz(r.feeKz) : 'Isento'}
                    </td>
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
                    <td>
                      {roleConfig.canApproveReservations ? (
                        <div style={{ display: 'flex', gap: '6px' }}>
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
                      ) : (
                        <span style={{ fontSize: '12px', color: '#637792', fontWeight: 600 }}>
                          Decisão do Síndico
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {subTab === 'announcements' && (
        <div className="ka-grid-2">
          {announcements.map((a) => (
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
        </div>
      )}
    </>
  );
}
