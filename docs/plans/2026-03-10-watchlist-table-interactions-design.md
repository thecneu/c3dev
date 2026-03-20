# Watchlist Table Interactions Design

## Summary

Update the holdings watchlist table to add a price column, remove the explicit delete action column, and make the table easier to scan and operate from the sidebar.

## Approved Behavior

- Keep the watchlist table on the holdings page.
- Columns become `Ticker / Category / % / $`.
- `$` is the last column and displays quote price only.
- `Ticker`, `Category`, and `%` are sortable.
- `$` is not sortable.
- Clicking a watchlist row deletes that item immediately with no confirmation step.
- The row should present a destructive hover state so delete-on-click is visually clear.
- Pressing Enter in the ticker input submits the watchlist form.
- Do not show empty helper text when the watchlist has no rows.

## Data Flow

- Reuse the existing watchlist quote payload already loaded for the holdings sidebar.
- Price display uses the current `price.price` value when present, otherwise `--`.
- Existing stale and error handling remains on the `%` cell.
- Existing delete mutation path remains the only delete mechanism; the trigger moves from button click to row click.

## Alternatives Considered

1. Put `Price` before `%`.
2. Keep a dedicated delete button or hover affordance.
3. Add delete confirmation.

## Why This Design

- Appending `$` last preserves the current quick-read order for ticker, category, and daily move.
- Removing the action column keeps the sidebar table compact.
- Immediate row deletion is the fastest interaction for a small watchlist, provided the destructive hover state is obvious.
- Local component sorting is sufficient here and avoids unnecessary URL-state complexity.

## Risks And Mitigations

- Row-click delete can be accidental.
  - Mitigation: strong destructive hover styling and pending/deleting state.
- Sorting logic can drift if price and label fallback rules are duplicated.
  - Mitigation: keep sort helpers local to the watchlist card and cover them with component tests.
- Removing the action column changes affordance.
  - Mitigation: tests should verify no action column remains and row click triggers deletion.
