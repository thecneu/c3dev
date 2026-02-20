# Phase 0 Task Board

## Status Legend
- [ ] Planned
- [~] In Progress
- [x] Done

## Tasks
- [ ] Define domain types: `Owner`, `Account`, `Holding`, `TickerMeta`, `AllocationMetrics`.
- [~] Implement CSV import flow for `ticker`, `t#`, `i#`, `r#`.
- [ ] Build normalization from wide CSV rows to account-level holdings (`tax`, `trad`, `roth`).
- [x] Ignore non-contract CSV columns during parse (price/formula columns are out of scope).
- [x] Support cash amounts from `t$`, `i$`, `r$` when present.
- [x] Assign owner per uploaded CSV file (two-file import workflow, one per owner).
- [~] Persist imported data and UI filters in `localStorage`.
- [ ] Build price adapter for Twelve Data with retry + rate-limit handling.
- [ ] Add quote refresh cadence (10-minute target) with stale-cache fallback on fetch failure.
- [ ] Add manual ticker metadata tagging (`asset_type`, `sector`, `etf_subtype`) with `unclassified` fallback.
- [~] Create computed metrics module for allocation percentages.
- [ ] Build holdings table with:
- sortable columns
- owner multi-select filter
- account multi-select filter
- [ ] Ensure sorting options include allocation, percent change, and ticker name.
- [ ] Show price and percent-change windows (`1d`, `1w`, `2w`, `1m`, `ytd`).
- [~] Add base tests for metric calculations and selectors.
- [ ] Add UX states: loading, empty, error.

## Bootstrap Slice (Done)
- [x] Add Phase 0 starter UI with owner dropdown (`me`/`wife`) + CSV file upload.
- [x] Parse CSV and render verification tables with `ticker`, `t#`, `i#`, `r#`, `t$`, `i$`, `r$`.

## Bare-Bones Validation Slice (Done)
- [x] Replace styled preview with mostly bare HTML output for fast CSV verification.
- [x] Render one top cash summary table covering all six owner/type portfolios.
- [x] Render six owner/type tables with columns: `ticker`, `amount`, `total $`, `% of total portfolio`.
- [x] Pin `CASH` row at top of each table and leave amount blank for cash.
- [x] Exclude rows from a table when the matching `$` column is missing.
- [x] Exclude non-cash tickers with zero quantity from tables.
- [x] Add light readability styling to forms/tables while keeping validation UI simple.

## Notes
- Backend and database are intentionally out of scope for this phase.
- Cost basis, dividends, options, and crypto are out of scope for this phase.
