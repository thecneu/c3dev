# c3 Agent Playbook

## Goal
Build a portfolio intelligence web app that helps answer: "What should I buy today for DCA?" using allocation visibility, price context, and rule-based scoring.

## Phase Gate (Hard Rule)
- Active implementation phases are frontend-only until Phase 4.
- Before Phase 4: no backend server, no database, no GraphQL API, no auth service.
- Use local state, local JSON, and `localStorage` for persistence in Phases 0-3.
- If a requested feature needs backend earlier, provide a frontend mock adapter instead.

## Approved Stack
- App: React + TypeScript + Vite
- UI: Tailwind + shadcn/ui, with styling hidden in reusable UI/domain components
- Data fetching/cache: TanStack Query
- Table UX: TanStack Table
- Charts (later phases): Recharts or lightweight equivalent

## UI Implementation Policy (Post Bootstrap)
- After pre-Phase-0 validation work, default to shadcn/ui primitives/components whenever practical.
- Keep Tailwind usage inside reusable components under `src/components/*`.
- Keep pages/screens focused on composition and props, not long Tailwind class strings.
- If a custom component is needed, wrap it in the same composable style as shadcn patterns.

## Skill Requirement
- Use the `frontend-design` skill for all UI-related tasks (layouts, components, visual design, interaction design).

## Product Scope (Current)
- Multiple owners in portfolio data (app is still single-user)
- Multiple account types per owner (taxable, IRA, Roth, etc.)
- Holdings include stocks and ETFs
- Views and metrics:
- `% of portfolio`
- `% of owner`
- `% of sector`
- ETF subtype split (`tech` vs `broad`)
- Price change windows (`1d`, `1w`, `2w`, `1m`, `ytd`)

## Data Source Plan
- Phase 0-3:
- Import positions from CSV upload only
- Live pricing from Twelve Data (free tier) via client-side adapter with rate-limit protections
- Phase 4+:
- Move adapters behind Python + Postgres + GraphQL middle layer

## Phase 0 Confirmed Product Decisions
- CSV format is source of truth for holdings import.
- Current raw columns are wide-format (`ticker`, `t#`, `i#`, `r#`) where account values are per ticker.
- CSV may contain many extra columns; ignore all non-contract columns in Phase 0.
- One display row is an aggregated ticker across selected account filters.
- Owner dimension is required in Phase 0 filtering and aggregation.
- Owners are imported via separate CSV files (one file per owner).
- No cost basis in Phase 0.
- No dividends/options/crypto in Phase 0.
- Sector and ETF subtype tags are manual.
- Stock vs ETF classification is manual in Phase 0 via local metadata/tagging.
- Currency is USD-only in Phase 0.
- Default table sort is allocation descending.
- Sorting options required early: allocation, percent change, ticker name.
- Quote refresh target is 10 minutes (adjust later as needed).
- If live quote fetch fails, show stale cached data.

## Workflow For Every Build Request
1. Read `docs/ROADMAP.md` and stay inside the active phase.
2. Pick one smallest shippable task from that phase.
3. Update or create `docs/tasks/PHASE-X.md` with checkboxes:
- `Planned`
- `In Progress`
- `Done`
4. Implement in vertical slices (data model -> selector/state -> UI -> tests).
5. Run relevant checks (`bun lint`, `bun test`, `bun build`) when feasible.
6. Update docs:
- `docs/ROADMAP.md` progress markers
- `docs/guide.md` with rationale and tradeoffs

## Code Quality Rules
- Keep domain logic out of page components.
- Prefer typed domain models in `src/domain/*`.
- Prefer adapter interfaces in `src/adapters/*` so local and backend data sources can swap later.
- Keep table, filters, and metric calculators testable as pure functions where possible.
- Do not hardcode Tailwind utility stacks in pages; compose via reusable UI components with props.
- Folder convention:
- use `src/components/ui/*` for shadcn/base UI primitives
- use `src/components/<component-name>/*` for app/domain components
- do not place component files directly in `src/components`
- place non-UI logic (parsers, models, storage, calculations) under `src/lib/*` with simple filenames (`csv.ts`, `model.ts`, `storage.ts`) unless conflicts require namespacing
- only introduce deeper nesting in `src/lib/*` when file count or complexity justifies it

## Tutorial Requirement
- Treat `docs/guide.md` as an implementation tutorial log.
- Every non-trivial change must add:
- what was built
- why this approach was chosen
- alternatives considered
- tradeoffs and future migration notes
- From Phase 4 onward, backend decisions must include schema/API reasoning and operational notes.
