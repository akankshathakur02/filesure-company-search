import Papa from 'papaparse';
import type {
  CsvParseErrorInfo,
  DatasetLoadResult,
  RawCompanyRow,
} from '../types/company.ts';
import { normalizeCompanyRows } from '../utils/normalizeData.ts';
import { validateColumns } from '../utils/validators.ts';

export const COMPANIES_CSV_URL = '/data/companies.csv';

/**
 * Strips an optional UTF-8 BOM and a single standard EOF newline so PapaParse
 * does not treat the trailing newline as a blank extra row, while still
 * surfacing genuine blank lines inside the CSV body.
 */
function prepareCsvText(rawText: string): string {
  const withoutBom = rawText.replace(/^\uFEFF/, '');
  return withoutBom.replace(/\r?\n$/, '');
}

function isCompletelyEmptyRow(row: RawCompanyRow): boolean {
  const values = Object.values(row);
  if (values.length === 0) {
    return true;
  }
  return values.every((value) => {
    if (Array.isArray(value)) {
      return value.every((item) => String(item ?? '').trim() === '');
    }
    return String(value ?? '').trim() === '';
  });
}

/**
 * Fetches and parses /data/companies.csv using PapaParse with header-based
 * mapping and strict column/row diagnostics.
 */
export async function loadCompaniesCsv(
  signal?: AbortSignal,
): Promise<DatasetLoadResult> {
  const response = await fetch(COMPANIES_CSV_URL, { signal });

  if (!response.ok) {
    throw new Error(
      `Failed to load company dataset (${response.status} ${response.statusText || 'HTTP Error'}).`,
    );
  }

  const rawText = await response.text();
  if (rawText.trim().length === 0) {
    throw new Error('The company dataset file is empty.');
  }

  const csvText = prepareCsvText(rawText);

  const parsed = Papa.parse<RawCompanyRow>(csvText, {
    header: true,
    dynamicTyping: false,
    skipEmptyLines: false,
  });

  const actualColumns = parsed.meta.fields ?? [];
  const columnCheck = validateColumns(actualColumns);

  const csvParseErrors: CsvParseErrorInfo[] = parsed.errors.map((err) => ({
    type: err.type,
    code: err.code,
    message: err.message,
    row: typeof err.row === 'number' ? err.row + 2 : undefined,
  }));

  if (!columnCheck.expectedColumnsExist) {
    const missingList = columnCheck.missingColumns.join(', ');
    throw new Error(
      `CSV header verification failed. Missing required column(s): ${missingList}.`,
    );
  }

  const malformedErrorRows = new Set<number>();
  parsed.errors.forEach((err) => {
    if (
      err.type === 'FieldMismatch' &&
      (err.code === 'TooFewFields' || err.code === 'TooManyFields') &&
      typeof err.row === 'number'
    ) {
      malformedErrorRows.add(err.row);
    }
  });

  let emptyRowCount = 0;
  let malformedRowCount = 0;
  const dataRows: RawCompanyRow[] = [];
  const rowNumbers: number[] = [];

  parsed.data.forEach((row, index) => {
    const csvRowNumber = index + 2;
    const isEmpty = isCompletelyEmptyRow(row);
    const hasExtraFields = Array.isArray(row.__parsed_extra) && row.__parsed_extra.length > 0;
    const hasFieldMismatch = malformedErrorRows.has(index);

    if (isEmpty) {
      emptyRowCount += 1;
      return;
    }

    if (hasExtraFields || hasFieldMismatch) {
      malformedRowCount += 1;
    }

    dataRows.push(row);
    rowNumbers.push(csvRowNumber);
  });

  return normalizeCompanyRows(dataRows, {
    columnCheck,
    csvParseErrors,
    emptyRowCount,
    malformedRowCount,
    rowNumbers,
    fatalError: null,
  });
}
