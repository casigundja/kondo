import React, { useMemo, useState } from 'react';
import { CheckCircle2, LogIn, LogOut, Plus, QrCode, Wifi } from 'lucide-react';
import { KpiCard } from '../components/KpiCard';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';
import { useKondoStore } from '../store/useKondoStore';

export function AccessView({ searchQuery, onOpenModal }) {
  const { activeCondo, accessLogs, updateAccessStatus } = useKondoStore();
  const [selectedId, setSelectedId] = useState(null);

  const filtered = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    if (!q) return accessLogs;
    return accessLogs.filter(
      (a) =>
        a.visitorName.toLowerCase().includes(q) ||
        a.unit.toLowerCase().includes(q) ||
        a.qrCode.toLowerCase().includes(q) ||
        a.documentBi.toLowerCase().includes(q)
    );
  }, [accessLogs, searchQuery]);

  const pagination = usePagination(filtered, { defaultPageSize: 6, pageSizeOptions: [6, 10, 20] });

  const activePass = filtered.find((a) => a.id === selectedId) || pagination.paginatedItems[0] || filtered[0] || null;

  const terminals = [
    { name: 'Portaria Principal • Facial Hikvision', status: 'Online', latency: '24 ms' },
    { name: 'Portaria Pedonal • Leitor QR KONDO', status: 'Online', latency: '18 ms' },
    { name: 'Cancela Garagem • Leitura Matrícula', status: 'Sincronizado', latency: '31 ms' },
  ];

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>KONDO Access — Portaria &amp; Controlo de Acessos</h1>
          <p>
            Validação de BI, reconhecimento facial com prova de vida e Passes QR temporários em{' '}
            <strong>{activeCondo.name}</strong>.
          </p>
        </div>
        <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('access')}>
          <Plus size={16} />
          Gerar Passe QR Temporário
        </button>
      </div>

      {/* Hardware Terminals Strip */}
      <div className="ka-kpi-grid ka-kpi-grid-3">
        {terminals.map((t) => (
          <KpiCard
            key={t.name}
            label={t.name}
            value={t.status}
            icon={<Wifi />}
            tone="teal"
            badge={t.latency}
            badgeTone="ok"
            meta="Nuvem + Servidor Local ativo"
          />
        ))}
      </div>

      <div className="ka-grid-2">
        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Movimentação de Visitantes, Prestadores &amp; Entregas</div>
              <div className="ka-card-sub">Registo auditável em tempo real da guarita</div>
            </div>
            <span className="ka-badge ka-badge-mint">{filtered.length} acessos</span>
          </div>

          <div className="ka-table-wrap">
            <table className="ka-table">
              <thead>
                <tr>
                  <th>Visitante / BI</th>
                  <th>Destino</th>
                  <th>Passe QR</th>
                  <th>Estado</th>
                  <th>Portaria</th>
                </tr>
              </thead>
              <tbody>
                {pagination.paginatedItems.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    style={{
                      cursor: 'pointer',
                      background: activePass && activePass.id === item.id ? '#EDF9F6' : undefined,
                    }}
                  >
                    <td>
                      <div className="ka-cell-main">{item.visitorName}</div>
                      <div className="ka-cell-sub">
                        {item.type} • BI: {item.documentBi}
                      </div>
                    </td>
                    <td>
                      <div className="ka-cell-main" style={{ fontSize: '12.5px' }}>{item.unit}</div>
                      <div className="ka-cell-sub">Por: {item.authorizedBy}</div>
                    </td>
                    <td className="ka-tabular" style={{ fontWeight: 800, color: '#167C80', fontSize: '12px' }}>
                      {item.qrCode}
                    </td>
                    <td>
                      <span
                        className={`ka-badge ${
                          item.status === 'No condomínio'
                            ? 'ka-badge-mint'
                            : item.status === 'Autorizado'
                            ? 'ka-badge-teal'
                            : 'ka-badge-navy'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {item.status === 'Autorizado' && (
                        <button
                          type="button"
                          className="ka-btn ka-btn-sm ka-btn-teal"
                          onClick={() => updateAccessStatus(item.id, 'No condomínio')}
                        >
                          <LogIn size={12} /> Entrada
                        </button>
                      )}
                      {item.status === 'No condomínio' && (
                        <button
                          type="button"
                          className="ka-btn ka-btn-sm ka-btn-outline"
                          onClick={() => updateAccessStatus(item.id, 'Saída registada')}
                        >
                          <LogOut size={12} /> Saída
                        </button>
                      )}
                      {item.status === 'Saída registada' && (
                        <span style={{ fontSize: '12px', color: '#7789A3', fontWeight: 600 }}>Concluído</span>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: '#637792' }}>
                      Nenhum acesso encontrado para a pesquisa aplicada.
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
            itemLabel="acessos"
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        </section>

        {/* Visual QR Pass Inspector */}
        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Cartão de Passe QR — KONDO Access</div>
              <div className="ka-card-sub">Clique num registo da lista para validar na guarita</div>
            </div>
            <QrCode size={18} color="#167C80" />
          </div>
          <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {activePass ? (
              <>
                <div className="ka-qr-card">
                  <div className={`ka-qr-box${activePass.status !== 'Saída registada' ? ' scanning' : ''}`} aria-hidden="true">
                    {activePass.status !== 'Saída registada' && <span className="ka-qr-scan-line" />}
                    <svg viewBox="0 0 64 64" width="66" height="66" fill="#142B4A">
                      <rect x="4" y="4" width="18" height="18" rx="3" />
                      <rect x="8" y="8" width="10" height="10" rx="1.5" fill="#FFFFFF" />
                      <rect x="11" y="11" width="4" height="4" fill="#167C80" />
                      <rect x="42" y="4" width="18" height="18" rx="3" />
                      <rect x="46" y="8" width="10" height="10" rx="1.5" fill="#FFFFFF" />
                      <rect x="49" y="11" width="4" height="4" fill="#167C80" />
                      <rect x="4" y="42" width="18" height="18" rx="3" />
                      <rect x="8" y="46" width="10" height="10" rx="1.5" fill="#FFFFFF" />
                      <rect x="11" y="49" width="4" height="4" fill="#42B8A5" />
                      <rect x="27" y="6" width="5" height="5" />
                      <rect x="34" y="12" width="5" height="5" fill="#42B8A5" />
                      <rect x="26" y="25" width="12" height="12" rx="2" fill="#167C80" />
                      <rect x="44" y="27" width="6" height="6" />
                      <rect x="53" y="34" width="7" height="7" fill="#42B8A5" />
                      <rect x="28" y="44" width="6" height="6" />
                      <rect x="38" y="48" width="8" height="10" fill="#142B4A" />
                      <rect x="50" y="50" width="10" height="10" rx="2" fill="#42B8A5" />
                    </svg>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <span className="ka-badge ka-badge-mint" style={{ marginBottom: '6px' }}>
                      {activePass.qrCode}
                    </span>
                    <div style={{ fontSize: '16px', fontWeight: 800 }}>{activePass.visitorName}</div>
                    <div style={{ fontSize: '12px', color: '#CBE7E8', marginTop: '3px' }}>
                      {activePass.unit} • {activePass.type}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12.5px' }}>
                  <div style={{ background: '#F4F7FA', padding: '10px 12px', borderRadius: '10px' }}>
                    <div style={{ color: '#637792', fontSize: '11px', fontWeight: 700 }}>Documento BI</div>
                    <div className="ka-tabular" style={{ fontWeight: 800, color: '#142B4A' }}>{activePass.documentBi}</div>
                  </div>
                  <div style={{ background: '#F4F7FA', padding: '10px 12px', borderRadius: '10px' }}>
                    <div style={{ color: '#637792', fontSize: '11px', fontWeight: 700 }}>Portaria / Terminal</div>
                    <div style={{ fontWeight: 700, color: '#142B4A' }}>{activePass.gate}</div>
                  </div>
                  <div style={{ background: '#F4F7FA', padding: '10px 12px', borderRadius: '10px' }}>
                    <div style={{ color: '#637792', fontSize: '11px', fontWeight: 700 }}>Autorizado por</div>
                    <div style={{ fontWeight: 700, color: '#142B4A' }}>{activePass.authorizedBy}</div>
                  </div>
                  <div style={{ background: '#F4F7FA', padding: '10px 12px', borderRadius: '10px' }}>
                    <div style={{ color: '#637792', fontSize: '11px', fontWeight: 700 }}>Hora / Estado</div>
                    <div style={{ fontWeight: 700, color: '#167C80' }}>
                      {activePass.time} • {activePass.status}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  {activePass.status !== 'No condomínio' && activePass.status !== 'Saída registada' && (
                    <button
                      type="button"
                      className="ka-btn ka-btn-teal"
                      style={{ flex: 1 }}
                      onClick={() => updateAccessStatus(activePass.id, 'No condomínio')}
                    >
                      <CheckCircle2 size={15} /> Registar Entrada
                    </button>
                  )}
                  {activePass.status === 'No condomínio' && (
                    <button
                      type="button"
                      className="ka-btn ka-btn-navy"
                      style={{ flex: 1 }}
                      onClick={() => updateAccessStatus(activePass.id, 'Saída registada')}
                    >
                      <LogOut size={15} /> Registar Saída
                    </button>
                  )}
                  {activePass.status === 'Saída registada' && (
                    <div
                      style={{
                        flex: 1,
                        textAlign: 'center',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background: '#F4F7FA',
                        color: '#536379',
                        fontSize: '12.5px',
                        fontWeight: 700,
                      }}
                    >
                      Visita concluída (saída registada)
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p style={{ color: '#637792', fontSize: '13px' }}>Sem passes ativos neste condomínio.</p>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
