# FileSure Dataset Inspection Report

> **Phase:** Phase 0 – Dataset Inspection & Verification  
> **Scope:** Read-only inspection of the official CSV dataset provided by FileSure. No records were modified, removed, filled, or reformatted.  
> **Note on row numbers:** All CSV row numbers cited below are 1-indexed, where **Row 1 is the header** and **Rows 2–601 are the 600 data records**.

---

## Executive Summary

The dataset `companies 600 csv.csv` is **structurally valid, cleanly encoded, and remarkably well-formed**. It contains **exactly 600 data records** and **the exact 7 expected columns**, with **zero malformed rows, zero empty rows, zero duplicate `company_number` values, zero invalid dates, zero future dates, and zero non-numeric/missing/negative/zero capital values**.

No critical data-quality errors block Phase 1. However, several **real-world-style inconsistencies and synthetic-dataset characteristics** directly affect search UX and normalization (notably: `85%` blank `old_name` values, `Pvt Ltd` vs `Private Limited` suffix inconsistency in `old_name`, `(India)` vs `India` name variations, `132` repeated exact company names across distinct CINs, and `30` `old_name` values that collide with other companies' current names).

---

## Section A – File Information

| Property | Value |
| :--- | :--- |
| **File name** | `companies 600 csv.csv` |
| **File location** | `E:\filesure company search\companies 600 csv.csv` |
| **File size** | 61,117 bytes (59.68 KB) |
| **Last modified** | `2026-12-26 12:01:11` |
| **SHA-256 checksum** | `FAD7D590EC092E0FD3C67A2CD499B39F7E7A84906CFC5357FDE6277B1A572E09` |
| **Encoding** | UTF-8 (strictly ASCII-only; 0 non-ASCII characters; no BOM) |
| **Line endings** | LF (`\n`) only — 601 lines, ends with trailing newline (0 CRLF, 0 CR) |
| **Delimiter** | Comma (`,`) — verified by `csv.Sniffer` and raw count (every physical line has exactly 6 commas) |
| **Quoting** | No double-quoted fields present anywhere in the file (0 lines contain `"`, `;`, or `\|`) |
| **Control characters** | 0 (no tabs, null bytes, or embedded newlines inside fields) |
| **Inspection date** | `2026-12-26` |

> **Result:** File exists, opens cleanly in UTF-8/ASCII, and is small enough (~60 KB) to bundle or fetch instantaneously in a browser-based React application.

---

## Section B – Structure Verification

| # | Expected Column | Actual Column | Exact Match? | Notes |
| :---: | :--- | :--- | :---: | :--- |
| 1 | `company_number` | `company_number` | Yes | Lowercase snake_case, no extra spaces |
| 2 | `name` | `name` | Yes | Lowercase, no extra spaces |
| 3 | `old_name` | `old_name` | Yes | Lowercase snake_case, no extra spaces |
| 4 | `state` | `state` | Yes | Lowercase, no extra spaces |
| 5 | `incorporated` | `incorporated` | Yes | Lowercase, no extra spaces |
| 6 | `status` | `status` | Yes | Lowercase, no extra spaces |
| 7 | `paid_up_capital_inr` | `paid_up_capital_inr` | Yes | Lowercase snake_case, no extra spaces |

- **Column count:** Exactly **7** (expected: 7).
- **Column order:** Exact match to specification.
- **Missing columns:** None (`0`).
- **Additional / unexpected columns:** None (`0`).
- **Header formatting issues:** None (`0` — no leading/trailing spaces, no inconsistent capitalization, no BOM).
- **Header detection:** `csv.Sniffer().has_header()` returned `True`; header parses cleanly.

---

## Section C – Record Count

| Check | Expected | Actual | Result |
| :--- | :---: | :---: | :--- |
| Total physical lines (incl. header) | 601 | 601 | Verified |
| Total data records (Rows 2–601) | 600 | **600** | **Verified** |
| Completely empty rows | 0 | 0 | Verified |
| Raw blank lines | 0 | 0 | Verified |
| Malformed rows (column count ≠ 7) | 0 | 0 | Verified |
| Rows with exactly 7 parsed fields | 600 | 600 | Verified |
| Partially populated rows | — | 510 | **Expected:** all 510 have **only `old_name` blank** |
| Leading/trailing whitespace in any cell | 0 | 0 | Verified |

- **Confirmed:** Zero rows were split, shifted, truncated, or misparsed due to CSV formatting. Every physical line has exactly 6 unquoted commas and parses into exactly 7 fields.
- **Note on partially populated rows:** 510 rows have 6 of 7 fields populated, with `old_name` being the sole empty field. Zero rows are missing any other column.

### Sample Records (First 3 & Last 2 Data Rows)

| Row | `company_number` | `name` | `old_name` | `state` | `incorporated` | `status` | `paid_up_capital_inr` |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | ---: |
| 2 | `U63241UP2023PTC100000` | Chandika Textiles Private Limited | *(blank)* | Uttar Pradesh | `2023-07-22` | Strike Off | `14200000` |
| 3 | `U26441RJ1988PLC100137` | Bluepeak Infra India Limited | *(blank)* | Rajasthan | `1988-03-18` | Active | `1500000` |
| 4 | `U63583TN2003PTC100274` | Kaveriya Trading India Private Limited | *(blank)* | Tamil Nadu | `2003-11-25` | Strike Off | `10200000` |
| 5 | `U91543WB1991PTC100411` | Quillon Agro India Private Limited | Everline Foods Pvt Ltd | West Bengal | `1991-10-04` | Active | `47400000` |
| 600 | `U72868GJ2008PLC181926` | Devgiri Healthcare India Limited | Yashodeep Infra Limited | Gujarat | `2008-03-25` | Amalgamated | `9000000` |
| 601 | `U33535DL1998PTC182063` | Falconry Software Private Limited | *(blank)* | Delhi | `1998-02-05` | Active | `35900000` |

---

## Section D – Missing Values

Checked for exact empty strings (`""`), whitespace-only strings, common placeholders (`NULL`, `None`, `N/A`, `NA`, `NaN`, `NIL`, `-`, `--`, `?`, etc.), and literal `"0"` (tracked separately, **not** counted as missing).

| Column | Total Records | Missing Count | Non-Missing Count | Missing % | Whitespace-Only | Placeholders (`NULL`/`NaN`/etc.) | Literal `"0"` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `company_number` | 600 | 0 | 600 | 0.00% | 0 | 0 | 0 |
| `name` | 600 | 0 | 600 | 0.00% | 0 | 0 | 0 |
| **`old_name`** | **600** | **510** | **90** | **85.00%** | **0** | **0** | **0** |
| `state` | 600 | 0 | 600 | 0.00% | 0 | 0 | 0 |
| `incorporated` | 600 | 0 | 600 | 0.00% | 0 | 0 | 0 |
| `status` | 600 | 0 | 600 | 0.00% | 0 | 0 | 0 |
| `paid_up_capital_inr` | 600 | 0 | 600 | 0.00% | 0 | 0 | 0 |

### Key Observations
- **`old_name`:** Exactly **510 companies (85.00%)** have no previous name, and **90 companies (15.00%)** have a recorded previous name. Every empty `old_name` is represented cleanly as a **blank CSV cell (`""`)** — there are zero `NULL`, `NaN`, `N/A`, `-`, or whitespace placeholders.
- **All other 6 columns:** **100% complete** (0 missing, 0 whitespace-only, 0 placeholders, 0 `"0"` values).

---

## Section E – Duplicate Analysis

### 1. `company_number` Uniqueness & Format

| Metric | Value |
| :--- | :---: |
| Total non-empty `company_number` values | 600 |
| Unique `company_number` values (exact) | **600** |
| Unique `company_number` values (trimmed & uppercased) | **600** |
| Duplicate `company_number` values | **0** |
| Records affected by duplicate `company_number` | **0** |
| Case or whitespace differences causing near-duplicates | **0** |
| Format consistency | 600/600 match 21-char Indian CIN regex `[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}` |
| Non-alphanumeric or lowercase characters | 0 |
| Completely duplicated rows (exact or trimmed/CI) | **0** |

> **Result:** `company_number` is a **100% reliable unique primary key** across all 600 records.

### 2. Duplicate Current Company Names (`name`) *(Observation — not a data error)*

Because the dataset is synthetically generated from a fixed vocabulary (25 brand prefixes × 12 sector nouns × `""` / `"India"` / `"(India)"` × `"Private Limited"` / `"Limited"`), many distinct companies (with unique CINs) share the exact same current name.

| Metric | Value |
| :--- | :---: |
| Unique exact `name` values | 424 |
| Duplicate exact `name` groups | **132** |
| Total rows sharing a duplicate `name` | **308** (176 extra rows beyond 424 unique names) |
| Duplicate `name` groups (case-insensitive / trimmed) | 132 (identical to exact — no casing/whitespace variants) |
| Duplicate core `name` groups (after stripping suffixes) | 164 |
| Duplicate `(name, state)` groups | 28 (29 extra rows) |

**Multiplicity distribution of `name`:**

| Occurrences per `name` | Number of Names | Total Rows |
| :---: | :---: | :---: |
| 1 (unique) | 292 | 292 |
| 2 | 100 | 200 |
| 3 | 24 | 72 |
| 4 | 4 | 16 |
| 5 | 4 | 20 |
| **Total** | **424** | **600** |

**Most frequently repeated exact names (5 occurrences each, all with unique CINs):**
- `Manthan Logistics Private Limited` (Rows 7, 32, 190, 351, 419)
- `Kaveriya Trading Private Limited` (Rows 12, 218, 406, 452, 482)
- `Devgiri Chemicals Private Limited` (Rows 43, 121, 165, 371, 543)
- `Vasundhra Chemicals Private Limited` (Rows 70, 95, 245, 407, 483)

**Examples of same `name` and same `state` (distinct CINs):**
- `Parvatiya Trading Private Limited` | `Karnataka`: Rows 6 (`U77625KA1992PTC100548`), 224 (`U32060KA1993PTC130414`)
- `Manthan Logistics Private Limited` | `Telangana`: Rows 7 (`U16488TG1997PTC100685`), 419 (`U98736TG2000PTC157129`)
- `Sahyadriya Healthcare Private Limited` | `Rajasthan`: Rows 8 (`U17981RJ2009PTC100822`), 84 (`U29020RJ1998PTC111234`)

### 3. Duplicate `old_name` Values & `(name, old_name)` Pairs *(Observation)*

- **Non-empty `old_name` uniqueness:** 86 unique values across 90 non-empty rows (**4 duplicate `old_name` groups**, affecting 8 rows):

| Repeated `old_name` | Affected Rows | `company_number` Values |
| :--- | :---: | :--- |
| `Lotusfield Healthcare Pvt Ltd` | 113, 366 | `U95186RJ1992PTC115207`, `U60065GJ2012PTC149868` |
| `Indrayani Healthcare Private Limited` | 206, 573 | `U24017WB2005PTC127948`, `U28050GJ2000PTC178227` |
| `Rangoliya Steels Private Limited` | 310, 420 | `U49853GJ1988PTC142196`, `U15726GJ2024PTC157266` |
| `Aarohan Foods Pvt Ltd` | 385, 576 | `U86370TN2015PTC152471`, `U96869UP1985PTC178638` |

- **Duplicate `(name, old_name)` pairs:** 464 unique pairs; **107 duplicate groups** affecting 243 rows (multiplicity: `{1: 357, 2: 85, 3: 16, 4: 5, 5: 1}`). **All 107 duplicate pairs occur exclusively where `old_name` is blank** — zero duplicate `(name, old_name)` pairs exist when `old_name` is populated.
- **Cross-company name collisions (`old_name` matching another company's current `name`):**
  - Exact (case-insensitive): **30 of 90** non-empty `old_name` rows (48 cross-match pairs) equal another company's current `name`.
  - After normalizing `Pvt Ltd` → `Private Limited`: **53 of 90** non-empty `old_name` rows match another company's current `name`.
  - *Example:* Row 7 (`Manthan Logistics Private Limited`, `old_name`: `Harbourly Electricals Private Limited`) matches Row 332 (`Harbourly Electricals Private Limited`, `U78609RJ2019PTC145210`).
  - *Implication for UI:* Search results should clearly display a badge/sub-label (e.g., *"Previously known as..."*) when a record matches via `old_name` so users understand why a different company name appears.

### 4. Company Name (`name`) & Previous Name (`old_name`) Formatting Analysis

| Check | `name` (600 non-empty) | `old_name` (90 non-empty) |
| :--- | :--- | :--- |
| Empty / whitespace-only | 0 | 510 exact blank (`""`) |
| Leading / trailing whitespace | 0 | 0 |
| Repeated internal spaces / tabs | 0 | 0 |
| All-CAPS / all-lowercase / weird casing | 0 (all consistent Title Case) | 0 (all consistent Title Case) |
| Digits or non-ASCII characters | 0 | 0 |
| Digits/symbols-only names | 0 | 0 |
| Special characters | `(` and `)` in **20 rows** (all `(India)`) | 0 (no `&`, `.`, `(`, `)`, `-`, `'`) |
| Length range (min – avg – max) | 20 – 33.78 – 45 chars | 20 – 28.76 – 37 chars |
| Unusually short (≤ 10 chars) or long (≥ 55 chars) | 0 | 0 |
| `old_name` identical to own `name` | N/A | 0 (exact, CI, or suffix-stripped) |
| `old_name` substring of own `name` (or vice versa) | N/A | 0 |

**Suffix & Naming Pattern Breakdown:**

| Field | Suffix / Pattern | Count | % of Non-Empty |
| :--- | :--- | :---: | :---: |
| `name` | `Private Limited` | 506 | 84.33% |
| `name` | `Limited` | 94 | 15.67% |
| `name` | `Pvt Ltd` / `Pvt. Ltd.` / `LLP` / other | 0 | 0.00% |
| `old_name` | `Private Limited` | 42 | 46.67% |
| `old_name` | **`Pvt Ltd`** *(inconsistent with `name`)* | **35** | **38.89%** |
| `old_name` | `Limited` | 13 | 14.44% |

- **`India` parenthetical inconsistency in `name`:** 389 companies omit `India`, 191 contain ` India `, and **20 contain ` (India) `** (e.g., Row 28 `Girnar Infra (India) Limited`, Row 417 `Orchidale Electricals (India) Private Limited`, Row 498 `Yashodeep Healthcare (India) Private Limited`).
- **Critical search normalization finding:** All 35 `old_name` entries using `Pvt Ltd` belong to companies whose current `name` ends in `Private Limited`. There are zero periods (`Pvt. Ltd.`), zero ampersands, and zero hyphens.

---

## Section F – State Analysis

- **Distinct values:** **10**
- **Missing values:** `0`
- **Leading/trailing whitespace or casing inconsistencies:** `0`
- **Spelling variants or near-duplicates:** `0`
- **Unusual / non-standard Indian state or UT names:** `0` (all 10 match official Indian state/UT names exactly)

| # | State / UT | Company Count | Share % | CIN State Code | Code Matches? |
| :---: | :--- | :---: | :---: | :---: | :---: |
| 1 | `Uttar Pradesh` | 70 | 11.67% | `UP` (70) | 100% |
| 2 | `Delhi` | 70 | 11.67% | `DL` (70) | 100% |
| 3 | `Gujarat` | 67 | 11.17% | `GJ` (67) | 100% |
| 4 | `Rajasthan` | 65 | 10.83% | `RJ` (65) | 100% |
| 5 | `Karnataka` | 62 | 10.33% | `KA` (62) | 100% |
| 6 | `Maharashtra` | 60 | 10.00% | `MH` (60) | 100% |
| 7 | `West Bengal` | 57 | 9.50% | `WB` (57) | 100% |
| 8 | `Tamil Nadu` | 52 | 8.67% | `TN` (52) | 100% |
| 9 | `Kerala` | 52 | 8.67% | `KL` (52) | 100% |
| 10 | `Telangana` | 45 | 7.50% | `TG` (45) | 100% |
| | **Total** | **600** | **100.00%** | **600** | **100%** |

> **Filter readiness:** State filter options can be generated **directly from the dataset** with zero cleanup. (Note: `Delhi` is technically a Union Territory/NCT, though routinely grouped alongside states in corporate registries.)

---

## Section G – Status Analysis

- **Distinct values:** **4** *(not just Active/Inactive!)*
- **Missing values:** `0`
- **Leading/trailing whitespace, capitalization, or spelling inconsistencies:** `0`
- **Unusual / unexpected values:** `0` — all 4 are standard Indian MCA/ROC company statuses.

| # | Status | Company Count | Share % | Sample Row Numbers |
| :---: | :--- | :---: | :---: | :--- |
| 1 | `Active` | 339 | 56.50% | 3, 5, 6, 7, 11 |
| 2 | `Amalgamated` | 91 | 15.17% | 8, 10, 18, 19, 20 |
| 3 | `Strike Off` | 85 | 14.17% | 2, 4, 9, 12, 14 |
| 4 | `Under Liquidation` | 85 | 14.17% | 16, 22, 26, 29, 46 |
| | **Total** | **600** | **100.00%** | |

> **Filter readiness:** Status filter options can be generated **directly from the dataset** with zero cleanup. Designing filters as dynamic multi-select or dropdown options driven from the actual 4 statuses avoids hardcoding an incorrect Active/Inactive assumption.

---

## Section H – Incorporation Date Analysis

| Metric | Value |
| :--- | :--- |
| Actual date format | **ISO 8601 `YYYY-MM-DD`** (600/600 rows; pattern `DDDD-DD-DD`) |
| Valid parseable dates | **600 / 600** (100.00%) |
| Missing dates | 0 |
| Invalid calendar dates | 0 |
| Non-ISO / inconsistent formats | 0 |
| Ambiguous dates | 0 |
| Leading/trailing spaces or unexpected chars | 0 |
| **Earliest valid date** | **`1985-01-05`** (Row 409 — `U78359TG1985PTC155759`, *Rangoliya Trading Private Limited*) |
| **Latest valid date** | **`2024-12-17`** (Row 78 — `U52577TN2024PLC110412`, *Kaveriya Electricals Limited*) |
| Future dates (after `2026-12-26`) | **0** |
| Pre-1950 dates | **0** |
| Pre-1990 dates (1985–1989) | 76 *(normal range for Indian companies)* |
| Unique dates | 584 (max 2 companies on the same date) |
| Year match with CIN (positions 9–12) | **600 / 600** match (0 mismatches) |

### Distribution by Decade

| Decade | Company Count | Share % |
| :--- | :---: | :---: |
| 1980s (1985–1989) | 76 | 12.67% |
| 1990s (1990–1999) | 147 | 24.50% |
| 2000s (2000–2009) | 133 | 22.17% |
| 2010s (2010–2019) | 161 | 26.83% |
| 2020s (2020–2024) | 83 | 13.83% |
| **Total** | **600** | **100.00%** |

> **Historical curiosity (not a CSV error):** **36 records** listed under `Telangana` (`TG`) have incorporation dates prior to Telangana's formal state formation on `2014-06-02` (e.g., Row 7 `1997-10-23`, Row 9 `2013-04-03`, Row 18 `1990-05-19`, Row 68 `1991-05-18`, Row 88 `1997-03-01`, Row 409 `1985-01-05`). Because this is a fictional dataset, these are clearly synthetic-generation artifacts and do **not** impact sorting or parsing.

> **Sorting readiness:** Because all 600 dates are strict `YYYY-MM-DD`, **both chronological and lexicographical sorting produce identical, exact results** without conversion.

---

## Section I – Paid-Up Capital Analysis

| Metric | Value (INR) | Formatted (approx.) |
| :--- | ---: | :--- |
| Format pattern | Pure integer digits (`\d+`) | 600 / 600 (100%) |
| Valid numeric values | **600** | 100.00% |
| Missing values | 0 | — |
| Zero values (`0`) | 0 | — |
| Negative values | 0 | — |
| Decimal values | 0 | — |
| Values with commas or currency symbols | 0 | — |
| Whitespace-padded values | 0 | — |
| Non-numeric / text values | 0 | — |
| **Minimum** | `200,000` | ₹2.00 Lakh (3 rows: 216, 256, 274) |
| **Maximum** | `49,900,000` | ₹4.99 Crore (3 rows: 231, 549, 554) |
| **Mean (average)** | `23,803,833.33` | ~₹2.38 Crore |
| **Median** | `23,300,000.00` | ₹2.33 Crore |
| **Total sum** | `14,282,300,000` | ₹1,428.23 Crore |
| **Unique values** | 346 | Every value is an exact multiple of ₹1,00,000 |

### Percentiles & Extremes

| Percentile | Value (INR) |
| :--- | ---: |
| 10th | `4,490,000.00` |
| 25th (Q1) | `11,950,000.00` |
| 50th (Median) | `23,300,000.00` |
| 75th (Q3) | `35,925,000.00` |
| 90th | `44,020,000.00` |
| 95th | `46,705,000.00` |
| 99th | `49,002,000.00` |

**Distribution Buckets:**

| Capital Range (INR) | Company Count | Share % |
| :--- | :---: | :---: |
| ₹1 Lakh – < ₹10 Lakh (`100,000 – 999,999`) | 15 | 2.50% |
| ₹10 Lakh – < ₹1 Crore (`1,000,000 – 9,999,999`) | 111 | 18.50% |
| ₹1 Crore – < ₹10 Crore (`10,000,000 – 99,999,999`) | 474 | 79.00% |
| **Total** | **600** | **100.00%** |

**Example Lowest Records:**
- Row 216: `U19826UP2022PTC129318` — `Aarohan Logistics Private Limited` — `200000`
- Row 256: `U38652MH2013PTC134798` — `Parvatiya Textiles India Private Limited` — `200000`
- Row 274: `U90804TG1989PTC137264` — `Everline Chemicals Private Limited` — `200000`

**Example Highest Records:**
- Row 231: `U59778KL1992PTC131373` — `Udayan Chemicals Private Limited` — `49900000`
- Row 549: `U35034KL2015PTC174939` — `Kaveriya Infra Private Limited` — `49900000`
- Row 554: `U81184RJ1997PLC175624` — `Lotusfield Steels Limited` — `49900000`

> **Sorting warning:** Values are stored as plain integer strings in CSV — in JavaScript they **must** be parsed with `Number()` before sorting (otherwise lexicographical sort would place `"200000"` after `"19000000"`!). Display formatting (`en-IN` lakh/crore notation) should only happen at render time.

---

## Section J – Additional Data Quality Issues & Observations

### Confirmed Data Errors
**None (`0`).** No structural corruption, missing required fields, duplicate keys, invalid dates, malformed numbers, encoding issues, or cross-field CIN inconsistencies (`state` ↔ CIN state code: 600/600 match; `incorporated` year ↔ CIN year: 600/600 match; `PTC`/`PLC` ↔ `Private Limited`/`Limited`: 600/600 match).

### Potential Inconsistencies & Search/UX Considerations

| Category | Type | Count | Example Rows & Values | Impact |
| :--- | :--- | :---: | :--- | :--- |
| **`Pvt Ltd` vs `Private Limited` in `old_name`** | Inconsistent abbreviation | 35 of 90 `old_name` rows | Row 5 (`Everline Foods Pvt Ltd`), Row 379 (`Manthan Agro Pvt Ltd`), Row 542 (`Girnar Foods Pvt Ltd`), Row 585 (`Manthan Healthcare Pvt Ltd`), Row 593 (`Bluepeak Chemicals Pvt Ltd`) | Users searching `"Everline Foods Private Limited"` won't match `"Everline Foods Pvt Ltd"` cleanly without synonym/abbreviation normalization. |
| **Parentheses around `(India)` in `name`** | Formatting inconsistency | 20 rows (vs 191 plain `India`) | Row 28 (`Girnar Infra (India) Limited`), Row 48 (`Indrayani Packaging (India) Private Limited`), Row 51 (`Orchidale Trading (India) Private Limited`), Row 417 (`Orchidale Electricals (India) Private Limited`), Row 498 (`Yashodeep Healthcare (India) Private Limited`), Row 582 (`Orchidale Steels (India) Private Limited`) | Punctuation slightly alters fuzzy-match scoring and exact-phrase matching if a user omits parentheses. |
| **Repeated exact `name` across distinct CINs** | Synthetic/domain reality | 132 groups (308 rows) | `Manthan Logistics Private Limited` (Rows 7, 32, 190, 351, 419); `Kaveriya Trading Private Limited` (Rows 12, 218, 406, 452, 482); `Parvatiya Trading Private Limited` (Rows 6, 60, 224, 257) | Search results must display `company_number`, `state`, and `incorporated` to disambiguate identically named companies. |
| **`old_name` matches another company's current `name`** | Potential search ambiguity | 30 rows exact / 53 normalized | Row 7 `old_name: Harbourly Electricals Private Limited` matches Row 332 current `name`; Row 22 `old_name: Udayan Healthcare Limited` matches Rows 34 & 272 | UI should explicitly indicate when a match came from `old_name` vs `name`. |
| **Repeated `old_name` values** | Observation | 4 groups (8 rows) | Rows 113 & 366 (`Lotusfield Healthcare Pvt Ltd`); Rows 206 & 573; Rows 310 & 420; Rows 385 & 576 | Minor disambiguation needed when searching those 4 former names. |
| **Pre-2014 `Telangana` incorporation dates** | Fictional-data artifact | 36 rows | Rows 7 (`1997-10-23`), 9 (`2013-04-03`), 18 (`1990-05-19`), 68 (`1991-05-18`), 409 (`1985-01-05`) | Harmless for search/filtering; worth knowing so it is not mistakenly flagged as a bug during QA. |
| **Synthetic CIN sequencing** | Fictional-data trait | 600 rows | All `U`-prefixed (unlisted); trailing 6 digits increment strictly by `+137` (`100000` → `182063`) | Confirms dataset is purely fictional. All 600 are unlisted (`U`). |
| **Field max lengths** | UI layout check | 600 rows | `name` max 45 chars (Row 417), `old_name` max 37 chars (Rows 7, 216), `status` max 17 chars (`Under Liquidation`) | Very safe for responsive tables, cards, and mobile layouts; minimal truncation risk. |

### Browser / React Loading Safety
- Size: **~60 KB** raw ASCII CSV (~15–20 KB gzipped), zero embedded newlines, zero quotes, zero escaped commas, zero BOM, zero non-ASCII chars.
- Completely safe to parse in the browser (e.g., PapaParse or lightweight custom build-time/runtime parser) and index client-side in memory with negligible latency.

---

## Section K – Search Readiness

| # | Planned Feature | Classification | Reason |
| :---: | :--- | :--- | :--- |
| 1 | **Current company name search** | **Ready with minor normalization** | All 600 names are populated, clean Title Case, and free of whitespace/control issues. However, **20 names contain `(India)` parentheses**, and users frequently type `Pvt Ltd` / `Pvt. Ltd.` for `Private Limited` (506 rows) or `Ltd` for `Limited` (94 rows). Normalizing punctuation and legal suffixes at search-index time improves recall. |
| 2 | **Old company name search** | **Ready with minor normalization** | 90/600 rows (15%) contain clean `old_name` strings; 510 are strictly blank. Two nuances: (a) **35 of 90 use `Pvt Ltd`** instead of `Private Limited` — suffix normalization bridges both queries; (b) **30 exact / 53 normalized** `old_name` values match other companies' current names, so UI should label `old_name` matches clearly. |
| 3 | **Exact company number search** | **Ready** | 600/600 `company_number` values are non-empty, strictly unique, uppercase 21-char alphanumeric CINs with zero whitespace or formatting anomalies. Only standard query-side `.trim().toUpperCase()` is needed. |
| 4 | **Fuzzy / typo-tolerant search** | **Ready with minor normalization** | Clean ASCII tokens make Fuse.js easy to run client-side. **Key Fuse.js tuning risks:** (1) generic suffixes (`Private Limited`, `India`, `Limited`) appear in nearly every record and can inflate/skew scores if not normalized or down-weighted; (2) only 25 brand prefixes and 12 sector nouns exist, so loose thresholds (e.g., `> 0.4`) will flood results with lookalike companies; (3) `old_name` is blank in 85% of rows and should not penalize empty-key scores; (4) `ignoreLocation: true` is important so sector words or `(India)` tokens match regardless of position; (5) exact CIN search should bypass fuzzy matching (or be strictly weighted/matched first) to avoid noisy near-CIN matches. |
| 5 | **State filter** | **Ready** | Exactly 10 clean, standard, non-missing state/UT names with zero variants or casing/whitespace differences. Options can be derived dynamically from the dataset. |
| 6 | **Status filter** | **Ready** | Exactly 4 clean, standard, non-missing MCA statuses (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`) with zero variants. Must be generated dynamically (do not assume only Active/Inactive). |
| 7 | **Incorporation date sorting** | **Ready** | 600/600 dates are valid, non-missing ISO 8601 `YYYY-MM-DD` strings (`1985-01-05` to `2024-12-17`). Both string and timestamp sorting work accurately with zero edge cases. |
| 8 | **Paid-up capital sorting** | **Ready with minor normalization** | 600/600 values are clean, positive, integer digit strings (`200000`–`49900000`). Convert to numeric (`Number()`) during data parsing so sorting is numeric rather than lexicographical, and apply INR formatting only in the UI. |

---

## Section L – Final Recommendation

1. **Does the CSV contain exactly 600 records and seven expected columns?**  
   **Yes.** It contains exactly **600 data records** (Rows 2–601) and the **exact 7 expected columns** (`company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`) in the expected order, with 0 malformed rows and 0 blank rows.

2. **Is the dataset suitable for our planned website?**  
   **Yes — strongly suitable.** It is clean, compact (~60 KB), structurally consistent, uniquely keyed by `company_number`, and represents realistic corporate-registry search scenarios (previous-name lookups, multiple statuses, suffix variations, identically named companies across states/CINs).

3. **What data normalization will be required during application development?**  
   *Keep the original CSV untouched* and perform lightweight normalization in memory (or via a separate derived/parsed representation):
   - Parse `paid_up_capital_inr` as a JavaScript `number` for accurate sorting, range filtering, and INR formatting (Lakh/Crore or `en-IN` grouping).
   - Trim & uppercase user search queries when matching `company_number` (exact/prefix lookup separated from fuzzy text search).
   - Build a normalized search-text copy (without overwriting display values) that strips parentheses like `(India)` → `India`, collapses spaces, lowercases, and standardizes common legal abbreviations (`pvt ltd` / `pvt. ltd.` ↔ `private limited`, `ltd.` ↔ `limited`).
   - Treat blank `old_name` (`""`) as `null`/`undefined` in JS objects so empty strings don't clutter UI rendering or Fuse.js scoring.
   - Derive `state` (10 values) and `status` (4 values) filter options dynamically from the loaded data.

4. **Are there any critical data-quality issues?**  
   **No.** There are **zero** critical data-quality errors. All notable findings (85% blank `old_name`, `Pvt Ltd` suffix variation in `old_name`, `(India)` parentheses in 20 names, 132 duplicate exact names across unique CINs, `old_name` collisions with other companies' current names, and 36 pre-2014 `Telangana` fictional dates) are either expected domain realities or minor normalization considerations.

5. **Can we safely proceed to Phase 1?**  
   **Yes.** From a data-quality standpoint, the dataset is fully verified and ready for Phase 1. *(Awaiting user approval before starting Phase 1.)*

6. **What decisions should be finalized before implementation?**
   - **Search behavior & ranking:** Confirm priority order — e.g., exact CIN match → exact/prefix `name` → exact/prefix `old_name` → normalized/fuzzy `name` & `old_name` — and whether to strip legal suffixes (`Private Limited` / `Limited` / `Pvt Ltd`) during Fuse.js indexing.
   - **Match attribution UI:** Confirm how to visually flag results matched via `old_name` (especially since 30–53 `old_name` entries collide with other companies' current names) and how to disambiguate identically named companies (showing CIN + state + incorporation date in every card/row).
   - **Paid-up capital display format:** Choose between exact `en-IN` rupees (`₹1,42,00,000`), abbreviated Indian units (`₹1.42 Cr` / `₹2.00 L`), or both (abbreviated + tooltip/detail exact value).
   - **Date display format:** Raw ISO `2023-07-22` vs localized `22 Jul 2023` (keeping ISO internally for sorting).
   - **Status filter UX:** Single-select vs multi-select across all 4 dynamically extracted statuses (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`), plus status badge styling.
   - **Data loading strategy:** Load `companies 600 csv.csv` at runtime (e.g., via PapaParse from `public/` without modifying the file) vs converting it to a static JSON build artifact during Phase 1.

---

*End of Phase 0 Report. The original file `companies 600 csv.csv` remains completely untouched.*
