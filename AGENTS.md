# c3 Agent Playbook

## Mission

Build a portfolio intelligence app that answers: "What should I buy today for DCA?"

## Scope Gate (Hard)

- Work inside the active roadmap phase only.
- Current active phase: `0.6` (`docs/ROADMAP.md`, `docs/tasks/PHASE-0.6.md`).
- Frontend-first product iteration remains default.
- Do not start Postgres/GraphQL/auth platform work in this phase.

## Current Product Scope

- Multi-owner portfolio view (single-user app).
- Account types: taxable, trad IRA, Roth (and compatible CSV aliases).
- Asset coverage: stocks + ETFs + CASH handling.
- Core views: allocation %, owner %, sector/theme strategy context.
- Price context: live/stale/error status with `% 1D`; broader momentum windows are future scope.

## Approved Stack

- Frontend: React + TypeScript + Vite
- UI: Tailwind + shadcn/ui
- Data/cache: TanStack Query
- Tables: TanStack Table
- Backend (already present): FastAPI + SQLite (phase-gated usage)

## Frontend Directory Structure (Current)

- Route components live in `src/*-page.tsx` next to `App.tsx` and `router.tsx`.
- `src/pages/*` is deprecated and should not be reintroduced.
- React hooks (`use-*`) belong in `src/hooks/*`.
- Utility/helper functions belong in `src/helpers/*`.
- Shared UI primitives remain in `src/components/ui/*`.

## Workflow For Build Requests

1. Read `docs/ROADMAP.md` and confirm task is in active phase.
2. Pick one smallest shippable slice and track it in the active board (`docs/tasks/PHASE-X.md`).
3. Implement vertically when behavior changes (data -> state/hook -> UI -> tests).
4. Run checks proportional to change size:
- Tiny/localized docs or single-line safe edits: checks optional.
- Multi-file or behavior changes: run `bun lint`, `bun run test`, and relevant targeted backend tests when backend code changes.
- Backend Python edits: `uv run ruff format .` then `uv run ruff check .`.
5. Update docs when decisions or scope change:
- `docs/guide.md`: rationale/tradeoffs for non-trivial changes.
- `docs/ROADMAP.md`: only when phase direction/progress materially changes.
6. On phase rollover, archive and clean up docs in the same change:
- Move completed phase board content into `docs/PHASELOG.md` under a new phase section.
- Remove the completed board file from `docs/tasks/`.
- Update `docs/ROADMAP.md` to point `Active phase execution board` at the new `docs/tasks/PHASE-X.md`.
- `docs/tasks/` must contain exactly one active `PHASE-*.md` file after rollover.

## Coached Implementation Mode

- When the user is in learning mode or explicitly asks to implement features themselves, default to a coached workflow instead of direct coding.
- For Phase `0.7`, the default collaboration style should be:
- 1) break feature work into small ordered task lists/slices
- 2) explain the goal, constraints, and file touchpoints for each slice
- 3) let the user implement the slice
- 4) review the user's code and decisions with risk-first feedback
- 5) only take over implementation if the user explicitly asks for direct coding
- Task lists should be concrete enough that the user can execute them without guessing architecture boundaries.
- Reviews should explain both correctness issues and design tradeoffs so the repo doubles as a learning environment.
- Keep this mode compatible with the normal phase workflow: still track slices on the active phase board, still require proportional verification, and still update docs when decisions change.

### Feature Slice Learning Loop

- Use this default loop for coached feature work unless the user asks for a different format.
- 1) Define one small slice with a clear done condition.
- 2) Name the files/layers likely to change before coding starts.
- 3) State 2-4 constraints or invariants the implementation must preserve.
- 4) Have the user predict the shape of the change before writing code.
- 5) Have the user implement the slice.
- 6) Run the smallest meaningful verification for that slice.
- 7) Review the result with risk-first feedback:
- correctness
- regressions
- architecture/layer ownership
- unnecessary complexity
- missing tests or edge cases
- 8) Have the user summarize what they learned or what surprised them.
- 9) Decide whether the next step is:
- another user patch
- a cleanup/refactor pass
- a deeper explanation
- direct takeover by the agent if explicitly requested
- Prefer slices that can be completed in one sitting and teach one main concept at a time.
- Prefer implementation tasks over passive reading tasks when the goal is understanding.
- Use explicit constraints when helpful, for example:
- "solve this with one pure helper and one test"
- "do not add a new hook for this slice"
- "keep the route thin and put the rule in the repository"
- Treat the loop as adjustable. If the user learns better with a different cadence, update the workflow instead of forcing the template.

## React + TypeScript Standards (Hard)

### Type Safety

- Keep TS strict mode enabled (`strict`, `strictNullChecks`, `noUncheckedIndexedAccess`).
- `any` is forbidden in app code. Use `unknown` with narrowing.
- Validate/parse API boundary data before it enters UI state.

### Data Access + Query Discipline

- Route components must not perform network calls directly.
- TanStack Query usage belongs in dedicated hooks (`src/hooks/*`).
- Use shared query-key factories only (`src/lib/query-keys.ts`).
- Query functions throw `Error` on non-2xx responses.
- Mutations must define cache update strategy (`setQueryData` and/or invalidation).
- Optimistic updates must include `onMutate`, rollback on `onError`, and revalidation on `onSettled`.

### Component Design

- Route components are composition/orchestration only.
- Business logic lives in `src/lib/*` as pure functions.
- Networking/parsing lives in `src/api/*`.
- Shared stateful workflows live in hooks under `src/hooks/*`.
- Use explicit loading, error, and empty states.
- Use reusable UI primitives/components; avoid long Tailwind strings in route files.

### React Best Practices

- Keep components focused: one responsibility per component/hook.
- Avoid `useMemo` and `useCallback` by default.
- Do not memoize trivial mappings/filters/sorts or inline event handlers preemptively.
- Use `useMemo` only for genuinely expensive computations or strict referential-stability requirements.
- Use `useCallback` only when function identity is required by a real consumer boundary, effect dependency, or measured rerender problem.
- Do not add memoization to satisfy stylistic lint pressure alone; adjust tooling if it conflicts with the intended React style.
- Keep effect usage minimal; avoid `useEffect` for pure derivation or synchronous calculations.
- Every effect must handle cleanup for timers/subscriptions/listeners.
- Use stable, meaningful list keys from domain IDs/tickers; never array index for reorderable data.
- Keep controlled inputs predictable; validate and normalize user input at the edge.
- Prefer composition over prop-drilling chains; lift shared state only to the nearest common parent.
- Preserve deterministic render paths: avoid hidden side effects during render.
- Accessibility is required: semantic elements, explicit labels, keyboard support, and visible focus states.

### File/Module Boundaries

- `src/components/ui/*`: base UI primitives.
- `src/components/<feature>/*`: domain/app components.
- `src/*-page.tsx`: route-level composition only (next to `App.tsx`/`router.tsx`).
- `src/api/*`: request functions, readers/parsers, API types.
- `src/hooks/*`: feature hooks, query hooks, workflow hooks, and URL-state hooks.
- `src/helpers/*`: utility/helper functions (non-hook helpers).
- `src/lib/*`: pure calculations, mappers, selectors, sort/state utilities.

### Size + Complexity Limits

- Target: keep production route/component/state-hook files under roughly 250-300 lines when practical.
- Review threshold: once a production route/component/state-hook file is above ~350 lines, consider a split before adding more behavior.
- Hard limit: 450 lines for production route/component/state-hook files unless there is a clear, documented reason to keep the file cohesive.
- Pure helper/selector modules may be longer when they remain cohesive, heavily reused, and easy to test.
- If close to the threshold, split by concern (view, state hook, pure logic, formatting, sorting, or row subcomponents).
- Existing oversized design-sandbox files should not be copied as patterns for production code.
- `src/components/design/*` is a sandbox/archive area and is intentionally exempt from production size, memoization, and optimization standards unless a file is being promoted into active product UI.

### Tailwind + shadcn Best Practices

- Keep Tailwind usage inside reusable components; route files should mostly compose components.
- Prefer shared primitives in `src/components/ui/*` before introducing custom markup.
- Use semantic design tokens (`bg-background`, `text-muted-foreground`, etc.) over hardcoded color values.
- Centralize repeated class combinations into component variants/helpers instead of copy-pasting long class strings.
- Use the project `cn` utility (or equivalent) for conditional class composition; avoid manual string concatenation.
- Keep responsive styling mobile-first and explicit (`sm`, `md`, `lg`) for layout shifts.
- Avoid dynamic class-name construction that Tailwind cannot statically detect.
- Keep spacing/typography scales consistent with existing UI primitives; do not introduce one-off visual scales casually.
- Prefer state-driven styling patterns (`data-*`, `aria-*`, variant props) over ad hoc DOM/class toggling.
- Do not use inline styles when a Tailwind/shadcn pattern can express the same behavior.

## Refactor-Informed React Guardrails

Use these defaults going forward based on what already improved reliability:

- Keep parser/reader boundaries strict (`unknown` in, typed out).
- Extract retry/backoff and similar side-effect orchestration into dedicated hooks.
- Keep table editing rules in state-logic modules/hooks, not JSX branches.
- Keep URL filter/sort state in dedicated hooks/utilities for shareable/reload-safe views.
- Centralize normalization rules (ticker formatting, CASH handling) to avoid drift.
- Prefer pure-function tests for domain logic and targeted component tests for critical UI flows.
- Ignore optimization pressure in `src/components/design/*`; sandbox explorations are not performance-tuned product code.

## Python Backend Standards (Keep These)

- Tooling/runtime: Python 3.12, `uv`, FastAPI, SQLite, Ruff, Pydantic v2.
- Dependencies live in `backend/pyproject.toml` and `backend/uv.lock`.
- Type style must stay modern and explicit:
- `X | None` instead of `Optional[X]`
- `list[str]`, `dict[str, int]` instead of `List`/`Dict`
- avoid implicit `Any`
- FastAPI handlers must use typed request/query/dependency signatures.
- Avoid AI bloat in backend code:
- no redundant comments/docstrings
- no speculative abstractions
- keep functions explicit and focused
- Security defaults:
- no hardcoded secrets
- parameterized SQL only
- explicit `httpx` timeouts for all outbound calls

### Additional Python Best Practices (Additive)

- Prefer `Decimal` for currency/value math that affects persisted financial data; avoid float-based drift in stored calculations.
- Use timezone-aware UTC timestamps for persisted/system times; do not mix naive/local datetimes in backend contracts.
- Keep API contracts explicit with `response_model` and stable status codes for success/error paths.
- Reject unknown external payload fields by default at API boundaries unless permissive behavior is intentional.
- Keep request handlers thin and deterministic; repositories/services should own business/data mutation logic.
- Add idempotency and replay safety for write endpoints where duplicate submits are plausible.
- Bound external concurrency and outbound fan-out to protect provider limits and backend stability.
- Keep startup/config loading centralized in one typed settings layer to avoid scattered `os.getenv` calls.
- Add and maintain backend tests for parsers, repository writes, and route-level critical paths before schema-affecting changes.
- Treat schema changes as migration events; do not rely on ad hoc manual DB edits for evolving production-shaped data.
- Log operational errors with stable context fields (route, owner/ticker identifiers, failure class) while never logging secrets.

## Backend Review Lenses (Use For Phase 1+ Work)

- Async correctness:
- never run blocking I/O in `async def` handlers
- use `httpx.AsyncClient` and `await` all async work
- isolate unavoidable blocking tasks behind an executor boundary
- Database and transaction safety:
- wrap multi-step writes in one transaction boundary
- never delete existing rows before replacement payload is fully validated
- guard against read/modify/write races
- ensure `PRAGMA foreign_keys = ON` per SQLite connection
- Input validation and edge cases:
- reject non-finite numbers (`NaN`, `Inf`) and invalid timestamps at API boundaries
- fail fast when import payload has zero valid rows
- do not silently ignore fields unless intentional and documented
- Error handling:
- handle timeout, HTTP error, malformed JSON, and unexpected provider payload shapes
- map external/provider failures to stable API errors
- return actionable 4xx errors for user-fixable payload issues
- Architecture and coupling:
- keep routes thin; move business logic into service/repository layers
- centralize shared constants; avoid duplicated literals
- avoid hardcoded owner/type lists when schema-driven data can be dynamic
- Security:
- never commit or log secrets/tokens
- keep CORS origins explicit and environment-scoped

## Tutorial Requirement

- Treat `docs/guide.md` as an implementation tutorial log.
- Every non-trivial change must add:
- what was built
- why this approach was chosen
- alternatives considered
- tradeoffs and future migration notes
- From Phase 4 onward, backend decisions must include schema/API reasoning and operational notes.

## Review Standard

- Be risk-first: correctness, regressions, data integrity, and missing tests.
- For reviews, report findings first (severity + file/line), then assumptions/questions.

## Done Criteria

- Scope-compliant with active phase.
- Lint/tests appropriate to change size have run.
- Query/cache behavior is explicit and typed.
- Loading/error/empty states are present where needed.
- Task board and guide updates are made when applicable.
