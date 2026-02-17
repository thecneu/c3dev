# c3 Plan Later (Post-Foundation Roadmap)

This file holds deferred roadmap items. Work here starts only after `docs/PLAN.md` Phase 0 exit criteria are complete.

## Phase 1 (Post-Foundation)
- Expand portfolio analytics views (sector/bucket deep dives)
- Watchlist enhancements
- More robust dashboard composition and visual exploration
- Optional charting layer (Nivo candidate)
- Add cost basis fields and related P/L views
- Add Playwright E2E test suite for critical flows

## Phase 2 (Backend + Persistence)
- Optional repo evolution: migrate to monorepo layout (`apps/web`, `apps/api`) if backend complexity justifies it.
- FastAPI + Strawberry GraphQL API
- SQLite persistence for holdings, tags, mappings, and watchlist
- Sync jobs for price/provider data
- Frontend parity with phase-0 calculations before adding new analytics

## Phase 3 (Recommendation Engine)
- Hybrid scoring (allocation gap + price opportunity)
- Budget-aware ranked suggestions
- Explainability panel for every recommendation
- Policy guardrails (max position size, minimum cash, allow/deny lists)

## Multi-Agent Expansion (Deferred)
Current mode:
- Human + AI pair

Later stages:
1. Add unit-test and frontend specialist agents (Testing Agent becomes blocking for critical paths)
2. Add backend and e2e agents once API work starts
3. Add reviewer gate for medium/high-risk changes
4. Add devil's-advocate agent for schema/scoring/provider decisions

## Deferred Cross-Cutting Concerns
- Data export/import and backup workflows
- Deployment/ops hardening
- Auditing and recommendation traceability
- Paper trading loop before any live automation
