# c3 Roadmap

## Product North Star
Single portfolio operating system across owners and account types, with clear allocation views and a DCA decision helper.

## Phase 0 - Foundation + Core Table (Frontend Only)
### Objective
Get useful daily visibility with import + live pricing + sort/filter views.

### Phase 0.2 Focus (Current)
- Active task board: `docs/tasks/PHASE-0.2.md`
- [x] Move to one aggregated holdings table.
- [x] Add owner/account multi-select filters.
- [x] Add stable owner summary with per-account `% of owner`.
- [x] Add owner-level cash sub-rows in summary with per-account cash breakdown and grand cash alongside all-owners total.
- [x] Shift valuation to API price for non-cash + CSV cash dollars.
- [x] Add `% 1D` per-ticker day change visibility in the main holdings table.
- [x] Move CSV import controls from home to a dedicated `/tagging` workflow route.
- [x] Normalize `BATS:` ticker prefixes across import, portfolio-view read, and seed flows so symbols match quote expectations.
- [x] Reposition home quote status strip (live/stale/error counts) below the holdings table.
- [x] Add automatic failed-quote retries with a manual retry action to reduce refresh churn on transient provider failures.
- [x] Persist home owner/account filters in URL query params so refresh/share preserves selector context.
- [x] Remove persisted `reported_value` dependency from holdings persistence.
- [x] Add one-command local FE+BE startup (`bun run start`) for faster daily workflow.
- [ ] Add sidebar taxonomy breakdown (deferred to Phase 0.3 after label seeding).

### Milestones
- [ ] Finalize frontend domain model for owners, accounts, holdings, sectors, ETF subtype.
- [ ] Add CSV import path for wide-format sheet export (`ticker`, `t#`, `i#`, `r#`).
- [ ] Normalize wide rows into account-level holdings for filtering/aggregation.
- [ ] Build local persistence layer (`localStorage`) for imported data and UI preferences.
- [ ] Integrate Finnhub adapter for quotes and percent-change windows.
- [ ] Add manual ticker metadata flow (`stock` vs `etf`, sector, ETF subtype tags).
- [ ] Build holdings table with sorting, column toggles, owner multi-select, and account multi-select filter.
- [ ] Render allocation columns: `% of portfolio`, `% of owner`, `% of sector`, ETF subtype split.
- [ ] Add empty/loading/error states and basic tests for calculators/selectors.
- [x] Select and implement a single Phase-0 visual baseline layout for the holdings workspace.

### Exit Criteria
- Daily workflow works without backend.
- User can import CSV data, filter by owner/account, and see allocation + price movement context in one table.

## Phase 1 - Backend Persistence Pivot (FastAPI + SQLite)
### Milestones
- [x] Stand up FastAPI backend and SQLite schema for owners/portfolios/categories/tickers/allocation nodes/holdings.
- [x] Replace `localStorage` import persistence with backend API + SQLite writes.
- [x] Add basic Finnhub provider integration with lightweight cache and stale fallback behavior.
- [x] Add frontend API adapters and TanStack Query hooks for import state + prices.
- [x] Add two-step CSV import flow with pre-insert preview and explicit confirm.
- [x] Standardize backend tooling to Python 3.12 + uv + pyproject + Ruff workflow.
- [x] Harden backend import/quote reliability with strict input validation and safer provider error handling.
- [x] Codify backend PR-review checklist in `AGENTS.md` for async/transaction/validation/security consistency.
- [ ] Preserve phase-safe behavior by keeping allocation math deterministic and testable.

### Exit Criteria
- Import workflow persists in SQLite and survives browser refresh without `localStorage`.
- Basic live prices are visible in the app using the approved provider path.

## Phase 2 - Saved Views + UX Depth
### Milestones
- [ ] Save named filter presets to backend persistence.
- [ ] Add richer table controls (multi-sort, sticky headers, column presets).
- [ ] Add visual cues (badges/heat colors) for allocation drift and recent momentum.
- [ ] Improve responsive/mobile layout.

### Exit Criteria
- Fast switching between investment views with minimal clicks.

## Phase 3 - DCA Rules Engine v1 + Visual System Integration
### Milestones
- [ ] Define rule inputs (allocation gap, momentum windows, optional manual conviction weights).
- [ ] Build deterministic scoring model for "buy candidates today".
- [ ] Add explainability UI ("why this ticker ranked here").
- [ ] Add guardrails to prevent over-concentration.
- [ ] Integrate selected visual baseline as primary app UI.

### Exit Criteria
- App gives transparent, reproducible rank/order suggestions for DCA.

## Phase 4 - Hardening + Data Layer Expansion
### Milestones
- [ ] Extract adapter interfaces and remove SQLite/FastAPI coupling from UI.
- [ ] Add import validation, data quality checks, and conflict handling.
- [ ] Add portfolio snapshots and basic performance trend view.
- [ ] Prepare migration contract draft (types, queries, mutation shapes) for GraphQL transition.

### Exit Criteria
- App is stable and cleanly ready to switch from SQLite/FastAPI to production-grade backend.

## Phase 5 - Backend Production Introduction (Python + Postgres + GraphQL)
### Milestones
- [ ] Stand up Python backend project and Postgres schema.
- [ ] Implement GraphQL API for owners/accounts/holdings/prices/snapshots.
- [ ] Add sync workers for Google Sheets + quote providers.
- [ ] Move frontend from local adapters to API adapters.
- [ ] Add auth strategy and environment-specific config.

### Exit Criteria
- Production-capable data layer with historical persistence and reliable sync.

## Phase 6 - Intelligence + Production Readiness
### Milestones
- [ ] Add backtesting/replay for DCA rules.
- [ ] Add alerting/watchlist workflows.
- [ ] Improve observability, error reporting, and deployment automation.
- [ ] Security/performance review and launch checklist.
