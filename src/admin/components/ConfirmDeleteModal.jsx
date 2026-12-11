import React, { useEffect, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

/**
 * Modal padronizado de confirmação de eliminação/arquivamento com exibição clara das regras
 * de integridade, confirmação digitada opcional (ex.: código do condomínio), fecho por Escape e erro do servidor.
 */
export function ConfirmDeleteModal({
  open,
  title,
  subject,
  description,
  rules = [],
  requiredCode = '',
  errorMsg = '',
  submitting = false,
  confirmLabel = 'Confirmar Eliminação',
  onCancel,
  onConfirm,
}) {
  const scopeKey = `${open ? '1' : '0'}:${requiredCode}:${subject || ''}`;
  const [codeState, setCodeState] = useState({ key: '', value: '' });
  const typedCode = codeState.key === scopeKey ? codeState.value : '';

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        setCodeState({ key: '', value: '' });
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onCancel]);

  if (!open) return null;

  const needsCode = Boolean(requiredCode);
  const codeMatches =
    !needsCode || typedCode.trim().toUpperCase() === String(requiredCode).trim().toUpperCase();

  const handleClose = () => {
    setCodeState({ key: '', value: '' });
    onCancel();
  };

  const handleConfirm = () => {
    if (!codeMatches || submitting) return;
    onConfirm(typedCode.trim().toUpperCase());
  };

  return (
    <div
      className="ka-modal-backdrop"
      onClick={submitting ? undefined : handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="ka-modal" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
        <div className="ka-modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background: '#FEE2E2',
                color: '#B42318',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <AlertTriangle size={17} />
            </span>
            <h2>{title}</h2>
          </div>
          <button
            type="button"
            className="ka-modal-close"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Fechar janela"
          >
            <X size={17} />
          </button>
        </div>

        <div className="ka-modal-form">
          {subject && (
            <div
              style={{
                padding: '10px 13px',
                borderRadius: '10px',
                background: '#F4F7FA',
                border: '1px solid #DCE5EE',
                fontSize: '13px',
                fontWeight: 800,
                color: '#142B4A',
              }}
            >
              {subject}
            </div>
          )}

          {description && (
            <p style={{ fontSize: '13px', lineHeight: 1.55, color: '#424F60', margin: 0 }}>
              {description}
            </p>
          )}

          {rules.length > 0 && (
            <ul
              style={{
                margin: 0,
                padding: '10px 14px 10px 26px',
                borderRadius: '10px',
                background: '#FFFBEB',
                border: '1px solid #FDE68A',
                fontSize: '12px',
                lineHeight: 1.55,
                color: '#78350F',
              }}
            >
              {rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}

          {needsCode && (
            <div className="ka-field">
              <label>
                Confirmação obrigatória — introduza o código <strong>{requiredCode}</strong>
              </label>
              <input
                type="text"
                className="ka-input"
                placeholder={`Introduza ${requiredCode} para confirmar`}
                value={typedCode}
                onChange={(e) => setCodeState({ key: scopeKey, value: e.target.value })}
                autoFocus
              />
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                fontSize: '12.5px',
                fontWeight: 700,
                color: '#B42318',
                lineHeight: 1.45,
              }}
            >
              {errorMsg}
            </div>
          )}

          <div className="ka-modal-foot">
            <button type="button" className="ka-btn ka-btn-outline" onClick={handleClose} disabled={submitting}>
              Cancelar
            </button>
            <button
              type="button"
              className="ka-btn ka-btn-danger"
              onClick={handleConfirm}
              disabled={submitting || !codeMatches}
            >
              <Trash2 size={14} />
              {submitting ? 'A verificar...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
