import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getVisiblePageNumbers } from '../../utils/paginateCompanies.ts';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  rangeStart: number;
  rangeEnd: number;
  hasPrevious: boolean;
  hasNext: boolean;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  rangeStart,
  rangeEnd,
  hasPrevious,
  hasNext,
  onPageChange,
}: PaginationProps) {
  if (totalItems === 0 || totalPages === 0) {
    return null;
  }

  const pageTokens = getVisiblePageNumbers(currentPage, totalPages);
  const unitLabel = totalItems === 1 ? 'company' : 'companies';

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col gap-3 border-t border-line bg-canvas/40 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <p className="font-medium text-ink/80">
          Showing {rangeStart.toLocaleString('en-IN')}&ndash;
          {rangeEnd.toLocaleString('en-IN')} of{' '}
          {totalItems.toLocaleString('en-IN')} {unitLabel}
        </p>
        <span className="text-muted">
          Page {currentPage.toLocaleString('en-IN')} of{' '}
          {totalPages.toLocaleString('en-IN')}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={!hasPrevious}
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-line bg-surface px-3 text-xs font-medium text-navy transition-colors hover:bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:bg-canvas/70 disabled:text-muted"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Previous
        </button>

        <div className="hidden items-center gap-1 sm:flex">
          {pageTokens.map((token, idx) =>
            token === 'ellipsis' ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-1.5 text-xs text-muted select-none"
                aria-hidden="true"
              >
                &hellip;
              </span>
            ) : (
              <button
                key={token}
                type="button"
                onClick={() => onPageChange(token)}
                aria-label={`Page ${token}`}
                aria-current={token === currentPage ? 'page' : undefined}
                className={`inline-flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-md border px-2.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  token === currentPage
                    ? 'border-navy bg-navy text-white'
                    : 'border-line bg-surface text-ink hover:bg-canvas hover:text-navy'
                }`}
              >
                {token}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={!hasNext}
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-line bg-surface px-3 text-xs font-medium text-navy transition-colors hover:bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:bg-canvas/70 disabled:text-muted"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
