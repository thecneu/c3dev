# c3 Phase Log

Archive of completed phase boards.  
Only one active phase board should exist in `docs/tasks/` at any time.

## Phase 0

- Closed: 2026-02-22
- Objective: Validate CSV-driven portfolio ingestion, ownership modeling, and early UI direction before/through backend pivot.
- Delivered:
- CSV parse hardening (`ticker`, `t#`, `i#`, `r#` + cash dollar columns, ignored extras, owner-per-file flow).
- Early validation surfaces (six-table verification view, cash handling rules, zero-row filtering).
- Design exploration and baseline selection on `/design-v0`.
- Backend foundation work that led into persistent Phase 1 stack (FastAPI + SQLite + quote path bootstrapping).
- Carryover / Deferred: Sidebar taxonomy breakdown and metadata-heavy tagging UX were deferred to Phase 0.3.

## Phase 0.2

- Closed: 2026-02-24
- Objective: Ship a practical one-table holdings workspace with stable summary math and URL-persisted filtering/sorting context.
- Delivered:
- Aggregated holdings table + owner/account multi-select filtering.
- Stable owner summary including owner-level cash sub-rows and grand cash context.
- API-price valuation for non-cash + CSV cash valuation for `CASH`.
- `% 1D` visibility, quote retry flow, and quote-status placement refinements.
- URL-persisted selectors, backend seed snapshot restore, and one-command FE+BE startup.
- Exchange-prefix ticker normalization across import/read/seed paths.
- Carryover / Deferred: Taxonomy sidebar/detail work moved into active Phase 0.3 execution.

## Phase 0.3

- Closed: 2026-02-24
- Objective: Ship taxonomy-aware tagging + allocation visibility improvements on top of the one-table portfolio flow.
- Delivered:
- Ticker taxonomy metadata flow (`asset_type`, `strategy_bucket`, `theme`) with theme create/rename/delete management.
- Taxonomy rule enforcement for core ETFs (`broad`/`tech`) with system-theme protections.
- Sidebar taxonomy breakdown cards (type, strategy, core ETF detail, growth themes).
- `/tagging` productivity upgrades: row grouping by strategy/theme/ticker, `Save All`, `CASH` exclusion, and bottom-positioned CSV controls.
- Growth theme UX polish (remove type column, full-width input, formatted display labels like `Drone / Defense`).
- Exchange-prefix ticker normalization hardening for new imports and existing DB ticker symbols.
- Strategy/editing quality polish: default unclassified non-cash strategy to `growth`, keep unsaved row order stable while editing, and sort `core` rows by `ETF` then `stock`, then theme, then ticker.
- Carryover / Deferred: broader multi-window momentum context and DCA candidate scoring remain future-phase work.

## Phase 0.4

- Closed: 2026-02-24
- Objective: Ship v1 portfolio target configuration and visualization:
- Set per owner/account targets for `cash/core/growth` in Tagging.
- Show implied targets in Portfolio for multi-owner/multi-account selections.
- Keep defaults unset (no automatic baseline target generation yet).
- Delivered:
- Target data contract (`cash/core/growth` percentages summing to 100%) and persistence model per owner/account slice.
- Backend table + API endpoints to read/update portfolio targets with strict validation.
- Frontend API/query/mutation integration for target data with shared query keys.
- Tagging targets editor workflow and tabbed `Targets` + `Tagging + Import` layout.
- Portfolio implied-target summary showing actual vs target in both `$` and `%`, with missing-target coverage state.
- Tests for implied-target math and backend target persistence/validation.
- `src/components` reorganization into domain folders (`portfolio`, `tagging`, `import`, `design`), with feature helpers moved into `helpers/`.
- Carryover / Deferred: individual ticker targets moved to Phase 0.5 planning.

## Phase 0.5

- Closed: 2026-02-24
- Objective: Prepare and ship v1 individual ticker targets without breaking the existing owner/account slice target workflow.
- Delivered:
- Initialized Phase 0.5 board and roadmap handoff from 0.4.
- Finalized v1 product rules for individual ticker targets (single-owner editing, held-only scope, account-column grouping, row+group saves, and soft over-allocation warnings).
- Added backend data contract/persistence and API endpoints for ticker-level targets (`GET /api/ticker-targets/{owner}`, per-row upsert, and batch upsert).
- Added frontend typed adapters/query keys/hooks and grouped account editing UI across `Tax`/`IRA`/`Roth`.
- Added tests for ticker-target validation/persistence/conversion and helper safety.
- Carryover / Deferred: DCA recommendation scoring/explainability layer and broader decision workflow are deferred to Phase 0.6.

## Phase 1

- Closed: 2026-02-24
- Objective: Move persistence and quote plumbing to backend-owned FastAPI + SQLite contracts.
- Delivered:
- Backend service + schema for owners, portfolios, categories, tickers, allocation nodes, holdings.
- Owner import persistence + portfolio projection APIs.
- Finnhub adapter + frontend API/query integration.
- Two-step import preview/confirm workflow.
- Python tooling modernization (`uv`, `pyproject`, Ruff) and backend review policy hardening.
- Import/quote reliability hardening (validation, safer replacement guardrails, async quote fetching).
- Carryover / Deferred: Ongoing feature delivery continues in Phase 0.x UI/product increments using this backend foundation.
