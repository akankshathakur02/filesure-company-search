import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { FILTER_ALL, type FilterOption } from '../../utils/filterCompanies.ts';
import { StateFilter } from './StateFilter.tsx';
import { StatusFilter } from './StatusFilter.tsx';

interface FilterBarProps {
  stateOptions: FilterOption[];
  statusOptions: FilterOption[];
  selectedState: string;
  selectedStatus: string;
  onStateChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onResetFilters: () => void;
  disabled: boolean;
}

export function FilterBar({
  stateOptions,
  statusOptions,
  selectedState,
  selectedStatus,
  onStateChange,
  onStatusChange,
  onResetFilters,
  disabled,
}: FilterBarProps) {
  const activeCount =
    (selectedState !== FILTER_ALL ? 1 : 0) +
    (selectedStatus !== FILTER_ALL ? 1 : 0);
  const hasActiveFilters = activeCount > 0;

  return (
    <section
      id="filters"
      aria-labelledby="filters-heading"
      className="rounded-xl border border-line bg-surface p-5 shadow-xs sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-navy" aria-hidden="true" />
          <h2 id="filters-heading" className="text-sm font-semibold text-ink sm:text-base">
            Filters
          </h2>
        </div>

        {hasActiveFilters && !disabled ? (
          <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
            {activeCount} active
          </span>
        ) : (
          <span className="text-xs text-muted">
            {disabled
              ? 'Loading filter options...'
              : 'Filter by state or company status'}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
        <StateFilter
          options={stateOptions}
          value={selectedState}
          onChange={onStateChange}
          disabled={disabled}
        />

        <StatusFilter
          options={statusOptions}
          value={selectedStatus}
          onChange={onStatusChange}
          disabled={disabled}
        />

        <button
          type="button"
          onClick={onResetFilters}
          disabled={disabled || !hasActiveFilters}
          className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-navy transition-colors hover:bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:bg-canvas/70 disabled:text-muted sm:col-span-2 lg:col-span-1 lg:w-auto"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset Filters
        </button>
      </div>
    </section>
  );
}
