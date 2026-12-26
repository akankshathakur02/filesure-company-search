import {
  EXPECTED_CSV_COLUMNS,
  EXPECTED_RECORD_COUNT,
  type Company,
  type CsvParseErrorInfo,
  type DatasetLoadResult,
  type DuplicateCompanyNumberInfo,
  type RawCompanyRow,
  type ValidationWarning,
} from '../types/company.ts';
import {
  normalizeCompanyNumber,
  normalizeText,
  validateIncorporationDate,
  validatePaidUpCapital,
  type ColumnValidationResult,
} from './validators.ts';

interface NormalizeMetadata {
  columnCheck: ColumnValidationResult;
  csvParseErrors: CsvParseErrorInfo[];
  emptyRowCount: number;
  malformedRowCount: number;
  rowNumbers?: number[];
  fatalError?: string | null;
}

/**
 * Normalizes parsed CSV rows into validated Company records without silently
 * discarding records. Field-level anomalies are recorded as warnings.
 */
export function normalizeCompanyRows(
  rows: RawCompanyRow[],
  meta: NormalizeMetadata,
): DatasetLoadResult {
  const warnings: ValidationWarning[] = [];
  const companies: Company[] = [];
  const companyNumberRows = new Map<string, number[]>();

  let validCompanyRecords = 0;
  let missingCompanyNumbers = 0;
  let missingCompanyNames = 0;
  let missingOldNames = 0;
  let missingStates = 0;
  let missingStatuses = 0;
  let missingIncorporationDates = 0;
  let invalidIncorporationDates = 0;
  let missingPaidUpCapital = 0;
  let invalidPaidUpCapital = 0;
  let zeroPaidUpCapital = 0;
  let negativePaidUpCapital = 0;

  if (meta.columnCheck.missingColumns.length > 0) {
    warnings.push({
      rowNumber: 1,
      field: 'header',
      code: 'MISSING_COLUMNS',
      message: `Missing expected CSV columns: ${meta.columnCheck.missingColumns.join(', ')}.`,
    });
  }

  if (meta.columnCheck.extraColumns.length > 0) {
    warnings.push({
      rowNumber: 1,
      field: 'header',
      code: 'EXTRA_COLUMNS',
      message: `Unexpected additional CSV columns: ${meta.columnCheck.extraColumns.join(', ')}.`,
    });
  }

  if (meta.columnCheck.expectedColumnsExist && !meta.columnCheck.columnsInExpectedOrder) {
    warnings.push({
      rowNumber: 1,
      field: 'header',
      code: 'COLUMN_ORDER_DIFFERS',
      message: `Expected columns are present but in a different order than ${EXPECTED_CSV_COLUMNS.join(', ')}.`,
    });
  }

  rows.forEach((rawRow, index) => {
    const rowNumber = meta.rowNumbers?.[index] ?? index + 2;

    const companyNumber = normalizeCompanyNumber(rawRow.company_number);
    const name = normalizeText(rawRow.name) ?? '';
    const oldName = normalizeText(rawRow.old_name);
    const state = normalizeText(rawRow.state);
    const incorporatedRaw = normalizeText(rawRow.incorporated);
    const status = normalizeText(rawRow.status);
    const paidUpCapitalRaw = normalizeText(rawRow.paid_up_capital_inr);

    const dateResult = validateIncorporationDate(incorporatedRaw);
    const capitalResult = validatePaidUpCapital(paidUpCapitalRaw);

    let isRecordValid = true;

    if (!companyNumber) {
      missingCompanyNumbers += 1;
      isRecordValid = false;
      warnings.push({
        rowNumber,
        field: 'company_number',
        code: 'MISSING_COMPANY_NUMBER',
        message: 'Company number is missing.',
      });
    } else {
      const existing = companyNumberRows.get(companyNumber) ?? [];
      existing.push(rowNumber);
      companyNumberRows.set(companyNumber, existing);
    }

    if (!name) {
      missingCompanyNames += 1;
      isRecordValid = false;
      warnings.push({
        rowNumber,
        field: 'name',
        code: 'MISSING_NAME',
        message: 'Company name is missing.',
      });
    }

    if (oldName === null) {
      missingOldNames += 1;
    }

    if (state === null) {
      missingStates += 1;
      isRecordValid = false;
      warnings.push({
        rowNumber,
        field: 'state',
        code: 'MISSING_STATE',
        message: 'State is missing.',
      });
    }

    if (status === null) {
      missingStatuses += 1;
      isRecordValid = false;
      warnings.push({
        rowNumber,
        field: 'status',
        code: 'MISSING_STATUS',
        message: 'Company status is missing.',
      });
    }

    if (incorporatedRaw === null) {
      missingIncorporationDates += 1;
      isRecordValid = false;
      warnings.push({
        rowNumber,
        field: 'incorporated',
        code: 'MISSING_DATE',
        message: 'Incorporation date is missing.',
      });
    } else if (dateResult.isInvalid) {
      invalidIncorporationDates += 1;
      isRecordValid = false;
      warnings.push({
        rowNumber,
        field: 'incorporated',
        code: 'INVALID_DATE',
        message: dateResult.warning ?? 'Invalid incorporation date.',
        value: incorporatedRaw,
      });
    }

    if (paidUpCapitalRaw === null) {
      missingPaidUpCapital += 1;
      isRecordValid = false;
      warnings.push({
        rowNumber,
        field: 'paid_up_capital_inr',
        code: 'MISSING_CAPITAL',
        message: 'Paid-up capital is missing.',
      });
    } else if (capitalResult.isInvalid) {
      invalidPaidUpCapital += 1;
      isRecordValid = false;
      warnings.push({
        rowNumber,
        field: 'paid_up_capital_inr',
        code: 'INVALID_CAPITAL',
        message: capitalResult.warning ?? 'Invalid paid-up capital value.',
        value: paidUpCapitalRaw,
      });
    } else {
      if (capitalResult.isZero) {
        zeroPaidUpCapital += 1;
        warnings.push({
          rowNumber,
          field: 'paid_up_capital_inr',
          code: 'ZERO_CAPITAL',
          message: 'Paid-up capital is 0.',
          value: paidUpCapitalRaw,
        });
      }
      if (capitalResult.isNegative) {
        negativePaidUpCapital += 1;
        warnings.push({
          rowNumber,
          field: 'paid_up_capital_inr',
          code: 'NEGATIVE_CAPITAL',
          message: 'Paid-up capital is negative.',
          value: paidUpCapitalRaw,
        });
      }
    }

    if (isRecordValid) {
      validCompanyRecords += 1;
    }

    companies.push({
      rowNumber,
      companyNumber,
      name,
      oldName,
      state,
      incorporatedRaw,
      incorporatedDate: dateResult.date,
      status,
      paidUpCapitalRaw,
      paidUpCapitalInr: capitalResult.value,
    });
  });

  const duplicateCompanyNumbers: DuplicateCompanyNumberInfo[] = [];
  let duplicateCompanyNumberRowCount = 0;

  companyNumberRows.forEach((rowNumbers, companyNumber) => {
    if (rowNumbers.length > 1) {
      duplicateCompanyNumbers.push({
        companyNumber,
        rowNumbers,
        count: rowNumbers.length,
      });
      duplicateCompanyNumberRowCount += rowNumbers.length;
      warnings.push({
        rowNumber: rowNumbers[0],
        field: 'company_number',
        code: 'DUPLICATE_COMPANY_NUMBER',
        message: `Duplicate company number "${companyNumber}" found on rows ${rowNumbers.join(', ')}.`,
        value: companyNumber,
      });
    }
  });

  if (meta.emptyRowCount > 0) {
    warnings.push({
      rowNumber: null,
      field: 'row',
      code: 'EMPTY_ROWS',
      message: `Detected ${meta.emptyRowCount} empty row(s) in the CSV.`,
    });
  }

  if (meta.malformedRowCount > 0) {
    warnings.push({
      rowNumber: null,
      field: 'row',
      code: 'MALFORMED_ROWS',
      message: `Detected ${meta.malformedRowCount} malformed row(s) with unexpected field counts.`,
    });
  }

  return {
    companies,
    validationSummary: {
      totalParsedRecords: companies.length,
      validCompanyRecords,
      expectedColumnsExist: meta.columnCheck.expectedColumnsExist,
      columnsInExpectedOrder: meta.columnCheck.columnsInExpectedOrder,
      actualColumns: meta.columnCheck.actualColumns,
      missingColumns: meta.columnCheck.missingColumns,
      extraColumns: meta.columnCheck.extraColumns,
      matchesExpectedRecordCount: companies.length === EXPECTED_RECORD_COUNT,
      emptyRowCount: meta.emptyRowCount,
      malformedRowCount: meta.malformedRowCount,
      missingCompanyNumbers,
      missingCompanyNames,
      missingOldNames,
      missingStates,
      missingStatuses,
      missingIncorporationDates,
      invalidIncorporationDates,
      missingPaidUpCapital,
      invalidPaidUpCapital,
      zeroPaidUpCapital,
      negativePaidUpCapital,
      duplicateCompanyNumbers,
      duplicateCompanyNumberRowCount,
      csvParseErrors: meta.csvParseErrors,
      warnings,
      fatalError: meta.fatalError ?? null,
    },
  };
}
