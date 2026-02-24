# Phase 0.4 Task Board

## Status Legend

- [ ] Planned
- [~] In Progress
- [x] Done

## Objective

Ship v1 portfolio target configuration and visualization:
- Set per owner/account targets for `cash/core/growth` in Tagging.
- Show implied targets in Portfolio for multi-owner/multi-account selections.
- Keep defaults unset (no automatic baseline target generation yet).

## Tasks

- [x] Planned: Define target data contract (`cash/core/growth` percentages summing to 100%) and persistence model per owner/account slice.
- [x] Done: Add backend table + API endpoints to read/update portfolio targets with strict validation.
- [x] Done: Add frontend API/query/mutation integration for target data with shared query keys.
- [x] Done: Build Tagging targets editor with single-select owner/account controls, current allocation snapshot, and explicit 100% validation.
- [x] Done: Convert Tagging page to a tabbed layout with `Targets` as the default first tab and legacy tagging/import workflow in a second tab.
- [x] Done: Build Portfolio implied-target summary showing actual vs target in both `$` and `%`, plus missing-target coverage state.
- [x] Done: Add tests for implied target math and backend target persistence/validation.
- [x] Done: Reorganize `src/components` into domain folders (`portfolio`, `tagging`, `import`, `design`), flatten standalone single-file components, and move non-TSX feature logic into `helpers/`.
