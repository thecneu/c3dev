# Architecture Hardening Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Refactor the repo in ordered, behavior-preserving slices so the next recommendation/intelligence phase starts from a more reliable architecture.

**Architecture:** Execute five shippable slices in order. Start with repo trust and verification, then extract shared frontend data architecture, simplify frontend composition, split backend route/repository boundaries, and finally tighten contracts and reliability rules.

**Tech Stack:** React 19, TypeScript 5.9, Vite, Vitest, TanStack Query v5, FastAPI, SQLite, Pydantic v2, Ruff, `uv`

---

### Task 1: Track The Refactor

**Files:**
- Modify: `docs/tasks/PHASE-0.6.md`

**Step 1: Add an in-progress refactor task**

Add a task describing the architecture-hardening slices that support the current phase without changing product scope.

**Step 2: Verify wording stays phase-scoped**

Confirm the task references refactor confidence for recommendation work rather than new product features.

### Task 2: Repo Trust Slice

**Files:**
- Modify: `package.json`
- Modify: `README.md`
- Modify: `backend/README.md`
- Modify: `AGENTS.md`

**Step 1: Write failing/documentation mismatch checks mentally against current commands**

Current known mismatch:
- `bun test` fails because it runs Bun’s test runner instead of Vitest.
- frontend docs still imply `bun test` is the repo test command.
- `AGENTS.md` still references Phase 0.5.

**Step 2: Implement the minimal fixes**

- Add one top-level `check` script.
- Ensure docs point at `bun run test`.
- Add backend test command docs using `uv run python -m unittest discover -s tests`.
- Update stale phase references in `AGENTS.md`.

**Step 3: Run verification**

Run:
- `bun lint`
- `bun run test`
- `uv run python -m unittest discover -s tests`

### Task 3: Frontend Data Architecture Slice

**Files:**
- Create: `src/helpers/tickers.ts`
- Create: `src/hooks/use-portfolio-snapshot.ts`
- Modify: `src/hooks/portfolio.ts`
- Modify: `src/hooks/use-watchlist.ts`
- Modify: `src/holdings.tsx`
- Modify: `src/hooks/use-portfolio-targets-workspace.ts`
- Add/update tests near changed helpers/hooks

**Step 1: Write failing tests for shared ticker normalization and shared snapshot behavior**

Cover:
- stable uppercase dedupe/sort behavior
- snapshot derivation for positions/tickers/prices/taxonomy/owner summary

**Step 2: Run targeted tests to confirm the new tests fail**

Run the specific Vitest files for new helper/hook tests.

**Step 3: Implement minimal shared helpers/hooks**

- Move repeated ticker normalization into one helper.
- Extract a shared snapshot hook that composes portfolio view, prices, taxonomy, and owner summary.
- Refactor holdings and target workspace to consume the shared hook.

**Step 4: Run targeted tests, then `bun run test`**

### Task 4: Frontend Component Architecture Slice

**Files:**
- Modify: `src/holdings.tsx`
- Modify: `src/tagging.tsx`
- Possibly create focused composition helpers/hooks under `src/hooks/*` or `src/helpers/*`
- Add/update component tests where behavior-sensitive

**Step 1: Write failing tests only where extraction changes public component behavior**

Focus on route-level loading/error/empty behavior if affected.

**Step 2: Extract orchestration noise**

- Move repeated retry/reset handlers into smaller hooks/helpers where useful.
- Keep route files as composition-only.
- Remove low-value memoization/callbacks that no longer justify themselves after extraction.

**Step 3: Run relevant frontend tests and lint**

### Task 5: Backend Application Architecture Slice

**Files:**
- Create: `backend/app/errors.py`
- Create: `backend/app/api/*.py`
- Create: `backend/app/services` or `backend/app/repository/*` modules as needed
- Modify: `backend/app/main.py`
- Modify imports in backend tests as needed

**Step 1: Write failing backend tests only for behavior that could regress during route split**

Cover a representative validation failure path and a happy-path route.

**Step 2: Introduce shared domain error handling**

- Add a dedicated validation/domain error type.
- Add one FastAPI exception handler mapping domain validation failures to stable 422 responses.

**Step 3: Split routers by feature domain**

Suggested domains:
- portfolio
- targets
- taxonomy
- watchlist
- import
- prices

**Step 4: Keep route behavior identical and rerun backend tests**

### Task 6: Backend Persistence Split

**Files:**
- Create: `backend/app/repository/*.py`
- Modify: `backend/app/main.py`
- Modify: `backend/app/db.py` only if shared DB helpers are needed

**Step 1: Move repository code by feature, not by abstraction**

Suggested split:
- `portfolio.py`
- `targets.py`
- `taxonomy.py`
- `watchlist.py`
- `imports.py`
- `seeds.py`
- `shared.py`

**Step 2: Preserve SQL behavior**

Do not redesign storage rules in this task; move code and shared validation helpers first.

**Step 3: Run full backend tests**

### Task 7: Backend Contract and Reliability Slice

**Files:**
- Modify: `backend/app/models.py`
- Modify: `backend/app/prices.py`
- Modify relevant route or service modules
- Add/update backend tests

**Step 1: Write failing tests**

Cover:
- extra unknown fields rejected on write requests
- price endpoint request bounds
- provider failure behavior for bounded inputs

**Step 2: Implement minimal contract tightening**

- Set write models to `extra="forbid"` where the API should fail loudly.
- Add explicit symbol-count bounds for `/api/prices`.
- Keep stale/live/error behavior intact.

**Step 3: Run backend tests**

### Task 8: Documentation And Final Verification

**Files:**
- Modify: `docs/guide.md`
- Modify: `docs/tasks/PHASE-0.6.md`

**Step 1: Update tutorial log**

Document:
- what changed
- why this architecture was chosen
- alternatives considered
- tradeoffs and migration notes

**Step 2: Mark the phase board task appropriately**

**Step 3: Run final verification**

Run:
- `bun lint`
- `bun run test`
- `uv run python -m unittest discover -s tests`

**Step 4: Summarize residual risks**

Call out any deferred cleanup or remaining large files.
