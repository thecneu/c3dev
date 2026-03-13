# Architecture Hardening Design

## Goal

Refactor the codebase in ordered, behavior-preserving slices so the current Phase 0.6 product can continue shipping while the repo becomes easier to extend for the next recommendation/intelligence phase.

## Scope

- Keep the current product surface and roadmap scope intact.
- Improve repo trust, duplication hotspots, module boundaries, contract strictness, and verification quality.
- Avoid speculative platform work, auth, database migration, or recommendation-engine product changes.

## Approaches Considered

### 1. Surgical hardening only

Fix scripts, docs, duplicated helpers, and a few oversized files without changing module layout.

- Pros: lowest churn, fastest delivery.
- Cons: leaves the current architecture bottlenecks in place and does not materially improve confidence for the next phase.

### 2. Broad refactor in shippable slices

Refactor frontend and backend architecture in ordered slices, each independently verifiable and behavior-preserving.

- Pros: improves confidence and extensibility without taking one large all-or-nothing risk.
- Cons: more total changes and more coordination across docs/tests.

### 3. Full architecture rewrite in one pass

Move immediately to feature-packaged frontend/backend architecture with aggressive code movement.

- Pros: cleanest theoretical end state.
- Cons: highest merge risk, hardest review, easiest way to introduce regressions.

## Recommendation

Use approach 2.

This keeps the refactor practical: each slice is small enough to verify, but the combined outcome is substantial enough to give the next phase a stronger base.

## Target End State

- One reliable verification path for frontend and backend.
- Frontend route/workspace layers composed from shared query/snapshot helpers instead of rebuilding portfolio derivations ad hoc.
- Backend route handlers split by feature domain with centralized error handling.
- Backend persistence split by feature modules instead of one monolithic repository file.
- Shared normalization, cache invalidation, and contract validation rules centralized once.
- Write-path API contracts fail loudly on drift instead of silently ignoring unknown fields.

## Slice Breakdown

### Slice 1: Repo Trust

- Align `README.md`, `backend/README.md`, `AGENTS.md`, roadmap references, and scripts.
- Add one blessed top-level verification command.
- Ensure documented commands match actual passing commands.

### Slice 2: Frontend Data Architecture

- Centralize ticker normalization and query option builders.
- Extract shared portfolio snapshot derivation used by holdings and target workflows.
- Reduce duplicated query/mutation wiring where repetition is mechanical.

### Slice 3: Frontend Component Architecture

- Keep route files orchestration-only.
- Push repeated state/derived-view logic into hooks or pure helpers.
- Trim low-value memoization and callback wrapping where it adds noise more than value.

### Slice 4: Backend Application Architecture

- Split FastAPI routes into feature routers.
- Add one shared exception mapping path for domain validation errors.
- Move repository responsibilities into feature modules with shared DB utilities.

### Slice 5: Backend Contracts and Reliability

- Tighten write-model validation with explicit `extra="forbid"` where appropriate.
- Add quote-request bounds and provider guardrails.
- Expand tests around validation and operational failure handling.

## Testing Strategy

- Keep TDD discipline for each slice.
- Prefer focused unit/component tests for extracted helpers and orchestration hooks.
- Run repo-level verification after each slice boundary.

## Tradeoffs

- The first slices will add some temporary indirection before all callers are moved.
- The backend split is mostly code movement, so the short-term diff will be large relative to behavioral change.
- Stricter request validation may reject payloads that previously passed silently; this is intentional.

## Migration Notes

- Any new feature work should build on the extracted helpers/modules rather than adding another direct path.
- Recommendation/intelligence work should begin only after the shared portfolio snapshot and backend route/module boundaries are stable.
