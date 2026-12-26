# Final Project Audit Report – FileSure Company Search Website

> **Audit Date:** 2026-12-26  
> **Scope:** Complete local Quality Assurance audit of the existing React + TypeScript + Vite application prior to manual GitHub & Vercel deployment. No external publishing was performed, and the original CSV remains completely untouched.

---

## A. Project Overview

**CompanySearch** is a client-side corporate records lookup web application built with **React 19**, **TypeScript**, **Vite 8**, **Tailwind CSS v4**, **PapaParse**, **Fuse.js**, and **Lucide React** (with **Vitest** for unit testing). It loads a 600-company Indian corporate dataset from `/data/companies.csv` once on initialization, validates and normalizes records in memory, and provides hybrid deterministic + fuzzy search, dynamic State and Company Status filtering, 7-mode sorting, 20-per-page pagination, and error/empty-state handling.

---

## B. Dataset Verification

Verified directly against `companies 600 csv.csv`, `public/data/companies.csv`, and `dist/data/companies.csv`:

| Check | Expected | Actual | Result |
| :--- | :---: | :---: | :--- |
| Original CSV (`companies 600 csv.csv`) exists | Yes | Yes (61,117 bytes) | Verified |
| Copied CSV (`public/data/companies.csv`) exists | Yes | Yes (61,117 bytes) | Verified |
| Built CSV (`dist/data/companies.csv`) exists | Yes | Yes (61,117 bytes) | Verified |
| Identical SHA-256 across all 3 CSV files | Match | `FAD7D590EC092E0FD3C67A2CD499B39F7E7A84906CFC5357FDE6277B1A572E09` | **Verified** |
| Expected 7 columns present & in order | 7 | 7 (`company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`) | Verified |
| Record count (excluding header) | 600 | 600 (600 valid complete records) | Verified |
| Missing `old_name` handling | Nullified | 510 normalized to `null` (90 populated) | Verified |
| Missing states / statuses / dates / capital | Handled | 0 missing in CSV; null/invalid handling verified in unit tests | Verified |
| Company numbers stored as strings | Yes | Yes (`dynamicTyping: false`, leading zeros preserved) | Verified |
| Single fetch on initialization | Yes | `useCompanies` fetches `/data/companies.csv` once on mount; search/filter/sort/page operate strictly in memory | Verified |

---

## C. Search Testing

Verified via `src/tests/search.test.ts` (18 unit tests) and direct execution against the 600-company dataset:

- **Current company name:** Exact (`Chandika Textiles Private Limited` → 32 results, exact matches ranked first), partial/prefix (`Reliance Ind`), case-insensitive, and typo-tolerant (`Kaverya Tradng` → `Kaveriya Trading Private Limited`; `Relians Industries` → `Reliance Industries Limited`; `Tata Moters` → `Tata Motors Limited`).
- **Previous company name (`old_name`):** Exact and suffix-normalized (`Everline Foods Pvt Ltd` / `Everline Foods Private Limited` → `Quillon Agro India Private Limited`), partial (`Tata Engineering`), and safe `null` omission (searching `"null"`, `"undefined"`, or `"NaN"` returns `0` matches).
- **Company number (`company_number`):** Deterministic string matching (not passed to Fuse.js); exact (`u63241up2023ptc100000` → `U63241UP2023PTC100000`), partial (`PTC100000` → 1 result), and leading-zero preservation (`"  00987654  "` → `"00987654"`).
- **Validation & edge cases:** Empty/whitespace queries return `idle`; 1-character queries return `too_short` (`"Please enter at least 2 characters to search."`); `>100`-character queries return `too_long` without silent truncation; regex/HTML strings (`<script>alert(1)</script>`, `***`) are handled safely; duplicate records for the same company are prevented while distinct duplicate-CIN source rows are preserved and flagged.

---

## D. Filter Testing

Verified via `src/tests/filters.test.ts` (20 unit tests) and against the 600-company dataset:

- **Dynamic options:** Extracted from the loaded dataset (`10` states/UTs, `4` statuses: `Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`) — zero hardcoded values.
- **Deduplication & sorting:** Case/whitespace variants deduplicated while preserving display labels; sorted alphabetically; `"Not Available"` (`__missing__`) appended only when missing records exist.
- **Strict equality & combinations:** `Delhi` does not match `New Delhi`; independent State (`Delhi`: 70), independent Status (`Under Liquidation`: 85), and combined State + Status (`Maharashtra` + `Active`: 32) all work accurately.
- **Reset & clear behavior:** Resetting filters restores `All States` / `All Statuses` without clearing `searchQuery`; clearing `searchQuery` preserves active filters.

---

## E. Sorting Testing

Verified via `src/tests/sorting.test.ts` (11 unit tests) and against the 600-company dataset:

- All 7 options verified: `Relevance` (preserves Phase 3 Fuse.js + deterministic ranking), `Company Name: A to Z`, `Company Name: Z to A`, `Newest Incorporated`, `Oldest Incorporated`, `Highest Paid-Up Capital`, `Lowest Paid-Up Capital`.
- Missing/invalid dates and paid-up capital values (`null`, `NaN`, invalid calendar dates) consistently sort **after** valid records in both ascending and descending modes.
- Secondary deterministic tie-breaking (`name` → `companyNumber` → `rowNumber`) verified; original `companies` array is never mutated.

---

## F. Pagination Testing

Verified via `src/tests/pagination.test.ts` (9 unit tests) and against the 600-company dataset:

- Page size is **20 records per page** (`DEFAULT_PAGE_SIZE = 20`).
- Verified first page (`1–20`), second page (`21–40`), last page remainder, `Previous`/`Next` disabled boundaries, total page counts (`600` → 30 pages; `32` → 2 pages), zero-result suppression, single-page behavior, and out-of-range page clamping.
- Sorting always runs **before** pagination (`companies → search → filter → sort → paginate`).
- Changing search query, state filter, status filter, or sort option resets `currentPage` to `1`.

---

## G. Company Details

- **Status:** **Not implemented.** Clicking a company result card does not open a company details drawer or separate profile page.
- Per project scope rules, no new details drawer was invented during this audit; this is documented under **Section M – Remaining Issues / Limitations**.

---

## H. UI and Responsive Testing

- **Code & CSS audit:** All components (`Header`, `HeroSearch`, `DatasetStats`, `FilterBar`, `StateFilter`, `StatusFilter`, `SortDropdown`, `ResultsSection`, `Pagination`, `Footer`, `ErrorBoundary`, `StateMessage`) use consistent Tailwind CSS v4 tokens (`#173E64`, `#3B82F6`, `#F4F7FB`, `#FFFFFF`, `#172B3A`, `#64748B`, `#E2E8F0`), `overflow-x: clip`, `break-words` on company names, consistent `h-10` control heights, and responsive `sm:` / `lg:` breakpoints.
- **Limitation:** Live headless browser viewport testing (`1440×900`, `1366×768`, `768×1024`, `390×844`, `360×800`) could not be executed automatically in this environment because Chrome remote debugging (`DevToolsActivePort`) is not enabled.

---

## I. Console and Network Checks

- **Production preview HTTP check (`npm run preview -- --port 4173 --strictPort`):**
  - `/` → **HTTP 200**
  - `/data/companies.csv` → **HTTP 200** (`61,117` bytes)
  - `/assets/index-DrBC_U1E.js` → **HTTP 200**
  - `/assets/index-CcGNBiAj.css` → **HTTP 200**
- **Browser DevTools console/network limitation:** Interactive browser DevTools console inspection was not possible due to the unavailable Chrome remote debugging connection; no runtime/import/build errors were observed in TypeScript, Vitest, or Vite preview.

---

## J. Automated Testing

- **Test command:** `npm test` (`vitest run`)
- **Tests passed:** **58**
- **Tests failed:** **0**
- **Tests skipped:** **0**
- **Breakdown:**
  - `src/tests/search.test.ts`: **18 passed**
  - `src/tests/filters.test.ts`: **20 passed**
  - `src/tests/sorting.test.ts`: **11 passed**
  - `src/tests/pagination.test.ts`: **9 passed**

---

## K. Production Build

- **TypeScript check (`npx tsc -b`):** Passed with **0 errors**.
- **Production build (`npm run build`):** Passed in `823 ms` with **0 errors**.
- **Output (`dist/`):**
  - `dist/index.html` (`752` bytes)
  - `dist/assets/index-CcGNBiAj.css` (`28,134` bytes, gzip `6.15 kB`)
  - `dist/assets/index-DrBC_U1E.js` (`316,999` bytes, gzip `99.34 kB`)
  - `dist/data/companies.csv` (`61,117` bytes)

---

## L. Issues Fixed

- **None required during this final audit.** All code paths, error boundaries, edge-case guards, TypeScript types, unit tests, and production build outputs passed verification without regressions.

---

## M. Remaining Issues / Limitations

1. **Company Details View not implemented:** No drawer or profile route exists when clicking a company card (left out of Phases 1–6 scope).
2. **Browser DevTools visual & console check pending manual verification:** Automated Chrome remote debugging was unavailable (`DevToolsActivePort` missing), so visual inspection across `1440×900`, `1366×768`, `768×1024`, `390×844`, and `360×800` and live browser console verification should be confirmed manually before/after deployment.
3. **Git commit & Vercel deployment pending user action:** Local Git is initialized on `main` with `.gitignore` configured, awaiting your `git config user.name`, commit, GitHub push, and Vercel import.

---

## N. Final Assessment

**Ready for manual deployment with documented limitations**

All implemented functionality (CSV integration, hybrid search, dynamic state/status filters, 7-mode sorting, 20-per-page pagination, error/empty states, and production build) is verified locally with `0` TypeScript errors, `58/58` passing unit tests, `HTTP 200` preview asset/CSV delivery, and an untouched original CSV (`SHA-256: FAD7D590EC092E0FD3C67A2CD499B39F7E7A84906CFC5357FDE6277B1A572E09`). The only remaining items are the unimplemented Company Details Drawer (scope-deferred), manual Chrome DevTools responsive/console confirmation, and your manual GitHub push + Vercel deployment.
