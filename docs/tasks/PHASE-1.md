# Phase 1 Task Board

## Status Legend
- [ ] Planned
- [~] In Progress
- [x] Done

## Tasks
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
- [ ] Generate and commit `backend/uv.lock` from a network-enabled environment.
- [ ] Add backend tests for import + projection math parity.
- [ ] Add frontend tests for API adapters and error/loading handling.
- [x] Add frontend tests for preview/confirm form state transitions.
- [ ] Add migration notes for future Postgres + GraphQL transition.
- [ ] Add backup quote provider path (Alpaca) behind the same `/api/prices` contract.

## Current Vertical Slice
- [x] Persistence migration: local browser storage -> SQLite via FastAPI.
- [x] Basic live quote retrieval for displayed tickers using Finnhub.
