# Phase 0.5 Task Board

## Status Legend

- [ ] Planned
- [~] In Progress
- [x] Done

## Objective

Prepare and ship v1 individual ticker targets without breaking the existing owner/account slice target workflow.

## Tasks

- [x] Done: Initialize Phase 0.5 board and roadmap handoff from 0.4.
- [x] Done: Finalize v1 product rules for individual ticker targets (single-owner editing, held-only scope, account-column grouping, row+group saves, and soft over-allocation warnings).
- [x] Done: Define backend data contract and persistence model for ticker-level targets (`target_pct_of_account` canonical storage).
- [x] Done: Implement backend API endpoints for reading/updating ticker-level targets (single and batch upsert).
- [x] Done: Add frontend adapters/query keys/hooks for ticker-level target data.
- [x] Done: Build Tagging UI for editing ticker-level targets by owner/account scope across `Tax/IRA/Roth` grouped sections.
- [x] Done: Add tests for ticker-target validation, persistence, conversion behavior, and UI-safe helper logic.
