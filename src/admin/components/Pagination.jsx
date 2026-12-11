import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getPaginationRange } from '../hooks/usePagination';

export function Pagination({
  page,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  pageSize,
  pageSizeOptions = [5, 8, 12, 25],
  itemLabel = 'registos',
  onPageChange,
  onPageSizeChange,
}) {
  if (totalItems === 0) return null;

  const range = getPaginationRange(page, totalPages);
  const from = startIndex + 1;
  const to = endIndex;

  return (
    <nav className="ka-pagination" aria-label={`Paginação de ${itemLabel}`}>
      <div className="ka-pg-left">
        <span className="ka-pg-summary ka-tabular">
          A mostrar <strong>{from}–{to}</strong> de <strong>{totalItems}</strong> {itemLabel}
        </span>

        {onPageSizeChange && (
          <label className="ka-pg-size">
            <span>Por página</span>
            <select
              className="ka-pg-select"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label={`Itens por página (${itemLabel})`}
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="ka-pg-controls">
        <button
          type="button"
          className="ka-pg-btn ka-pg-nav"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Página anterior"
        >
          <ChevronLeft size={14} />
          <span>Anterior</span>
        </button>

        <div className="ka-pg-pages">
          {range.map((entry) => {
            if (typeof entry === 'string') {
              return (
                <span key={entry} className="ka-pg-ellipsis" aria-hidden="true">
                  …
                </span>
              );
            }
            const isActive = entry === page;
            return (
              <button
                key={entry}
                type="button"
                className={`ka-pg-btn ka-pg-num ka-tabular${isActive ? ' active' : ''}`}
                onClick={() => onPageChange(entry)}
                aria-label={`Página ${entry}`}
                aria-current={isActive ? 'page' : undefined}
              >
                {entry}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="ka-pg-btn ka-pg-nav"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Próxima página"
        >
          <span>Próxima</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </nav>
  );
}
