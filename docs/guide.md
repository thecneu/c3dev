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

### 2026-03-13 - React memoization policy and file-size thresholds aligned with current practice
- Phase: 0.6
- Summary: Updated repo standards so they match the intended engineering style instead of fighting it. The playbook now treats `useMemo`/`useCallback` as opt-in tools for real performance or dependency-boundary needs rather than default hygiene, and the frontend file-size policy now uses a practical target/review-threshold/hard-limit model instead of a flat 300-line hard stop. The Oxlint config keeps `react-perf`, but explicitly disables `react-perf/jsx-no-new-function-as-prop` so normal inline handlers do not create pressure to memoize by default.
- Why this approach: The old policy text already preferred less memoization, but one lint rule still nudged the codebase toward extra `useCallback` wrappers and handler plumbing. That creates code that is noisier without being more correct. Keeping the rest of `react-perf` preserves useful performance checks while removing the one rule that conflicts with the intended style. Likewise, a flat 300-line hard limit was too rigid for cohesive production files and too arbitrary to be a good engineering rule. The new standards optimize for readability and maintainable boundaries rather than line-count theater.
- Alternatives considered:
- 1) Keep the current linter pressure and continue adding memoization where the tool demands it.
- 2) Keep the 300-line hard limit and force more aggressive splitting everywhere.
- 3) Remove `react-perf` entirely instead of narrowing the one conflicting rule.
- 4) Drop file-size guidance entirely and rely only on reviewer judgment.
- Tradeoffs:
- 1) Narrowing one `react-perf` rule is more precise than removing the plugin, but it means lint behavior now depends a bit more on intentional repo policy instead of plugin defaults.
- 2) A softer file-size policy is more realistic, but it requires discipline to notice when a file is conceptually too broad before it becomes a real problem.
- 3) The new thresholds leave room for cohesive helper-heavy modules, so file size alone is no longer treated as a proxy for bad architecture.
- Follow-ups:
- 1) If a specific rerender issue appears, add targeted performance fixes where the problem is measured instead of reintroducing broad memoization rules.
- 2) If the team wants automated guardrails later, add a small repo-specific file-size check that follows the new target/review/hard-limit model instead of a single arbitrary cap.

### 2026-03-13 - Backend learning guide for Python newcomers
- Phase: 0.6
- Summary: Added a root `learnings.md` document that explains the backend end to end for someone who already understands React and TypeScript but is new to Python. The guide covers architecture, request flow, repository responsibilities, SQLite patterns, FastAPI concepts, and Python syntax that is easy to miss if your instincts come from JavaScript.
- Why this approach: The backend is now structured well enough to teach from directly, and a durable repo-local guide is more useful than leaving that context trapped in one chat response. Teaching the current codebase also reinforces the architectural boundaries the project wants to keep: thin routes, explicit contracts, shared normalization, and repository-owned business rules.
- Alternatives considered:
- 1) Keep the explanation only in chat.
- 2) Add scattered inline comments/docstrings across backend files instead of one learning document.
- 3) Write a generic Python primer that is not tied to this repo.
- Tradeoffs:
- 1) A standalone learning document can drift if the backend changes and nobody updates it.
- 2) Centralizing the teaching material avoids cluttering the source files, but it means the guide has to be maintained intentionally.
- 3) Because the guide is repo-specific, it teaches the actual architecture well but is less reusable as a general-purpose Python tutorial.
- Follow-ups:
- 1) Update `learnings.md` when backend architecture or conventions change materially.
- 2) Add deeper feature-specific walkthroughs later if we want guided lessons for imports, taxonomy, or recommendation logic.

### 2026-03-13 - Phase 0.7 collaboration mode will default to coached implementation
- Phase: 0.6
- Summary: Updated `AGENTS.md` so that when the user is in learning mode, and specifically when Phase 0.7 work begins, the default collaboration style is task-list-first coaching rather than direct implementation by the agent.
- Why this approach: The user wants Phase 0.7 to function as deliberate practice, not passive delivery. Writing the workflow into the playbook makes that preference durable and keeps future feature work aligned with learning goals instead of the agent defaulting back to "I will just code it."
- Alternatives considered:
- 1) Keep the preference only in chat memory.
- 2) Decide the collaboration style ad hoc for each feature.
- 3) Switch entirely to user-only implementation with no direct coding fallback.
- Tradeoffs:
- 1) A coached workflow is slower than direct implementation for some slices, but it builds understanding and decision-making skill.
- 2) The agent now has to judge when to review versus when to take over, which adds a small process decision on each feature.
- 3) Keeping direct implementation as an explicit fallback preserves momentum if the user wants help unblocking later.
- Follow-ups:
- 1) When Phase 0.7 is opened, reflect this mode in the new phase board wording if helpful.
- 2) Structure future slice writeups so they call out file boundaries, invariants, and verification steps clearly enough for self-implementation.

### 2026-03-13 - Added a reusable feature-slice learning loop
- Phase: 0.6
- Summary: Expanded the coached-implementation policy in `AGENTS.md` with a concrete feature-slice learning loop: define one slice, name likely file boundaries, state constraints, let the user implement, verify, review risk-first, and capture what was learned before moving on.
- Why this approach: A general preference for "let the user code" is too vague to be durable. The explicit loop turns that preference into a repeatable workflow that supports implementation-based learning, which fits the user's learning style much better than passive code reading.
- Alternatives considered:
- 1) Leave the coached mode as a high-level preference only.
- 2) Use a rigid TDD-only workflow for every slice.
- 3) Keep the process entirely informal and adapt in chat each time.
- Tradeoffs:
- 1) A defined loop adds a little process overhead, but it makes feature work more teachable and reviewable.
- 2) Keeping the loop adjustable avoids overfitting to one learning method, but it also requires active judgment instead of blindly following a template.
- Follow-ups:
- 1) Tune the loop once Phase 0.7 starts and real slices reveal where the pacing is too slow or too loose.
- 2) Add repo-specific slice templates later if certain feature types repeat often, such as backend route work or TanStack Query mutations.

### 2026-03-13 - Guardrails enforcement and backend repository decomposition
- Phase: 0.6
- Summary: Added an explicit repo guardrail command, `bun run check:size`, backed by `scripts/check-file-sizes.mjs`. It enforces the frontend production-file hard limit while intentionally excluding tests and design sandbox code. The remaining oversized backend repository modules were also decomposed into smaller concern-specific files with stable feature barrels preserved at `app.repositories.imports`, `app.repositories.portfolio`, and `app.repositories.taxonomy`.
- Why this approach: A standard that is not enforced eventually drifts. The custom size check lets the repo enforce the policy it actually wants instead of relying on memory or reviewer fatigue. On the backend, splitting by concern while preserving feature entrypoints keeps imports stable and avoids another broad churn pass across the app and tests.
- Alternatives considered:
- 1) Keep file-size guidance as documentation only.
- 2) Enforce a global line limit across all source files, including helpers, tests, and design sandbox code.
- 3) Force all callers to import the new backend submodules directly instead of keeping small feature barrels.
- Tradeoffs:
- 1) The custom size check is repo-specific code to maintain, but it encodes the actual policy better than a generic lint rule would.
- 2) Excluding design sandbox files and tests means the guardrail focuses on production surfaces rather than trying to police every file uniformly.
- 3) Feature barrels keep imports stable and readable, but they add one thin layer of indirection inside the repository package.
- Follow-ups:
- 1) If backend module size starts drifting the same way, add a backend-specific review threshold with similar targeted scope rather than a blanket rule.
- 2) Keep the design sandbox quarantined; if it ever becomes active product code, bring it under the same production-file guardrails instead of exempting it forever.

### 2026-03-13 - Design sandbox explicitly exempted from production optimization rules
- Phase: 0.6
- Summary: Clarified that `src/components/design/*` is a sandbox/archive area for exploratory UI work and should be ignored for production optimization pressure. That includes file-size guardrails, memoization/style pressure, and general cleanup churn unless a design file is being promoted into active product UI.
- Why this approach: The sandbox exists to hold visual experiments and thought sketches, not production-shaped architecture. Treating it like normal app code creates unnecessary cleanup work and distracts from the real product surfaces.
- Alternatives considered:
- 1) Keep the sandbox under the same standards as production code.
- 2) Move the sandbox out of the repo entirely.
- Tradeoffs:
- 1) Exempting the sandbox means those files can remain messy by design, so they should not be cited as architecture examples.
- 2) Keeping the sandbox in-repo preserves design history and context, but requires explicit policy so it does not pollute normal cleanup work.
- Follow-ups:
- 1) If a sandbox design is promoted into product code, refactor it to meet production standards as part of that promotion rather than beforehand.

### 2026-03-13 - Architecture hardening for Phase 0.6 recommendation work
- Phase: 0.6
- Summary: Tightened repo trust and shared boundaries before recommendation work. Frontend now centralizes ticker normalization and portfolio snapshot derivation behind shared helpers/hooks, the Tagging route was reduced to orchestration with tab-specific content extracted into feature components, backend routes were split by feature, write-path Pydantic models now reject unknown fields, and quote fan-out is guarded with a hard request-size cap. The repo also now has one blessed verification path: `bun run test`, `bun run backend:test`, and `bun run check`.
- Why this approach: Recommendation/ranking work will touch holdings, targets, taxonomy, and watchlist state at once, so the main risk was duplicated derivation and weak contract drift rather than lack of features. Centralizing the shared portfolio snapshot and ticker rules removes parallel logic paths in the frontend, while the backend router/repository split keeps new recommendation-adjacent endpoints from growing out of another monolith. Tightening contracts and verification commands makes failures loud and deterministic before Phase 0.6 adds more business logic.
- Alternatives considered:
- 1) Leave the current code structure in place and start recommendation work immediately.
- 2) Do a larger rewrite into explicit backend services/repositories and broader frontend feature-package moves before any new product work.
- 3) Fix only the docs/test-command drift and defer the rest of the cleanup until after the first recommendation slice lands.
- Tradeoffs:
- 1) The backend now has cleaner route and repository boundaries, but `app.repository` remains as a compatibility export layer so existing imports/tests keep working during the transition.
- 2) Shared frontend derivation is more explicit, but it introduces one more abstraction layer (`usePortfolioSnapshot`) that future work needs to respect instead of re-deriving portfolio context ad hoc.
- 3) Write-path validation is stricter now, which is correct for this app, but any caller sending ignored extra fields will fail fast instead of silently succeeding.
- 4) Watchlist creation still validates via the quote provider at submit time; the refactor improved guardrails around price fan-out, not that product behavior.
- Follow-ups:
- 1) Move backend tests and internal callers off compatibility-only `app.repository` re-exports so the feature repositories become the primary import surface.
- 2) Keep recommendation calculations in pure frontend/backend selector modules that consume the shared snapshot/contracts rather than rebuilding position/taxonomy joins locally.
- 3) If watchlist/provider outages become painful, decouple watchlist creation from immediate quote validation in a later slice instead of weakening current contract checks now.

### 2026-03-13 - Architecture hardening follow-through: direct feature imports and size-limit enforcement
- Phase: 0.6
- Summary: Finished the transition by removing the backend `app.repository` compatibility shim entirely and switching the app/tests to direct feature imports. On the frontend, split the remaining oversized production files into focused feature modules: holdings table shell/rows/helpers, watchlist card shell/rows/sort header, theme manager row/group item, watchlist theme table row/state helpers, taxonomy summary skeleton, and the portfolio hook’s retry/import mutation slices.
- Why this approach: Transitional shims are useful during a refactor, but once the codebase is green they become a source of ambiguity about the “real” boundaries. Removing the shim makes the backend import graph honest again. On the frontend, enforcing the repo’s own 300-line production-file rule keeps future recommendation work from piling more logic into the already-busy holdings/tagging/workspace surfaces.
- Alternatives considered:
- 1) Keep `app.repository` indefinitely as a stable barrel for internal imports.
- 2) Leave oversized files alone after the first architecture pass and only split them when new features force edits there.
- 3) Collapse the new frontend sub-files into one or two broad “utils” modules instead of feature-local splits.
- Tradeoffs:
- 1) Direct feature imports are clearer, but they require future edits to respect module ownership instead of reaching for one catch-all backend import path.
- 2) The frontend now has more colocated files, which is slightly more navigation overhead, but each file has a single reason to change.
- 3) Some pure helper files are still sizable because they now own concentrated formatting/sorting logic, but the route/component/hook surfaces are materially smaller and easier to reason about.
- Follow-ups:
- 1) Keep new recommendation and explainability logic in the extracted selectors/helpers rather than moving logic back into route or table shell files.
- 2) If the holdings formatting/sorting helper grows much further, split formatting and sort comparison concerns into separate files instead of adding another mixed-utility layer.

### 2026-03-11 - Safe CSV reconcile preview and sortable holdings type column
- Phase: 0.6
- Summary: Extended CSV import preview so it now lists ticker targets that will become stale after the import while preserving those targets on confirm. The holdings table was also reordered to `Ticker / Type / Category / Qty`, and `Type` is now a sortable column backed by the existing ticker taxonomy asset type.
- Why this approach: CSV remains the near-term source of truth for quantities, so the safest improvement is better reconcile visibility rather than adding manual quantity CRUD. Surfacing stale targets lets temporary sells or missing rows stay intentional without deleting the target metadata needed for future re-entry. Reordering the holdings columns brings identity/context fields forward and makes `Type` usable as a first-pass grouping aid without adding backend shape.
- Alternatives considered:
- 1) Add manual holdings quantity editing before broker sync.
- 2) Automatically delete ticker targets when a holding disappears from the CSV.
- 3) Keep `Type` implicit in category/taxonomy views instead of exposing it as a sortable holdings column.
- Tradeoffs:
- 1) Stale-target preview is owner/account aware but intentionally lightweight; it does not attempt a full row-by-row reconcile report.
- 2) Preserved stale targets can accumulate over time, so the UI now favors visibility over automatic cleanup.
- 3) `Type` sorting relies on existing taxonomy metadata in the holdings view, so untyped rows sort last rather than inventing inferred asset classifications.
- Follow-ups:
- 1) Add an explicit stale-target cleanup action later, but keep it manual.
- 2) If import review needs more precision, extend preview into a fuller added/removed/changed diff.
- 3) Broker sync can eventually replace CSV as the quantity source without changing the “preserve targets unless explicitly removed” rule.

### 2026-03-11 - Theme-owned group annotations for holdings and watchlist
- Phase: 0.6
- Summary: Added optional managed `group` metadata under existing themes, with backend persistence for ticker taxonomy and watchlist rows. The Tagging workspace now lets users add groups inline beneath themes, assign them to tickers/watchlist entries, and holdings/watchlist category cells render `Theme` with an optional muted second-line `Group`. Sorting by category now uses `theme -> group -> ticker`, with blank groups last.
- Why this approach: It treats hardware-style labels as lightweight taxonomy annotations instead of targets or a parallel tagging system. Using theme-owned groups keeps the second-level vocabulary controlled per theme, prevents freeform drift, and lets categories that never use groups remain visually unchanged.
- Alternatives considered:
- 1) Reuse the existing theme field directly for hardware subtypes.
- 2) Add a hardware-only subtype field.
- 3) Use free-text group entry per ticker.
- Tradeoffs:
- 1) The new taxonomy layer adds backend/API shape and local table-state complexity in both ticker and watchlist tagging flows.
- 2) Group names are managed, but v1 only supports creation from the theme manager, not rename/delete.
- 3) Watchlist now stores both theme and group explicitly, which is more state than the prior theme-only model but keeps watchlist categorization independent from held-ticker taxonomy.
- Follow-ups:
- 1) Add group rename/delete once real editing pressure appears.
- 2) Consider exposing category labels in more recommendation/explainability surfaces once Phase 0.6 ranking work lands.
- 3) If groups become common outside growth themes, evaluate whether the Theme manager copy should be renamed to reflect broader taxonomy use.

### 2026-03-10 - Ticker-only watchlist with theme tagging
- Phase: 0.6
- Summary: Reworked the holdings watchlist into a ticker-only capture form with a compact `Ticker / Category / %` table, removed the separate watchlist-category CRUD system, and added a dedicated `Watchlist` theme table on the Tagging page. Watchlist rows now persist only normalized ticker plus optional shared theme assignment, and holdings renders a blank category until that theme is set.
- Why this approach: It keeps the holdings sidebar fast for capture and removes a second category taxonomy that drifted from the existing theme model. Reusing shared themes makes the category label consistent with the rest of the app while keeping watchlist categorization intentionally lighter than full ticker taxonomy.
- Alternatives considered:
- 1) Keep the dedicated watchlist-category manager and only hide it from holdings.
- 2) Reuse the full ticker taxonomy table for watchlist rows.
- 3) Infer category automatically from ticker taxonomy instead of storing watchlist-specific theme assignment.
- Tradeoffs:
- 1) Watchlist tagging now depends on shared theme names, so users cannot maintain a private watchlist-only category vocabulary.
- 2) Holdings no longer shows freeform names or type badges, which keeps the rail tighter but makes the watchlist more symbol-centric.
- 3) Watchlist theme editing is a second step on the Tagging page by design, so new rows can remain blank until reviewed.
- Follow-ups:
- 1) If watchlist ranking expands in Phase 0.6, use the shared theme assignment as one explainability input rather than adding a second label system.
- 2) If users need richer discovery later, add symbol search/autocomplete without reintroducing separate watchlist categories.

### 2026-03-10 - Watchlist theme table Save All behavior
- Phase: 0.6
- Summary: Added a `Save All` action to the Tagging `Watchlist` theme table. The table now tracks per-row drafts at table scope, computes changed rows, and batch-saves only changed rows in ticker-sorted order. The button label mirrors ticker taxonomy semantics (`Save All`, `Save All (n)`, `Saving all...`), and row controls are disabled while batch save is active.
- Why this approach: Matching the existing ticker taxonomy workflow reduces cognitive overhead and gives users one predictable bulk-edit pattern across both tagging tables. Keeping the same single-row update endpoint avoids backend/API changes.
- Alternatives considered:
- 1) Trigger one API call per row immediately on select change.
- 2) Add a new backend batch-update endpoint for watchlist themes.
- 3) Keep row-only `Save` actions and skip bulk save.
- Tradeoffs:
- 1) Batch save still issues sequential per-row requests, so large edit sets are slower than a dedicated batch endpoint.
- 2) Table-level draft reconciliation adds local state complexity to preserve unsaved edits while syncing server changes.
- Follow-ups:
- 1) If watchlist rows grow materially, evaluate a backend batch update contract and optimistic client reconciliation.
- 2) Consider extracting shared `Save All` table-state helpers between taxonomy and watchlist tables.

### 2026-03-10 - Saved watchlist with tagging-managed categories
- Phase: 0.6
- Summary: Added a saved watchlist to the holdings right rail below Growth, plus a `Watchlist Categories` manager on the tagging route. Watchlist rows now persist `name`, normalized `ticker`, optional `type`, and an assigned managed category, and they show current price plus `% 1D`.
- Why this approach: It keeps the watchlist useful immediately without pulling in a market-wide symbol search feature yet. Category management lives on the tagging route so the holdings form stays small and consistent, while submit-time ticker validation reuses the existing quote service instead of inventing a second lookup path.
- Alternatives considered:
- 1) Browser-only watchlist state.
- 2) Freeform inline categories with no managed list.
- 3) Full ticker/name autocomplete and search in the same phase.
- Tradeoffs:
- 1) Watchlist create now depends on the quote provider being able to validate an exact symbol.
- 2) Without autocomplete, entry is manual and typo recovery happens at submit time through a validation error.
- 3) Category management adds a second UI surface, but it avoids duplicating category strings across watchlist rows.
- Follow-ups:
- 1) Phase 0.7 can add a dedicated symbol-search/autocomplete endpoint for arbitrary market-wide discovery.
- 2) If watchlist editing becomes necessary, add item rename/type/category edits on top of the current saved row model instead of changing the schema again.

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
- Follow-ups: Add normalized holdings model, account-level selectors, and quote-provider enrichment on top of this baseline.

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

### 2026-02-20 - V0 design lab route with 10 concepts
- Phase: 0
- Summary: Added a dedicated `/design-v0` page that presents ten distinct shadcn-based layout directions for selecting a v0 visual system.
- Why this approach: It de-risks design choices early by comparing concrete UI directions before committing to a single production pattern.
- Alternatives considered: Iterating only one design direction in-place on the current page.
- Tradeoffs: Extra exploratory UI code that may be partially discarded after direction selection.
- Follow-ups: Choose one design direction and extract shared tokens/patterns into reusable app components.

### 2026-02-20 - Folio-inspired baseline selected for `/design-v0`
- Phase: 0
- Summary: Replaced the 10-concept design lab with one interactive, Folio-inspired baseline dashboard component (`design-v0-dashboard`) and updated the home-page CTA to point to this baseline flow.
- Why this approach: The project now has a concrete visual direction to iterate against, which is better for tuning table density, metric hierarchy, and filter behavior than continuing broad concept exploration.
- Alternatives considered: Keeping the concept gallery and selecting a direction verbally, or jumping directly into the CSV validation page with ad hoc styling.
- Tradeoffs: The baseline currently uses curated local sample data and handcrafted theme allocations, so it is design-forward rather than yet wired to imported CSV state.
- Follow-ups: Reuse this visual system in the real holdings table components and replace mock metrics with selectors derived from imported portfolio data.

### 2026-02-20 - Baseline filter controls switched to dropdowns
- Phase: 0
- Summary: Updated the baseline dashboard to use dropdown selectors for owner and account type filters, removed owner labels from holdings rows, and tightened top KPI card visual hierarchy.
- Why this approach: Dropdowns reduce visual clutter in the table header while keeping filter intent explicit and consistent with the compact dashboard style.
- Alternatives considered: Keeping chip-style toggles and only adjusting spacing.
- Tradeoffs: Account filtering moved from multi-select chips to single-select dropdown (`all` plus one account type), which is simpler but less flexible.
- Follow-ups: If multi-select account filtering is still needed, add a multi-select dropdown pattern with checkmarks while preserving the compact header layout.

### 2026-02-20 - Baseline alignment polish + account multi-select dropdown
- Phase: 0
- Summary: Removed `Theme x%` helper text from table rows, tuned vertical alignment in theme tabs and donut center labels, and replaced account-type single-select with a compact in-place multi-select dropdown.
- Why this approach: These tweaks reduce visual noise while preserving the same information architecture, and the multi-select dropdown restores filter flexibility without reintroducing header clutter.
- Alternatives considered: Keeping native `<select multiple>` controls or restoring chip toggles.
- Tradeoffs: Custom dropdown behavior adds local UI state and outside-click handling complexity.
- Follow-ups: If this pattern is promoted beyond `/design-v0`, extract it into a reusable shadcn-style multiselect component under `src/components/*`.

### 2026-02-22 - Phase 1 backend pivot: SQLite persistence + basic prices
- Phase: 1
- Summary: Reordered roadmap phases and implemented a production-shaped Phase 1 slice that replaces frontend `localStorage` persistence with a FastAPI + SQLite backend. Added backend CSV-import persistence endpoints, backend portfolio-view projection endpoint, a quote endpoint with in-memory TTL cache and stale fallback, and frontend API/TanStack Query integration including per-row last-price display.
- Why this approach: This keeps current CSV parsing and table UX intact while removing browser-local persistence risk and introducing a backend contract early. It creates an immediate path for tree/allocation math centralization without waiting for the future Postgres/GraphQL migration.
- Alternatives considered:
- 1) Keep `localStorage` until Phase 4 and only draft backend contracts.
- 2) Jump straight to SQLAlchemy + Alembic + Postgres now.
- 3) Fetch quotes directly from frontend only and avoid backend quote endpoint.
- Tradeoffs:
- 1) Raw `sqlite3` + SQL is fast to ship but lacks migration/version tooling today.
- 2) Backend quote cache is in-memory only; it resets on server restart.
- 3) Holdings currently persist `reported_value` for Phase 1 table parity; full market-value derivation from live prices + allocation tree is a next step.
- 4) Backend lint tooling (`ruff`) is configured but requires dev dependency install in backend venv.
- Follow-ups:
- 1) Add backend tests that assert import projection parity with existing table behavior.
- 2) Start moving tree/allocation calculations into backend services and add absolute/node bidirectional conversion endpoints.
- 3) Introduce DB migration tooling (Alembic or equivalent) before schema evolution accelerates.
- 4) Decide whether long-term quote ownership stays frontend-first (TanStack Query direct provider) or backend-mediated for secrets/rate control.

### 2026-02-22 - CSV duplicate ticker guard for quantity accuracy
- Phase: 1
- Summary: Updated the CSV import parser to detect duplicate ticker rows within a single owner CSV and keep only the latest row, with an import warning that calls out the duplicate and row numbers.
- Why this approach: Duplicate rows are a common spreadsheet artifact and can make share quantities appear doubled when downstream aggregation sums rows by ticker.
- Alternatives considered:
- 1) Sum duplicate ticker rows by default.
- 2) Reject the whole file on duplicate tickers.
- Tradeoffs:
- 1) Keeping the latest row assumes duplicates are accidental and latest is authoritative.
- 2) If a user intentionally splits one ticker into multiple rows, they now need to consolidate before import.
- Follow-ups:
- 1) Add a UI toggle later if we need configurable duplicate behavior (`latest` vs `sum` vs `error`).
- 2) Mirror this policy in backend-side CSV parsing when backend ingestion is introduced.

### 2026-02-22 - Two-step import with pre-insert CSV preview
- Phase: 1
- Summary: Added a dedicated pre-insert preview path (`POST /api/import-owner/preview`) and converted the import UI to a two-step flow (`Preview CSV` -> `Confirm Import` / `Cancel`). Preview now shows replace impact, account-level totals, parser warnings, and sample rows before any DB write.
- Why this approach: Your Google Sheets audit flow needs confidence before owner-scoped replacement happens. A preview gate prevents accidental wipes from malformed exports while preserving deterministic replace semantics on confirm.
- Alternatives considered:
- 1) Keep one-click import and only show delete/insert counts.
- 2) Add full backup/rollback snapshots on import.
- 3) Move preview calculations entirely frontend-side.
- Tradeoffs:
- 1) Two-step flow adds one click but significantly lowers import risk.
- 2) Preview metrics are derived from parsed payload and DB counts; they are not a full row-level diff against existing holdings.
- 3) Backend and frontend now share a small amount of import-shaping logic that should eventually be centralized behind backend CSV ingestion.
- Follow-ups:
- 1) Add backend tests for preview-account totals and owner-scoped row replacement counts.
- 2) Optionally add a row-level `added/removed/changed` diff view if import review needs to be stricter.

### 2026-02-22 - Backend tooling modernization + strict Python policy defaults
- Phase: 1
- Summary: Migrated backend tooling to a Python 3.12 + `uv` + `pyproject.toml` + Ruff workflow, removed `requirements*.txt`, switched backend scripts/docs to `uv run`/`uv sync`, and codified strict future Python standards in `AGENTS.md` and backend docs.
- Why this approach: This eliminates split dependency sources and standardizes one fast, reproducible backend workflow for all future Python work.
- Alternatives considered:
- 1) Keep `requirements*.txt` and only add optional `uv`.
- 2) Introduce heavier tooling (Poetry/PDM + mypy/pytest stack) in the same pass.
- Tradeoffs:
- 1) Team members now need `uv` installed (or a documented install step).
- 2) Strict typing/security cleanup added upfront refactor cost but improves long-term backend reliability.
- 3) `uv.lock` generation depends on network access to resolve packages.
- Follow-ups:
- 1) Add backend tests that assert preview totals and owner-scoped replacement behavior.
- 2) Add CI job for `uv run ruff check .` once CI pipeline is introduced.
- 3) Generate and commit `backend/uv.lock` from a network-enabled shell.

### 2026-02-22 - Automatic backend `.env` loading
- Phase: 1
- Summary: Added backend startup loading for `backend/.env`, so API keys are picked up automatically without shell `source` commands. Added `backend/.env.example` and ignored `backend/.env` in git.
- Why this approach: It removes repetitive setup steps and lowers local run friction while keeping secrets out of source control.
- Alternatives considered:
- 1) Require manual environment exports for every shell session.
- 2) Add external settings libraries before backend provider expansion.
- Tradeoffs:
- 1) Current loader is intentionally simple (`KEY=VALUE` lines); advanced dotenv interpolation is not supported.
- 2) Startup config remains deterministic and explicit with minimal dependency surface.
- Follow-ups:
- 1) If config complexity grows, migrate to a dedicated typed settings layer.

### 2026-02-22 - Quote provider migration to Finnhub
- Phase: 1
- Summary: Switched backend quote fetching from the previous provider to Finnhub and removed old-provider references from backend/docs/task boards.
- Why this approach: Finnhub aligns better with the active plan and keeps API key handling centralized in backend environment config.
- Alternatives considered:
- 1) Keep the previous provider as primary and add Finnhub as fallback.
- 2) Keep provider references provider-agnostic without concrete implementation.
- Tradeoffs:
- 1) Finnhub free-tier limits still require request discipline and caching.
- 2) Historical window data and richer market endpoints may require provider abstraction later.
- Follow-ups:
- 1) Add a provider interface to support fallback/swap (e.g., Finnhub -> Alpaca) without endpoint changes.
- 2) Add backend tests for error-path handling (`missing key`, `provider error`, `non-positive price`).

### 2026-02-22 - Backend safety hardening for import + quotes
- Phase: 1
- Summary: Hardened backend request/data handling and quote fetching by enforcing stricter import payload validation (finite non-negative numeric fields, non-empty rows, parsed timestamp), preventing empty-valid-data replacement writes, adding duplicate-symbol rejection in backend import parsing, and converting `/api/prices` to async `httpx.AsyncClient` with bounded concurrency and safer error mapping.
- Why this approach: It closes concrete reliability/security gaps from code review without changing the external endpoint shape. The import path now fails fast before destructive replacement, and quote failures no longer risk leaking request URL/token details.
- Alternatives considered:
- 1) Keep current behavior and rely on frontend sanitization only.
- 2) Add broad try/except in routes but leave repository/provider semantics unchanged.
- 3) Move immediately to a full provider abstraction/retry library and background quote jobs.
- Tradeoffs:
- 1) Backend now rejects duplicate ticker rows explicitly, which is stricter than a silent overwrite and may surface payload errors that previously passed.
- 2) Async quote fetching improves throughput but introduces shared async client/cache lifecycle management.
- 3) Import metadata fields (`sourceFileName`, `importedAtIso`) are validated more strictly but still not persisted as audit records yet.
- Follow-ups:
- 1) Add backend tests for duplicate-row rejection, empty-valid-import rejection, and non-finite numeric payload rejection.
- 2) Persist import metadata/audit history if import provenance becomes a product requirement.
- 3) Consider owner list dynamic loading from DB to remove hardcoded owner display constraints.

### 2026-02-22 - Backend PR-review rubric added to agent policy
- Phase: 1
- Summary: Expanded `AGENTS.md` with an explicit backend PR-review checklist and enforcement lens set: async correctness, DB/transaction safety, input validation/edge cases, error handling, architecture/coupling, and security defaults.
- Why this approach: The backend policy was too generic and made review quality dependent on memory. A concrete rubric makes reviews repeatable and catches high-impact defects (event-loop blocking, delete-before-validate writes, token leaks, malformed provider responses) earlier.
- Alternatives considered:
- 1) Keep checklist only in an optional skill prompt.
- 2) Add ad hoc review guidance to PR descriptions instead of central policy.
- Tradeoffs:
- 1) Slightly more upfront review overhead per backend change.
- 2) Stronger policy language can surface more blocking findings during Phase 1 iterations.
- Follow-ups:
- 1) Add automated backend tests mapped to rubric categories so critical checks are not manual-only.
- 2) Revisit rubric strictness in Phase 4+ when schema/API surface expands.

### 2026-02-22 - Phase 0.2 one-table valuation workspace
- Phase: 0.2
- Summary: Replaced the six-table validation view with one aggregated holdings table, added stable owner summary totals, introduced owner/account multi-select dropdown filters, and moved valuation logic to API prices (`price * qty`) for non-cash plus CSV cash dollars for `CASH`.
- Why this approach: It matches the target daily workflow (one decision table), keeps owner/account context visible without duplicate rows, and removes dependence on imported reported values for live allocation math.
- Alternatives considered:
- 1) Keep six owner/account tables and only restyle.
- 2) Keep backend `reported_value` fallback for missing prices.
- 3) Add sidebar taxonomy logic in the same slice.
- Tradeoffs:
- 1) Missing non-cash prices are now explicitly flagged and excluded from percentage denominators instead of silently using stale imported values.
- 2) Backend holdings schema changed (destructive local migration accepted in this phase), so old local DBs need re-import.
- 3) Sidebar taxonomy remains deferred to 0.3, so 0.2 optimizes table workflow first.
- Follow-ups:
- 1) Add 0.3 sidebar taxonomy cards once label metadata is seeded.
- 2) Add richer table sort controls and price windows (`1d`, `1w`, `2w`, `1m`, `ytd`).

### 2026-02-22 - Task board policy: phase-version file per release
- Phase: process
- Summary: Standardized task tracking around phase-version boards; this was later superseded by the single-active-phase-file + `PHASELOG.md` model.
- Why this approach: At the time, per-version boards kept scope/history cleaner than one broad phase document.
- Alternatives considered:
- 1) Keep one task board per major phase only.
- 2) Track minor-phase deltas inline inside roadmap notes only.
- Tradeoffs:
- 1) More files in `docs/tasks` increased maintenance overhead over time.
- 2) Versioned boards improved isolation, but made "what is active now" less obvious.
- Follow-ups:
- 1) Superseded on 2026-02-24 by one active phase file + archived `docs/PHASELOG.md`.

### 2026-02-23 - Local seed snapshot for post-migration recovery
- Phase: 0.2
- Summary: Added local backend seed snapshots so successful owner imports are written to `backend/.seed/latest-imports.json`, then auto-restored on startup if `holdings` is empty.
- Why this approach: The 0.2 holdings schema migration is intentionally destructive for old table shape; seed snapshots remove repeated manual CSV re-import after local DB resets.
- Alternatives considered:
- 1) Keep migration destructive with no recovery mechanism.
- 2) Build full SQL data migration from old holdings schema.
- 3) Add manual CLI export/import only.
- Tradeoffs:
- 1) Seed file is local-only and not committed by default, so each environment maintains its own restore data.
- 2) Snapshot is owner-import payload based, not a full audit history.
- Follow-ups:
- 1) If needed, add explicit seed export/import commands for team-shared dev snapshots.

### 2026-02-23 - One-command local FE+BE dev startup
- Phase: 0.2
- Summary: Added `bun run start` using `concurrently` so frontend (`vite`) and backend (`uvicorn`) start together from one command.
- Why this approach: It removes repeated two-terminal setup friction for daily use and keeps the existing `bun dev` and `bun run backend:dev` scripts intact.
- Alternatives considered:
- 1) Keep separate manual commands only.
- 2) Add a custom shell script for process orchestration.
- Tradeoffs:
- 1) Adds one dev dependency (`concurrently`) to the frontend toolchain.
- 2) Combined logs are multiplexed, which is convenient but less isolated than separate terminals.
- Follow-ups:
- 1) If needed, add scoped variants later (for example frontend-only or backend-only with preset envs).

### 2026-02-23 - Owner summary cash sub-rows and grand cash context
- Phase: 0.2
- Summary: Updated Owner Summary to keep existing owner/account totals while adding one extra cash row beneath each owner, and updated the top-right all-owners total label to include grand total cash in parentheses.
- Why this approach: It preserves existing allocation visibility while making liquidity immediately visible at both owner and portfolio level without changing table filters or valuation logic.
- Alternatives considered:
- 1) Replace account columns with cash-only values.
- 2) Show cash as inline text under owner name instead of a dedicated row.
- Tradeoffs:
- 1) The summary table is two rows per owner now, so vertical density increased slightly.
- 2) Cash row is owner-level only; account-level cash breakout remains outside this component.
- Follow-ups:
- 1) If needed, add optional account-level cash cells in the cash row later.

### 2026-02-23 - Owner summary cash row account breakdown
- Phase: 0.2
- Summary: Extended the Owner Summary cash sub-row so each owner now shows cash per account type (`tax`, `trad`, `roth`) in addition to owner cash total.
- Why this approach: It preserves the original account allocation row while making cash location visible without extra clicks or switching context.
- Alternatives considered:
- 1) Replace the existing account total row with cash-only values.
- 2) Add a separate secondary cash table outside Owner Summary.
- Tradeoffs:
- 1) The summary table remains denser (two rows per owner), but all key cash context is in one place.
- 2) Account cash values are displayed as dollars only (no `% of owner` in cash row).
- Follow-ups:
- 1) If needed, add optional cash percentages per account in the cash sub-row.

### 2026-02-23 - Tagging route split + `% 1D` holdings column
- Phase: 0.2
- Summary: Added a dedicated `/tagging` route for CSV import workflow (moved import/preview/confirm off home), added a gear-button shortcut from the home header, and added `% 1D` per-ticker day change to the holdings table using backend quote data.
- Why this approach: Home now stays focused on live portfolio monitoring while import operations are isolated to a data-workflow screen. `% 1D` is a fast insight win with minimal UI/logic disruption and sets up future multi-window momentum columns.
- Alternatives considered:
- 1) Keep import on home and add `% 1D` only.
- 2) Add full tagging/bucket UI in the same slice.
- 3) Add portfolio-level day change aggregate before row-level `% 1D`.
- Tradeoffs:
- 1) `/tagging` currently hosts CSV tooling only; tagging controls are still deferred.
- 2) `% 1D` is display-only in 0.2 (no sorting/control panel yet).
- 3) Backend `/api/prices` contract expanded to include daily percent change, adding one more quote-field dependency.
- Follow-ups:
- 1) In 0.3, add tagging/bucket assignment UI on `/tagging`.
- 2) Add sortable multi-window momentum columns (`1d`, `1w`, `2w`, `1m`, `ytd`) in holdings table.
- 3) Evaluate selected-portfolio weighted day change once per-row windows are stable.

### 2026-02-23 - Exchange-prefix ticker normalization across import + read + seed flows
- Phase: 0.2
- Summary: Added ticker normalization so exchange-prefixed symbols (for example `NYSEARCA:SOFI`) are handled as plain tickers (`SOFI`) in frontend CSV import parsing, backend import-entry normalization, backend portfolio-view/taxonomy read mapping, backend seed snapshot write/load paths, and DB startup migration cleanup.
- Why this approach: Google Sheets formulas can require exchange-prefixed symbols, but backend quotes/portfolio joins expect canonical ticker symbols. Normalizing once prevents duplicate-symbol drift and quote misses.
- Alternatives considered:
- 1) Require manual sheet edits to remove exchange prefixes before import.
- 2) Normalize only in frontend parser and leave backend/seed paths unchanged.
- Tradeoffs:
- 1) Generic prefix stripping can remove venue tags aggressively if a symbol intentionally relies on a leading `EXCHANGE:` format.
- 2) DB migration needs merge rules when prefixed and canonical symbols both exist.
- Follow-ups:
- 1) If venue-tagged symbols are needed in the future, add an allowlist opt-out path per ticker.

### 2026-02-23 - Home quote status strip moved below holdings table
- Phase: 0.2
- Summary: Reordered Home layout so the quote status strip (`live/stale/errors` counts and price-refresh state) and price query error panel render below the holdings table instead of above it.
- Why this approach: It keeps primary workflow focus on holdings data first while still exposing quote health context in the same view.
- Alternatives considered:
- 1) Keep status strip above table.
- 2) Move status strip into a compact footer outside Home content.
- Tradeoffs:
- 1) Quote health is one visual step lower, so users see it after table rows.
- Follow-ups:
- 1) If needed, add a sticky mini status chip near filters in Phase 0.3.

### 2026-02-23 - Failed-quote retry coordinator on home prices
- Phase: 0.2
- Summary: Added a failed-quote retry coordinator that automatically re-requests only error symbols on a short schedule (10s/15s/45s/60s), merges successful retry quotes over base query results, and exposes a manual `Retry failed now` action in the home price status strip.
- Why this approach: Transient quote/provider failures are common, and forcing full-page refresh loops to recover missing prices hurts workflow. Targeted retries preserve normal 10-minute base refresh while recovering failures quickly with minimal extra API load.
- Alternatives considered:
- 1) Keep only the existing 10-minute query interval and rely on manual browser refresh.
- 2) Refetch all symbols on every retry interval instead of only failed symbols.
- 3) Move retry orchestration to backend before validating UX impact.
- Tradeoffs:
- 1) Frontend retry state adds timer and merge complexity in the query adapter layer.
- 2) Retry attempts are intentionally capped; unresolved errors still wait for normal refresh afterward.
- 3) Coordinating base-query updates and retry overlays requires careful reset semantics on ticker changes/new base data.
- Follow-ups:
- 1) If needed, move this policy server-side for shared retry limits and centralized observability.
- 2) Add a visible countdown timer (not just delay text) if users want second-by-second retry feedback.

### 2026-02-23 - Home selector URL-state persistence
- Phase: 0.2
- Summary: Replaced in-memory owner/account filter state on home with URL-backed query params (`owners`, `accounts`) and added canonical parsing/serialization helpers so reloads and shared links preserve the same selector scope.
- Why this approach: URL state is deterministic and shareable, while avoiding localStorage precedence conflicts between browser history and persisted filter defaults.
- Alternatives considered:
- 1) Keep selector state in local component memory only.
- 2) Persist selectors in localStorage and ignore URL.
- 3) Use both URL and localStorage with precedence rules.
- Tradeoffs:
- 1) URL write logic adds parse/sanitize code, including invalid-param fallback behavior.
- 2) Filter updates use URL replacement navigation, so each small selector change does not create a browser-history step.
- 3) Query-string normalization now enforces canonical owner/account ordering.
- Follow-ups:
- 1) If needed, extend URL state to include table sort keys once sort controls are finalized.

### 2026-02-24 - Documentation workflow finalization: one active phase + phase archive
- Phase: process
- Summary: Finalized docs governance to keep exactly one active phase board under `docs/tasks/` (`PHASE-<version>.md`), archive completed phases in `docs/PHASELOG.md`, and keep `docs/ROADMAP.md` strategic-only.
- Why this approach: It makes active execution unmistakable while preserving historical delivery context without cluttering the roadmap.
- Alternatives considered:
- 1) Keep multiple active phase-version boards in `docs/tasks/`.
- 2) Keep a separate temporary backlog file for unresolved carryover work.
- Tradeoffs:
- 1) Phase transitions now require explicit archival steps (move content into `PHASELOG.md`).
- 2) A single active board can hide medium-term queued work unless roadmap and guide entries are kept current.
- Follow-ups:
- 1) At phase close, remove the finished `docs/tasks/PHASE-<version>.md` file after archiving it in `PHASELOG.md`.
- 2) Keep roadmap updates limited to strategy shifts, not checklist-level execution state.

### 2026-02-24 - Holdings sort controls with cash pinned across sort modes
- Phase: 0.3
- Summary: Added interactive holdings sort controls for `Ticker`, `% 1D`, `Total $`, and `% of selected total`; wired sort state from `HomePage` into `buildAggregatedTableRows`; and enforced `CASH` pinning at the top independent of active sort key or direction.
- Why this approach: The comparator policy lives in `src/lib/portfolio-view.ts` so sorting behavior is deterministic and testable, while `HoldingsTable` stays responsible only for rendering controls and emitting sort intents.
- Alternatives considered:
- 1) Sort inside the table component only.
- 2) Introduce full TanStack Table sorting in this slice.
- Tradeoffs:
- 1) Sorting is currently single-column (no multi-sort stack yet).
- 2) Sort selection is in local page state, so refresh/share does not yet preserve sort preference.
- Follow-ups:
- 1) Persist sort state in URL query params alongside owner/account filters.
- 2) Extend sort controls to additional momentum windows once `1w`, `2w`, `1m`, and `ytd` fields are available.

### 2026-02-24 - URL-persisted holdings sort state
- Phase: 0.3
- Summary: Extended home URL state handling to include table sorting, adding canonical `sort`/`direction` query params and wiring `HomePage` to source sort state from URL instead of local component state.
- Why this approach: It aligns sort behavior with existing owner/account URL persistence so refresh and shared links reopen the exact same filtered and sorted view.
- Alternatives considered:
- 1) Keep sort in local page state only.
- 2) Store sort preference in localStorage independent of URL.
- Tradeoffs:
- 1) URL parsing/writing logic is more complex because sort keys are normalized through token mapping.
- 2) Query strings are slightly longer, but state is explicit and shareable.
- Follow-ups:
- 1) If needed, map sort headers to compact symbols for shorter URLs.
- 2) Consider adding an explicit "reset view" action that clears owners/accounts/sort to defaults.

### 2026-02-24 - Default owner filter fallback to `me`
- Phase: 0.3
- Summary: Updated URL filter sanitization so home defaults owner selection to `me` (instead of all owners) when `owners` query params are missing or invalid.
- Why this approach: It matches the intended personal-first startup behavior and avoids unexpectedly loading combined-owner scope on fresh visits or malformed links.
- Alternatives considered:
- 1) Keep all-owners as the default fallback.
- 2) Persist last-used owner in localStorage.
- Tradeoffs:
- 1) Fresh links without owner params now open a narrower view by default.
- 2) Users who prefer all-owners view need either explicit URL owners or a one-click filter update.
- Follow-ups:
- 1) If needed, add a quick `All Owners` preset action near filters.

### 2026-02-24 - Taxonomy metadata + theme management vertical slice
- Phase: 0.3
- Summary: Added backend-owned ticker taxonomy (`asset_type`, `strategy_bucket`, `theme`) with seed/migration support, new API endpoints for taxonomy read/write and theme CRUD, tagging-page controls for per-ticker save and theme create/rename/delete, and home-page taxonomy summary cards with unclassified fallback behavior.
- Why this approach: Putting taxonomy rules in backend keeps constraints consistent (`cash` cannot be tagged, unclassified hierarchy must stay empty, core ETFs require `broad|tech`) while keeping frontend focused on typed adapters, query hooks, and rendering.
- Alternatives considered:
- 1) Keep taxonomy in frontend/localStorage for Phase 0.3 and migrate later.
- 2) Introduce a dedicated `core_etf_style` column instead of using `theme`.
- 3) Keep themes static with no CRUD.
- Tradeoffs:
- 1) Taxonomy now depends on backend availability for edit flows.
- 2) Theme deletion currently reassigns affected tickers to unclassified (`theme_id = NULL`) without audit history.
- 3) Added API/query/component surface area increased lint/test strictness and callback memoization overhead.
- Follow-ups:
- 1) Add focused endpoint tests for taxonomy/theme API routes (happy path + validation failures).
- 2) If multi-user scope expands, replace static owner assumptions (`me`, `wife`) with DB-driven owner metadata.

### 2026-02-24 - Tagging batch-save action + CSV controls moved to bottom
- Phase: 0.3
- Summary: Added a `Save All` action in ticker taxonomy so changed rows can be saved in one pass, with per-row validation surfaced before network writes. Reordered `/tagging` so CSV import controls (and related preview/errors/warnings) render at the bottom of the workspace.
- Why this approach: Batch-saving removes repetitive row-by-row clicks while still enforcing the same taxonomy constraints used by single-row saves. Moving CSV controls below tagging/theme tools keeps metadata maintenance as the primary top-of-page workflow.
- Alternatives considered:
- 1) Keep per-row save only and skip batch actions.
- 2) Save only valid rows and silently skip invalid rows in `Save All`.
- 3) Keep CSV controls at top and only add `Save All`.
- Tradeoffs:
- 1) `Save All` currently saves sequentially through the existing mutation flow, which can trigger multiple cache invalidations for large edit sets.
- 2) Validation intentionally blocks the full batch when any changed row is invalid to avoid partial implicit outcomes.
- Follow-ups:
- 1) If large batches become common, add a backend batch taxonomy update endpoint for one request/one invalidation.

### 2026-02-24 - Tagging taxonomy grouped by type with ETF-first ordering
- Phase: 0.3
- Summary: Updated `/tagging` ticker taxonomy table ordering to group by effective `asset_type`, with `ETF` rows first, then `stock`, then unclassified/cash; ticker symbol remains alphabetical inside each group.
- Why this approach: You can focus ETF labeling/review work in one contiguous block, which is faster than scanning a pure alphabetical list.
- Alternatives considered:
- 1) Keep alphabetical ticker ordering only.
- 2) Add a manual sort toggle instead of changing default order.
- Tradeoffs:
- 1) Rows may move between groups when `asset_type` drafts are edited before save.
- 2) `Save All` submission order now follows group order (ETF-first) instead of pure ticker order.
- Follow-ups:
- 1) If needed, add a small label in the table header clarifying default grouping/sort behavior.

### 2026-02-24 - Tagging ticker alphabetical ordering + ETF-to-core normalization
- Phase: 0.3
- Summary: Switched `/tagging` taxonomy table ordering back to strict ticker alphabetical sorting and ran a one-time local DB normalization that set all current ETF rows to the `core` strategy bucket.
- Why this approach: Alphabetical ordering keeps lookup predictable while manual labeling work continues, and the ETF-to-core bulk update removes repetitive per-row bucket edits after marking ETF symbols.
- Alternatives considered:
- 1) Keep ETF-first grouped ordering.
- 2) Keep current ETF bucket values and update manually ticker-by-ticker.
- Tradeoffs:
- 1) Bulk DB normalization bypasses API-level validation flow by design (operational one-time edit), so it should be used carefully.
- 2) Future ETF imports/edits can still create non-core ETF rows unless additional automation is added.
- Follow-ups:
- 1) If this should be permanent behavior, add an explicit backend/admin endpoint for safe bulk taxonomy updates.

### 2026-02-24 - Tagging grouping clarified: ETF, stock, then unclassified (alphabetical inside group)
- Phase: 0.3
- Summary: Updated `/tagging` ordering again to group rows by effective `asset_type` in this exact order: `ETF`, `stock`, then unclassified; ticker symbols sort alphabetically within each group.
- Why this approach: This keeps ETF labeling concentrated at the top while preserving predictable ticker lookup inside each section.
- Alternatives considered:
- 1) Keep strict global ticker alphabetical order.
- 2) Keep ETF-first grouping but add a secondary manual sort toggle.
- Tradeoffs:
- 1) Rows may move between groups while unsaved `asset_type` drafts are edited.
- 2) `Save All` call order follows grouped view order (ETF section first).
- Follow-ups:
- 1) If row movement during editing feels noisy, add a lock option to keep original order until save.

### 2026-02-24 - Growth Themes table cleanup: remove `Type` column
- Phase: 0.3
- Summary: Removed the `Type` column (`system`/`custom`) from the Growth Themes table in `/tagging` while keeping existing rename/delete button guardrails for system themes.
- Why this approach: The column was redundant with button behavior and added noise to a narrow table.
- Alternatives considered:
- 1) Keep the column as-is.
- 2) Replace text with icons/badges instead of removing it.
- Tradeoffs:
- 1) Users no longer see explicit system/custom text labels in-row.
- Follow-ups:
- 1) If needed later, add a subtle lock glyph next to system theme names instead of a full column.

### 2026-02-24 - Growth Themes table sizing tweak: fill theme input column
- Phase: 0.3
- Summary: Updated Growth Themes table column sizing so the theme-name input column expands to fill available width while actions stay right-aligned in a compact column.
- Why this approach: It improves readability and editing comfort for longer theme names without widening action controls.
- Alternatives considered:
- 1) Keep previous auto-width sizing.
- 2) Set a fixed pixel width for the theme column.
- Tradeoffs:
- 1) With very narrow viewports, action buttons still reserve space and can force tighter input width.
- Follow-ups:
- 1) If mobile density becomes an issue, stack row actions under the input on small breakpoints.

### 2026-02-24 - Tagging table regrouped by strategy, then theme, then ticker
- Phase: 0.3
- Summary: Changed `/tagging` ticker ordering to `strategy_bucket` first (`core`, `growth`, then unclassified), then theme name, then ticker alphabetical. Sorting uses current draft values so unsaved edits reflow immediately.
- Why this approach: Strategy/theme grouping aligns with the way labeling work is reviewed and makes it easier to scan related positions together.
- Alternatives considered:
- 1) Keep type-first grouping (`ETF`, `stock`, unclassified).
- 2) Keep strict global ticker alphabetical order.
- Tradeoffs:
- 1) Rows can move between sections while editing strategy/theme fields before save.
- 2) `Save All` executes in grouped display order, not static import order.
- Follow-ups:
- 1) If preferred later, add a UI toggle to switch between grouped and pure alphabetical views.

### 2026-02-24 - Theme label display formatting polish
- Phase: 0.3
- Summary: Standardized Growth Theme display labels to use title-style capitalization and slash spacing (for example `drone/defense` renders as `Drone / Defense`) in tagging dropdowns and taxonomy summary cards.
- Why this approach: Theme names are still stored in normalized lowercase for rule consistency, but display formatting improves scanability without changing persisted values.
- Alternatives considered:
- 1) Store theme names in display-ready casing directly in DB.
- 2) Keep raw lowercase values everywhere.
- Tradeoffs:
- 1) Acronyms like `ai` render as `Ai` with the current generic title-case formatter.
- 2) Formatting is presentation-only, so search/validation logic must continue to use normalized raw values.
- Follow-ups:
- 1) If acronym casing matters, add a small display alias map for known tokens (`AI`, `ETF`, etc.).

### 2026-02-24 - CSV import card width consistency on `/tagging`
- Phase: 0.3
- Summary: Removed the `sm:max-w-xl` width cap from `OwnerImportForm` and made the card explicitly `w-full` so the CSV import section spans the same available width as other tagging workspace cards.
- Why this approach: The narrower import card looked visually out of place after moving CSV controls to the bottom of the page.
- Alternatives considered:
- 1) Keep the cap and only adjust internal field widths.
- 2) Apply a larger but still fixed max width.
- Tradeoffs:
- 1) Full-width cards can feel wider on large displays, but align with the surrounding table/card rhythm.
- Follow-ups:
- 1) If needed later, add responsive two-column input layout inside the card for extra-wide screens.

### 2026-02-24 - Exchange-prefix ticker normalization hardened and backfilled
- Phase: 0.3
- Summary: Replaced hardcoded venue-prefix stripping with generic exchange-prefix normalization (`EXCHANGE:SYMBOL` -> `SYMBOL`) in frontend CSV parsing and backend normalization helpers, added DB startup migration to canonicalize existing prefixed tickers, and merged duplicate ticker rows safely.
- Why this approach: It ensures prefixed symbols are cleaned both for new imports and for historical rows already persisted in SQLite, so taxonomy editing and quote lookups stay aligned on canonical tickers.
- Alternatives considered:
- 1) Keep hardcoded prefix stripping and rely on future re-imports to clean old rows.
- 2) Normalize only on read without mutating stored ticker symbols.
- Tradeoffs:
- 1) Generic prefix stripping is intentionally broader and may remove prefixes aggressively when present.
- 2) Migration merge logic adds complexity to holdings reconciliation when prefixed/canonical duplicates already coexist.
- Follow-ups:
- 1) If venue-prefixed symbols must be preserved for a subset, add an explicit allowlist bypass.

### 2026-02-24 - Strategy defaulting + stable tagging row order
- Phase: 0.3
- Summary: Updated `/tagging` taxonomy behavior so unclassified strategies default to `growth` for non-cash tickers with assigned asset types, and kept row order stable while edits are unsaved (rows no longer jump during dropdown interaction).
- Why this approach: Strategy defaulting reduces repetitive manual bucket assignment, while stable ordering improves usability when making multiple edits in sequence.
- Alternatives considered:
- 1) Keep unsaved draft-driven re-sorting and require explicit strategy selection for every ticker.
- 2) Apply one-time DB update only without changing ongoing default behavior.
- Tradeoffs:
- 1) Users can no longer persist a non-cash classified ticker with a null strategy through standard save flows.
- 2) Stable unsaved ordering means displayed grouping can temporarily differ from draft-edited values until save/refetch.
- Follow-ups:
- 1) If needed, add an explicit “Apply defaults” action so users can bulk-preview defaulted growth assignments before saving.

### 2026-02-24 - Phase rollover to 0.4 task board model
- Phase: process
- Summary: Closed Phase `0.3`, archived outcomes in `docs/PHASELOG.md`, and switched the single active phase board to `docs/tasks/PHASE-0.4.md`.
- Why this approach: It keeps one unambiguous active execution board while preserving completed-phase context in the archive.
- Alternatives considered:
- 1) Keep `PHASE-0.3.md` active until first 0.4 feature lands.
- 2) Keep both 0.3 and 0.4 boards visible during transition.
- Tradeoffs:
- 1) Immediate rollover requires opening 0.4 with planned items before implementation starts.
- 2) Some readers lose granular 0.3 checklist history in `docs/tasks`, but `PHASELOG` retains completion context.
- Follow-ups:
- 1) Keep `ROADMAP` pointers synced whenever the active phase file changes.

### 2026-02-24 - 0.4 board reset with separate future parking lot
- Phase: process
- Summary: Moved the initial Phase `0.4` candidate scope into `docs/future.md` and reset `docs/tasks/PHASE-0.4.md` to a fresh board for a new, explicitly chosen first slice.
- Why this approach: It separates speculative future ideas from active execution so the current phase board stays focused and low-noise.
- Alternatives considered:
- 1) Keep future candidates inside the active 0.4 task board.
- 2) Delay 0.4 reset until after one candidate starts implementation.
- Tradeoffs:
- 1) Teams now need to keep two files in sync when promoting a future idea into active work.
- 2) The future list is intentionally non-committal, so prioritization must be explicit before implementation.
- Follow-ups:
- 1) Promote items from `docs/future.md` into `docs/tasks/PHASE-0.4.md` only when acceptance criteria are locked.

### 2026-02-24 - Phase 0.4 v1 targets: per-slice target editing + implied portfolio target view
- Phase: 0.4
- Summary: Added portfolio target configuration for each owner/account slice (`cash/core/growth`) with backend persistence, then surfaced implied targets in Portfolio based on current owner/account filters. Tagging now includes a Targets editor with exactly one Owner and one Account selected at a time, current allocation snapshot (`$` + `%`), and strict 100% validation before save.
- What was built:
- 1) Backend: new `portfolio_targets` table and two API routes:
- `GET /api/portfolio-targets`
- `PUT /api/portfolio-targets/{owner}/{account_type}`
- 2) Frontend data layer: typed target models/parsers, target API adapter, query key, and query/mutation hooks.
- 3) Tagging UI: targets editor card with single-select owner/account controls and save workflow.
- 4) Portfolio UI: target summary card showing Actual vs Target for `Cash/Core/Growth` in both dollar and percent terms, including missing-target coverage notice.
- Why this approach: It keeps v1 target editing simple and explicit (one slice at a time) while allowing Portfolio to compute realistic multi-slice implied targets without introducing drift logic yet.
- Alternatives considered:
- 1) Store one global target profile instead of per owner/account slices.
- 2) Add default targets automatically from current allocation on first load.
- 3) Defer backend storage and keep targets only in local frontend state.
- Tradeoffs:
- 1) Without defaults, some selected slices can remain uncovered until manually configured; Portfolio now reports missing-target coverage explicitly.
- 2) Drift/gap decision logic is still intentionally deferred to v2.
- 3) A few callback handlers use `useCallback` because current lint/perf rules disallow newly-created JSX handler functions.
- Future migration notes:
- 1) v2 can add drift columns (`actual-target`) and recommendation logic on top of the current target baseline.
- 2) v2 can add target visibility/edit affordances directly in Tagging taxonomy workflows.
- 3) If owner/account dimensions become dynamic from schema, target route path params can move from literals to DB-driven identifiers.

### 2026-02-24 - Tagging workspace converted to tabs (Targets-first default)
- Phase: 0.4
- Summary: Reworked `/tagging` into a two-tab flow with `Targets` as the default active tab and the existing taxonomy/theme/import workflow moved to a second `Tagging + Import` tab.
- Why this approach: Target setting is now the primary v1 workflow, so making it the default reduces clicks while preserving the previous tooling in place.
- Alternatives considered:
- 1) Keep a single long page and only reorder sections.
- 2) Make `Tagging + Import` the default and keep targets secondary.
- Tradeoffs:
- 1) Hidden-tab content is less immediately visible, but the page is less cognitively dense.
- 2) Both tab data hooks still initialize so tab switches remain instant.
- Future migration notes:
- 1) If needed, tab selection can be URL-synced for deep-linking (`/tagging?tab=targets`).

### 2026-02-24 - Components folder restructure by domain + helpers-only local non-TSX layout
- Phase: 0.4
- Summary: Reorganized `src/components` into domain folders (`portfolio`, `tagging`, `import`, `design`), flattened standalone single-file components to `src/components/*.tsx`, and moved non-TSX feature support files into local `helpers/` directories. Shared non-TSX editor types moved to `src/helpers`.
- Why this approach: It reduces folder sprawl from one-file-per-folder patterns while still keeping multi-file feature code co-located and easier to navigate.
- Alternatives considered:
- 1) Keep one-folder-per-component pattern for every component.
- 2) Fully flatten all component files regardless of domain grouping.
- Tradeoffs:
- 1) Path churn required broad import updates.
- 2) Local hook files under feature `helpers/` prioritize layout consistency over semantic `hooks/` naming inside feature folders.
- Future migration notes:
- 1) If directory-level ownership tooling is added later, this structure already maps cleanly to domain ownership boundaries.

### 2026-02-24 - Targets editor table input placement + partial-entry submission flow
- Phase: 0.4
- Summary: Moved target inputs directly into the per-bucket table rows (between bucket label and current allocation), and changed save behavior to allow partial entry. Missing bucket percentages now auto-fill from existing saved values when present, or split the remaining percentage across blank buckets for first-time setup.
- Why this approach: It keeps editing context local to each bucket and removes unnecessary friction when users only want to change one target input.
- Alternatives considered:
- 1) Keep separate input row below the table.
- 2) Require all three fields every save.
- Tradeoffs:
- 1) Auto-fill behavior adds implicit logic, so the UI now surfaces a small note when any buckets were auto-filled.
- 2) First-time partial entries can produce fractional auto-filled percentages.
- Future migration notes:
- 1) If needed later, expose a toggle for auto-fill strategy (equal split vs fixed defaults).

### 2026-02-24 - Phase 0.5 v1 ticker targets: grouped account editing with derived canonical persistence
- Phase: 0.5
- Summary: Added ticker-target persistence and editing workflows scoped to a single owner with three account columns (`Tax`, `IRA`, `Roth`). Tickers are grouped by lowest taxonomy grouping (`ETF Broad`, `ETF Tech`, growth themes, and unclassified fallbacks). Users can edit `% of account`, `% in group`, or `$ target`; all edits derive and persist canonical `targetPctOfAccount`.
- What was built:
- 1) Backend schema/API:
- `ticker_targets` table keyed by `(portfolio_id, ticker_id)` with `target_pct_of_account`.
- `GET /api/ticker-targets/{owner}`
- `PUT /api/ticker-targets/{owner}/{account_type}/{ticker}`
- `PUT /api/ticker-targets/{owner}/{account_type}` (batch upsert for group saves)
- 2) Backend safeguards:
- held-only validation per owner/account slice (cannot target non-held tickers in v1).
- cash ticker targeting blocked.
- finite/range validation for target percentages.
- ticker symbol merge migration now preserves `ticker_targets`.
- 3) Frontend data layer:
- typed ticker-target models/parsers/adapters.
- query-key support and query/mutation hooks for single and batch writes.
- 4) Targets UI:
- new ticker-target editor section under Targets tab with grouped rows and both row-save + group-save actions.
- inline conversion logic for `% of account`, `% in group`, and `$`.
- over-allocation warning when group target exceeds 100%, while still allowing save in v1.
- Why this approach: It keeps persistence stable with one canonical value (`% of account`) while allowing users to think in relative group weights or absolute dollars. Grouping by taxonomy keeps the mental model close to allocation decisions and avoids six-way coupled inputs across accounts.
- Alternatives considered:
- 1) Persist `% within theme/group` as canonical and derive `% of account`.
- 2) Add global cross-account `$/%` calculator in v1.
- 3) Block saves when group allocation exceeds 100%.
- Tradeoffs:
- 1) v1 is intentionally held-only, so users cannot pre-target a ticker in an account where it is not yet held.
- 2) Allowing over-100% group saves keeps iteration flexible but can temporarily store non-constrained plans.
- 3) Derived fields depend on current valuation snapshot totals, so display values can shift with price movement.
- Future migration notes:
- 1) Add floating global calculator for owner-level intent (`$` and `%`) with suggested account split.
- 2) Add strict optional constraints (`warn + block`) for over-allocated group targets once plans stabilize.
- 3) Expand to watchlist/non-held targeting flow for “future position” allocations.

### 2026-02-24 - Holdings table adds `% Theme/ETF` context column
- Phase: 0.5
- Summary: Added a dedicated holdings-table column (`% Theme/ETF`) that shows context share and selected-total share in one value: `X% (Y%)`.
- What was built:
- 1) New pure helper `buildHoldingsLeadPercentByTicker` to compute row context denominators by taxonomy bucket.
- 2) Core ETF rows (`ETF Broad`/`ETF Tech`) now use combined core-ETF denominator for the leading percent.
- 3) Growth-theme rows use theme totals for the leading percent.
- 4) Holdings table now renders a new `% Theme/ETF` column with `X% (Y%)` formatting.
- 5) `% Theme/ETF` is sortable and placed as the second-to-last column (ahead of `% of selected total`).
- Why this approach: It exposes the new decision signal directly in the holdings grid without replacing existing `% of selected total` behavior or adding API changes.
- Alternatives considered:
- 1) Replace `% of selected total` with combined context format.
- 2) Put context value under ticker text instead of a new column.
- Tradeoffs:
- 1) Adds one more visible column, increasing horizontal density on smaller screens.
- 2) Context values depend on current selected rows and taxonomy quality, so unclassified/missing-price rows may show fallback/`--`.
- 3) Sorting this column is computed at table render-time from derived context data instead of backend/API-provided sort fields.
- Future migration notes:
- 1) Add optional tooltip text for denominator source (`core ETF`, theme name, or fallback bucket).
- 2) Consider sortable context column once users confirm it’s part of daily scan flow.

### 2026-02-24 - Holdings target display cleanup + lean helper split
- Phase: 0.5
- Summary: Corrected holdings target display placement and simplified calculation ownership. `Total $` is plain again, while target `%` + `$ diff` now live under `% of selected total`. `% Theme/ETF` keeps `actual (target)` with target context in parentheses.
- What was built:
- 1) Added `buildTickerTargetDollarByTicker` in `src/helpers/portfolio-targets.ts` so target-dollar multiplication lives with target logic.
- 2) Slimmed `src/lib/holdings-theme-context.ts` to context-only calculations (`actual` context percent and target context percent from provided target-dollar map).
- 3) Updated holdings table rendering:
- `% Theme/ETF`: `actual_context% (target_context%)`
- `% of selected total`: `actual_total%` plus second-line `(target_total%) $diff`
- negative `$diff` is emphasized in bright red for reduce/sell intent.
- 4) Standardized missing target fallback to `0.00%` for target percentages in both columns (instead of `--`).
- Why this approach: It keeps formulas colocated with existing target utilities, removes duplicated target derivation from context helpers, and aligns display to user intent without changing backend contracts.
- Alternatives considered:
- 1) Keep all target/context calculations inside one holdings-specific helper module.
- 2) Push this full derivation pipeline into backend response shaping.
- Tradeoffs:
- 1) Frontend still performs derived display math; this is acceptable in Phase 0.5 but may migrate server-side later for canonical recommendation workflows.
- 2) Holdings composition now orchestrates two small helper outputs instead of one all-in-one helper.
- Future migration notes:
- 1) If we later centralize recommendation math in backend, reuse this exact target-dollar + context-denominator contract as response fields to avoid UI behavior drift.

### 2026-02-24 - Remove holdings Target View sidebar card
- Phase: 0.5
- Summary: Removed the `Target View` sidebar panel from Holdings while preserving the taxonomy sidebar and all ticker-level target calculations used by the table columns.
- What was built:
- 1) Removed `PortfolioTargetSummary` rendering/loading/error states from `src/holdings.tsx`.
- 2) Removed holdings-page query wiring that only existed for that card (`usePortfolioTargetsQuery` + implied target breakdown pipeline).
- Why this approach: The card is no longer needed for the current flow, and removing it at the route-composition layer keeps UI behavior simple without impacting target math used by table cells.
- Alternatives considered:
- 1) Hide the card behind a feature flag.
- 2) Keep query/data flow and conditionally render an empty shell.
- Tradeoffs:
- 1) Existing `PortfolioTargetSummary` component remains in the codebase but is currently unused.
- Future migration notes:
- 1) If a summary panel is needed again, reintroduce it as an optional card with route-level toggling to avoid re-coupling the base holdings layout.

### 2026-02-24 - Taxonomy sidebar now shows `(current% / target%)` for every item
- Phase: 0.6
- Summary: Updated holdings taxonomy sidebar values to show both current and target context side-by-side using one denominator: selected total dollars. Every visible sidebar item now renders percent pairs as `(current% / target%)`, with missing targets shown as `0.0%`.
- What was built:
- 1) Added `buildTargetTaxonomyBreakdown` in `src/lib/taxonomy.ts` to aggregate target dollars with the same bucket rules used for current totals.
- 2) Wired target taxonomy breakdown composition in `src/holdings.tsx` using existing `targetDollarByTicker` data.
- 3) Updated `TaxonomySummary` row/header formatting in `src/components/taxonomy-summary.tsx` to display money plus paired percentages `(current% / target%)`.
- 4) Added tests for target taxonomy aggregation and sidebar rendering in:
- `src/lib/taxonomy.test.ts`
- `src/components/taxonomy-summary.test.tsx`
- Why this approach: It mirrors existing current-percent math exactly and only swaps the numerator for target dollars, keeping semantics stable and easy to reason about while targets are still being populated.
- Alternatives considered:
- 1) Use mixed denominators by section (core/growth-local for some rows, selected-total for others).
- 2) Reintroduce portfolio-slice targets to compute some rows separately from ticker targets.
- 3) Hide target percent when no target data exists.
- Tradeoffs:
- 1) If total configured targets are below selected total, the `Total` row target percent can be less than `100.0%`, which is expected but may initially look odd.
- 2) Growth themes with no explicit targets display `0.0%` target, which is clear but visually sparse until target coverage improves.
- Future migration notes:
- 1) If recommendation math moves backend-side, keep this exact denominator and bucket mapping contract to avoid UI drift.
- 2) Optional future UX: annotate denominator source in helper text/tooltip for quicker interpretation.

### 2026-02-24 - Taxonomy sidebar adds per-item signed `$ delta` beneath percentage pairs
- Phase: 0.6
- Summary: Added a second-line signed dollar delta (`target - current`) under taxonomy sidebar values so each row/header now mirrors holdings-table decision framing: first line for `%` context, second line for actionable dollar drift.
- What was built:
- 1) Added `buildSummaryDisplay` in `src/helpers/taxonomy-summary.ts` to return `valueLabel`, `deltaLabel`, and `deltaTone` from `value`, `targetValue`, and `selected total`.
- 2) Added shared sidebar delta styling helper (`summaryDeltaClassName`) with holdings-consistent semantics:
- negative delta => red + semibold
- zero/positive delta => muted
- 3) Updated `src/components/taxonomy-summary.tsx` to render two-line values for:
- all taxonomy table rows
- Core/Growth header right summaries
- 4) Added targeted tests:
- `src/helpers/taxonomy-summary.test.ts` for delta formatting/tone behavior
- expanded `src/components/taxonomy-summary.test.tsx` assertions for row/header delta lines and styling
- Why this approach: It keeps the existing `%` denominator unchanged while adding the same dollar-action signal users already use in `% of selected total`, reducing mental context switching between table and sidebar.
- Alternatives considered:
- 1) Show deltas only in row entries and keep headers one-line.
- 2) Keep sidebar percentage-only and rely on holdings table for all `$` actions.
- 3) Use bidirectional color system (green for positive) instead of holdings-consistent muted/negative-red.
- Tradeoffs:
- 1) Sidebar density increases due to two-line values.
- 2) Repeated categories (for example `Cash` appearing in two cards) now also repeat delta labels, which is accurate but visually redundant.
- Future migration notes:
- 1) If we add sidebar collapse or compact modes, keep delta line as an optional visibility toggle rather than removing the calculation.

### 2026-03-12 - Growth Themes subgroup rows now support inline rename/delete
- Phase: 0.6
- Summary: Added first-class subgroup rename/delete support in the Growth Themes manager and scoped lowercase subgroup rendering to that manager only.
- What was built:
- 1) Added backend theme-group lifecycle endpoints in `backend/app/main.py` and repository support in `backend/app/repository.py` for `PATCH /api/theme-groups/{id}` and `DELETE /api/theme-groups/{id}`.
- 2) Group deletion now clears linked ticker/watchlist `group_id` values while keeping the parent theme assignment intact, preserving targets and taxonomy intent.
- 3) Extended the taxonomy mutation layer in `src/api/taxonomy.ts`, `src/hooks/portfolio.ts`, and `src/hooks/use-tagging-workspace.ts` so group rename/delete shares the same cache invalidation path as theme changes.
- 4) Refactored the Growth Themes manager into `src/components/tagging/theme-manager.tsx` and `src/components/tagging/theme-manager-row.tsx` so subgroup rows can switch between quiet view mode and inline edit mode without growing the main component further.
- 5) Growth Themes subgroup labels now render lowercase in that table only; holdings/watchlist/category cells keep the title-cased formatter.
- Why this approach: Rename is the correct operation once tickers or watchlist rows already point at a subgroup. It preserves identity, keeps the default table quiet, and makes delete explicit instead of easy to trigger by accident.
- Alternatives considered:
- 1) Treat subgroup rename as delete-and-recreate.
- 2) Keep always-visible edit/delete controls in every subgroup row.
- 3) Lowercase subgroup labels everywhere for consistency.
- Tradeoffs:
- 1) Group delete is still immediate once triggered in edit mode; there is no extra confirmation modal.
- 2) Inline edit state is local to the manager and not shareable across tabs/routes, which is fine for this workflow.
- Future migration notes:
- 1) If theme taxonomy becomes more complex, move group lifecycle into a dedicated hook with optimistic updates instead of relying on query invalidation alone.
