# c3 Agent Playbook

## Goal

Build a portfolio intelligence web app that helps answer: "What should I buy today for DCA?" using allocation visibility, price context, and rule-based scoring.

## Phase Gate (Hard Rule)

- Phase 0 remains frontend-first validation.
- Phase 1+ allows backend implementation with FastAPI + SQLite for persistence/import/price proxy work.
- GraphQL and Postgres remain Phase 5+ targets.
- Auth service remains out of scope until production-hardening phases.

## Approved Stack

- App: React + TypeScript + Vite
- UI: Tailwind + shadcn/ui, with styling hidden in reusable UI/domain components
- Data fetching/cache: TanStack Query
- Table UX: TanStack Table
- Charts (later phases): Recharts or lightweight equivalent
- Backend (Phase 1+): Python 3.12 + FastAPI + SQLite + uv + Ruff + Pydantic v2

## React + TypeScript Rules (Hard)

- TypeScript config must keep `strict: true`; do not disable `noImplicitAny`, `strictNullChecks`, or `noUncheckedIndexedAccess`.
- `any` is forbidden in app code. Use `unknown` plus narrowing when type is not known.
- API boundary data must be validated/typed at the edge (query/mutation function) before entering UI state.
- TanStack Query calls are forbidden in page components. Pages compose feature/domain hooks only.
- `queryKey` values must come from shared key factories in `src/lib/query-keys.ts`; inline array keys are forbidden.
- Every query hook must expose a typed return (`UseQueryResult<TData, Error>` or wrapped typed object).
- Query functions must throw typed `Error` objects on non-2xx responses; returning partial error-shaped objects is forbidden.
- Mutation hooks must define `onSuccess` invalidation/update for affected query keys; missing cache update strategy is forbidden.
- Mutations with optimistic updates must implement `onMutate`, `onError` rollback, and `onSettled` revalidation together.
- Loading state must use a visual placeholder/skeleton component; raw `"Loading..."` text is forbidden.
- Error state must show a user-facing message and retry action; swallowed errors are forbidden.
- Empty state must be explicit when data length is zero; blank containers are forbidden.
- Component file size hard limit is 300 lines. Split into subcomponents/hooks before exceeding limit.
- TanStack Table column definitions must live outside page components and be strongly typed with `ColumnDef<RowType>[]`.
- Business/domain logic is forbidden inside React components; put it in `src/lib/*` or `src/domain/*`.
- Base primitives belong in `src/components/ui/*`.
- Domain/app components belong in `src/components/<component-name>/*`; files directly under `src/components` are forbidden.
- Data adapters and query hooks belong in `src/adapters/*`; networking logic inside components is forbidden.
- Non-UI logic (parsers, calculations, mappers, storage helpers) belongs in `src/lib/*`.

## Python Backend Standards (Default For Future Work)

- Use `uv` for environment/dependency management and command execution.
- Keep Python dependencies in `backend/pyproject.toml` and lock with `backend/uv.lock`.
- Use modern type syntax only:
- `X | None` (not `Optional[X]`)
- `list[str]`, `dict[str, int]` (not `List`/`Dict`)
- Avoid implicit `Any`; prefer typed dicts/models/dataclasses when structures are known.
- Use FastAPI with typed request/query/dependency signatures and `Annotated` where practical.
- Use Pydantic v2 `BaseModel` for external API contracts.
- Remove AI bloat:
- no redundant comments/docstrings
- no unnecessary abstractions
- keep functions focused and explicit
- Security defaults:
- no hardcoded secrets
- parameterized SQL only
- explicit `httpx` timeouts for all outbound requests

## Backend Review Standards (Phase 1+)

- Use the `backend-pr-review` skill for backend review tasks and run through all six lenses below.
- Async correctness:
- treat FastAPI `async def` handlers as event-loop critical paths
- do not call blocking I/O directly in async handlers (`requests`, `httpx.get`, `time.sleep`, sync DB calls, file I/O)
- use `httpx.AsyncClient` for outbound HTTP and `await` all async operations
- if blocking work is unavoidable, isolate with a thread executor boundary
- Database and transaction safety:
- wrap multi-step writes in one transaction boundary
- never delete existing rows before replacement payload is fully validated
- guard against write races where read/modify/write could interleave
- ensure `PRAGMA foreign_keys = ON` on every SQLite connection
- Input validation and edge cases:
- reject non-finite numbers (`NaN`, `Inf`) and invalid timestamps at API boundaries
- avoid silently ignored API fields unless explicitly intentional and documented
- fail fast when an import payload contains no valid rows after parsing
- Error handling:
- handle timeout, HTTP error, malformed JSON, and unexpected provider payload types
- map external failures to stable API errors (do not leak raw exception strings)
- return actionable 4xx errors for user-fixable payload issues
- Architecture and coupling:
- centralize shared constants instead of duplicating literals across modules
- keep routing thin; put business logic in repository/service layers
- avoid hardcoded owner/type lists when schema-driven data should be dynamic
- Security:
- never commit or log secrets/API tokens
- keep SQL parameterized; no SQL string concatenation with user input
- keep CORS origins explicit and environment-scoped (avoid permissive defaults outside local dev)

## UI Implementation Policy (Post Bootstrap)

- After pre-Phase-0 validation work, default to shadcn/ui primitives/components whenever practical.
- Keep Tailwind usage inside reusable components under `src/components/*`.
- Keep pages/screens focused on composition and props, not long Tailwind class strings.
- If a custom component is needed, wrap it in the same composable style as shadcn patterns.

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
- Live pricing from backend quote provider adapter (Finnhub-first in current phase)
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
- Every phase version gets its own file, including minor versions (for example `PHASE-0.2.md`).

4. Implement in vertical slices (data model -> selector/state -> UI -> tests).
5. Run relevant checks based on edit size:

- Small edits (single-line/tiny changes): skip automatic checks unless the touched area is high-risk.
- Larger edits (multi-file, refactor, feature work): run checks automatically.
- Frontend checks (default): `bun lint` only.
- Python checks (default): `uv run ruff format .` then `uv run ruff check .`.
- Do not run frontend build by default; run only when explicitly requested.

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
