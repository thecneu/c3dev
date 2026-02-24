# Phase 0.4 Task Board

## Status Legend
- [ ] Planned
- [~] In Progress
- [x] Done

## Objective
Expand short-term decision context for DCA by introducing broader momentum windows and tighter portfolio-table signal quality while preserving the fast tagging workflow.

## Tasks
- [ ] Add multi-window price movement support (`1w`, `2w`, `1m`, `ytd`) to backend quote adapters/contracts.
- [ ] Extend frontend price adapters/query typing to carry new momentum fields with strict validation.
- [ ] Add holdings table visibility controls for the new momentum windows.
- [ ] Add holdings sorting support for new price windows with URL-state persistence where relevant.
- [ ] Add test coverage for momentum-window display/sort behavior and quote adapter edge cases.
- [ ] Keep tagging and taxonomy workflows behavior-stable while introducing momentum changes.

## Out of Scope (0.4)
- Deterministic DCA ranking algorithm and explainability panel (Phase 3+).
- Postgres/GraphQL data-layer migration work (Phase 5+).
