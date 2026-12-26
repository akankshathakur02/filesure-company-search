import { ArrowUpDown } from 'lucide-react';
import { SORT_OPTIONS, type SortOption } from '../../utils/sortCompanies.ts';

interface SortDropdownProps {
  value: SortOption;
  onChange: (value: SortOption) => void;
  hasActiveSearch: boolean;
  disabled: boolean;
}

export function SortDropdown({
  value,
  onChange,
  hasActiveSearch,
  disabled,
}: SortDropdownProps) {
  return (
    <div className="flex w-full items-center gap-2 sm:w-auto">
      <ArrowUpDown className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
      <label
        htmlFor="sort-control"
        className="shrink-0 text-xs font-medium text-muted"
      >
        Sort by
      </label>
      <select
        id="sort-control"
        value={value}
        onChange={(event) => onChange(event.target.value as SortOption)}
        disabled={disabled}
        className="h-10 w-full min-w-0 cursor-pointer rounded-lg border border-line bg-surface px-3 text-sm text-ink transition-colors hover:border-navy/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:bg-canvas/70 disabled:text-muted sm:w-52"
      >
        {SORT_OPTIONS.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.value === 'relevance' && !hasActiveSearch}
          >
            {option.value === 'relevance' && !hasActiveSearch
              ? 'Relevance (search only)'
              : option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
