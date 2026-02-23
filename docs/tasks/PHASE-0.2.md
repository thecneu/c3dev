# Phase 0.2 Task Board

## Status Legend
- [ ] Planned
- [~] In Progress
- [x] Done

## Objective
Ship the one-table holdings workspace with stable owner summary and API-driven valuation math, while deferring taxonomy/sidebar breakdowns to Phase 0.3.

## Tasks
- [x] Add one aggregated holdings table (ticker-level across selected owners/accounts).
- [x] Pin `CASH` row to top and keep default sort by allocation/value.
- [x] Add stable owner summary above table:
- owner total `$`
- `tax` / `trad` / `roth` dollar totals
- `% of owner` for each account type
- all-owners grand total `$`
- [x] Keep summary independent from table filters.
- [x] Replace single-select controls with multi-select dropdowns for:
- owners
- account types
- [x] Show selected filter values inside dropdown trigger as inline labels.
- [x] Use API prices for non-cash valuation (`price * quantity`) with no persisted reported-value fallback.
- [x] Keep cash valuation from imported CSV dollar columns (`t$`, `i$`, `r$`).
- [x] Add an extra cash row under each owner in Owner Summary with tax/trad/roth cash cells, and include grand cash in the all-owners total label.
- [x] Exclude missing-price rows from percentage denominator and flag them in table.
- [x] Set quote refresh cadence to 10 minutes.
- [x] Add `% 1D` per-ticker day change column in holdings table (display-only in 0.2).
- [x] Move CSV import workflow from home route to a dedicated `/tagging` page.
- [x] Normalize `BATS:`-prefixed ticker symbols during CSV import, portfolio-view read, and seed snapshot write/load.
- [x] Move home price status strip (`live/stale/errors`) below the holdings table.
- [x] Add failed-quote fast retry flow (10s/15s/45s/60s) with manual `Retry failed now` action so transient quote errors recover without full-page reload.
- [x] Persist home owner/account selector state in URL query params (`owners`, `accounts`) so reload/share keeps the same filtered view.
- [x] Keep import preview totals sourced from CSV-reported dollar values (preview-only).
- [x] Remove persisted `reported_value` from backend holdings schema/API response model.
- [x] Persist local backend seed snapshot from successful imports and auto-restore when holdings are empty.
- [x] Use shared query-key factory + typed adapter hooks for TanStack Query usage.
- [x] Add `bun run start` script to run frontend + backend dev servers together.
- [ ] Add sidebar taxonomy breakdown (cash/ETF/stock, core/growth, sector under growth) in Phase 0.3.

## Out of Scope (0.2)
- Sidebar allocation taxonomy rendering and layout finalization.
- Metadata seeding for ETF/stock/core/growth/sector labels.
