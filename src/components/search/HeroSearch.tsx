import type { FormEvent } from 'react';
import { AlertCircle, Loader2, Search, X } from 'lucide-react';
import type { SearchValidationStatus } from '../../services/searchService.ts';

interface HeroSearchProps {
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onSearchSubmit: () => void;
  onClearSearch: () => void;
  validationStatus: SearchValidationStatus;
  validationMessage: string | null;
  isSearching: boolean;
  disabled: boolean;
}

export function HeroSearch({
  searchQuery,
  onSearchQueryChange,
  onSearchSubmit,
  onClearSearch,
  validationStatus,
  validationMessage,
  isSearching,
  disabled,
}: HeroSearchProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!disabled) {
      onSearchSubmit();
    }
  };

  const hasValidationError =
    validationStatus === 'too_short' || validationStatus === 'too_long';

  return (
    <section
      id="search"
      className="border-b border-navy-dark bg-navy text-white"
      aria-labelledby="hero-heading"
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-3 inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-blue-100">
            Corporate Records Lookup
          </p>

          <h1
            id="hero-heading"
            className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl"
          >
            Find Any Company
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-blue-100/90 sm:text-lg">
            Search company information using company name, previous name or company number.
          </p>

          <form
            onSubmit={handleSubmit}
            role="search"
            aria-label="Company search"
            className="mt-8"
          >
            <div className="flex flex-col gap-2.5 rounded-xl border border-white/15 bg-surface p-2 shadow-sm sm:flex-row sm:items-center sm:gap-2">
              <div className="relative flex flex-1 items-center">
                <Search
                  className="pointer-events-none absolute left-3.5 h-5 w-5 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="company-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(event) => onSearchQueryChange(event.target.value)}
                  disabled={disabled}
                  placeholder="Search by company name, previous name or company number..."
                  aria-label="Search by company name, previous name or company number"
                  aria-invalid={hasValidationError}
                  aria-describedby={hasValidationError ? 'search-validation-message' : undefined}
                  className="h-12 w-full rounded-lg bg-transparent pl-11 pr-10 text-sm text-ink placeholder:text-muted/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
                />
                {searchQuery.length > 0 && !disabled && (
                  <button
                    type="button"
                    onClick={onClearSearch}
                    aria-label="Clear search"
                    className="absolute right-2.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-canvas hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={disabled}
                className="inline-flex h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:text-base"
              >
                {isSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="h-4 w-4" aria-hidden="true" />
                )}
                Search
              </button>
            </div>
          </form>

          {hasValidationError && validationMessage ? (
            <p
              id="search-validation-message"
              role="status"
              aria-live="polite"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-amber-200 sm:text-sm"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {validationMessage}
            </p>
          ) : (
            <p className="mt-3 text-xs text-blue-100/75 sm:text-sm">
              {disabled
                ? 'Search will be enabled once the company dataset finishes loading.'
                : 'Tip: Search handles small spelling mistakes, previous names (e.g., Pvt Ltd), and partial CIN numbers.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
