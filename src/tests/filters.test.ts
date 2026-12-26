import { describe, expect, it } from 'vitest';
import { searchCompanies } from '../services/searchService.ts';
import type { Company } from '../types/company.ts';
import {
  FILTER_ALL,
  FILTER_MISSING,
  filterCompanies,
  filterSearchResults,
  getStateFilterOptions,
  getStatusFilterOptions,
  matchesFilterValue,
} from '../utils/filterCompanies.ts';

function makeCompany(
  overrides: Partial<Company> & Pick<Company, 'rowNumber' | 'companyNumber' | 'name'>,
): Company {
  return {
    oldName: null,
    state: 'Maharashtra',
    incorporatedRaw: '2020-01-15',
    incorporatedDate: '2020-01-15',
    status: 'Active',
    paidUpCapitalRaw: '1000000',
    paidUpCapitalInr: 1000000,
    ...overrides,
  };
}

const FIXTURES: Company[] = [
  makeCompany({
    rowNumber: 2,
    companyNumber: 'U10001MH2020PTC000001',
    name: 'Tata Motors Limited',
    state: 'Maharashtra',
    status: 'Active',
  }),
  makeCompany({
    rowNumber: 3,
    companyNumber: 'U10002MH2018PTC000002',
    name: 'Tata Steel Processing Private Limited',
    state: '  maharashtra  ',
    status: 'Strike Off',
  }),
  makeCompany({
    rowNumber: 4,
    companyNumber: 'U10003GJ2015PLC000003',
    name: 'Tata Chemicals Limited',
    state: 'Gujarat',
    status: '  active ',
  }),
  makeCompany({
    rowNumber: 5,
    companyNumber: 'U10004DL2019PTC000004',
    name: 'Orion Logistics Private Limited',
    state: 'Delhi',
    status: 'Amalgamated',
  }),
  makeCompany({
    rowNumber: 6,
    companyNumber: 'U10005ND2021PTC000005',
    name: 'Newline Trading Private Limited',
    state: 'New Delhi',
    status: 'Under Liquidation',
  }),
  makeCompany({
    rowNumber: 7,
    companyNumber: 'U10006XX2022PTC000006',
    name: 'Missing State Corp Private Limited',
    state: null,
    status: 'Active',
  }),
  makeCompany({
    rowNumber: 8,
    companyNumber: 'U10007KA2017PTC000007',
    name: 'Missing Status Corp Private Limited',
    state: 'Karnataka',
    status: '   ',
  }),
  makeCompany({
    rowNumber: 9,
    companyNumber: 'U10008TN2016PTC000008',
    name: 'Apex Foods Private Limited',
    state: 'Tamil Nadu',
    status: 'under liquidation',
  }),
];

describe('Company state & status filtering', () => {
  it('1. extracts dynamic state options from the dataset including Not Available when missing exists', () => {
    const options = getStateFilterOptions(FIXTURES);
    const labels = options.map((o) => o.label);
    expect(labels).toContain('Delhi');
    expect(labels).toContain('Gujarat');
    expect(labels).toContain('Karnataka');
    expect(labels).toContain('Maharashtra');
    expect(labels).toContain('New Delhi');
    expect(labels).toContain('Tamil Nadu');
    expect(labels).toContain('Not Available');
  });

  it('2. extracts dynamic status options from the dataset including Not Available when missing exists', () => {
    const options = getStatusFilterOptions(FIXTURES);
    const labels = options.map((o) => o.label);
    expect(labels).toContain('Active');
    expect(labels).toContain('Amalgamated');
    expect(labels).toContain('Strike Off');
    expect(labels).toContain('Under Liquidation');
    expect(labels).toContain('Not Available');
  });

  it('3. prevents duplicate state options caused by whitespace or casing differences', () => {
    const options = getStateFilterOptions(FIXTURES);
    const mhMatches = options.filter((o) => o.label.toLowerCase() === 'maharashtra');
    expect(mhMatches).toHaveLength(1);
    expect(mhMatches[0].label).toBe('Maharashtra');
  });

  it('4. prevents duplicate status options caused by whitespace or casing differences', () => {
    const options = getStatusFilterOptions(FIXTURES);
    const activeMatches = options.filter((o) => o.label.toLowerCase() === 'active');
    const liqMatches = options.filter((o) => o.label.toLowerCase() === 'under liquidation');
    expect(activeMatches).toHaveLength(1);
    expect(liqMatches).toHaveLength(1);
  });

  it('5. sorts filter options alphabetically with Not Available at the end', () => {
    const stateLabels = getStateFilterOptions(FIXTURES).map((o) => o.label);
    expect(stateLabels).toEqual([
      'Delhi',
      'Gujarat',
      'Karnataka',
      'Maharashtra',
      'New Delhi',
      'Tamil Nadu',
      'Not Available',
    ]);

    const statusLabels = getStatusFilterOptions(FIXTURES).map((o) => o.label);
    expect(statusLabels).toEqual([
      'Active',
      'Amalgamated',
      'Strike Off',
      'Under Liquidation',
      'Not Available',
    ]);
  });

  it('6. treats All States as unfiltered default and omits Not Available when no states are missing', () => {
    const res = filterCompanies(FIXTURES, FILTER_ALL, FILTER_ALL);
    expect(res).toHaveLength(FIXTURES.length);

    const complete = FIXTURES.filter((c) => c.state !== null);
    expect(getStateFilterOptions(complete).some((o) => o.value === FILTER_MISSING)).toBe(false);
  });

  it('7. treats All Statuses as unfiltered default and omits Not Available when no statuses are missing', () => {
    const res = filterCompanies(FIXTURES, FILTER_ALL, FILTER_ALL);
    expect(res).toHaveLength(FIXTURES.length);

    const complete = FIXTURES.filter((c) => (c.status ?? '').trim().length > 0);
    expect(getStatusFilterOptions(complete).some((o) => o.value === FILTER_MISSING)).toBe(false);
  });

  it('8. filters by state only without partial substring leakage (Delhi != New Delhi)', () => {
    const delhi = filterCompanies(FIXTURES, 'Delhi', FILTER_ALL);
    expect(delhi.map((c) => c.companyNumber)).toEqual(['U10004DL2019PTC000004']);

    const newDelhi = filterCompanies(FIXTURES, 'New Delhi', FILTER_ALL);
    expect(newDelhi.map((c) => c.companyNumber)).toEqual(['U10005ND2021PTC000005']);
  });

  it('9. filters by status only', () => {
    const active = filterCompanies(FIXTURES, FILTER_ALL, 'Active');
    expect(active.map((c) => c.companyNumber)).toEqual([
      'U10001MH2020PTC000001',
      'U10003GJ2015PLC000003',
      'U10006XX2022PTC000006',
    ]);
  });

  it('10. combines state and status filters (logical AND)', () => {
    const mhActive = filterCompanies(FIXTURES, 'Maharashtra', 'Active');
    expect(mhActive.map((c) => c.companyNumber)).toEqual(['U10001MH2020PTC000001']);
  });

  it('11. performs case-insensitive comparisons for state and status', () => {
    expect(matchesFilterValue('Maharashtra', 'maharashtra')).toBe(true);
    expect(matchesFilterValue('under liquidation', 'Under Liquidation')).toBe(true);
    expect(matchesFilterValue('Active', 'ACTIVE')).toBe(true);
  });

  it('12. trims surrounding whitespace during comparison without mutating originals', () => {
    const mh = filterCompanies(FIXTURES, '  Maharashtra  ', '  Strike Off ');
    expect(mh.map((c) => c.companyNumber)).toEqual(['U10002MH2018PTC000002']);
    expect(FIXTURES[1].state).toBe('  maharashtra  ');
  });

  it('13. handles missing state values safely via FILTER_MISSING', () => {
    const missing = filterCompanies(FIXTURES, FILTER_MISSING, FILTER_ALL);
    expect(missing.map((c) => c.companyNumber)).toEqual(['U10006XX2022PTC000006']);
  });

  it('14. handles missing/whitespace-only status values safely via FILTER_MISSING', () => {
    const missing = filterCompanies(FIXTURES, FILTER_ALL, FILTER_MISSING);
    expect(missing.map((c) => c.companyNumber)).toEqual(['U10007KA2017PTC000007']);
  });

  it('15. returns empty array when no records satisfy active filters', () => {
    expect(filterCompanies(FIXTURES, 'Gujarat', 'Strike Off')).toEqual([]);
  });

  it('16. restores all search results when filters are reset to default', () => {
    const searchRes = searchCompanies(FIXTURES, 'Tata').results;
    const filtered = filterSearchResults(searchRes, 'Maharashtra', 'Active');
    expect(filtered).toHaveLength(1);

    const reset = filterSearchResults(searchRes, FILTER_ALL, FILTER_ALL);
    expect(reset).toHaveLength(searchRes.length);
  });

  it('17. combines search with state filtering', () => {
    const searchRes = searchCompanies(FIXTURES, 'Tata').results;
    const mhTata = filterSearchResults(searchRes, 'Maharashtra', FILTER_ALL);
    expect(mhTata.map((r) => r.company.name)).toEqual([
      'Tata Motors Limited',
      'Tata Steel Processing Private Limited',
    ]);
  });

  it('18. combines search with status filtering', () => {
    const searchRes = searchCompanies(FIXTURES, 'Tata').results;
    const activeTata = filterSearchResults(searchRes, FILTER_ALL, 'Active');
    const names = activeTata.map((r) => r.company.name);

    // Top exact/strong Tata matches are kept in ranking order; Strike Off Tata Steel is excluded.
    expect(names.slice(0, 2)).toEqual([
      'Tata Chemicals Limited',
      'Tata Motors Limited',
    ]);
    expect(names).not.toContain('Tata Steel Processing Private Limited');
    expect(activeTata.every((r) => matchesFilterValue(r.company.status, 'Active'))).toBe(true);
  });

  it('19. combines search with both state and status filtering simultaneously', () => {
    const searchRes = searchCompanies(FIXTURES, 'Tata').results;
    const result = filterSearchResults(searchRes, 'Maharashtra', 'Active');
    expect(result).toHaveLength(1);
    expect(result[0].company.name).toBe('Tata Motors Limited');
    expect(result[0].company.state).toBe('Maharashtra');
    expect(result[0].company.status).toBe('Active');
  });

  it('20. clearing search while retaining active filters applies filters directly to the dataset', () => {
    const selectedState = 'Maharashtra';
    const selectedStatus = 'Active';

    const withSearch = filterSearchResults(
      searchCompanies(FIXTURES, 'Tata').results,
      selectedState,
      selectedStatus,
    );
    expect(withSearch).toHaveLength(1);

    // Search cleared (idle), active filters remain selected
    const afterClear = filterCompanies(FIXTURES, selectedState, selectedStatus);
    expect(afterClear.map((c) => c.companyNumber)).toEqual(['U10001MH2020PTC000001']);
  });
});
