# Phase 0.3 Task Board

## Status Legend
- [ ] Planned
- [~] In Progress
- [x] Done

## Objective
Ship the first taxonomy-aware workspace iteration by layering manual classification metadata and sidebar allocation breakdowns onto the existing one-table flow.

## Tasks
- [ ] Seed/manual-manage ticker metadata for `asset_type` (`stock`/`etf`), `sector`, and `etf_subtype`.
- [ ] Add sidebar taxonomy breakdown for `cash`, `etf`, `stock`, plus `core`/`growth` split and sector breakdown under growth.
- [ ] Keep holdings table + owner summary behavior stable while taxonomy data is missing (`unclassified` fallback).
- [x] Add holdings sorting controls for `ticker`, `% 1D`, `total $`, and `% of selected total`.
- [x] Keep `CASH` pinned to the top row regardless of active sort key/direction.
- [x] Persist home holdings sort state in URL query params (`sort`, `direction`) so reload/share keeps the same table ordering.
- [x] Default home owner filter to `me` when URL owner selection is missing or invalid.
- [x] Add coverage for holdings sorting behavior edge cases.
- [ ] Add coverage for taxonomy calculators/selectors.
- [ ] Document metadata/tagging assumptions and migration notes for backend-owned taxonomy in a future phase.

## Out of Scope (0.3)
- Rule-based DCA ranking/explainability work (Phase 3+).
- Postgres/GraphQL migration work (Phase 5+).
