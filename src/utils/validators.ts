import { EXPECTED_CSV_COLUMNS } from '../types/company.ts';

export interface ColumnValidationResult {
  actualColumns: string[];
  missingColumns: string[];
  extraColumns: string[];
  expectedColumnsExist: boolean;
  columnsInExpectedOrder: boolean;
}

export interface DateValidationResult {
  date: string | null;
  isInvalid: boolean;
  warning?: string;
}

export interface CapitalValidationResult {
  value: number | null;
  isInvalid: boolean;
  isZero: boolean;
  isNegative: boolean;
  warning?: string;
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const NUMERIC_CAPITAL_PATTERN = /^[+-]?\d+(\.\d+)?$/;

/**
 * Trims surrounding whitespace while preserving original spelling, casing,
 * and punctuation. Empty or whitespace-only values become null.
 */
export function normalizeText(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Keeps company numbers strictly as strings (preserving leading zeros and
 * alphanumeric CIN format) and trims surrounding whitespace only.
 */
export function normalizeCompanyNumber(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim();
}

/**
 * Validates CSV header names against the 7 expected columns without mutating them,
 * so missing, extra, or whitespace-padded column names are detected accurately.
 */
export function validateColumns(actualColumns: string[]): ColumnValidationResult {
  const expectedSet = new Set<string>(EXPECTED_CSV_COLUMNS);
  const actualSet = new Set<string>(actualColumns);

  const missingColumns = EXPECTED_CSV_COLUMNS.filter((col) => !actualSet.has(col));
  const extraColumns = actualColumns.filter((col) => !expectedSet.has(col));
  const expectedColumnsExist = missingColumns.length === 0;
  const columnsInExpectedOrder =
    actualColumns.length === EXPECTED_CSV_COLUMNS.length &&
    EXPECTED_CSV_COLUMNS.every((col, index) => actualColumns[index] === col);

  return {
    actualColumns,
    missingColumns,
    extraColumns,
    expectedColumnsExist,
    columnsInExpectedOrder,
  };
}

/**
 * Validates incorporation dates against ISO 8601 (YYYY-MM-DD), matching the
 * format verified in Phase 0. Invalid or ambiguous values are never guessed.
 */
export function validateIncorporationDate(raw: string | null): DateValidationResult {
  if (raw === null) {
    return { date: null, isInvalid: false };
  }

  const match = ISO_DATE_PATTERN.exec(raw);
  if (!match) {
    return {
      date: null,
      isInvalid: true,
      warning: `Unrecognized or ambiguous date format "${raw}" (expected YYYY-MM-DD).`,
    };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const isRealCalendarDate =
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day;

  if (!isRealCalendarDate) {
    return {
      date: null,
      isInvalid: true,
      warning: `Invalid calendar date "${raw}".`,
    };
  }

  return { date: raw, isInvalid: false };
}

/**
 * Parses paid-up capital strings matching plain numeric values verified in Phase 0.
 * Invalid values return null and are never silently coerced to 0.
 */
export function validatePaidUpCapital(raw: string | null): CapitalValidationResult {
  if (raw === null) {
    return { value: null, isInvalid: false, isZero: false, isNegative: false };
  }

  if (!NUMERIC_CAPITAL_PATTERN.test(raw)) {
    return {
      value: null,
      isInvalid: true,
      isZero: false,
      isNegative: false,
      warning: `Non-numeric paid-up capital value "${raw}".`,
    };
  }

  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return {
      value: null,
      isInvalid: true,
      isZero: false,
      isNegative: false,
      warning: `Out-of-range paid-up capital value "${raw}".`,
    };
  }

  return {
    value: parsed,
    isInvalid: false,
    isZero: parsed === 0,
    isNegative: parsed < 0,
  };
}
