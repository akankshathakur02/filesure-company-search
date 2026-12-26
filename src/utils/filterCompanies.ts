import type { SearchResultItem } from '../services/searchService.ts';
import type { Company } from '../types/company.ts';

export const FILTER_ALL = 'all';
export const FILTER_MISSING = '__missing__';

export interface FilterOption {
  value: string;
  label: string;
}

/**
 * Normalizes a filter value for exact case-insensitive comparison.
 * Empty, whitespace-only, null, or undefined values normalize to null.
 */
export function normalizeFilterValue(
  value: string | null | undefined,
): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.toLowerCase() : null;
}

/**
 * Extracts unique, trimmed, case-insensitively deduplicated options from the
 * dataset while preserving meaningful original display labels. Sorts options
 * alphabetically and appends "Not Available" only when missing records exist.
 */
function extractUniqueFilterOptions(
  companies: Company[],
  selector: (company: Company) => string | null,
): FilterOption[] {
  const uniqueMap = new Map<string, string>();
  let hasMissing = false;

  for (const company of companies) {
    const raw = selector(company);
    const trimmed = typeof raw === 'string' ? raw.trim() : '';

    if (trimmed.length === 0) {
      hasMissing = true;
      continue;
    }

    const normalizedKey = trimmed.toLowerCase();
    if (!uniqueMap.has(normalizedKey)) {
      uniqueMap.set(normalizedKey, trimmed);
    }
  }

  const options: FilterOption[] = Array.from(uniqueMap.values())
    .sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }))
    .map((label) => ({ value: label, label }));

  if (hasMissing) {
    options.push({ value: FILTER_MISSING, label: 'Not Available' });
  }

  return options;
}

export function getStateFilterOptions(companies: Company[]): FilterOption[] {
  return extractUniqueFilterOptions(companies, (company) => company.state);
}

export function getStatusFilterOptions(companies: Company[]): FilterOption[] {
  return extractUniqueFilterOptions(companies, (company) => company.status);
}

/**
 * Strict normalized equality check (never partial substring matching).
 */
export function matchesFilterValue(
  rawValue: string | null | undefined,
  selectedFilter: string,
): boolean {
  if (selectedFilter === FILTER_ALL || selectedFilter.trim() === '') {
    return true;
  }

  const normalizedRecord = normalizeFilterValue(rawValue);

  if (selectedFilter === FILTER_MISSING) {
    return normalizedRecord === null;
  }

  const normalizedSelected = normalizeFilterValue(selectedFilter);
  if (normalizedSelected === null) {
    return true;
  }

  return normalizedRecord === normalizedSelected;
}

/**
 * Pure derived filter over company records (never mutates original records).
 */
export function filterCompanies(
  companies: Company[],
  selectedState: string,
  selectedStatus: string,
): Company[] {
  const stateAll = selectedState === FILTER_ALL || selectedState.trim() === '';
  const statusAll = selectedStatus === FILTER_ALL || selectedStatus.trim() === '';

  if (stateAll && statusAll) {
    return companies;
  }

  return companies.filter(
    (company) =>
      matchesFilterValue(company.state, selectedState) &&
      matchesFilterValue(company.status, selectedStatus),
  );
}

/**
 * Applies state and status filters to existing Phase 3 search results while
 * preserving the search ranking order and match metadata.
 */
export function filterSearchResults(
  results: SearchResultItem[],
  selectedState: string,
  selectedStatus: string,
): SearchResultItem[] {
  const stateAll = selectedState === FILTER_ALL || selectedState.trim() === '';
  const statusAll = selectedStatus === FILTER_ALL || selectedStatus.trim() === '';

  if (stateAll && statusAll) {
    return results;
  }

  return results.filter(
    (item) =>
      matchesFilterValue(item.company.state, selectedState) &&
      matchesFilterValue(item.company.status, selectedStatus),
  );
}

/**
 * Checks whether a derived list contains distinct records sharing the same
 * company number (so ambiguity can be surfaced without merging records).
 */
export function hasDuplicateCompanyNumbersInList(companies: Company[]): boolean {
  const seen = new Set<string>();
  for (const company of companies) {
    const key = company.companyNumber.trim().toUpperCase();
    if (!key) {
      continue;
    }
    if (seen.has(key)) {
      return true;
    }
    seen.add(key);
  }
  return false;
}
