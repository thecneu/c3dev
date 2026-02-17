# c3 Plan (Phase 0 Foundation)

## Goal
Build a usable foundation first. Phase 0 is complete when we can import holdings, tag/filter portfolios, fetch live prices, and show source-based performance for selected holdings.

Execution checklist: `docs/PHASE0_TODO.md`.

## Scope (Phase 0 Only)
- CSV/manual holdings import
- Taggable portfolio model (tags can be added/removed)
- Two global filters:
  - Owner (`Me`, `Wife`)
  - Type (`Taxable`, `Roth`, `Traditional`)
- Price API integration
- Performance display based on provider data
- Simple composable UI focused on list/table clarity
- Sortable holdings table
- Visual direction inspired by StockSavvy (iterative and changeable)

Everything not required for this foundation is deferred to `docs/PLAN_LATER.md`.

## Locked Decisions
- Currency is always USD (no multi-currency support in phase 0).
- `account_id` is required in the holdings schema.
- No tooling fallback policy; we use the selected toolchain directly.
- JS package manager/workspace runtime: Bun.
- Phase 0 repo shape: single web app in `c3` (not monorepo yet).

## Git Workflow (Phase 0)
- Local git repository is required and initialized in `c3`.
- Commit every meaningful step to create rollback checkpoints.
- Never commit directly to `main`; work from feature branches.
- Merge to `main` locally only after checklist completion for the scoped task.
- Commit message style:
  - `chore:` docs/config/bootstrap
  - `feat:` behavior changes
  - `test:` test additions/updates
- Keep commits small and scoped to one task whenever possible.

## Stack and Tooling (Phase 0)
- Single web app in `c3` with Bun
- Frontend: React + Vite 8 + TypeScript (`tsgo`) + Tailwind + `shadcn/ui`
- Routing/data: TanStack Router + TanStack Query
- Lint/format: `oxc.rs` tools (`oxlint`, type-aware `oxlint`, Oxc formatter)

## Price Data Provider (Phase 0)
Primary provider: Twelve Data.

Why this fits phase 0:
- Basic plan explicitly includes real-time US market data.
- REST and WebSocket are both available from one provider.
- API candle data has documented typical post-close delay of 0.3 to 2 minutes, with WebSocket for lower-latency use cases.

Phase 0 API usage target:
- Quote/latest price for current holdings
- Time series candles for day/week/2w/month/YTD calculations

## Price Refresh Policy (Phase 0)
- Use REST polling only (no WebSocket in phase 0).
- Default poll interval: every 10 minutes.
- Optional tighter interval: every 5 minutes if needed.
- Always support manual "Refresh now".

## Data Model (Phase 0)
Required fields:
- `as_of_date`
- `portfolio_id`
- `account_id`
- `portfolio_name`
- `owner_tag` (`me | wife`)
- `account_type` (`taxable | roth | traditional`)
- `ticker`
- `asset_type` (`stock | etf | cash`)
- `position_amount` (shares/units for securities, dollar amount for cash)
- `user_tags` (string array; add/remove capable)

Deferred to phase 1:
- `cost_basis_total`

## Performance Model (Phase 0)
Use provider price history only (not transaction-level return attribution):
- Day: latest vs previous close
- Week, 2 weeks, Month, YTD: latest vs period-start close

Display both:
- Price return (%)
- Position impact estimate (`price_return * current_position_value`)

## UI Behavior (Phase 0)
- Top bar filter controls: owner multi-select + type multi-select + tag chips
- Main view: holdings table for the active filter context
- Holdings table must support column sorting (asc/desc, stable sort)
- Sorting and filtering state must sync to URL query params and localStorage
- State precedence on load: URL query params first, then localStorage defaults
- Required columns:
  - Ticker
  - Portfolio / Account ID
  - Position amount
  - Latest price
  - Day %
  - Week %
  - 2W %
  - Month %
  - YTD %
- Empty states must be explicit when filters return no matches.

## Frontend Composability Standards
- Keep UI layers separated:
  - `app` (routing/layout shell)
  - `features` (portfolio, filters, performance)
  - `shared/ui` (`shadcn/ui` primitives and wrappers)
  - `shared/lib` (helpers, adapters)
  - `domain` (pure calculation logic and types)
- Use CSS variable tokens so visual redesigns do not require logic rewrites.

## Test Strategy (Phase 0)
- Frameworks:
  - Unit/integration: Vitest + React Testing Library
  - E2E: Playwright deferred to phase 1 (`docs/PLAN_LATER.md`)
- Phase 0 required coverage:
  - CSV normalization and schema validation
  - owner/type/tag filter semantics
  - URL vs localStorage state precedence
  - sorting behavior
  - performance window math (1D/1W/2W/1M/YTD)

## Quality Gates (Phase 0)
- `oxlint`
- type-aware `oxlint`
- Oxc formatter check
- typecheck
- Vitest + RTL test pass
- unit tests for:
  - CSV normalization
  - filter semantics
  - performance math windows

## Agent Roles (Phase 0 Definitions)
Role definitions are created now for consistency, even if not activated immediately.

Reference docs:
- `docs/agents/README.md`
- `docs/agents/testing-agent.md`
- `docs/agents/planner-agent.md`
- `docs/agents/frontend-agent.md`
- `docs/agents/backend-agent.md`
- `docs/agents/reviewer-agent.md`
- `docs/agents/devils-advocate-agent.md`
- `docs/agents/docs-agent.md`

Default activation state in phase 0:
- Active: Human + Implementer
- Optional early activation: Testing Agent (advisory mode)
- Optional after first page render: Docs Agent (tutorial/decision log mode)
- Deferred: Planner/Frontend/Backend/Reviewer/Devil's Advocate specialists

## Learning Guide (Phase 0)
- Tutorial and rationale log lives in `docs/GUIDE.md`.
- Start the guide immediately after the first page is rendered.
- Every completed TODO section adds:
  - what was built
  - why this approach was chosen
  - what more advanced teams might do differently
  - tradeoffs and next decision triggers

## Phase 0 Exit Criteria
1. Import all 6 portfolios with valid `account_id`.
2. Add/remove tags and filter holdings by owner/type/tags.
3. Prices load from provider for all imported tickers.
4. Day/week/2w/month/YTD values render for supported tickers.
5. Table sorting works correctly across key columns.
6. URL query params reflect active sorting/filtering state.
7. App restores sorting/filtering from URL first, then localStorage.
8. Metrics update correctly when filter context changes.
9. Lint/type/tests pass.
