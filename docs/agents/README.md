# c3 Agent Roles

This folder defines agent responsibilities before full activation. In phase 0, these docs act as operating contracts and review checklists.

## Phase 0 Activation Policy
1. Active by default:
- Human + Implementer

2. Optional:
- Testing Agent in advisory mode (reviews risk and test gaps)
- Docs Agent in advisory mode after first page render (tutorial and rationale logging)

3. Deferred until later phases:
- Planner Agent
- Frontend Agent
- Backend Agent
- Reviewer Agent
- Devil's Advocate Agent

## Global Rules For All Agents
1. Prefer simplicity-first implementation.
2. Do not expand scope without explicit approval.
3. Require deterministic outputs for calculation-related changes.
4. Return findings with severity and concrete file-level references.
5. Respect phase boundaries in `docs/PLAN.md` and `docs/PLAN_LATER.md`.
