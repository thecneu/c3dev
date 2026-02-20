# c3 Implementation Guide

This file is a running tutorial log that explains implementation decisions, not just code changes.

## How To Use This Guide
- Add an entry for each meaningful task completion.
- Focus on the reason behind decisions and migration implications.
- Keep entries short and specific.

## Entry Template

### YYYY-MM-DD - Task Name
- Phase:
- Summary:
- Why this approach:
- Alternatives considered:
- Tradeoffs:
- Follow-ups:

---

## Initial Architecture Notes
### 2026-02-20 - Frontend-first strategy
- Phase: 0
- Summary: The project will stay frontend-only until Phase 4, using local adapters and `localStorage`.
- Why this approach: It reduces complexity and lets product UX/data shape stabilize before backend lock-in.
- Alternatives considered: Starting backend now with Python + Postgres + GraphQL.
- Tradeoffs: Some temporary duplication and migration work later when swapping adapters.
- Follow-ups: Define strict adapter interfaces so Phase 4 migration is incremental.

### 2026-02-20 - CSV-first import contract
- Phase: 0
- Summary: Import scope is narrowed to CSV only with wide columns (`ticker`, `t#`, `i#`, `r#`).
- Why this approach: It removes API complexity early and matches existing source data shape.
- Alternatives considered: Direct Google Sheets API integration in Phase 0.
- Tradeoffs: Parser must normalize wide rows before filtering and display aggregation.
- Follow-ups: Confirm exact cash-column conventions if they differ from the base contract.

### 2026-02-20 - Multi-owner clarification
- Phase: 0
- Summary: The app is single-user, but holdings must support multiple owners from day one.
- Why this approach: Ownership segmentation is core to allocations and future DCA logic.
- Alternatives considered: Deferring owner support until later phases.
- Tradeoffs: Import flow needs explicit owner assignment per uploaded file.
- Follow-ups: Implement owner selection/import UX for the two-file workflow.

### 2026-02-20 - CSV normalization refinements
- Phase: 0
- Summary: CSV parsing now ignores extra columns, supports cash via `$` account columns, and assigns owner per uploaded file.
- Why this approach: Existing sheet exports include formula/price columns not needed for core holdings logic.
- Alternatives considered: Enforcing a strict minimal CSV without extra columns.
- Tradeoffs: Parser is slightly more complex, but user workflow stays compatible with current sheets.
- Follow-ups: Define exact owner-label UX for two-file import and ticker metadata tagging flow.

### 2026-02-20 - UI skill policy
- Phase: 0+
- Summary: `frontend-design` skill is required for all UI-related implementation tasks.
- Why this approach: It keeps UI quality intentionally high and avoids generic component compositions.
- Alternatives considered: No explicit UI skill requirement.
- Tradeoffs: Slightly higher design implementation effort per UI milestone.
- Follow-ups: Keep UI tokens/components reusable so design quality does not increase maintenance cost.

### 2026-02-20 - Bootstrap import vertical slice
- Phase: 0
- Summary: Implemented first working slice: owner dropdown (`me`/`wife`) + CSV upload + localStorage persistence + simple verification tables.
- Why this approach: It validates ingestion and storage with real user data before building the full table/filter/metrics stack.
- Alternatives considered: Waiting to implement import until the entire table architecture was complete.
- Tradeoffs: This is intentionally simple and not yet normalized to final domain/account aggregation models.
- Follow-ups: Add normalized holdings model, account-level selectors, and Twelve Data enrichment on top of this baseline.

### 2026-02-20 - Source tree convention refactor
- Phase: 0
- Summary: Final structure uses `src/components/ui/*` (base/shadcn) + `src/components/<component-name>/*` (app components), with flat `src/lib/*` logic files.
- Why this approach: It aligns with shadcn conventions while keeping app components organized in explicit folders.
- Alternatives considered: Keeping everything under `src/features/holdings/*`.
- Tradeoffs: Flat lib filenames can eventually need namespacing if many modules add `model.ts`/`csv.ts`.
- Follow-ups: Add namespacing in `src/lib/*` only if collisions appear.

### 2026-02-20 - Bare-bones six-table validation view
- Phase: 0
- Summary: Replaced styled preview UI with a mostly bare validation screen: top cash summary + six owner/type tables.
- Why this approach: It prioritizes data-shape verification and calculation correctness before design-heavy composition work.
- Alternatives considered: Continuing to evolve the styled preview as the validation surface.
- Tradeoffs: Temporary UI is intentionally plain and not representative of final shadcn-first Phase 0 interface.
- Follow-ups: Rebuild the same data projection into shadcn-based components once validation passes with real CSVs.

### 2026-02-20 - Zero-row filtering and light readability pass
- Phase: 0
- Summary: Non-cash rows with zero quantity are now excluded from owner/type tables; table/form styling was nudged from raw HTML to lightly readable.
- Why this approach: It keeps test output aligned with portfolio intent while making manual verification easier.
- Alternatives considered: Keeping strict raw HTML without visual affordances.
- Tradeoffs: Slightly more presentational code in this temporary validation surface.
- Follow-ups: Replace temporary table markup with shadcn-first components once validation scope is complete.
