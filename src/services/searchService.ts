import Fuse, { type IFuseOptions } from 'fuse.js';
import type { Company } from '../types/company.ts';

export const MIN_SEARCH_QUERY_LENGTH = 2;
export const MAX_SEARCH_QUERY_LENGTH = 100;

export type SearchValidationStatus = 'idle' | 'too_short' | 'too_long' | 'valid';

export interface SearchValidationResult {
  status: SearchValidationStatus;
  query: string;
  message: string | null;
}

export type SearchMatchType =
  | 'exact_company_number'
  | 'exact_name'
  | 'exact_old_name'
  | 'partial_company_number'
  | 'strong_name'
  | 'strong_old_name'
  | 'fuzzy_name'
  | 'fuzzy_old_name';

export interface SearchResultItem {
  company: Company;
  matchType: SearchMatchType;
  matchField: 'companyNumber' | 'name' | 'oldName';
  /** 1 (highest priority) through 7 (approximate match). */
  rankPriority: number;
  /** Lower is better within the same rank priority. */
  score: number;
}

export interface SearchExecutionResult {
  validation: SearchValidationResult;
  results: SearchResultItem[];
  resultCount: number;
  hasDuplicateCompanyNumbers: boolean;
}

interface IndexedCompany {
  company: Company;
  rawNameLower: string;
  rawOldNameLower: string | null;
  companyNumberUpper: string;
  searchName: string;
  searchOldName?: string;
  /** Core name with boilerplate legal suffixes removed for cleaner fuzzy matching. */
  fuzzyName: string;
  /** Core old name with boilerplate legal suffixes removed for cleaner fuzzy matching. */
  fuzzyOldName?: string;
}

export interface CompanySearchIndex {
  items: IndexedCompany[];
  fuse: Fuse<IndexedCompany>;
}

export const FUSE_SEARCH_OPTIONS: IFuseOptions<IndexedCompany> = {
  keys: [
    { name: 'fuzzyName', weight: 0.65 },
    { name: 'fuzzyOldName', weight: 0.35 },
  ],
  threshold: 0.3,
  ignoreLocation: true,
  includeScore: true,
  includeMatches: true,
  shouldSort: true,
  minMatchCharLength: 2,
};

/**
 * Normalizes a company name or query strictly for search comparison.
 * Display fields on Company objects are never mutated.
 */
export function normalizeForSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[()[\]{}.,&'’"`/\\:;!?@#%^*+=|~<>_-]+/g, ' ')
    .replace(/\bpvt\s+ltd\b/g, 'private limited')
    .replace(/\bpvt\s+limited\b/g, 'private limited')
    .replace(/\bprivate\s+ltd\b/g, 'private limited')
    .replace(/\bltd\b/g, 'limited')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips generic corporate suffixes solely for Fuse.js fuzzy indexing so that
 * shared terms like "Private Limited" do not flood results with unrelated matches.
 * If stripping would leave an empty string (e.g., query is just "Limited"),
 * falls back to the normalized string.
 */
export function stripLegalSuffixForFuzzy(normalized: string): string {
  const stripped = normalized
    .replace(/\b(private\s+limited|public\s+limited|limited)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped.length > 0 ? stripped : normalized;
}

/**
 * Validates and trims a raw user search query without silently truncating it.
 */
export function validateSearchQuery(rawQuery: string): SearchValidationResult {
  const trimmed = rawQuery.trim();

  if (trimmed.length === 0) {
    return { status: 'idle', query: '', message: null };
  }

  if (trimmed.length > MAX_SEARCH_QUERY_LENGTH) {
    return {
      status: 'too_long',
      query: '',
      message: `Search query is too long (${trimmed.length} characters). Please enter ${MAX_SEARCH_QUERY_LENGTH} characters or fewer.`,
    };
  }

  if (trimmed.length < MIN_SEARCH_QUERY_LENGTH) {
    return {
      status: 'too_short',
      query: trimmed,
      message: `Please enter at least ${MIN_SEARCH_QUERY_LENGTH} characters to search.`,
    };
  }

  return { status: 'valid', query: trimmed, message: null };
}

/**
 * Builds a reusable Fuse.js index and precomputed normalized fields once per dataset load.
 */
export function createCompanySearchIndex(companies: Company[]): CompanySearchIndex {
  const items: IndexedCompany[] = companies.map((company) => {
    const searchName = normalizeForSearch(company.name);
    // Omit null/empty oldName so Fuse never matches blank or literal "null" strings.
    const searchOldName = company.oldName
      ? normalizeForSearch(company.oldName)
      : undefined;

    return {
      company,
      rawNameLower: company.name.trim().toLowerCase(),
      rawOldNameLower: company.oldName ? company.oldName.trim().toLowerCase() : null,
      companyNumberUpper: company.companyNumber.trim().toUpperCase(),
      searchName,
      searchOldName,
      fuzzyName: stripLegalSuffixForFuzzy(searchName),
      fuzzyOldName: searchOldName ? stripLegalSuffixForFuzzy(searchOldName) : undefined,
    };
  });

  const fuse = new Fuse(items, FUSE_SEARCH_OPTIONS);
  return { items, fuse };
}

function recordCandidate(
  candidates: Map<Company, SearchResultItem>,
  item: SearchResultItem,
): void {
  const existing = candidates.get(item.company);
  if (
    !existing ||
    item.rankPriority < existing.rankPriority ||
    (item.rankPriority === existing.rankPriority && item.score < existing.score)
  ) {
    candidates.set(item.company, item);
  }
}

function isStrongSubstringMatch(haystack: string, needle: string): { matched: boolean; score: number } {
  if (!haystack || !needle) {
    return { matched: false, score: 1 };
  }
  if (haystack.startsWith(needle)) {
    return { matched: true, score: 0.02 };
  }
  const index = haystack.indexOf(needle);
  if (index === -1) {
    return { matched: false, score: 1 };
  }
  // Reward matches starting at a word boundary slightly above mid-word substrings.
  const atWordBoundary = haystack[index - 1] === ' ';
  return { matched: true, score: atWordBoundary ? 0.06 : 0.1 };
}

/**
 * Executes hybrid deterministic + Fuse.js search using a prebuilt search index.
 *
 * Priority order:
 * 1. Exact company-number match
 * 2. Exact current company-name match
 * 3. Exact old company-name match
 * 4. Partial company-number match
 * 5. Strong current-name match (prefix / substring)
 * 6. Strong old-name match (prefix / substring)
 * 7. Approximate / typo-tolerant Fuse.js match (name & oldName only)
 */
export function executeIndexedCompanySearch(
  index: CompanySearchIndex,
  rawQuery: string,
): SearchExecutionResult {
  const validation = validateSearchQuery(rawQuery);
  if (validation.status !== 'valid') {
    return {
      validation,
      results: [],
      resultCount: 0,
      hasDuplicateCompanyNumbers: false,
    };
  }

  const query = validation.query;
  const queryLower = query.toLowerCase();
  const queryUpper = query.toUpperCase();
  const normalizedQuery = normalizeForSearch(query);

  // Deduplicate by record reference so a company matching both name & oldName appears once,
  // while distinct source rows sharing a duplicate companyNumber are preserved.
  const candidates = new Map<Company, SearchResultItem>();

  for (const entry of index.items) {
    const { company, rawNameLower, rawOldNameLower, companyNumberUpper, searchName, searchOldName } = entry;

    // 1. Exact company-number match (deterministic, string-based, leading zeros preserved)
    if (companyNumberUpper.length > 0 && companyNumberUpper === queryUpper) {
      recordCandidate(candidates, {
        company,
        matchType: 'exact_company_number',
        matchField: 'companyNumber',
        rankPriority: 1,
        score: 0,
      });
      continue;
    }

    // 2. Exact current company-name match
    if (
      rawNameLower === queryLower ||
      (normalizedQuery.length > 0 && searchName === normalizedQuery)
    ) {
      recordCandidate(candidates, {
        company,
        matchType: 'exact_name',
        matchField: 'name',
        rankPriority: 2,
        score: rawNameLower === queryLower ? 0 : 0.001,
      });
      continue;
    }

    // 3. Exact old company-name match
    if (
      rawOldNameLower !== null &&
      (rawOldNameLower === queryLower ||
        (normalizedQuery.length > 0 && searchOldName === normalizedQuery))
    ) {
      recordCandidate(candidates, {
        company,
        matchType: 'exact_old_name',
        matchField: 'oldName',
        rankPriority: 3,
        score: rawOldNameLower === queryLower ? 0 : 0.001,
      });
      continue;
    }

    // 4. Partial company-number match (no fuzzy matching on company numbers)
    if (companyNumberUpper.length > 0 && companyNumberUpper.includes(queryUpper)) {
      const isPrefix = companyNumberUpper.startsWith(queryUpper);
      recordCandidate(candidates, {
        company,
        matchType: 'partial_company_number',
        matchField: 'companyNumber',
        rankPriority: 4,
        score: isPrefix ? 0.01 : 0.05,
      });
      continue;
    }

    // 5. Strong current company-name match (prefix / substring)
    if (normalizedQuery.length > 0) {
      const nameMatch = isStrongSubstringMatch(searchName, normalizedQuery);
      if (nameMatch.matched) {
        recordCandidate(candidates, {
          company,
          matchType: 'strong_name',
          matchField: 'name',
          rankPriority: 5,
          score: nameMatch.score,
        });
        continue;
      }

      // 6. Strong old company-name match (prefix / substring)
      if (searchOldName) {
        const oldMatch = isStrongSubstringMatch(searchOldName, normalizedQuery);
        if (oldMatch.matched) {
          recordCandidate(candidates, {
            company,
            matchType: 'strong_old_name',
            matchField: 'oldName',
            rankPriority: 6,
            score: oldMatch.score,
          });
        }
      }
    }
  }

  // 7. Approximate / typo-tolerant matching via Fuse.js across name & oldName only
  // Skip fuzzy matching for queries that already matched strictly as a company number
  // when there are no meaningful alphabetical tokens (e.g., pure numeric/CIN-like queries).
  const hasLetters = /[a-z]/i.test(normalizedQuery);
  const looksLikeCinQuery = /^[lu]\d{2,}/i.test(query) || /^\d+$/.test(query);

  if (normalizedQuery.length >= MIN_SEARCH_QUERY_LENGTH && hasLetters && !looksLikeCinQuery) {
    const fuzzyQuery = stripLegalSuffixForFuzzy(normalizedQuery);
    const fuseResults = index.fuse.search(fuzzyQuery);

    for (const hit of fuseResults) {
      if (candidates.has(hit.item.company)) {
        continue;
      }

      const bestMatchKey = hit.matches?.[0]?.key;
      const matchedOldName = bestMatchKey === 'fuzzyOldName';

      recordCandidate(candidates, {
        company: hit.item.company,
        matchType: matchedOldName ? 'fuzzy_old_name' : 'fuzzy_name',
        matchField: matchedOldName ? 'oldName' : 'name',
        rankPriority: 7,
        score: hit.score ?? 1,
      });
    }
  }

  const results = Array.from(candidates.values()).sort((a, b) => {
    if (a.rankPriority !== b.rankPriority) {
      return a.rankPriority - b.rankPriority;
    }
    if (a.score !== b.score) {
      return a.score - b.score;
    }
    const nameDiff = a.company.name.localeCompare(b.company.name);
    if (nameDiff !== 0) {
      return nameDiff;
    }
    const cnDiff = a.company.companyNumber.localeCompare(b.company.companyNumber);
    if (cnDiff !== 0) {
      return cnDiff;
    }
    return a.company.rowNumber - b.company.rowNumber;
  });

  const seenNumbers = new Set<string>();
  let hasDuplicateCompanyNumbers = false;
  for (const item of results) {
    const key = item.company.companyNumber.toUpperCase();
    if (key && seenNumbers.has(key)) {
      hasDuplicateCompanyNumbers = true;
      break;
    }
    if (key) {
      seenNumbers.add(key);
    }
  }

  return {
    validation,
    results,
    resultCount: results.length,
    hasDuplicateCompanyNumbers,
  };
}

/**
 * Convenience entry point accepting normalized company records and a raw query.
 */
export function searchCompanies(
  companies: Company[],
  rawQuery: string,
): SearchExecutionResult {
  const index = createCompanySearchIndex(companies);
  return executeIndexedCompanySearch(index, rawQuery);
}
