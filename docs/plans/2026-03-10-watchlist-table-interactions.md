# Watchlist Table Interactions Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a price column to the holdings watchlist, make rows delete-on-click, and add local sorting for all columns except price.

**Architecture:** Keep all behavior local to the holdings watchlist card. Reuse the existing watchlist quote map for both `%` and `$`, add lightweight local sort state/helpers inside the sidebar component, and keep the existing delete mutation path unchanged apart from moving the trigger from button click to row click.

**Tech Stack:** React 19, TypeScript, Vitest, Testing Library, Tailwind, existing TanStack Query watchlist hooks

---

### Task 1: Lock The New Watchlist Table Contract In Tests

**Files:**
- Modify: `src/components/portfolio/watchlist-card.test.tsx`

**Step 1: Write the failing test**

Add assertions for:
- headers `Ticker`, `Category`, `%`, `$`
- rendered price cell such as `$19.42`
- no `Action` header
- row click calling `onDelete` with the item id
- pressing Enter in the ticker field submitting the form
- no empty-state helper text

**Step 2: Run test to verify it fails**

Run: `bun run test -- src/components/portfolio/watchlist-card.test.tsx`

Expected:
- fail because the current table still lacks the `$` column and row-click delete behavior

**Step 3: Write minimal implementation**

Do not implement here. This task ends after the red state is confirmed.

**Step 4: Run test to verify it still fails for the expected reason**

Run: `bun run test -- src/components/portfolio/watchlist-card.test.tsx`

Expected:
- same feature-level failures, not import or runner failures

### Task 2: Implement Local Sorting And Price Display In The Watchlist Card

**Files:**
- Modify: `src/components/portfolio/watchlist-card.tsx`
- Test: `src/components/portfolio/watchlist-card.test.tsx`

**Step 1: Write the failing test**

Add or extend one focused test that:
- clicks `Ticker`, `Category`, and `%` headers
- verifies order changes as expected
- confirms `$` is not interactive/sortable

**Step 2: Run test to verify it fails**

Run: `bun run test -- src/components/portfolio/watchlist-card.test.tsx`

Expected:
- fail because sort controls/state do not exist yet

**Step 3: Write minimal implementation**

In `src/components/portfolio/watchlist-card.tsx`:
- add local sort state for `ticker`, `category`, and `percent`
- sort rows before render using:
  - `ticker`: normalized ticker text
  - `category`: formatted theme display label, empty string fallback
  - `%`: parsed numeric day-change percent with stable fallback ordering for `--`, `stale`, and `error`
- add a `$` column using the existing quote price formatted as USD or `--`
- keep `%` rendering behavior unchanged

**Step 4: Run test to verify it passes**

Run: `bun run test -- src/components/portfolio/watchlist-card.test.tsx`

Expected:
- PASS

### Task 3: Remove The Action Column And Move Delete To Row Click

**Files:**
- Modify: `src/components/portfolio/watchlist-card.tsx`
- Test: `src/components/portfolio/watchlist-card.test.tsx`

**Step 1: Write the failing test**

Add/adjust a test that:
- clicks a rendered watchlist row
- expects `onDelete` to receive that row id
- expects the `Action` column and delete button to be absent

**Step 2: Run test to verify it fails**

Run: `bun run test -- src/components/portfolio/watchlist-card.test.tsx`

Expected:
- fail because delete is still button-based

**Step 3: Write minimal implementation**

In `src/components/portfolio/watchlist-card.tsx`:
- remove the action column entirely
- make each table row clickable
- wire row click to existing `onDelete`
- guard against duplicate deletes while `deleteItemId === item.id`
- add destructive hover and pending state classes so the row clearly reads as a delete action

**Step 4: Run test to verify it passes**

Run: `bun run test -- src/components/portfolio/watchlist-card.test.tsx`

Expected:
- PASS

### Task 4: Final Verification

**Files:**
- Verify only

**Step 1: Run the focused frontend tests**

Run:

```bash
bun run test -- src/components/portfolio/watchlist-card.test.tsx
```

Expected:
- PASS

**Step 2: Run the proportional frontend verification**

Run:

```bash
bun lint
bun run build
```

Expected:
- both commands pass cleanly

**Step 3: Update docs if implementation meaningfully changes design wording**

- Only update the most recent watchlist guide entry if implementation introduces a non-trivial tradeoff beyond this approved design.

**Step 4: Commit**

Because this repository already has unrelated in-flight changes, do not create a commit unless the branch is isolated or the user explicitly asks for one.
