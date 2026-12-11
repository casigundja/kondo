import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

/**
 * Modal padronizado de confirmação de exclusão com exibição clara das regras
 * de integridade e eventual bloqueio devolvido pelo PostgreSQL.
 */
export function ConfirmDeleteModal({
  open,
  title,
  subject,
  description,
  rules = [],
  errorMsg = '',
  submitting = false,
  confirmLabel = 'Confirmar Exclusão',
  onCancel,
  onConfirm,
}) {
  if (!open) return null;

  return (
    <div
      className="ka-modal-backdrop"
      onClick={submitting ? undefined : onCancel}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="ka-modal" style={{ maxWidth: '470px' }} onClick={(e) => e.stopPropagation()}>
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
            onClick={onCancel}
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
            <button type="button" className="ka-btn ka-btn-outline" onClick={onCancel} disabled={submitting}>
              Cancelar
            </button>
            <button type="button" className="ka-btn ka-btn-danger" onClick={onConfirm} disabled={submitting}>
              <Trash2 size={14} />
              {submitting ? 'A verificar...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
