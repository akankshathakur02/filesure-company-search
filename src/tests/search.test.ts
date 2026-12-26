import { describe, expect, it } from 'vitest';
import {
  MAX_SEARCH_QUERY_LENGTH,
  searchCompanies,
} from '../services/searchService.ts';
import type { Company } from '../types/company.ts';

function makeCompany(overrides: Partial<Company> & Pick<Company, 'rowNumber' | 'companyNumber' | 'name'>): Company {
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
    companyNumber: 'U12345MH2018PTC100001',
    name: 'ABC Technologies Private Limited',
    oldName: 'XYZ Solutions Private Limited',
    state: 'Maharashtra',
  }),
  makeCompany({
    rowNumber: 3,
    companyNumber: 'U22345KA2019PTC100002',
    name: 'ABC Technologies India Private Limited',
    oldName: null,
    state: 'Karnataka',
  }),
  makeCompany({
    rowNumber: 4,
    companyNumber: 'U32345DL2020PTC100003',
    name: 'ABC Technologies Solutions Private Limited',
    oldName: 'Alpha Tech Pvt Ltd',
    state: 'Delhi',
  }),
  makeCompany({
    rowNumber: 5,
    companyNumber: 'L17110MH1973PLC019786',
    name: 'Reliance Industries Limited',
    oldName: null,
    state: 'Maharashtra',
  }),
  makeCompany({
    rowNumber: 6,
    companyNumber: 'L28920MH1945PLC004520',
    name: 'Tata Motors Limited',
    oldName: 'Tata Engineering and Locomotive Company Limited',
    state: 'Maharashtra',
  }),
  makeCompany({
    rowNumber: 7,
    companyNumber: '00987654',
    name: 'Orion Logistics (India) Private Limited',
    oldName: 'Orion Cargo Pvt Ltd',
    state: 'Gujarat',
  }),
  makeCompany({
    rowNumber: 8,
    companyNumber: 'U99999TN2021PTC200009',
    name: 'Harbour Systems Private Limited',
    oldName: 'Harbour Systems Private Limited',
    state: 'Tamil Nadu',
  }),
  makeCompany({
    rowNumber: 9,
    companyNumber: 'U55555RJ2016PLC300001',
    name: 'XYZ Solutions Private Limited',
    oldName: null,
    state: 'Rajasthan',
  }),
  makeCompany({
    rowNumber: 10,
    companyNumber: 'U44444WB2017PTC400001',
    name: 'Nova Chemicals Private Limited',
    oldName: null,
    state: 'West Bengal',
  }),
  makeCompany({
    rowNumber: 11,
    companyNumber: 'U44444WB2017PTC400001',
    name: 'Nova Chemicals India Private Limited',
    oldName: null,
    state: 'West Bengal',
  }),
];

describe('searchCompanies', () => {
  it('1. finds exact current company-name matches first', () => {
    const res = searchCompanies(FIXTURES, 'Reliance Industries Limited');
    expect(res.validation.status).toBe('valid');
    expect(res.results[0].company.name).toBe('Reliance Industries Limited');
    expect(res.results[0].matchType).toBe('exact_name');
    expect(res.results[0].rankPriority).toBe(2);
  });

  it('2. finds partial current company-name matches', () => {
    const res = searchCompanies(FIXTURES, 'Reliance Ind');
    expect(res.resultCount).toBeGreaterThanOrEqual(1);
    expect(res.results[0].company.name).toBe('Reliance Industries Limited');
    expect(res.results[0].matchType).toBe('strong_name');
  });

  it('3. handles typo-tolerant current company-name search', () => {
    const reliance = searchCompanies(FIXTURES, 'Relians Industries');
    expect(reliance.results[0].company.name).toBe('Reliance Industries Limited');
    expect(reliance.results[0].matchType).toBe('fuzzy_name');

    const tata = searchCompanies(FIXTURES, 'Tata Moters');
    expect(tata.results[0].company.name).toBe('Tata Motors Limited');
    expect(tata.results[0].matchType).toBe('fuzzy_name');
  });

  it('4. finds exact old company-name matches and normalizes Pvt Ltd', () => {
    const exactOld = searchCompanies(FIXTURES, 'Alpha Tech Pvt Ltd');
    expect(exactOld.results[0].company.name).toBe('ABC Technologies Solutions Private Limited');
    expect(exactOld.results[0].matchType).toBe('exact_old_name');
    expect(exactOld.results[0].matchField).toBe('oldName');

    const normalizedOld = searchCompanies(FIXTURES, 'Alpha Tech Private Limited');
    expect(normalizedOld.results[0].company.name).toBe('ABC Technologies Solutions Private Limited');
    expect(normalizedOld.results[0].matchType).toBe('exact_old_name');
  });

  it('5. finds partial old company-name matches', () => {
    const res = searchCompanies(FIXTURES, 'Tata Engineering');
    expect(res.results[0].company.name).toBe('Tata Motors Limited');
    expect(res.results[0].matchType).toBe('strong_old_name');
    expect(res.results[0].matchField).toBe('oldName');
  });

  it('6. handles null/missing oldName safely without matching literal null/undefined/NaN', () => {
    expect(searchCompanies(FIXTURES, 'null').resultCount).toBe(0);
    expect(searchCompanies(FIXTURES, 'undefined').resultCount).toBe(0);
    expect(searchCompanies(FIXTURES, 'NaN').resultCount).toBe(0);
  });

  it('7. prioritizes exact company-number matches at rank 1', () => {
    const res = searchCompanies(FIXTURES, 'U12345MH2018PTC100001');
    expect(res.resultCount).toBe(1);
    expect(res.results[0].company.name).toBe('ABC Technologies Private Limited');
    expect(res.results[0].matchType).toBe('exact_company_number');
    expect(res.results[0].rankPriority).toBe(1);
  });

  it('8. supports partial company-number matches without fuzzy noise', () => {
    const partial = searchCompanies(FIXTURES, 'PTC10000');
    // Same rank & score tie-breaks alphabetically by company name: India, Private, Solutions.
    expect(partial.results.map((r) => r.company.companyNumber)).toEqual([
      'U22345KA2019PTC100002',
      'U12345MH2018PTC100001',
      'U32345DL2020PTC100003',
    ]);
    expect(partial.results.every((r) => r.matchType === 'partial_company_number')).toBe(true);

    // Non-matching numeric string must NOT fuzzy match
    expect(searchCompanies(FIXTURES, '999888777').resultCount).toBe(0);
  });

  it('9. preserves leading zeros in company numbers', () => {
    const exact = searchCompanies(FIXTURES, '  00987654  ');
    expect(exact.resultCount).toBe(1);
    expect(exact.results[0].company.companyNumber).toBe('00987654');
    expect(exact.results[0].matchType).toBe('exact_company_number');

    const partial = searchCompanies(FIXTURES, '0098');
    expect(partial.resultCount).toBe(1);
    expect(partial.results[0].company.companyNumber).toBe('00987654');
  });

  it('10. performs case-insensitive matching across names and company numbers', () => {
    expect(searchCompanies(FIXTURES, 'u12345mh2018ptc100001').resultCount).toBe(1);
    expect(searchCompanies(FIXTURES, 'reliance industries limited').results[0].company.name).toBe(
      'Reliance Industries Limited',
    );
    expect(searchCompanies(FIXTURES, 'alpha tech pvt ltd').results[0].company.name).toBe(
      'ABC Technologies Solutions Private Limited',
    );
  });

  it('11. handles empty query as idle with no results', () => {
    const res = searchCompanies(FIXTURES, '');
    expect(res.validation.status).toBe('idle');
    expect(res.resultCount).toBe(0);
  });

  it('12. handles whitespace-only query as idle and rejects single-char queries', () => {
    const ws = searchCompanies(FIXTURES, '     ');
    expect(ws.validation.status).toBe('idle');
    expect(ws.resultCount).toBe(0);

    const short = searchCompanies(FIXTURES, ' a ');
    expect(short.validation.status).toBe('too_short');
    expect(short.validation.message).toMatch(/at least 2 characters/i);
    expect(short.resultCount).toBe(0);
  });

  it('13. rejects overly long queries without silently truncating them', () => {
    const longQuery = 'a'.repeat(MAX_SEARCH_QUERY_LENGTH + 1);
    const res = searchCompanies(FIXTURES, longQuery);
    expect(res.validation.status).toBe('too_long');
    expect(res.validation.message).toContain(String(MAX_SEARCH_QUERY_LENGTH));
    expect(res.resultCount).toBe(0);
  });

  it('14. handles special characters and script-like strings safely', () => {
    const parens = searchCompanies(FIXTURES, 'Orion Logistics India');
    expect(parens.results[0].company.name).toBe('Orion Logistics (India) Private Limited');

    expect(() => searchCompanies(FIXTURES, '.*+?^${}()|[]\\')).not.toThrow();
    expect(searchCompanies(FIXTURES, '***').resultCount).toBe(0);
    expect(searchCompanies(FIXTURES, '<script>alert(1)</script>').resultCount).toBe(0);
  });

  it('15. returns empty results when no company matches', () => {
    const res = searchCompanies(FIXTURES, 'CompletelyNonExistentCorp');
    expect(res.validation.status).toBe('valid');
    expect(res.resultCount).toBe(0);
    expect(res.results).toEqual([]);
  });

  it('16. prevents duplicate result entries for the same record while preserving distinct duplicate-CIN source rows', () => {
    const sameRecordBothFields = searchCompanies(FIXTURES, 'Harbour Systems Private Limited');
    const harbourRows = sameRecordBothFields.results.filter(
      (r) => r.company.companyNumber === 'U99999TN2021PTC200009',
    );
    expect(harbourRows).toHaveLength(1);
    expect(harbourRows[0].matchType).toBe('exact_name');

    // Distinct rows sharing a duplicate CIN must both be preserved & flagged
    const dupCin = searchCompanies(FIXTURES, 'U44444WB2017PTC400001');
    expect(dupCin.resultCount).toBe(2);
    expect(dupCin.hasDuplicateCompanyNumbers).toBe(true);
  });

  it('17. keeps similar company names distinguishable', () => {
    const res = searchCompanies(FIXTURES, 'ABC Technologies');
    const names = res.results.slice(0, 3).map((r) => r.company.name);
    expect(names).toContain('ABC Technologies Private Limited');
    expect(names).toContain('ABC Technologies India Private Limited');
    expect(names).toContain('ABC Technologies Solutions Private Limited');
    expect(new Set(res.results.slice(0, 3).map((r) => r.company.companyNumber)).size).toBe(3);
  });

  it('18. ranks exact name above exact old name, and exact matches above partial/fuzzy matches', () => {
    const res = searchCompanies(FIXTURES, 'XYZ Solutions Private Limited');
    expect(res.results[0].company.name).toBe('XYZ Solutions Private Limited');
    expect(res.results[0].matchType).toBe('exact_name');
    expect(res.results[0].rankPriority).toBe(2);

    expect(res.results[1].company.name).toBe('ABC Technologies Private Limited');
    expect(res.results[1].matchType).toBe('exact_old_name');
    expect(res.results[1].rankPriority).toBe(3);

    const cinPriority = searchCompanies(FIXTURES, 'U12345MH2018PTC100001');
    expect(cinPriority.results[0].rankPriority).toBe(1);
    expect(cinPriority.results[0].rankPriority).toBeLessThan(res.results[0].rankPriority);
  });
});
