import { describe, expect, it } from 'vitest';
import { searchCompanies } from '../services/searchService.ts';
import type { Company } from '../types/company.ts';
import { filterCompanies, filterSearchResults } from '../utils/filterCompanies.ts';
import {
  DEFAULT_PAGE_SIZE,
  getPaginationState,
  getVisiblePageNumbers,
} from '../utils/paginateCompanies.ts';
import { sortCompanyItems } from '../utils/sortCompanies.ts';

function buildCompanies(count: number): Company[] {
  return Array.from({ length: count }, (_, idx) => {
    const num = idx + 1;
    return {
      rowNumber: num + 1,
      companyNumber: `U${String(10000 + num)}MH2020PTC${String(100000 + num)}`,
      name: `Nova Group ${String(num).padStart(3, '0')} Private Limited`,
      oldName: null,
      state: num % 2 === 0 ? 'Maharashtra' : 'Delhi',
      incorporatedRaw: `2020-01-${String((num % 28) + 1).padStart(2, '0')}`,
      incorporatedDate: `2020-01-${String((num % 28) + 1).padStart(2, '0')}`,
      status: num % 3 === 0 ? 'Strike Off' : 'Active',
      paidUpCapitalRaw: String(num * 100000),
      paidUpCapitalInr: num * 100000,
    };
  });
}

describe('Pagination & combined pipeline', () => {
  const dataset = buildCompanies(55);

  it('1. displays 20 records on page 1', () => {
    const page = getPaginationState(dataset, 1, DEFAULT_PAGE_SIZE);
    expect(page.visibleItems).toHaveLength(20);
    expect(page.rangeStart).toBe(1);
    expect(page.rangeEnd).toBe(20);
    expect(page.hasPrevious).toBe(false);
    expect(page.hasNext).toBe(true);
  });

  it('2. displays the next 20 records on page 2', () => {
    const page = getPaginationState(dataset, 2, DEFAULT_PAGE_SIZE);
    expect(page.visibleItems).toHaveLength(20);
    expect(page.visibleItems[0].rowNumber).toBe(dataset[20].rowNumber);
    expect(page.rangeStart).toBe(21);
    expect(page.rangeEnd).toBe(40);
    expect(page.hasPrevious).toBe(true);
    expect(page.hasNext).toBe(true);
  });

  it('3. displays only remaining records on the last page', () => {
    const page = getPaginationState(dataset, 3, DEFAULT_PAGE_SIZE);
    expect(page.visibleItems).toHaveLength(15);
    expect(page.rangeStart).toBe(41);
    expect(page.rangeEnd).toBe(55);
    expect(page.hasPrevious).toBe(true);
    expect(page.hasNext).toBe(false);
  });

  it('4-5. computes previous/next availability across boundary pages', () => {
    expect(getPaginationState(dataset, 1, 20).hasPrevious).toBe(false);
    expect(getPaginationState(dataset, 3, 20).hasNext).toBe(false);
    expect(getPaginationState(dataset, 2, 20).hasPrevious).toBe(true);
    expect(getPaginationState(dataset, 2, 20).hasNext).toBe(true);
  });

  it('6. handles zero results safely without invalid ranges or page counts', () => {
    const empty = getPaginationState([], 1, 20);
    expect(empty.visibleItems).toEqual([]);
    expect(empty.totalItems).toBe(0);
    expect(empty.totalPages).toBe(0);
    expect(empty.rangeStart).toBe(0);
    expect(empty.rangeEnd).toBe(0);
    expect(empty.hasPrevious).toBe(false);
    expect(empty.hasNext).toBe(false);
    expect(getVisiblePageNumbers(empty.currentPage, empty.totalPages)).toEqual([]);
  });

  it('7. handles single-page datasets cleanly', () => {
    const single = getPaginationState(dataset.slice(0, 12), 1, 20);
    expect(single.totalPages).toBe(1);
    expect(single.rangeStart).toBe(1);
    expect(single.rangeEnd).toBe(12);
    expect(single.hasPrevious).toBe(false);
    expect(single.hasNext).toBe(false);
    expect(getVisiblePageNumbers(1, 1)).toEqual([1]);
  });

  it('8-9. calculates total pages, range, and ellipsis tokens accurately', () => {
    expect(getPaginationState(buildCompanies(600), 1, 20).totalPages).toBe(30);
    expect(getPaginationState(buildCompanies(86), 2, 20)).toMatchObject({
      totalItems: 86,
      totalPages: 5,
      rangeStart: 21,
      rangeEnd: 40,
    });
    expect(getVisiblePageNumbers(1, 30)).toEqual([1, 2, 'ellipsis', 30]);
    expect(getVisiblePageNumbers(15, 30)).toEqual([
      1,
      'ellipsis',
      14,
      15,
      16,
      'ellipsis',
      30,
    ]);
  });

  it('10-14. clamps invalid page requests safely (e.g. after shrinking search/filter results)', () => {
    const outOfRangeHigh = getPaginationState(dataset.slice(0, 10), 5, 20);
    expect(outOfRangeHigh.currentPage).toBe(1);
    expect(outOfRangeHigh.visibleItems).toHaveLength(10);

    const outOfRangeLow = getPaginationState(dataset, -2, 20);
    expect(outOfRangeLow.currentPage).toBe(1);

    const clampedToLast = getPaginationState(dataset, 99, 20);
    expect(clampedToLast.currentPage).toBe(3);
    expect(clampedToLast.visibleItems).toHaveLength(15);
  });

  it('runs search + state filter + status filter + sort BEFORE pagination', () => {
    const searchRes = searchCompanies(dataset, 'Nova Group').results;
    const filtered = filterSearchResults(searchRes, 'Maharashtra', 'Active');
    const sorted = sortCompanyItems(filtered, 'capital_desc', true);

    const page1 = getPaginationState(sorted, 1, 10);
    expect(page1.visibleItems).toHaveLength(10);
    // Verify global descending capital order across page boundary
    const allCapitals = sorted.map((item) => item.company.paidUpCapitalInr ?? 0);
    for (let i = 1; i < allCapitals.length; i += 1) {
      expect(allCapitals[i]).toBeLessThanOrEqual(allCapitals[i - 1]);
    }
    expect(page1.visibleItems[0].company.paidUpCapitalInr).toBe(allCapitals[0]);

    const filteredOnly = filterCompanies(dataset, 'Delhi', 'Active').map((company) => ({
      company,
    }));
    const sortedOnly = sortCompanyItems(filteredOnly, 'name_desc', false);
    const page2 = getPaginationState(sortedOnly, 2, 10);
    expect(page2.rangeStart).toBe(11);
    expect(page2.visibleItems.every((i) => i.company.state === 'Delhi')).toBe(true);
    expect(page2.visibleItems.every((i) => i.company.status === 'Active')).toBe(true);
  });
});
