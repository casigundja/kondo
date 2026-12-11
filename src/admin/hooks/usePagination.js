import { useMemo, useState } from 'react';

/**
 * Pure helper that builds visible page numbers with ellipsis markers
 * so large datasets stay compact (e.g. [1, 'ellipsis-left', 4, 5, 6, 'ellipsis-right', 12]).
 */
export function getPaginationRange(currentPage, totalPages) {
  if (totalPages <= 1) return [1];
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('ellipsis-right');
  pages.push(totalPages);

  return pages;
}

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
