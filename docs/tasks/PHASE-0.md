# Phase 0 Task Board

> Historical board for Phase 0.0/0.1 scope. Active 0.2 work now tracks in `docs/tasks/PHASE-0.2.md`.

## Status Legend

- [ ] Planned
- [~] In Progress
- [x] Done

## Tasks

- [x] Ignore non-contract CSV columns during parse (price/formula columns are out of scope).
- [x] Support cash amounts from `t$`, `i$`, `r$` when present.
- [x] Assign owner per uploaded CSV file (two-file import workflow, one per owner).
- Unfinished Phase 0 carryover tasks moved to `docs/tasks/TEMP-BACKLOG.md` on 2026-02-24.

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

## Design Exploration Slice (Done)

- [x] Add `/design-v0` route with ten distinct shadcn-based design directions.
- [x] Add reusable shadcn-style `ui` primitives under `src/components/ui/*` for consistent composition.

## Design Baseline Selection Slice (Done)

- [x] Replace `/design-v0` concept gallery with one selected Folio-inspired baseline screen.
- [x] Add React-driven owner/account/theme interactions to validate dashboard information density.
- [x] Keep baseline sample data Phase-0 compliant (stocks/ETFs + cash only, no crypto).
- [x] Update home navigation CTA text to reflect baseline workflow.

## Design Baseline Iteration Slice (Done)

- [x] Refine top KPI cards for cleaner spacing and hierarchy.
- [x] Remove per-row owner label text from holdings table.
- [x] Convert owner and account filters from chip toggles to dropdown selectors.
- [x] Remove per-row theme-allocation helper text from holdings table.
- [x] Improve theme-tab vertical alignment and donut center-label alignment.
- [x] Replace account-type single-select with a compact multi-select dropdown pattern.

## Leading up to phase 1

- [x] Add FastAPI service scaffold and SQLite connection lifecycle.
- [x] Create SQLite schema for `owners`, `portfolios`, `categories`, `tickers`, `allocation_nodes`, `holdings`.
- [x] Implement owner CSV import endpoint that persists parsed rows by portfolio type.
- [x] Implement backend projection endpoint that returns current cash summary and owner/type tables.
- [x] Replace frontend `localStorage` persistence with backend API adapter calls.
- [x] Add Finnhub quote fetch path with short-lived cache for repeated requests.
- [x] Add frontend TanStack Query hooks for backend table view and quote loading states.
- [x] Prevent duplicate-ticker CSV rows from doubling share quantities during import.
- [x] Add pre-insert preview endpoint and UI with explicit confirm/cancel import actions.
- [x] Migrate backend dependency/tooling workflow to Python 3.12 + uv + pyproject + Ruff.
- [x] Codify default Python backend standards for future work in agent/docs policy.
- [x] Load backend `backend/.env` automatically at startup (no manual `source` needed).
- [x] Harden backend import and quote paths (strict validation, safer replacement guardrails, async quote fetch/error handling).
- [x] Expand `AGENTS.md` backend policy with a concrete PR-review checklist (async/DB/validation/errors/coupling/security).
- [x] Add frontend tests for preview/confirm form state transitions.
- [x] Persistence migration: local browser storage -> SQLite via FastAPI.
- [x] Basic live quote retrieval for displayed tickers using Finnhub.
