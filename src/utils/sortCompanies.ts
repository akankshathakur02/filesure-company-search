import type { Company } from '../types/company.ts';

export type SortOption =
  | 'relevance'
  | 'name_asc'
  | 'name_desc'
  | 'date_desc'
  | 'date_asc'
  | 'capital_desc'
  | 'capital_asc';

export interface SortOptionDefinition {
  value: SortOption;
  label: string;
}

export const SORT_OPTIONS: readonly SortOptionDefinition[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'name_asc', label: 'Company Name: A to Z' },
  { value: 'name_desc', label: 'Company Name: Z to A' },
  { value: 'date_desc', label: 'Newest Incorporated' },
  { value: 'date_asc', label: 'Oldest Incorporated' },
  { value: 'capital_desc', label: 'Highest Paid-Up Capital' },
  { value: 'capital_asc', label: 'Lowest Paid-Up Capital' },
] as const;

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function getDefaultSortOption(hasActiveSearch: boolean): SortOption {
  return hasActiveSearch ? 'relevance' : 'name_asc';
}

export function resolveEffectiveSortOption(
  selectedSort: SortOption | null,
  hasActiveSearch: boolean,
): SortOption {
  if (selectedSort === null) {
    return getDefaultSortOption(hasActiveSearch);
  }
  if (selectedSort === 'relevance' && !hasActiveSearch) {
    return 'name_asc';
  }
  return selectedSort;
}

/**
 * Parses a normalized ISO date (YYYY-MM-DD) into a UTC timestamp, returning null
 * if missing or invalid so invalid dates always sort after valid dates.
 */
function getValidDateTimestamp(isoDate: string | null): number | null {
  if (typeof isoDate !== 'string') {
    return null;
  }
  const trimmed = isoDate.trim();
  const match = ISO_DATE_PATTERN.exec(trimmed);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const timestamp = Date.UTC(year, month - 1, day);
  const date = new Date(timestamp);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return timestamp;
}

function getValidCapital(value: number | null): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return value;
}

function compareNames(a: string, b: string): number {
  return a.trim().localeCompare(b.trim(), 'en', { sensitivity: 'base' });
}

function compareSecondary(a: Company, b: Company): number {
  const nameDiff = compareNames(a.name, b.name);
  if (nameDiff !== 0) {
    return nameDiff;
  }
  const cnDiff = a.companyNumber.localeCompare(b.companyNumber, 'en', {
    sensitivity: 'base',
  });
  if (cnDiff !== 0) {
    return cnDiff;
  }
  return a.rowNumber - b.rowNumber;
}

/**
 * Returns a new sorted array without mutating the input list or company objects.
 * Missing or invalid dates and paid-up capital values always sort AFTER valid
 * values in both ascending and descending modes.
 */
export function sortCompanyItems<T extends { company: Company }>(
  items: readonly T[],
  sortOption: SortOption,
  hasActiveSearch: boolean,
): T[] {
  const effectiveSort = resolveEffectiveSortOption(sortOption, hasActiveSearch);

  if (effectiveSort === 'relevance') {
    // Preserve exact Phase 3 hybrid + Fuse.js relevance ordering.
    return [...items];
  }

  const copy = [...items];

  copy.sort((itemA, itemB) => {
    const a = itemA.company;
    const b = itemB.company;

    switch (effectiveSort) {
      case 'name_asc': {
        const diff = compareNames(a.name, b.name);
        return diff !== 0 ? diff : compareSecondary(a, b);
      }

      case 'name_desc': {
        const diff = compareNames(b.name, a.name);
        return diff !== 0 ? diff : compareSecondary(a, b);
      }

      case 'date_desc':
      case 'date_asc': {
        const timeA = getValidDateTimestamp(a.incorporatedDate);
        const timeB = getValidDateTimestamp(b.incorporatedDate);

        if (timeA === null && timeB === null) {
          return compareSecondary(a, b);
        }
        if (timeA === null) {
          return 1;
        }
        if (timeB === null) {
          return -1;
        }

        const diff = effectiveSort === 'date_desc' ? timeB - timeA : timeA - timeB;
        return diff !== 0 ? diff : compareSecondary(a, b);
      }

      case 'capital_desc':
      case 'capital_asc': {
        const capA = getValidCapital(a.paidUpCapitalInr);
        const capB = getValidCapital(b.paidUpCapitalInr);

        if (capA === null && capB === null) {
          return compareSecondary(a, b);
        }
        if (capA === null) {
          return 1;
        }
        if (capB === null) {
          return -1;
        }

        const diff = effectiveSort === 'capital_desc' ? capB - capA : capA - capB;
        return diff !== 0 ? diff : compareSecondary(a, b);
      }
    }
  });

  return copy;
}
