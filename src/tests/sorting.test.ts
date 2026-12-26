import { describe, expect, it } from 'vitest';
import { searchCompanies } from '../services/searchService.ts';
import type { Company } from '../types/company.ts';
import { filterCompanies, filterSearchResults } from '../utils/filterCompanies.ts';
import {
  getDefaultSortOption,
  resolveEffectiveSortOption,
  sortCompanyItems,
} from '../utils/sortCompanies.ts';

function makeItem(
  overrides: Partial<Company> & Pick<Company, 'rowNumber' | 'companyNumber' | 'name'>,
) {
  const company: Company = {
    oldName: null,
    state: 'Maharashtra',
    incorporatedRaw: '2020-01-15',
    incorporatedDate: '2020-01-15',
    status: 'Active',
    paidUpCapitalRaw: '1000000',
    paidUpCapitalInr: 1000000,
    ...overrides,
  };
  return { company };
}

const FIXTURE_ITEMS = [
  makeItem({
    rowNumber: 2,
    companyNumber: 'U10001MH2022PTC000001',
    name: '  charlie Foods Private Limited',
    incorporatedDate: '2022-05-10',
    paidUpCapitalInr: 200000,
    state: 'Maharashtra',
    status: 'Active',
  }),
  makeItem({
    rowNumber: 3,
    companyNumber: 'U10002DL2019PTC000002',
    name: 'Alpha Infra Limited',
    incorporatedDate: '2019-01-01',
    paidUpCapitalInr: 19000000,
    state: 'Delhi',
    status: 'Active',
  }),
  makeItem({
    rowNumber: 4,
    companyNumber: 'U10003GJ2024PTC000003',
    name: 'bravo Chemicals Private Limited',
    incorporatedDate: '2024-11-20',
    paidUpCapitalInr: 5000000,
    state: 'Gujarat',
    status: 'Strike Off',
  }),
  makeItem({
    rowNumber: 5,
    companyNumber: 'U10004KA2020PTC000004',
    name: 'Delta Systems Private Limited',
    incorporatedDate: null,
    paidUpCapitalInr: null,
    state: 'Karnataka',
    status: 'Amalgamated',
  }),
  makeItem({
    rowNumber: 6,
    companyNumber: 'U10005TN2020PTC000005',
    name: 'Echo Systems Private Limited',
    incorporatedDate: '2023-02-30', // invalid calendar date
    paidUpCapitalInr: Number.NaN, // invalid numeric capital
    state: 'Tamil Nadu',
    status: 'Under Liquidation',
  }),
  makeItem({
    rowNumber: 7,
    companyNumber: 'U10006MH2020PTC000006',
    name: 'Beta Tie Company',
    incorporatedDate: '2020-06-15',
    paidUpCapitalInr: 5000000,
    state: 'Maharashtra',
    status: 'Active',
  }),
  makeItem({
    rowNumber: 8,
    companyNumber: 'U10007MH2020PTC000007',
    name: 'Alpha Tie Company',
    incorporatedDate: '2020-06-15',
    paidUpCapitalInr: 5000000,
    state: 'Maharashtra',
    status: 'Active',
  }),
];

describe('sortCompanyItems', () => {
  it('1. sorts company names A to Z case-insensitively and ignores leading spaces', () => {
    const sorted = sortCompanyItems(FIXTURE_ITEMS, 'name_asc', false);
    expect(sorted.map((i) => i.company.name.trim())).toEqual([
      'Alpha Infra Limited',
      'Alpha Tie Company',
      'Beta Tie Company',
      'bravo Chemicals Private Limited',
      'charlie Foods Private Limited',
      'Delta Systems Private Limited',
      'Echo Systems Private Limited',
    ]);
  });

  it('2. sorts company names Z to A case-insensitively', () => {
    const sorted = sortCompanyItems(FIXTURE_ITEMS, 'name_desc', false);
    expect(sorted[0].company.name).toBe('Echo Systems Private Limited');
    expect(sorted[sorted.length - 1].company.name).toBe('Alpha Infra Limited');
  });

  it('3. sorts newest incorporation date first and places missing/invalid dates last', () => {
    const sorted = sortCompanyItems(FIXTURE_ITEMS, 'date_desc', false);
    expect(sorted.map((i) => i.company.incorporatedDate)).toEqual([
      '2024-11-20',
      '2022-05-10',
      '2020-06-15',
      '2020-06-15',
      '2019-01-01',
      null,
      '2023-02-30',
    ]);
  });

  it('4. sorts oldest incorporation date first and places missing/invalid dates last', () => {
    const sorted = sortCompanyItems(FIXTURE_ITEMS, 'date_asc', false);
    expect(sorted.map((i) => i.company.incorporatedDate)).toEqual([
      '2019-01-01',
      '2020-06-15',
      '2020-06-15',
      '2022-05-10',
      '2024-11-20',
      null,
      '2023-02-30',
    ]);
  });

  it('5. sorts highest paid-up capital first numerically (19M > 5M > 200k) with missing/invalid last', () => {
    const sorted = sortCompanyItems(FIXTURE_ITEMS, 'capital_desc', false);
    expect(sorted.slice(0, 5).map((i) => i.company.paidUpCapitalInr)).toEqual([
      19000000,
      5000000,
      5000000,
      5000000,
      200000,
    ]);
    expect(sorted.slice(5).map((i) => i.company.companyNumber)).toEqual([
      'U10004KA2020PTC000004',
      'U10005TN2020PTC000005',
    ]);
  });

  it('6. sorts lowest paid-up capital first numerically (200k < 5M < 19M) with missing/invalid last', () => {
    const sorted = sortCompanyItems(FIXTURE_ITEMS, 'capital_asc', false);
    expect(sorted.slice(0, 5).map((i) => i.company.paidUpCapitalInr)).toEqual([
      200000,
      5000000,
      5000000,
      5000000,
      19000000,
    ]);
    expect(sorted.slice(5).map((i) => i.company.companyNumber)).toEqual([
      'U10004KA2020PTC000004',
      'U10005TN2020PTC000005',
    ]);
  });

  it('7-10. keeps missing and invalid dates/capital after valid records consistently', () => {
    const validOnlyCount = 5;
    for (const opt of ['date_asc', 'date_desc', 'capital_asc', 'capital_desc'] as const) {
      const sorted = sortCompanyItems(FIXTURE_ITEMS, opt, false);
      const tailIds = sorted.slice(validOnlyCount).map((i) => i.company.companyNumber);
      expect(tailIds).toEqual(['U10004KA2020PTC000004', 'U10005TN2020PTC000005']);
    }
  });

  it('11. maintains deterministic stable secondary ordering for equal dates and capitals', () => {
    const byDate = sortCompanyItems(FIXTURE_ITEMS, 'date_desc', false);
    const tiedDateNames = byDate
      .filter((i) => i.company.incorporatedDate === '2020-06-15')
      .map((i) => i.company.name);
    expect(tiedDateNames).toEqual(['Alpha Tie Company', 'Beta Tie Company']);

    const byCap = sortCompanyItems(FIXTURE_ITEMS, 'capital_desc', false);
    const tiedCapNames = byCap
      .filter((i) => i.company.paidUpCapitalInr === 5000000)
      .map((i) => i.company.name);
    expect(tiedCapNames).toEqual([
      'Alpha Tie Company',
      'Beta Tie Company',
      'bravo Chemicals Private Limited',
    ]);
  });

  it('12. does not mutate the original input array', () => {
    const originalOrder = FIXTURE_ITEMS.map((i) => i.company.companyNumber);
    sortCompanyItems(FIXTURE_ITEMS, 'name_asc', false);
    sortCompanyItems(FIXTURE_ITEMS, 'capital_desc', false);
    expect(FIXTURE_ITEMS.map((i) => i.company.companyNumber)).toEqual(originalOrder);
  });

  it('13. preserves relevance order when search is active and defaults properly', () => {
    expect(getDefaultSortOption(true)).toBe('relevance');
    expect(getDefaultSortOption(false)).toBe('name_asc');
    expect(resolveEffectiveSortOption('relevance', false)).toBe('name_asc');
    expect(resolveEffectiveSortOption('capital_desc', true)).toBe('capital_desc');

    const companies = FIXTURE_ITEMS.map((i) => i.company);
    const searchRes = searchCompanies(companies, 'Alpha Infra Limited').results;
    const preserved = sortCompanyItems(searchRes, 'relevance', true);
    expect(preserved.map((i) => i.company.companyNumber)).toEqual(
      searchRes.map((i) => i.company.companyNumber),
    );
  });

  it('supports combined search + state/status filter + sort pipeline', () => {
    const companies = FIXTURE_ITEMS.map((i) => i.company);
    const searchRes = searchCompanies(companies, 'Tie Company').results;
    const filtered = filterSearchResults(searchRes, 'Maharashtra', 'Active');
    const sortedDesc = sortCompanyItems(filtered, 'name_desc', true);
    expect(sortedDesc.map((i) => i.company.name)).toEqual([
      'Beta Tie Company',
      'Alpha Tie Company',
    ]);

    const delhiActive = filterCompanies(companies, 'Delhi', 'Active').map((company) => ({
      company,
    }));
    expect(sortCompanyItems(delhiActive, 'capital_desc', false)).toHaveLength(1);
  });
});
