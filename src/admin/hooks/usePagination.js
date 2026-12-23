import { useMemo, useState } from 'react';
import { getPaginationRange } from '../utils/uiHelpers.js';

export { getPaginationRange };

/**
 * Reusable client-side pagination hook with automatic page clamping
 * whenever filters or search queries shrink the dataset.
 */
export function usePagination(items, options = {}) {
  const defaultPageSize = options.defaultPageSize ?? 8;
  const pageSizeOptions = options.pageSizeOptions ?? [5, 8, 12, 25];

  const [page, setPageState] = useState(1);
  const [pageSize, setPageSizeState] = useState(defaultPageSize);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const startIndex = totalItems === 0 ? 0 : (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const paginatedItems = useMemo(
    () => items.slice(startIndex, endIndex),
    [items, startIndex, endIndex]
  );

  const setPage = (nextPage) => {
    const clamped = Math.min(Math.max(1, Number(nextPage) || 1), totalPages);
    setPageState(clamped);
  };

  const setPageSize = (nextSize) => {
    const parsed = Math.max(1, Number(nextSize) || defaultPageSize);
    setPageSizeState(parsed);
    setPageState(1);
  };

  return {
    page: safePage,
    pageSize,
    pageSizeOptions,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    paginatedItems,
    setPage,
    setPageSize,
  };
}
