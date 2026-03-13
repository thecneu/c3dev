# Theme Group Inline Editing Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add inline rename/delete support for theme groups in the Growth Themes manager while keeping subgroup labels lowercase in that manager only.

**Architecture:** Extend the existing theme-group backend with rename and delete endpoints, surface those operations through the existing taxonomy mutation layer, and update `ThemeManager` to manage a single inline group editor state. The rest of the app continues to treat groups as optional child taxonomy labels with unchanged display rules.

**Tech Stack:** React, TypeScript, TanStack Query, Vitest, FastAPI, SQLite, unittest

---

### Task 1: Backend group lifecycle

**Files:**
- Modify: `backend/app/repository.py`
- Modify: `backend/app/main.py`
- Test: `backend/tests/test_theme_groups.py`

**Step 1: Write the failing tests**

- Add API coverage for renaming a theme group.
- Add API coverage for deleting a theme group and clearing linked ticker/watchlist `group_id` values.

**Step 2: Run the backend test file to verify it fails**

Run: `cd backend && uv run python -m unittest tests.test_theme_groups`

**Step 3: Write the minimal implementation**

- Add repository helpers for group rename and delete.
- Add FastAPI routes for patch/delete on `/api/theme-groups/{group_id}`.

**Step 4: Run the backend test file to verify it passes**

Run: `cd backend && uv run python -m unittest tests.test_theme_groups`

### Task 2: Frontend mutations and manager behavior

**Files:**
- Modify: `src/api/taxonomy.ts`
- Modify: `src/hooks/portfolio.ts`
- Modify: `src/hooks/portfolio-theme-mutations.test.tsx`
- Modify: `src/hooks/use-tagging-workspace.ts`
- Modify: `src/components/tagging/tagging-workspace-panels.tsx`
- Modify: `src/components/tagging/theme-manager.tsx`
- Test: `src/components/tagging/theme-manager.test.tsx`

**Step 1: Write the failing tests**

- Add `ThemeManager` tests for lowercase group labels in view mode.
- Add tests for click-to-edit, enter-to-save, escape-to-cancel, no-op save, and delete in edit mode.
- Add mutation tests for theme-group rename/delete invalidation.

**Step 2: Run the targeted frontend tests to verify they fail**

Run: `bun run test -- src/components/tagging/theme-manager.test.tsx src/hooks/portfolio-theme-mutations.test.tsx`

**Step 3: Write the minimal implementation**

- Add taxonomy API functions and TanStack mutations for rename/delete theme groups.
- Thread handlers and pending state through the tagging workspace.
- Update `ThemeManager` to use a single inline editor and lowercase display for manager-only group rows.

**Step 4: Run the targeted frontend tests to verify they pass**

Run: `bun run test -- src/components/tagging/theme-manager.test.tsx src/hooks/portfolio-theme-mutations.test.tsx`

### Task 3: Finish and document

**Files:**
- Modify: `docs/guide.md`
- Modify: `docs/tasks/PHASE-0.6.md`

**Step 1: Update docs**

- Add a short tutorial note for why groups now support rename/delete and why lowercase is scoped to the Growth Themes manager.

**Step 2: Run verification**

Run:
- `bun run lint`
- `cd backend && uv run ruff format .`
- `cd backend && uv run ruff check .`
- `cd backend && uv run python -m unittest tests.test_theme_groups`
- `bun run test -- src/components/tagging/theme-manager.test.tsx src/hooks/portfolio-theme-mutations.test.tsx`
