import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  LogIn,
  LogOut,
  Maximize2,
  Plus,
  QrCode,
  ScanLine,
  Wifi,
  X,
} from 'lucide-react';
import { KpiCard } from '../components/KpiCard';
import { KondoQrCode, downloadQrPassPng } from '../components/KondoQrCode';
import { Pagination } from '../components/Pagination';
import { QrScannerModal } from '../components/QrScannerModal';
import { usePagination } from '../hooks/usePagination';
import { useKondoStore } from '../store/useKondoStore';
import { formatAngolaDateTime, formatAngolaTime } from '../utils/angolaTime';

export function AccessView({ searchQuery, onOpenModal }) {
  const {
    activeCondo,
    accessLogs,
    accessTerminals = [],
    updateAccessStatus,
    pingAccessTerminal,
    notify,
  } = useKondoStore();
  const [selectedId, setSelectedId] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [zoomPass, setZoomPass] = useState(null);
  const [pingingId, setPingingId] = useState(null);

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

  const terminals =
    accessTerminals.length > 0
      ? accessTerminals
      : [
          { id: 'def_1', name: 'Portaria Principal • Facial Hikvision', status: 'Aguardando Bridge', latencyMs: null, lastHeartbeatAt: null },
          { id: 'def_2', name: 'Portaria Pedonal • Leitor QR KONDO', status: 'Aguardando Bridge', latencyMs: null, lastHeartbeatAt: null },
          { id: 'def_3', name: 'Cancela Garagem • Leitura Matrícula', status: 'Aguardando Bridge', latencyMs: null, lastHeartbeatAt: null },
        ];

  const handlePingTerminal = async (termId) => {
    if (!termId || String(termId).startsWith('def_') || pingingId) return;
    setPingingId(termId);
    try {
      await pingAccessTerminal(termId);
    } finally {
      setPingingId(null);
    }
  };

  const getPassCreatedLabel = (pass) => {
    if (!pass) return '—';
    return pass.createdAt ? formatAngolaTime(pass.createdAt) : pass.time || '—';
  };

  const getPassDisplayTime = (pass) => {
    if (!pass) return '—';
    if (pass.status === 'Saída registada' && pass.exitedAt) return formatAngolaTime(pass.exitedAt);
    if (pass.status === 'No condomínio' && pass.enteredAt) return formatAngolaTime(pass.enteredAt);
    return getPassCreatedLabel(pass);
  };

  const handleDownloadQr = (pass) => {
    if (downloadQrPassPng(pass, activeCondo?.name)) {
      notify?.(`Passe QR ${pass.qrCode} descarregado em PNG.`, 'info');
    }
  };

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
        <div className="ka-actions-row">
          <button type="button" className="ka-btn ka-btn-navy" onClick={() => setScannerOpen(true)}>
            <ScanLine size={16} />
            Ler QR na Guarita
          </button>
          <button type="button" className="ka-btn ka-btn-teal" onClick={() => onOpenModal('access')}>
            <Plus size={16} />
            Gerar Passe QR Temporário
          </button>
        </div>
      </div>

      {/* Hardware Terminals Strip (Cloudflare D1 + Bridge Telemetry) */}
      <div className="ka-kpi-grid ka-kpi-grid-3">
        {terminals.map((t) => {
          const isOnline = t.status === 'Online';
          const isOffline = t.status === 'Offline';
          const badgeText = isOnline && t.latencyMs ? `${t.latencyMs} ms` : isOffline ? 'Sem sinal' : 'Bridge LAN';
          const metaText = t.lastHeartbeatAt
            ? `Último sinal: ${formatAngolaTime(t.lastHeartbeatAt)} WAT`
            : 'Conecte scripts/kondo-hardware-bridge.mjs';
          return (
            <KpiCard
              key={t.id || t.name}
              label={t.name}
              value={t.status}
              icon={<Wifi />}
              tone={isOnline ? 'teal' : isOffline ? 'danger' : 'navy'}
              badge={badgeText}
              badgeTone={isOnline ? 'ok' : isOffline ? 'err' : 'warn'}
              meta={metaText}
              actionLabel={
                !String(t.id || '').startsWith('def_')
                  ? pingingId === t.id
                    ? 'A testar…'
                    : 'Testar sinal →'
                  : undefined
              }
              onAction={!String(t.id || '').startsWith('def_') ? () => handlePingTerminal(t.id) : undefined}
            />
          );
        })}
      </div>

      <div className="ka-grid-2">
        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Movimentação de Visitantes, Prestadores &amp; Entregas</div>
              <div className="ka-card-sub">Registo auditável em tempo real da guarita (Hora de Angola • WAT)</div>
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
                    <td>
                      <div className="ka-tabular" style={{ fontWeight: 800, color: '#167C80', fontSize: '12px' }}>
                        {item.qrCode}
                      </div>
                      <div className="ka-cell-sub ka-tabular">{getPassDisplayTime(item)} WAT</div>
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
              <div className="ka-card-sub">QR Code real escaneável • clique no QR para ampliar</div>
            </div>
            <QrCode size={18} color="#167C80" />
          </div>
          <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {activePass ? (
              <>
                <div className="ka-qr-card">
                  <button
                    type="button"
                    className={`ka-qr-box ka-qr-box-btn${activePass.status !== 'Saída registada' ? ' scanning' : ''}`}
                    onClick={() => setZoomPass(activePass)}
                    title="Clique para ampliar o QR Code"
                  >
                    <KondoQrCode
                      value={activePass.qrCode}
                      size={86}
                      quietZone={3}
                      label={`Passe QR ${activePass.qrCode} de ${activePass.visitorName}`}
                    />
                  </button>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <span className="ka-badge ka-badge-mint" style={{ marginBottom: '6px' }}>
                      {activePass.qrCode}
                    </span>
                    <div style={{ fontSize: '16px', fontWeight: 800 }}>{activePass.visitorName}</div>
                    <div style={{ fontSize: '12px', color: '#CBE7E8', marginTop: '3px' }}>
                      {activePass.unit} • {activePass.type}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="ka-btn ka-btn-sm"
                        style={{
                          background: 'rgba(255,255,255,0.12)',
                          color: '#FFFFFF',
                          borderColor: 'rgba(255,255,255,0.22)',
                        }}
                        onClick={() => setZoomPass(activePass)}
                      >
                        <Maximize2 size={12} /> Ampliar QR
                      </button>
                      <button
                        type="button"
                        className="ka-btn ka-btn-sm"
                        style={{
                          background: 'rgba(66,184,165,0.18)',
                          color: '#FFFFFF',
                          borderColor: 'rgba(66,184,165,0.38)',
                        }}
                        onClick={() => handleDownloadQr(activePass)}
                      >
                        <Download size={12} /> Baixar PNG
                      </button>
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
                    <div style={{ color: '#637792', fontSize: '11px', fontWeight: 700 }}>Estado Atual</div>
                    <div style={{ fontWeight: 700, color: '#167C80' }}>
                      {activePass.status}
                    </div>
                  </div>
                </div>

                {/* Linha temporal real (Hora de Angola • WAT UTC+1) */}
                <div className="ka-qr-timeline">
                  <div className="ka-qr-timeline-cell">
                    <span>Criado (WAT)</span>
                    <strong className="ka-tabular">
                      {activePass.createdAt ? formatAngolaDateTime(activePass.createdAt) : activePass.time || '—'}
                    </strong>
                  </div>
                  <div className="ka-qr-timeline-cell">
                    <span>Entrada</span>
                    <strong className="ka-tabular" style={{ color: activePass.enteredAt ? '#0E8A5F' : '#7789A3' }}>
                      {activePass.enteredAt
                        ? formatAngolaTime(activePass.enteredAt)
                        : activePass.status === 'No condomínio'
                        ? activePass.time
                        : '—'}
                    </strong>
                  </div>
                  <div className="ka-qr-timeline-cell">
                    <span>Saída</span>
                    <strong className="ka-tabular" style={{ color: activePass.exitedAt ? '#142B4A' : '#7789A3' }}>
                      {activePass.exitedAt ? formatAngolaTime(activePass.exitedAt) : '—'}
                    </strong>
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
                      Visita concluída (saída registada{activePass.exitedAt ? ` às ${formatAngolaTime(activePass.exitedAt)}` : ''})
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

      {/* Modal do Leitor QR pela Câmara / Leitor Óptico */}
      <QrScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        accessLogs={accessLogs}
        condoName={activeCondo?.name || 'Condomínio'}
        onSelectPass={(id) => setSelectedId(id)}
        onUpdateStatus={updateAccessStatus}
      />

      {/* Modal de Ampliação do QR Code para leitura fácil */}
      {zoomPass && (
        <div
          className="ka-modal-backdrop"
          onClick={() => setZoomPass(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`QR Code ampliado ${zoomPass.qrCode}`}
        >
          <div className="ka-modal" style={{ maxWidth: '380px' }} onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <div>
                <h3>Passe QR — {zoomPass.qrCode}</h3>
                <div style={{ fontSize: '12px', color: '#637792', marginTop: '2px' }}>
                  {zoomPass.visitorName} • {zoomPass.unit}
                </div>
              </div>
              <button type="button" className="ka-modal-close" onClick={() => setZoomPass(null)} aria-label="Fechar">
                <X size={16} />
              </button>
            </div>
            <div
              className="ka-modal-body"
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}
            >
              <div
                style={{
                  background: '#FFFFFF',
                  padding: '14px',
                  borderRadius: '14px',
                  border: '1px solid #DCE5EE',
                  boxShadow: '0 8px 24px rgba(20, 43, 74, 0.08)',
                }}
              >
                <KondoQrCode value={zoomPass.qrCode} size={232} quietZone={4} />
              </div>
              <div style={{ textAlign: 'center', fontSize: '12.5px', color: '#536379' }}>
                Aponte qualquer câmara ou leitor óptico KONDO Access para validar este passe.
              </div>
              <button
                type="button"
                className="ka-btn ka-btn-teal"
                style={{ width: '100%' }}
                onClick={() => handleDownloadQr(zoomPass)}
              >
                <Download size={15} /> Baixar Cartão QR (PNG)
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
