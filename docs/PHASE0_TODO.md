# Phase 0 TODO

This checklist is the execution plan for `docs/PLAN.md` Phase 0.

## Commit Strategy
- Commit every meaningful step.
- Keep one concern per commit.
- Use commit prefixes:
  - `chore:` setup/docs/config
  - `feat:` product behavior
  - `test:` tests
  - `refactor:` non-behavioral cleanup

## 0. Prerequisites
- [x] Configure local git identity for `c3` repo (`user.name`, `user.email`).
- [x] Create initial baseline commit for current docs.

Commit checkpoint:
- `chore: initialize c3 docs foundation`

## 1. Freeze Foundation Docs
- [x] Final pass on `PREMISE.md` and `PLAN.md`.
- [x] Confirm Twelve Data as provider and polling policy.
- [x] Confirm URL + localStorage state rules.
- [x] Confirm phase-0 schema includes `account_id` and `position_amount`.

Commit checkpoint:
- `chore: finalize phase 0 premise and plan`

## 2. Bootstrap Frontend App
- [ ] Initialize Bun project and lockfile in `c3` (single web app layout).
- [ ] Scaffold React + Vite 8 + TypeScript project in `c3` root.
- [ ] Add Tailwind + `shadcn/ui` baseline.
- [ ] Add TanStack Router + TanStack Query.
- [ ] Add `oxc.rs` lint/format setup.
- [ ] Add Vitest + RTL setup.
- [ ] Render first page shell.

Commit checkpoint:
- `chore: bootstrap web app with core tooling`

## 2.1 Start Guide and Docs Agent
- [ ] Start `docs/GUIDE.md` entry log after first page render.
- [ ] Activate Docs Agent in advisory mode for tutorial updates.
- [ ] Add first guide entry with "what/why/advanced alternative/tradeoffs".

Commit checkpoint:
- `docs: start guide and docs-agent tutorial logging`

## 3. Define Domain and Data Contracts
- [ ] Create shared types for holdings, filters, and performance windows.
- [ ] Define CSV input schema with runtime validation.
- [ ] Define provider adapter interface for prices and candles.
- [ ] Add fixtures for sample holdings from 6 portfolios.

Commit checkpoint:
- `feat: add phase 0 domain contracts and fixtures`

## 4. Build CSV Import and Normalization
- [ ] Implement CSV upload and parse flow.
- [ ] Normalize rows into internal holdings model.
- [ ] Validate required fields and show actionable errors.
- [ ] Persist normalized holdings locally.

Commit checkpoint:
- `feat: implement csv import and holdings normalization`

## 5. Build Filter State (URL + localStorage)
- [ ] Implement owner multi-select (`me`, `wife`).
- [ ] Implement type multi-select (`taxable`, `roth`, `traditional`).
- [ ] Implement tag filter chips (add/remove tags).
- [ ] Sync all filter/sort state to URL query params.
- [ ] Add localStorage persistence fallback.
- [ ] Enforce load precedence: URL first, localStorage second.

Commit checkpoint:
- `feat: implement filter and state sync rules`

## 6. Build Sortable Holdings Table
- [ ] Render required columns.
- [ ] Implement stable ascending/descending sorting per sortable column.
- [ ] Ensure sorting reflects in URL state.
- [ ] Add clear empty-state and no-results UI.

Commit checkpoint:
- `feat: add sortable holdings table and empty states`

## 7. Integrate Twelve Data (REST Polling)
- [ ] Implement provider adapter (quotes + candles).
- [ ] Add polling loop (default 10m, optional 5m).
- [ ] Add manual refresh action.
- [ ] Handle loading/error/rate-limit states gracefully.

Commit checkpoint:
- `feat: integrate twelve data polling and refresh`

## 8. Implement Performance Windows
- [ ] Compute and display 1D, 1W, 2W, 1M, YTD returns.
- [ ] Add position impact estimate output.
- [ ] Verify behavior for missing/partial price data.

Commit checkpoint:
- `feat: add phase 0 performance windows`

## 9. Add Tests (Phase 0 Required)
- [ ] Vitest tests for CSV normalization and schema validation.
- [ ] Vitest tests for filter semantics and URL/localStorage precedence.
- [ ] Vitest tests for sorting behavior.
- [ ] Vitest tests for performance math windows.
- [ ] RTL tests for critical UI states (import result, empty states, filter restore).

Commit checkpoint:
- `test: add phase 0 unit and rtl coverage`

## 10. Phase 0 Hardening and Exit Check
- [ ] Run lint, typecheck, tests cleanly.
- [ ] Verify phase-0 exit criteria in `PLAN.md`.
- [ ] Record open issues and deferments to `PLAN_LATER.md`.
- [ ] Prepare phase-1 handoff notes.

Commit checkpoint:
- `chore: complete phase 0 exit criteria`

## Suggested Order for First Commits
1. `chore: initialize c3 docs foundation`
2. `chore: finalize phase 0 premise and plan`
3. `chore: bootstrap web app with core tooling`

Yes: committing between docs finalization and Vite bootstrap is the right move.
