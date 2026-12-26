export const EXPECTED_CSV_COLUMNS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

export type ExpectedCsvColumn = (typeof EXPECTED_CSV_COLUMNS)[number];

export const EXPECTED_RECORD_COUNT = 600;

export type RawCompanyRow = Partial<Record<ExpectedCsvColumn, string>> & {
  [key: string]: unknown;
};

export interface Company {
  /** 1-indexed CSV row number (Row 1 is the header; data starts at Row 2). */
  rowNumber: number;
  /** Kept strictly as a string to preserve leading zeros and alphanumeric CIN structure. */
  companyNumber: string;
  name: string;
  oldName: string | null;
  state: string | null;
  incorporatedRaw: string | null;
  /** Normalized ISO date (YYYY-MM-DD) when valid; null when missing or invalid. */
  incorporatedDate: string | null;
  status: string | null;
  paidUpCapitalRaw: string | null;
  /** Finite numeric value when valid; null when missing or invalid (never coerced to 0). */
  paidUpCapitalInr: number | null;
}

export interface ValidationWarning {
  rowNumber: number | null;
  field: string;
  code: string;
  message: string;
  value?: string | null;
}

export interface CsvParseErrorInfo {
  type: string;
  code: string;
  message: string;
  row?: number;
}

export interface DuplicateCompanyNumberInfo {
  companyNumber: string;
  rowNumbers: number[];
  count: number;
}

export interface DatasetValidationSummary {
  totalParsedRecords: number;
  validCompanyRecords: number;
  expectedColumnsExist: boolean;
  columnsInExpectedOrder: boolean;
  actualColumns: string[];
  missingColumns: string[];
  extraColumns: string[];
  matchesExpectedRecordCount: boolean;
  emptyRowCount: number;
  malformedRowCount: number;
  missingCompanyNumbers: number;
  missingCompanyNames: number;
  missingOldNames: number;
  missingStates: number;
  missingStatuses: number;
  missingIncorporationDates: number;
  invalidIncorporationDates: number;
  missingPaidUpCapital: number;
  invalidPaidUpCapital: number;
  zeroPaidUpCapital: number;
  negativePaidUpCapital: number;
  duplicateCompanyNumbers: DuplicateCompanyNumberInfo[];
  duplicateCompanyNumberRowCount: number;
  csvParseErrors: CsvParseErrorInfo[];
  warnings: ValidationWarning[];
  fatalError: string | null;
}

export interface DatasetLoadResult {
  companies: Company[];
  validationSummary: DatasetValidationSummary;
}

export interface UseCompaniesResult {
  companies: Company[];
  loading: boolean;
  error: string | null;
  totalCompanies: number;
  totalStates: number;
  totalStatuses: number;
  validationSummary: DatasetValidationSummary | null;
  retry: () => void;
}
