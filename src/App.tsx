import { useCallback, useMemo, useState } from 'react';
import { Header } from './components/layout/Header.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { HeroSearch } from './components/search/HeroSearch.tsx';
import { DatasetStats } from './components/common/DatasetStats.tsx';
import { FilterBar } from './components/filters/FilterBar.tsx';
import {
  ResultsSection,
  type DisplayCompanyItem,
} from './components/companies/ResultsSection.tsx';
import { useCompanies } from './hooks/useCompanies.ts';
import { useCompanySearch } from './hooks/useCompanySearch.ts';
import {
  FILTER_ALL,
  filterCompanies,
  filterSearchResults,
  getStateFilterOptions,
  getStatusFilterOptions,
  hasDuplicateCompanyNumbersInList,
} from './utils/filterCompanies.ts';
import {
  DEFAULT_PAGE_SIZE,
  getPaginationState,
} from './utils/paginateCompanies.ts';
import {
  resolveEffectiveSortOption,
  sortCompanyItems,
  type SortOption,
} from './utils/sortCompanies.ts';

function App() {
  const {
    companies,
    totalCompanies,
    totalStates,
    totalStatuses,
    loading,
    error,
    retry,
  } = useCompanies();

  const {
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    validation,
    submitSearch,
    clearSearch,
  } = useCompanySearch(companies);

  const [selectedState, setSelectedState] = useState<string>(FILTER_ALL);
  const [selectedStatus, setSelectedStatus] = useState<string>(FILTER_ALL);
  const [selectedSort, setSelectedSort] = useState<SortOption | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const hasActiveSearch = validation.status === 'valid';

  const effectiveSort = useMemo(
    () => resolveEffectiveSortOption(selectedSort, hasActiveSearch),
    [selectedSort, hasActiveSearch],
  );

  const stateOptions = useMemo(
    () => getStateFilterOptions(companies),
    [companies],
  );

  const statusOptions = useMemo(
    () => getStatusFilterOptions(companies),
    [companies],
  );

  const hasActiveFilters =
    selectedState !== FILTER_ALL || selectedStatus !== FILTER_ALL;

  const handleSearchQueryChange = useCallback(
    (nextQuery: string) => {
      setSearchQuery(nextQuery);
      setCurrentPage(1);
    },
    [setSearchQuery],
  );

  const handleSearchSubmit = useCallback(() => {
    submitSearch();
    setCurrentPage(1);
  }, [submitSearch]);

  const handleClearSearch = useCallback(() => {
    clearSearch();
    setCurrentPage(1);
  }, [clearSearch]);

  const handleStateChange = useCallback((nextState: string) => {
    setSelectedState(nextState);
    setCurrentPage(1);
  }, []);

  const handleStatusChange = useCallback((nextStatus: string) => {
    setSelectedStatus(nextStatus);
    setCurrentPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSelectedState(FILTER_ALL);
    setSelectedStatus(FILTER_ALL);
    setCurrentPage(1);
  }, []);

  const handleSortChange = useCallback((nextSort: SortOption) => {
    setSelectedSort(nextSort);
    setCurrentPage(1);
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
    document.getElementById('results')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, []);

  // Single unified pipeline:
  // dataset -> search (Phase 3) -> state/status filter (Phase 4) -> sort -> paginate (Phase 5)
  const filteredResults: DisplayCompanyItem[] = useMemo(() => {
    if (validation.status === 'valid') {
      return filterSearchResults(searchResults, selectedState, selectedStatus);
    }

    if (validation.status === 'idle') {
      return filterCompanies(companies, selectedState, selectedStatus).map(
        (company) => ({ company }),
      );
    }

    return [];
  }, [
    validation.status,
    searchResults,
    companies,
    selectedState,
    selectedStatus,
  ]);

  const sortedResults: DisplayCompanyItem[] = useMemo(
    () => sortCompanyItems(filteredResults, effectiveSort, hasActiveSearch),
    [filteredResults, effectiveSort, hasActiveSearch],
  );

  const pagination = useMemo(
    () => getPaginationState(sortedResults, currentPage, DEFAULT_PAGE_SIZE),
    [sortedResults, currentPage],
  );

  const hasDuplicateCompanyNumbers = useMemo(
    () =>
      hasDuplicateCompanyNumbersInList(
        sortedResults.map((item) => item.company),
      ),
    [sortedResults],
  );

  const controlsDisabled = loading || Boolean(error);

  return (
    <div id="top" className="flex min-h-screen flex-col bg-canvas text-ink">
      <Header />

      <main id="main-content" className="flex-1">
        <HeroSearch
          searchQuery={searchQuery}
          onSearchQueryChange={handleSearchQueryChange}
          onSearchSubmit={handleSearchSubmit}
          onClearSearch={handleClearSearch}
          validationStatus={validation.status}
          validationMessage={validation.message}
          isSearching={isSearching}
          disabled={controlsDisabled}
        />

        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <DatasetStats
            totalCompanies={totalCompanies}
            totalStates={totalStates}
            totalStatuses={totalStatuses}
            loading={loading}
            error={error}
          />
          <FilterBar
            stateOptions={stateOptions}
            statusOptions={statusOptions}
            selectedState={selectedState}
            selectedStatus={selectedStatus}
            onStateChange={handleStateChange}
            onStatusChange={handleStatusChange}
            onResetFilters={handleResetFilters}
            disabled={controlsDisabled}
          />
          <ResultsSection
            loading={loading}
            error={error}
            onRetry={retry}
            pagination={pagination}
            sortOption={effectiveSort}
            onSortChange={handleSortChange}
            onPageChange={handlePageChange}
            isSearching={isSearching}
            validation={validation}
            hasActiveSearch={hasActiveSearch}
            hasActiveFilters={hasActiveFilters}
            hasDuplicateCompanyNumbers={hasDuplicateCompanyNumbers}
            onClearSearch={handleClearSearch}
            onResetFilters={handleResetFilters}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default App;
