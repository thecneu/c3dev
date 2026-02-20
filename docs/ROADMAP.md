# c3 Roadmap

## Product North Star
Single portfolio operating system across owners and account types, with clear allocation views and a DCA decision helper.

## Phase 0 - Foundation + Core Table (Frontend Only)
### Objective
Get useful daily visibility with import + live pricing + sort/filter views.

### Milestones
- [ ] Finalize frontend domain model for owners, accounts, holdings, sectors, ETF subtype.
- [ ] Add CSV import path for wide-format sheet export (`ticker`, `t#`, `i#`, `r#`).
- [ ] Normalize wide rows into account-level holdings for filtering/aggregation.
- [ ] Build local persistence layer (`localStorage`) for imported data and UI preferences.
- [ ] Integrate Twelve Data client adapter for quotes and percent-change windows.
- [ ] Add manual ticker metadata flow (`stock` vs `etf`, sector, ETF subtype tags).
- [ ] Build holdings table with sorting, column toggles, owner multi-select, and account multi-select filter.
- [ ] Render allocation columns: `% of portfolio`, `% of owner`, `% of sector`, ETF subtype split.
- [ ] Add empty/loading/error states and basic tests for calculators/selectors.

### Exit Criteria
- Daily workflow works without backend.
- User can import CSV data, filter by owner/account, and see allocation + price movement context in one table.

## Phase 1 - Saved Views + UX Depth (Frontend Only)
### Milestones
- [ ] Save named filter presets to `localStorage`.
- [ ] Add richer table controls (multi-sort, sticky headers, column presets).
- [ ] Add visual cues (badges/heat colors) for allocation drift and recent momentum.
- [ ] Improve responsive/mobile layout.

### Exit Criteria
- Fast switching between investment views with minimal clicks.

## Phase 2 - DCA Rules Engine v1 (Frontend Only)
### Milestones
- [ ] Define rule inputs (allocation gap, momentum windows, optional manual conviction weights).
- [ ] Build deterministic scoring model for "buy candidates today".
- [ ] Add explainability UI ("why this ticker ranked here").
- [ ] Add guardrails to prevent over-concentration.

### Exit Criteria
- App gives transparent, reproducible rank/order suggestions for DCA.

## Phase 3 - Hardening + Pre-Backend Prep
### Milestones
- [ ] Extract adapter interfaces and remove backend assumptions from UI.
- [ ] Add import validation, data quality checks, and conflict handling.
- [ ] Add portfolio snapshots and basic performance trend view.
- [ ] Prepare backend contract draft (types, queries, mutation shapes) without implementing server.

### Exit Criteria
- Frontend is stable and cleanly ready to switch data providers.

## Phase 4 - Backend Introduction (Python + Postgres + GraphQL)
### Milestones
- [ ] Stand up Python backend project and Postgres schema.
- [ ] Implement GraphQL API for owners/accounts/holdings/prices/snapshots.
- [ ] Add sync workers for Google Sheets + Twelve Data.
- [ ] Move frontend from local adapters to API adapters.
- [ ] Add auth strategy and environment-specific config.

### Exit Criteria
- Production-capable data layer with historical persistence and reliable sync.

## Phase 5 - Intelligence + Production Readiness
### Milestones
- [ ] Add backtesting/replay for DCA rules.
- [ ] Add alerting/watchlist workflows.
- [ ] Improve observability, error reporting, and deployment automation.
- [ ] Security/performance review and launch checklist.
