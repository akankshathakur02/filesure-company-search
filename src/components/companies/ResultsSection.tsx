import {
  AlertCircle,
  Building2,
  Calendar,
  Hash,
  History,
  IndianRupee,
  Loader2,
  MapPin,
  RefreshCw,
  SearchX,
} from 'lucide-react';
import type {
  SearchMatchType,
  SearchValidationResult,
} from '../../services/searchService.ts';
import type { Company } from '../../types/company.ts';
import {
  formatIncorporationDate,
  formatInrCapital,
} from '../../utils/formatters.ts';
import type { PaginationResult } from '../../utils/paginateCompanies.ts';
import type { SortOption } from '../../utils/sortCompanies.ts';
import { Pagination } from '../common/Pagination.tsx';
import { SortDropdown } from '../common/SortDropdown.tsx';
import { StateMessage } from '../common/StateMessage.tsx';

export interface DisplayCompanyItem {
  company: Company;
  matchType?: SearchMatchType | null;
  matchField?: 'companyNumber' | 'name' | 'oldName' | null;
}

interface ResultsSectionProps {
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  pagination: PaginationResult<DisplayCompanyItem>;
  sortOption: SortOption;
  onSortChange: (value: SortOption) => void;
  onPageChange: (page: number) => void;
  isSearching: boolean;
  validation: SearchValidationResult;
  hasActiveSearch: boolean;
  hasActiveFilters: boolean;
  hasDuplicateCompanyNumbers: boolean;
  onClearSearch: () => void;
  onResetFilters: () => void;
}

function getStatusBadgeClasses(status: string | null): string {
  switch (status?.toLowerCase()) {
    case 'active':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'amalgamated':
      return 'border-blue-200 bg-blue-50 text-blue-700';
    case 'strike off':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    case 'under liquidation':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    default:
      return 'border-line bg-canvas text-muted';
  }
}

function getMatchLabel(matchType?: SearchMatchType | null): string | null {
  switch (matchType) {
    case 'exact_company_number':
      return 'Exact CIN Match';
    case 'partial_company_number':
      return 'Matched by CIN';
    case 'exact_old_name':
    case 'strong_old_name':
    case 'fuzzy_old_name':
      return 'Matched Previous Name';
    case 'fuzzy_name':
      return 'Approximate Match';
    default:
      return null;
  }
}

export function ResultsSection({
  loading,
  error,
  onRetry,
  pagination,
  sortOption,
  onSortChange,
  onPageChange,
  isSearching,
  validation,
  hasActiveSearch,
  hasActiveFilters,
  hasDuplicateCompanyNumbers,
  onClearSearch,
  onResetFilters,
}: ResultsSectionProps) {
  const {
    visibleItems,
    totalItems,
    currentPage,
    totalPages,
    rangeStart,
    rangeEnd,
    hasPrevious,
    hasNext,
  } = pagination;

  const hasInvalidQuery =
    validation.status === 'too_short' || validation.status === 'too_long';

  const renderSubtitle = () => {
    if (loading) {
      return (
        <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" aria-hidden="true" />
          Loading company records...
        </p>
      );
    }

    if (error) {
      return (
        <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-red-700">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Unable to load company dataset
        </p>
      );
    }

    if (hasInvalidQuery) {
      return (
        <p className="mt-0.5 text-xs text-amber-700">
          {validation.message}
        </p>
      );
    }

    if (isSearching) {
      return (
        <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" aria-hidden="true" />
          Searching company records...
        </p>
      );
    }

    const label = totalItems === 1 ? 'company found' : 'companies found';
    return (
      <p aria-live="polite" className="mt-0.5 text-xs font-medium text-navy">
        {totalItems.toLocaleString('en-IN')} {label}
      </p>
    );
  };

  const renderBody = () => {
    if (loading) {
      return (
        <StateMessage
          icon={Loader2}
          tone="loading"
          role="status"
          title="Loading company records..."
          description="Fetching and validating the company dataset in memory."
        />
      );
    }

    if (error) {
      return (
        <StateMessage
          icon={AlertCircle}
          tone="error"
          role="alert"
          title="Unable to load company records."
          description="Please check your connection and try again."
          detail={error}
          actions={
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-navy px-4 text-sm font-medium text-white transition-colors hover:bg-navy-light focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry Loading
            </button>
          }
        />
      );
    }

    if (hasInvalidQuery) {
      return (
        <StateMessage
          icon={AlertCircle}
          tone="warning"
          role="status"
          title="Invalid search query"
          description={validation.message ?? 'Please enter a valid search query.'}
          actions={
            <button
              type="button"
              onClick={onClearSearch}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface px-4 text-sm font-medium text-navy transition-colors hover:bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Clear search
            </button>
          }
        />
      );
    }

    if (totalItems === 0 && !isSearching) {
      const noResultsDescription =
        hasActiveSearch && hasActiveFilters
          ? 'No companies match your current search query and selected filters.'
          : hasActiveFilters
            ? 'No companies match the selected state and status filters.'
            : 'Try checking the spelling or changing your search filters.';

      return (
        <StateMessage
          icon={SearchX}
          tone="neutral"
          role="status"
          title="No companies found."
          description={noResultsDescription}
          actions={
            <>
              {validation.status !== 'idle' && (
                <button
                  type="button"
                  onClick={onClearSearch}
                  className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface px-4 text-sm font-medium text-navy transition-colors hover:bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  Clear search
                </button>
              )}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface px-4 text-sm font-medium text-navy transition-colors hover:bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  Reset filters
                </button>
              )}
            </>
          }
        />
      );
    }

    return (
      <div>
        {hasDuplicateCompanyNumbers && (
          <div className="border-b border-amber-200 bg-amber-50/70 px-5 py-2.5 text-xs text-amber-900 sm:px-6">
            Note: Some matching records share the same company number in the source dataset. All distinct source rows are preserved below.
          </div>
        )}

        <ul className="divide-y divide-line" aria-label="Company results">
          {visibleItems.map((result) => {
            const { company, matchType, matchField } = result;
            const matchLabel = getMatchLabel(matchType);
            const isOldNameMatch = matchField === 'oldName';

            return (
              <li
                key={`${company.rowNumber}-${company.companyNumber}`}
                className="px-5 py-4 transition-colors hover:bg-canvas/55 sm:px-6 sm:py-5"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold leading-snug text-navy break-words">
                          {company.name || 'Not Available'}
                        </h3>
                        {matchLabel && (
                          <span
                            className={
                              isOldNameMatch
                                ? 'inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700'
                                : 'inline-flex items-center rounded-full border border-line bg-canvas px-2 py-0.5 text-[11px] font-medium text-muted'
                            }
                          >
                            {matchLabel}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 inline-flex flex-wrap items-center gap-1.5 font-mono text-xs text-muted">
                        <Hash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{company.companyNumber || 'Not Available'}</span>
                      </p>

                      {company.oldName && (
                        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-ink/80">
                          <History
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
                            aria-hidden="true"
                          />
                          <span>
                            <span className="font-medium text-muted">Previous name:</span>{' '}
                            {company.oldName}
                          </span>
                        </p>
                      )}
                    </div>

                    <span
                      className={`inline-flex w-fit shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClasses(company.status)}`}
                    >
                      {company.status ?? 'Not Available'}
                    </span>
                  </div>

                  <dl className="grid grid-cols-1 gap-2.5 pt-1 text-xs sm:grid-cols-3 sm:gap-4">
                    <div className="flex items-center gap-2 text-muted">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-navy/60" aria-hidden="true" />
                      <dt className="sr-only">State</dt>
                      <dd className="truncate text-ink/85">
                        {company.state ?? 'Not Available'}
                      </dd>
                    </div>

                    <div className="flex items-center gap-2 text-muted">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-navy/60" aria-hidden="true" />
                      <dt className="sr-only">Incorporated</dt>
                      <dd className="text-ink/85">
                        {formatIncorporationDate(
                          company.incorporatedDate,
                          company.incorporatedRaw,
                        )}
                      </dd>
                    </div>

                    <div className="flex items-center gap-2 text-muted">
                      <IndianRupee
                        className="h-3.5 w-3.5 shrink-0 text-navy/60"
                        aria-hidden="true"
                      />
                      <dt className="sr-only">Paid-Up Capital</dt>
                      <dd className="font-medium text-ink/90">
                        {formatInrCapital(
                          company.paidUpCapitalInr,
                          company.paidUpCapitalRaw,
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <section
      id="results"
      aria-labelledby="results-heading"
      className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs"
    >
      <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-canvas text-navy sm:flex">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="results-heading" className="text-base font-semibold text-ink">
              Company Directory
            </h2>
            {renderSubtitle()}
          </div>
        </div>

        <SortDropdown
          value={sortOption}
          onChange={onSortChange}
          hasActiveSearch={hasActiveSearch}
          disabled={loading || Boolean(error) || hasInvalidQuery}
        />
      </div>

      {renderBody()}

      {!loading && !error && !hasInvalidQuery && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          hasPrevious={hasPrevious}
          hasNext={hasNext}
          onPageChange={onPageChange}
        />
      )}
    </section>
  );
}
