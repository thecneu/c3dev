# c3 Roadmap

## Product North Star

Single portfolio operating system across owners and account types, with clear allocation views and a DCA decision helper.

## Near-Term Tracking Note

- Unfinished near-term items for Phase `0.x` and `1.x` are temporarily consolidated in `docs/tasks/TEMP-BACKLOG.md` (2026-02-24) while phase-version task boards are being rewritten.

## Phase 0 - Foundation + Core Table (Frontend Only)

### Objective

Get useful daily visibility with import + live pricing + sort/filter views.

## Phase 0 - Backend Persistence Pivot (FastAPI + SQLite)

### Milestones

- [x] Stand up FastAPI backend and SQLite schema for owners/portfolios/categories/tickers/allocation nodes/holdings.
- [x] Replace `localStorage` import persistence with backend API + SQLite writes.
- [x] Add basic Finnhub provider integration with lightweight cache and stale fallback behavior.
- [x] Add frontend API adapters and TanStack Query hooks for import state + prices.
- [x] Add two-step CSV import flow with pre-insert preview and explicit confirm.
- [x] Standardize backend tooling to Python 3.12 + uv + pyproject + Ruff workflow.
- [x] Harden backend import/quote reliability with strict input validation and safer provider error handling.
- [x] Codify backend PR-review checklist in `AGENTS.md` for async/transaction/validation/security consistency.

### Phase 0.2 Focus (Complete)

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

### Phase 0.3 Focus (Current)

- Active task board: `docs/tasks/PHASE-0.3.md`
- [x] Add holdings sort controls (`ticker`, `% 1D`, `total $`, `% of selected total`) with `CASH` pinned top for every sort.
- [x] Persist home holdings sort in URL query params so refresh/share preserves table ordering.
- [x] Default home owner filter to `me` when URL owner selection is missing or invalid.
- [x] Add taxonomy breakdown cards (cash/ETF/stock, core/growth, core ETF broad/tech split, growth themes).
- [x] Seed/manual-manage ticker metadata for `asset_type`, `strategy_bucket`, and `theme` with theme CRUD support.

### Milestones

- [ ] Finalize frontend domain model for owners, accounts, holdings, and taxonomy dimensions.
- [x] Integrate Finnhub adapter for quotes and percent-change windows.
- [x] Add manual ticker metadata flow (`stock` vs `etf`, strategy bucket, theme tags).
- [ ] Build holdings table with sorting, column toggles, owner multi-select, and account multi-select filter.
- [x] Select and implement a single Phase-0 visual baseline layout for the holdings workspace.

### Exit Criteria

- Import workflow persists in SQLite and survives browser refresh without `localStorage`.
- Basic live prices are visible in the app using the approved provider path.
- Daily workflow works without backend.
- User can import CSV data, filter by owner/account, and see allocation + price movement context in one table.

## Phase 2

- [ ] Extend price-change windows beyond `% 1D` to include `1w`, `2w`, `1m`, `ytd`.

## Phase 3 - DCA Rules Engine v1 + Visual System Integration

### Milestones

- [ ] Add backup quote provider path (Alpaca) behind the `/api/prices` contract.
- [ ] Define rule inputs (allocation gap, momentum windows, optional manual conviction weights).
- [ ] Build deterministic scoring model for "buy candidates today".
- [ ] Add explainability UI ("why this ticker ranked here").
- [ ] Add guardrails to prevent over-concentration.
- [ ] Integrate selected visual baseline as primary app UI.
