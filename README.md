# FileSure Company Search (CompanySearch)

A lightweight, client-side corporate records lookup web application built with React, TypeScript, Vite, and Tailwind CSS. It loads a 600-company dataset from CSV, validates and normalizes all records in memory, and provides typo-tolerant search, dynamic filtering, multi-mode sorting, and pagination.

---

## Main Features

- **Current Company Name Search:** Exact, prefix/partial, and typo-tolerant fuzzy matching powered by Fuse.js, with search-time normalization for `(India)` punctuation and legal suffixes (`Pvt Ltd` ↔ `Private Limited`, `Ltd` ↔ `Limited`).
- **Previous Company Name (`old_name`) Search:** Finds companies by their former registered names and clearly badges matches originating from `old_name`.
- **Company Number (CIN) Search:** Deterministic, case-insensitive, string-based exact and partial matching (preserving leading zeros and bypassing fuzzy noise).
- **Dynamic State & Status Filters:** Dropdown filters generated directly from the loaded dataset (`10` states/UTs and `4` statuses: `Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`), supporting independent and combined filtering plus per-filter and global reset.
- **Sorting:** 7 sorting modes — `Relevance` (default during active search), `Company Name: A to Z` (default while browsing), `Company Name: Z to A`, `Newest Incorporated`, `Oldest Incorporated`, `Highest Paid-Up Capital`, and `Lowest Paid-Up Capital` — with missing/invalid values placed after valid records.
- **Pagination:** 20 companies per page with `Previous`/`Next` navigation, direct page buttons, dynamic visible range (`Showing X–Y of Z companies`), and automatic reset to page 1 on search, filter, or sort changes.
- **Error Handling & Responsive UI:** React Error Boundary, dataset loading/retry states, query validation (`2–100` characters), context-aware empty states, keyboard accessibility, and responsive desktop/tablet/mobile layouts.

---

## Technology Stack

- **React 19** & **TypeScript**
- **Vite 8**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **PapaParse** (CSV parsing)
- **Fuse.js** (typo-tolerant fuzzy name matching)
- **Lucide React** (icons)
- **Vitest** (unit testing)

---

## Project Structure

```text
├── companies 600 csv.csv                  # Original untouched dataset
├── inspect_dataset.py                     # Phase 0 read-only inspection script
├── PHASE_0_DATASET_INSPECTION_REPORT.md   # Phase 0 data-quality report
├── PHASE_6_PROGRESS_AUDIT.md              # Phase 6 progress audit
├── public/
│   └── data/
│       └── companies.csv                  # Served dataset copy (/data/companies.csv)
└── src/
    ├── components/
    │   ├── common/                        # DatasetStats, SortDropdown, Pagination, StateMessage, ErrorBoundary
    │   ├── companies/                     # ResultsSection
    │   ├── filters/                       # FilterBar, StateFilter, StatusFilter
    │   ├── layout/                        # Header, Footer
    │   └── search/                        # HeroSearch
    ├── hooks/                             # useCompanies, useCompanySearch
    ├── services/                          # csvService, searchService
    ├── tests/                             # search.test.ts, filters.test.ts, sorting.test.ts, pagination.test.ts
    ├── types/                             # company.ts
    ├── utils/                             # validators, normalizeData, filterCompanies, sortCompanies, paginateCompanies, formatters
    ├── App.tsx
    ├── main.tsx
    └── index.css
```

---

## Installation

```bash
npm install
```

## Local Development

```bash
npm run dev
```

Opens locally at `http://localhost:5173`.

## Production Build

```bash
npm run build
```

Type-checks with `tsc -b` and outputs the production bundle to `dist/` (including `dist/data/companies.csv`). Preview locally with:

```bash
npm run preview
```

## Testing

```bash
npm test
```

Runs the Vitest suite (`58` unit tests across search, filtering, sorting, and pagination).

---

## Dataset Information

The application fetches `/data/companies.csv` (`public/data/companies.csv`) once at startup. Each record contains 7 fields:

| Column | Description |
| :--- | :--- |
| `company_number` | Unique 21-character alphanumeric Corporate Identification Number (CIN), stored as a string. |
| `name` | Current registered company name. |
| `old_name` | Previous registered company name (optional; `null` when blank). |
| `state` | Registered Indian state or union territory. |
| `incorporated` | Incorporation date in ISO `YYYY-MM-DD` format. |
| `status` | Company status (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`). |
| `paid_up_capital_inr` | Paid-up capital in Indian Rupees (INR), parsed numerically for sorting and formatted with `en-IN` grouping. |

---

## Deployment (Vercel)

1. Push the repository to GitHub (recommended repository name: `filesure-company-search`, **private** until dataset public-hosting permission is confirmed).
2. Import the repository at [https://vercel.com/](https://vercel.com/).
3. Verify the Vite build settings:
   - **Framework Preset:** `Vite`
   - **Install Command:** `npm install`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Deploy. Once deployed, confirm `/data/companies.csv` loads over HTTPS with HTTP 200.

*Deployment status: Ready for Vercel deployment (not yet deployed; awaiting GitHub remote & Vercel account connection).*
