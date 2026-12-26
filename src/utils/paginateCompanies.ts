export const DEFAULT_PAGE_SIZE = 20;

export interface PaginationResult<T> {
  visibleItems: T[];
  totalItems: number;
  pageSize: number;
  currentPage: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  rangeStart: number;
  rangeEnd: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

/**
 * Computes safe pagination bounds and returns the sliced visible page items.
 * Never mutates the input array. Clamps out-of-range page requests cleanly.
 */
export function getPaginationState<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize = DEFAULT_PAGE_SIZE,
): PaginationResult<T> {
  const safePageSize = pageSize > 0 ? Math.trunc(pageSize) : DEFAULT_PAGE_SIZE;
  const totalItems = items.length;
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / safePageSize);

  if (totalItems === 0) {
    return {
      visibleItems: [],
      totalItems: 0,
      pageSize: safePageSize,
      currentPage: 1,
      totalPages: 0,
      startIndex: 0,
      endIndex: 0,
      rangeStart: 0,
      rangeEnd: 0,
      hasPrevious: false,
      hasNext: false,
    };
  }

  const normalizedRequested = Number.isFinite(requestedPage)
    ? Math.trunc(requestedPage)
    : 1;
  const currentPage = Math.min(Math.max(1, normalizedRequested), totalPages);
  const startIndex = (currentPage - 1) * safePageSize;
  const endIndex = Math.min(startIndex + safePageSize, totalItems);

  return {
    visibleItems: items.slice(startIndex, endIndex),
    totalItems,
    pageSize: safePageSize,
    currentPage,
    totalPages,
    startIndex,
    endIndex,
    rangeStart: startIndex + 1,
    rangeEnd: endIndex,
    hasPrevious: currentPage > 1,
    hasNext: currentPage < totalPages,
  };
}

export type PageToken = number | 'ellipsis';

/**
 * Generates compact page number tokens with ellipses for large page counts.
 */
export function getVisiblePageNumbers(
  currentPage: number,
  totalPages: number,
): PageToken[] {
  if (totalPages <= 0) {
    return [];
  }
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const tokens: PageToken[] = [1];

  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    tokens.push('ellipsis');
  }

  for (let page = windowStart; page <= windowEnd; page += 1) {
    tokens.push(page);
  }

  if (windowEnd < totalPages - 1) {
    tokens.push('ellipsis');
  }

  tokens.push(totalPages);
  return tokens;
}
