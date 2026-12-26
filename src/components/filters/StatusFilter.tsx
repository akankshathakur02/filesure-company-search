import { FILTER_ALL, type FilterOption } from '../../utils/filterCompanies.ts';

interface StatusFilterProps {
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}

export function StatusFilter({
  options,
  value,
  onChange,
  disabled,
}: StatusFilterProps) {
  const isActive = value !== FILTER_ALL;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="status-filter" className="text-xs font-medium text-ink/80">
          Company Status
        </label>
        {isActive && !disabled && (
          <button
            type="button"
            onClick={() => onChange(FILTER_ALL)}
            className="cursor-pointer text-[11px] font-medium text-accent transition-colors hover:text-accent-hover focus:outline-none focus-visible:underline"
          >
            Reset
          </button>
        )}
      </div>

      <select
        id="status-filter"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className={`h-10 w-full rounded-lg border px-3 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:bg-canvas/70 disabled:text-muted ${
          isActive && !disabled
            ? 'border-accent/60 bg-blue-50/30 text-navy font-medium'
            : 'border-line bg-surface text-ink hover:border-navy/30'
        }`}
      >
        <option value={FILTER_ALL}>All Statuses</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
