# CSV Contract (Phase 0)

## Objective
Define the import format for frontend-only Phase 0 so parser behavior is deterministic.

## Input Shape (Current)
- `ticker`
- `t#`
- `i#`
- `r#`
- Optional cash-specific columns (if present): `t$`, `i$`, `r$`
- Additional columns may exist and must be ignored in Phase 0.

`t#` = taxable amount, `i#` = traditional/IRA amount, `r#` = Roth amount.
For non-cash tickers these are treated as quantity units in Phase 0.

## Parsing Rules
- Treat each input row as one ticker spread across account columns.
- Normalize to internal rows per account with non-zero values:
- `ticker=MSFT, t#=10, i#=2, r#=0` becomes two records (`tax`, `trad`).
- Internal model remains account-aware so filters can combine selections.
- UI table aggregates by ticker after applying active account filters.
- Owner is file-level metadata in Phase 0: each CSV upload is assigned to one selected owner.
- Expected user workflow: import two CSV files, one per owner.

## Account Mapping
- `t#` -> `tax`
- `i#` -> `trad`
- `r#` -> `roth`

## Cash Handling
- `cash` is treated as a valid ticker symbol in Phase 0.
- Cash values participate in allocation percentages like any holding.
- If `$` columns exist, they map to account cash amounts (`tax`, `trad`, `roth`).
- For `cash` rows, `$` columns are preferred over `#` columns.

## Asset Type Handling
- Input CSV ticker rows do not provide reliable `stock`/`etf` classification.
- Phase 0 uses manual ticker metadata tagging for `asset_type` (`stock` or `etf`).
- Until tagged, unknown tickers should be marked `unclassified` and still rendered.

## Out Of Scope (Phase 0)
- Cost basis
- Dividends
- Options / crypto
- Multi-currency
- Auto sector classification

## Validation
- Required headers: `ticker`, `t#`, `i#`, `r#`
- Missing required header: import hard-fails with clear error.
- Non-numeric account value: row-level validation error and skip that account cell.
- Empty or zero values: ignored for normalized holdings generation.
