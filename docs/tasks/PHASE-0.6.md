# Phase 0.6 Task Board

## Status Legend

- [ ] Planned
- [~] In Progress
- [x] Done

## Objective

Turn holdings + target context into a first practical DCA recommendation workflow with deterministic ranking and explainable output.

## Tasks

- [x] Done: Initialize Phase 0.6 board and roadmap handoff from 0.5.
- [x] Done: Add target-aware taxonomy sidebar percentages as `(current% / target%)` using selected-total denominator with zero-target fallback.
- [x] Done: Add signed `$ delta` lines under taxonomy sidebar percentage pairs for rows and Core/Growth headers.
- [x] Done: Add saved holdings-side watchlist with submit-time ticker validation.
- [x] Done: Simplify the watchlist to ticker-only entry on holdings and move category assignment to a dedicated Tagging watchlist theme table.
- [x] Done: Add `Save All` to the Tagging watchlist theme table, matching ticker taxonomy batch-save semantics for changed rows.
- [x] Done: Add optional theme-owned `group` annotations for ticker taxonomy and watchlist rows, with two-line category display, category-sort grouping in holdings/watchlist, and inline subgroup rename/delete in Growth Themes.
- [x] Done: Make CSV import preview surface stale ticker targets without deleting them, and reorder holdings to `Ticker / Type / Category / Qty` with sortable `Type`.
- [x] Done: Refactor repo architecture in shippable slices so recommendation/intelligence work starts from a trusted base (verification cleanup, shared frontend snapshot/query layers, frontend composition cleanup, backend router/repository split, stricter contracts and quote guardrails).
- [ ] Planned: Define v1 recommendation scoring inputs/weights using current holdings, target deltas, and existing filter context.
- [ ] Planned: Implement pure ranking helpers with focused tests for deterministic candidate ordering.
- [ ] Planned: Add a portfolio recommendation surface for "what to buy today" with clear explainability fields.
- [ ] Planned: Add loading/error/empty states and document tradeoffs/migration notes in `docs/guide.md`.
