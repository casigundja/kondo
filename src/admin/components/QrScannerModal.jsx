import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  LogOut,
  QrCode,
  Search,
  X,
} from 'lucide-react';
import { formatAngolaTime } from '../utils/angolaTime';
import { extractKondoPassCode } from '../utils/qrCode';

/**
 * Modal de Leitura e Validação de Passe QR na Guarita (KONDO Access).
 * - Câmara ao vivo via getUserMedia + BarcodeDetector nativo (Chrome/Edge/Android)
 * - Fallback imediato para leitor óptico USB/Bluetooth ou introdução manual do código KND-...
 */
export function QrScannerModal({
  isOpen,
  onClose,
  accessLogs,
  condoName,
  onSelectPass,
  onUpdateStatus,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const inputRef = useRef(null);

  const [cameraState, setCameraState] = useState('idle'); // 'idle' | 'starting' | 'active' | 'unsupported' | 'denied'
  const [cameraMessage, setCameraMessage] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [scannedCode, setScannedCode] = useState('');
  const [matchedId, setMatchedId] = useState(null);
  const [notFoundCode, setNotFoundCode] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  const matchedPass = matchedId ? accessLogs.find((a) => a.id === matchedId) || null : null;

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const lookupCode = useCallback(
    (rawValue) => {
      const code = extractKondoPassCode(rawValue);
      if (!code) return false;
      setScannedCode(code);
      setManualCode(code);

      const found = accessLogs.find(
        (item) => String(item.qrCode || '').trim().toUpperCase() === code
      );
      if (found) {
        setMatchedId(found.id);
        setNotFoundCode('');
        onSelectPass?.(found.id);
        return true;
      }
      setMatchedId(null);
      setNotFoundCode(code);
      return false;
    },
    [accessLogs, onSelectPass]
  );

  const startCamera = useCallback(async () => {
    stopCamera();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraState('unsupported');
      setCameraMessage('Este navegador não expõe acesso à câmara. Use o campo abaixo ou leitor USB/Bluetooth.');
      return;
    }

    setCameraState('starting');
    setCameraMessage('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      if (typeof window === 'undefined' || typeof window.BarcodeDetector === 'undefined') {
        setCameraState('unsupported');
        setCameraMessage(
          'Câmara ligada, mas este navegador não suporta descodificação nativa (BarcodeDetector). Use Chrome/Edge/Android ou valide pelo código abaixo.'
        );
        return;
      }

      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      setCameraState('active');

      let lastCheck = 0;
      const scanFrame = async (ts) => {
        if (!streamRef.current || !videoRef.current) return;
        if (ts - lastCheck >= 220 && videoRef.current.readyState >= 2) {
          lastCheck = ts;
          try {
            const codes = await detector.detect(videoRef.current);
            if (Array.isArray(codes) && codes.length > 0 && codes[0]?.rawValue) {
              const found = lookupCode(codes[0].rawValue);
              if (found) {
                stopCamera();
                setCameraState('idle');
                return;
              }
            }
          } catch {
            // Ignora frames transitórios
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch (err) {
      stopCamera();
      setCameraState('denied');
      setCameraMessage(
        err?.name === 'NotAllowedError'
          ? 'Permissão de câmara recusada. Ative a câmara no navegador ou introduza o código manualmente.'
          : 'Não foi possível iniciar a câmara neste dispositivo. Pode validar pelo código ou leitor USB abaixo.'
      );
    }
  }, [lookupCode, stopCamera]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setCameraState('idle');
      setCameraMessage('');
      setManualCode('');
      setScannedCode('');
      setMatchedId(null);
      setNotFoundCode('');
      return undefined;
    }

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 120);

    startCamera();

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
      stopCamera();
    };
  }, [isOpen, onClose, startCamera, stopCamera]);

  if (!isOpen) return null;

  const handleManualSubmit = (e) => {
    e.preventDefault();
    lookupCode(manualCode);
  };

  const handleGateAction = async (nextStatus) => {
    if (!matchedPass || busyAction) return;
    setBusyAction(true);
    try {
      await onUpdateStatus(matchedPass.id, nextStatus);
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="ka-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Leitor QR da Guarita">
      <div className="ka-modal" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
        <div className="ka-modal-head">
          <div>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <QrCode size={18} color="#167C80" />
              Leitor QR da Guarita — KONDO Access
            </h3>
            <div style={{ fontSize: '12px', color: '#637792', marginTop: '2px' }}>
              Aponte a câmara para o Passe QR ou leia com leitor óptico em <strong>{condoName}</strong>
            </div>
          </div>
          <button type="button" className="ka-modal-close" onClick={onClose} aria-label="Fechar leitor">
            <X size={16} />
          </button>
        </div>

        <div className="ka-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Viewport da Câmara */}
          <div className="ka-scanner-stage">
            <video
              ref={videoRef}
              playsInline
              muted
              className="ka-scanner-video"
              style={{ display: cameraState === 'active' || cameraState === 'starting' || (cameraState === 'unsupported' && streamRef.current) ? 'block' : 'none' }}
            />
            {cameraState === 'active' && (
              <div className="ka-scanner-overlay" aria-hidden="true">
                <div className="ka-scanner-frame">
                  <span className="ka-qr-scan-line" />
                </div>
                <span className="ka-scanner-hint">A procurar código QR KONDO…</span>
              </div>
            )}
            {cameraState !== 'active' && cameraState !== 'starting' && (
              <div className="ka-scanner-placeholder">
                {cameraState === 'denied' || cameraState === 'unsupported' ? (
                  <CameraOff size={28} color="#42B8A5" />
                ) : (
                  <Camera size={28} color="#42B8A5" />
                )}
                <div style={{ fontSize: '12.5px', color: '#E6F4F3', fontWeight: 600, maxWidth: '340px' }}>
                  {cameraMessage ||
                    (matchedPass
                      ? `Código ${matchedPass.qrCode} detetado e validado.`
                      : 'Câmara em espera.')}
                </div>
                <button type="button" className="ka-btn ka-btn-sm ka-btn-teal" onClick={startCamera}>
                  <Camera size={13} /> {matchedPass ? 'Ler Novo Passe QR' : 'Ativar Câmara'}
                </button>
              </div>
            )}
          </div>

          {/* Entrada rápida / Leitor USB-Bluetooth */}
          <form onSubmit={handleManualSubmit} style={{ display: 'flex', gap: '8px' }}>
            <input
              ref={inputRef}
              className="ka-input ka-tabular"
              placeholder="Código QR ou leitor USB (ex.: KND-RAS-2512)"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              style={{ flex: 1, textTransform: 'uppercase', fontWeight: 700 }}
            />
            <button type="submit" className="ka-btn ka-btn-navy">
              <Search size={14} /> Validar
            </button>
          </form>

          {/* Resultado: Passe Não Encontrado */}
          {notFoundCode && !matchedPass && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                padding: '12px 14px',
                borderRadius: '12px',
                background: '#FEF3F2',
                border: '1px solid #FECDCA',
                color: '#B42318',
                fontSize: '12.5px',
              }}
            >
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
              <div>
                <div style={{ fontWeight: 800 }}>Passe não encontrado neste condomínio</div>
                <div style={{ marginTop: '2px' }}>
                  O código <strong className="ka-tabular">{notFoundCode}</strong> não corresponde a nenhuma autorização ativa em{' '}
                  <strong>{condoName}</strong>.
                </div>
              </div>
            </div>
          )}

          {/* Resultado: Passe Validado */}
          {matchedPass && (
            <div
              style={{
                padding: '14px',
                borderRadius: '12px',
                background: '#F4F7FA',
                border: '1px solid #DCE5EE',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div>
                  <div className="ka-tabular" style={{ fontSize: '12px', fontWeight: 800, color: '#167C80' }}>
                    {matchedPass.qrCode}
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: '#142B4A' }}>
                    {matchedPass.visitorName}
                  </div>
                  <div style={{ fontSize: '12px', color: '#536379' }}>
                    {matchedPass.unit} • {matchedPass.type} • BI: {matchedPass.documentBi}
                  </div>
                </div>
                <span
                  className={`ka-badge ${
                    matchedPass.status === 'No condomínio'
                      ? 'ka-badge-mint'
                      : matchedPass.status === 'Autorizado'
                      ? 'ka-badge-teal'
                      : 'ka-badge-navy'
                  }`}
                >
                  {matchedPass.status}
                </span>
              </div>

              <div style={{ fontSize: '11.5px', color: '#536379', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <span>
                  Autorizado por: <strong style={{ color: '#142B4A' }}>{matchedPass.authorizedBy}</strong>
                </span>
                <span>
                  Criado: <strong className="ka-tabular">{matchedPass.time}</strong>
                </span>
                {matchedPass.enteredAt && (
                  <span>
                    Entrada: <strong className="ka-tabular">{formatAngolaTime(matchedPass.enteredAt)}</strong>
                  </span>
                )}
                {matchedPass.exitedAt && (
                  <span>
                    Saída: <strong className="ka-tabular">{formatAngolaTime(matchedPass.exitedAt)}</strong>
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                {matchedPass.status === 'Autorizado' && (
                  <button
                    type="button"
                    className="ka-btn ka-btn-teal"
                    style={{ flex: 1 }}
                    disabled={busyAction}
                    onClick={() => handleGateAction('No condomínio')}
                  >
                    <CheckCircle2 size={15} /> {busyAction ? 'A registar…' : 'Confirmar Entrada Agora'}
                  </button>
                )}
                {matchedPass.status === 'No condomínio' && (
                  <button
                    type="button"
                    className="ka-btn ka-btn-navy"
                    style={{ flex: 1 }}
                    disabled={busyAction}
                    onClick={() => handleGateAction('Saída registada')}
                  >
                    <LogOut size={15} /> {busyAction ? 'A registar…' : 'Registar Saída Agora'}
                  </button>
                )}
                {matchedPass.status === 'Saída registada' && (
                  <div
                    style={{
                      flex: 1,
                      textAlign: 'center',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      background: '#E8EEF5',
                      color: '#536379',
                      fontSize: '12.5px',
                      fontWeight: 700,
                    }}
                  >
                    Passe concluído — saída já registada
                  </div>
                )}
              </div>
            </div>
          )}

          {scannedCode && !notFoundCode && !matchedPass && (
            <div style={{ fontSize: '12px', color: '#637792' }}>
              Último código lido: <strong className="ka-tabular">{scannedCode}</strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
