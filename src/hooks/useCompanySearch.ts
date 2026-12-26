import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createCompanySearchIndex,
  executeIndexedCompanySearch,
  validateSearchQuery,
  type SearchResultItem,
  type SearchValidationResult,
} from '../services/searchService.ts';
import type { Company } from '../types/company.ts';

const SEARCH_DEBOUNCE_MS = 200;

export interface UseCompanySearchResult {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: SearchResultItem[];
  resultCount: number;
  isSearching: boolean;
  validation: SearchValidationResult;
  hasDuplicateCompanyNumbers: boolean;
  submitSearch: () => void;
  clearSearch: () => void;
}

export function useCompanySearch(
  companies: Company[],
  initialQuery = '',
): UseCompanySearchResult {
  const [searchQuery, setSearchQueryState] = useState<string>(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState<string>(initialQuery);
  const [isDebouncing, setIsDebouncing] = useState<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const searchIndex = useMemo(
    () => createCompanySearchIndex(companies),
    [companies],
  );

  const cancelPendingDebounce = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    cancelPendingDebounce();

    const instantValidation = validateSearchQuery(searchQuery);
    if (instantValidation.status !== 'valid') {
      setDebouncedQuery(searchQuery);
      setIsDebouncing(false);
      return;
    }

    if (searchQuery === debouncedQuery) {
      setIsDebouncing(false);
      return;
    }

    setIsDebouncing(true);
    timerRef.current = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setIsDebouncing(false);
      timerRef.current = null;
    }, SEARCH_DEBOUNCE_MS);

    return cancelPendingDebounce;
  }, [searchQuery, debouncedQuery, cancelPendingDebounce]);

  const setSearchQuery = useCallback((nextQuery: string) => {
    setSearchQueryState(nextQuery);
  }, []);

  const submitSearch = useCallback(() => {
    cancelPendingDebounce();
    setDebouncedQuery(searchQuery);
    setIsDebouncing(false);
  }, [cancelPendingDebounce, searchQuery]);

  const clearSearch = useCallback(() => {
    cancelPendingDebounce();
    setSearchQueryState('');
    setDebouncedQuery('');
    setIsDebouncing(false);
  }, [cancelPendingDebounce]);

  const validation = useMemo(
    () => validateSearchQuery(searchQuery),
    [searchQuery],
  );

  const execution = useMemo(() => {
    if (companies.length === 0) {
      return {
        validation,
        results: [] as SearchResultItem[],
        resultCount: 0,
        hasDuplicateCompanyNumbers: false,
      };
    }
    return executeIndexedCompanySearch(searchIndex, debouncedQuery);
  }, [companies.length, searchIndex, debouncedQuery, validation]);

  return {
    searchQuery,
    setSearchQuery,
    searchResults: execution.results,
    resultCount: execution.resultCount,
    isSearching: isDebouncing,
    validation,
    hasDuplicateCompanyNumbers: execution.hasDuplicateCompanyNumbers,
    submitSearch,
    clearSearch,
  };
}
