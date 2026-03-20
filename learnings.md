# Backend Learnings

This file is a teaching guide for the Python backend in this repo.

Audience: someone who already understands React and TypeScript, but is learning Python and backend development from scratch.

The goal is not just to say "what each file does." The goal is to help you build a correct mental model for how this backend works, why it is structured this way, and which Python ideas are different from JavaScript.

## Start With The Big Picture

The backend is a small FastAPI app backed by SQLite.

At a high level, the flow is:

1. The frontend sends an HTTP request.
2. A FastAPI route in `backend/app/api/*` receives it.
3. Pydantic models in `backend/app/models.py` validate the input.
4. The route calls a repository function in `backend/app/repositories/*`.
5. The repository reads or writes SQLite through `backend/app/db.py`.
6. The repository returns plain Python objects or Pydantic response models.
7. FastAPI serializes the response back to JSON.

If you come from React, this is the closest analogy:

- FastAPI routes are like server-side controllers.
- Pydantic models are like runtime-validated TypeScript interfaces or Zod schemas.
- Repository modules are like your data access layer plus domain rules.
- SQLite is the persistent source of truth.

This repo follows a strong pattern:

- routes stay thin
- validation is explicit
- normalization rules are centralized
- SQL is parameterized
- tests cover contract rules and critical flows

That is exactly the kind of backend shape you want as an app grows.

## The Backend Folder Map

### `backend/app/main.py`

This is the app entrypoint.

It does four important jobs:

1. Creates the FastAPI app.
2. Registers routers like `portfolio_router` and `watchlist_router`.
3. Sets up startup and shutdown behavior with `lifespan`.
4. Defines shared middleware and exception handling.

Why this is good:

- there is one obvious place where the application is assembled
- startup logic is centralized
- error handling is consistent across routes

### `backend/app/models.py`

This file defines the API contracts.

It contains:

- request models like `ImportOwnerRequest`
- response models like `PortfolioViewResponse`
- constrained string unions like `OwnerName`, `AccountType`, and `StrategyBucket`

Why this is good:

- input validation happens at the boundary
- invalid payloads fail early
- the rest of the app can assume data is shaped correctly

### `backend/app/db.py`

This file owns the SQLite connection and migration logic.

It does three things:

1. opens connections with sane defaults
2. loads the schema from `schema.sql`
3. applies additive migration helpers for older local databases

Why this is good:

- database setup is centralized
- foreign keys are enabled every time
- the app can evolve without telling the developer to manually edit SQLite tables

### `backend/app/schema.sql`

This is the baseline schema.

It defines the tables, constraints, and relationships.

Why this is good:

- the intended data model is visible in one place
- constraints live in the database, not only in Python
- it makes the backend more robust against bad writes

### `backend/app/settings.py`

This loads environment variables from `.env`.

The important detail is `os.environ.setdefault(...)`: it only sets a value if the environment variable does not already exist.

Why this is good:

- local development works with a `.env` file
- deployed environments can still override values normally

### `backend/app/errors.py`

This defines `DomainValidationError` and `domain_call(...)`.

The pattern here is important:

- repository functions raise `ValueError` for domain problems
- `domain_call(...)` converts those into `DomainValidationError`
- `main.py` catches `DomainValidationError` and returns HTTP 422

Why this is good:

- repository code does not need to know about HTTP
- routes stay small
- user-fixable errors map to a stable API response shape

### `backend/app/dependencies.py`

This module creates a shared `price_service`.

Think of it like:

- a singleton object
- similar to a shared `queryClient`, service instance, or app-level dependency in a TS app

### `backend/app/prices.py`

This file contains `FinnhubPriceService`.

It handles:

- calling the external Finnhub API
- caching prices in memory
- retrying timeouts
- bounding concurrency with a semaphore
- falling back to stale cached data when live fetch fails

Why this is good:

- route code does not know API details
- provider errors are normalized
- the backend is less likely to hammer the external service

### `backend/app/ticker_symbol.py`

This centralizes ticker normalization.

Example:

- `nysearca:sofi` becomes `SOFI`
- `nasdaq:vti` becomes `VTI`

Why this is good:

- one normalization rule is better than five almost-identical rules
- imported data, stored rows, and API responses stay consistent

### `backend/app/seed.py`

This stores and restores a local import snapshot in JSON.

It is mostly a developer-experience feature:

- if the DB is empty, the app can restore previous imports
- if the seed file is missing, the app can create one from the DB

Why this is good:

- local development is less fragile
- you can reset your DB without losing useful sample state

### `backend/app/api/*`

These are the HTTP route modules.

Each file groups routes by feature:

- `imports.py`
- `portfolio.py`
- `prices.py`
- `taxonomy.py`
- `watchlist.py`

This is the right granularity for a small backend.

### `backend/app/repositories/*`

These modules own most business rules and all SQL access.

This is the real heart of the backend.

Why this split is a best practice:

- routes stay focused on HTTP concerns
- repositories stay focused on data and domain rules
- testing becomes easier because logic is not trapped inside route handlers

### `backend/tests/*`

These tests verify:

- API contracts
- migrations
- taxonomy rules
- price fallback logic
- import preview behavior
- watchlist and target flows

This is a healthy test mix:

- some tests hit pure functions
- some hit repository logic
- some hit real HTTP endpoints through FastAPI's `TestClient`

## The Database Model In Plain English

The schema is relational and normalized.

That means instead of storing one giant JSON blob, the app stores related concepts in separate tables with foreign keys.

Main tables:

- `owners`: who the portfolio slice belongs to, like `me` or `wife`
- `portfolios`: account containers like taxable, traditional IRA, Roth IRA
- `tickers`: canonical ticker rows like `AAPL`, `VTI`, `CASH`
- `holdings`: joins a portfolio to a ticker, plus shares or cash dollars
- `categories`: stores strategy buckets and themes
- `theme_groups`: stores optional sub-groups under a theme
- `portfolio_targets`: target distribution by account slice
- `ticker_targets`: target percentages for specific held tickers
- `watchlist_items`: saved watchlist rows with optional theme/group tags

Why separate these tables?

- avoids duplicated owner/account/theme strings everywhere
- gives the database integrity rules through foreign keys and unique constraints
- makes updates safer and more composable

Important schema best practices already used here:

- `UNIQUE(...)` constraints prevent duplicates
- `CHECK(...)` constraints enforce legal values
- `REFERENCES ... ON DELETE ...` keeps related data consistent
- primary keys are simple integer IDs or composite keys where appropriate

## The Request Flow, Step By Step

Let us walk one request from start to finish.

### Example: `POST /api/watchlist`

Relevant files:

- `backend/app/api/watchlist.py`
- `backend/app/models.py`
- `backend/app/dependencies.py`
- `backend/app/prices.py`
- `backend/app/repositories/watchlist.py`
- `backend/app/main.py`

Flow:

1. The frontend sends JSON like `{ "ticker": "rklb" }`.
2. FastAPI validates it against `CreateWatchlistItemRequest`.
3. The route normalizes the symbol to uppercase.
4. The route asks `price_service.get_prices([normalized_ticker])` to verify the ticker is real enough to price.
5. If pricing fails, the route raises `DomainValidationError`.
6. `main.py` catches that and returns HTTP `422` with `{ "detail": "..." }`.
7. If pricing succeeds, the route calls `create_watchlist_item(payload)`.
8. The repository writes the row into SQLite.
9. The repository returns a `WatchlistItemResponse`.
10. FastAPI serializes that model into JSON.

Why the route does some work before the repository:

- the price lookup is an external HTTP concern
- the repository should stay focused on persistence and local validation

### Example: `POST /api/import-owner`

Relevant files:

- `backend/app/api/imports.py`
- `backend/app/models.py`
- `backend/app/repositories/imports_parsing.py`
- `backend/app/repositories/imports_persistence.py`
- `backend/app/repositories/portfolio_view.py`

Flow:

1. Frontend sends an owner import payload.
2. Pydantic validates the JSON and converts `importedAtIso` into a real `datetime`.
3. The route calls `domain_call(save_owner_import, payload)`.
4. `save_owner_import(...)` ensures the owner and account portfolios exist.
5. `build_import_entries(...)` normalizes tickers and turns the raw payload into per-account import entries.
6. Existing holdings for that owner's portfolios are deleted.
7. New holdings are inserted or upserted with `ON CONFLICT`.
8. The seed snapshot is updated.
9. The route returns `fetch_portfolio_view()`.

Why this is a good shape:

- parsing and validation are explicit
- the route stays tiny
- the database write logic lives in one place
- normalization happens before persistence

## The Most Important Backend Design Decisions

### 1. Thin Routers

The route files mostly do one of these:

- accept a validated request model
- call a repository function
- return a response model

That is a best practice because HTTP is only one concern.

If routes become the place where all business rules live, you get:

- duplicated logic
- hard-to-test code
- tangled dependency setup

This backend avoids that pretty well.

### 2. Runtime Validation With Pydantic

TypeScript types disappear at runtime. Python type hints also do not enforce values by themselves.

Pydantic is what makes validation real.

Example patterns used here:

- `Field(min_length=1)`
- `Field(ge=0, le=1, allow_inf_nan=False)`
- `ConfigDict(extra="forbid")`

Why these matter:

- empty strings get rejected
- percentages are constrained to `0..1`
- `NaN` and `Infinity` are rejected
- unknown fields are rejected instead of silently ignored

That last one is especially important for API durability.

### 3. Shared Normalization Rules

Ticker normalization appears in one dedicated place.

This is a real best practice because normalization drift is a quiet source of bugs.

Without a shared helper, you end up with:

- `SOFI` in one place
- `NYSEARCA:SOFI` in another
- lowercase `sofi` in a third

Then joins, dedupe, and lookups start failing for reasons that are hard to see.

### 4. Repository-Level Domain Validation

Many repository functions raise `ValueError` for domain problems:

- invalid target sums
- duplicate tickers in a batch
- assigning a group to the wrong theme
- saving a ticker target for a ticker not held in that account

That is a good design because:

- the repository owns business rules
- validation is reusable outside HTTP routes
- tests can call the repository directly

### 5. Database Constraints Plus Python Validation

The code does not trust just one layer.

It validates:

- in Pydantic
- in repository functions
- in SQL constraints

This is what good systems do.

Each layer catches a different class of mistake.

### 6. Startup Seeding And Migrations

`main.py` runs:

- `init_db()`
- `ensure_taxonomy_seeds()`
- `restore_seed_imports_if_empty()`
- `ensure_seed_snapshot_from_db()`

Why that is smart:

- a fresh local environment becomes usable automatically
- base taxonomy data exists without manual admin steps
- schema changes can roll forward old local DBs

This is not a full production migration framework, but for the current app size it is a pragmatic and solid setup.

### 7. Bounded External I/O

`FinnhubPriceService` uses:

- `httpx.AsyncClient`
- explicit timeouts
- `asyncio.Semaphore(6)`
- a local TTL cache
- stale fallback behavior

These are all signs of mature thinking.

A backend should not blast an external provider with unlimited concurrency or fail every request just because one live fetch times out.

## The API Layer, File By File

### `api/imports.py`

Responsibilities:

- preview an import before saving it
- save an owner import
- return the new portfolio view after import

Best-practice point:

- import routes do not write SQL directly

### `api/portfolio.py`

Responsibilities:

- read portfolio positions
- read and write account-level targets
- read and write ticker-level targets

Best-practice point:

- one router owns one feature surface

### `api/prices.py`

Responsibilities:

- accept a comma-separated `symbols` query param
- reject oversized requests
- call the shared async price service

Best-practice point:

- provider-protection logic belongs near the provider boundary

Python syntax note:

- `Annotated[str, Query(...)]` means "this is a string, and FastAPI should also treat it as a query parameter with this metadata"

### `api/taxonomy.py`

Responsibilities:

- fetch ticker taxonomy
- update a ticker's taxonomy
- create, rename, and delete themes
- create, rename, and delete theme groups

Best-practice point:

- this keeps tagging logic together instead of scattering theme rules across unrelated files

### `api/watchlist.py`

Responsibilities:

- list, create, update, and delete watchlist items
- validate a ticker through the price service before creation

Best-practice point:

- HTTP orchestration stays in the route
- persistence stays in the repository

## The Repository Layer, File By File

Think of repository modules as the backend equivalent of well-factored domain hooks and data utilities, except they are allowed to talk to the database.

### `repositories/shared.py`

This is a shared domain utility module.

It contains:

- constants like owner order and account order
- small dataclasses like `ImportEntry` and `PortfolioHolding`
- helper functions for:
  - ensuring owners, portfolios, and tickers exist
  - mapping account names to portfolio types
  - reading and validating taxonomy values
  - validating target percentages
  - normalizing theme names and ticker symbols

Why this exists:

- shared domain rules should not be duplicated across repository files

### `repositories/imports_parsing.py`

This file turns imported rows into normalized internal entries.

It:

- iterates through each imported row
- normalizes ticker symbols
- separates data by account type
- handles `CASH` differently from stock holdings
- detects duplicates
- rejects non-finite values

Why this split is good:

- parsing is different from persistence
- you can test parsing rules without touching the database

### `repositories/imports_persistence.py`

This writes imports into SQLite.

It:

- ensures owner and portfolios exist
- builds normalized import entries
- rejects a payload that would persist nothing
- clears existing holdings for that owner's portfolios
- inserts or updates current holdings
- updates the seed snapshot

Best-practice point:

- persistence code has one clear job

### `repositories/imports_preview.py`

This computes preview information without saving.

It:

- builds account-level summaries
- counts how many existing holdings will be replaced
- detects stale ticker targets that would no longer correspond to imported holdings
- returns sample rows for UI preview

Why this is good:

- preview logic is separated from write logic
- you can support safe reconcile flows before persistence

Python syntax note:

This file uses a set comprehension with the walrus operator:

```python
unique_tickers = {
    normalized for row in payload.rows if (normalized := _normalize_ticker_symbol(row.ticker))
}
```

What it means:

- normalize each ticker once
- keep it only if the normalized result is truthy
- put the result into a set

From a JS perspective, it is a bit like doing normalization inline during a `map` plus `filter`, except Python lets you bind the value inside the expression.

### `repositories/imports_seed.py`

This bridges database data and seed JSON snapshots.

It:

- restores seed imports into an empty DB
- builds seed payloads from current DB contents

Why this is good:

- environment bootstrapping logic stays isolated from core feature logic

### `repositories/portfolio_view.py`

This reads holdings and converts them into the API's portfolio view.

It:

- loads owners
- loads each owner's portfolios
- loads holdings per portfolio
- converts holdings into `PortfolioPositionResponse` rows

Best-practice point:

- read-shaping logic is separate from write/update logic

### `repositories/portfolio_targets.py`

This owns target-related rules and persistence.

It:

- fetches portfolio targets
- upserts portfolio targets
- fetches ticker targets
- upserts single ticker targets
- upserts ticker-target batches
- ensures ticker targets only apply to held non-cash tickers

This is a good example of repository-owned business logic.

### `repositories/taxonomy_queries.py`

This reads taxonomy data and ensures seed taxonomy exists.

It:

- ensures default bucket/theme rows exist
- fetches full ticker taxonomy
- fetches a single ticker taxonomy item

Why split queries from commands?

- reads and writes change for different reasons
- smaller modules are easier to reason about

### `repositories/taxonomy_commands.py`

This writes taxonomy-related changes.

It:

- saves ticker taxonomy
- creates, renames, and deletes themes
- creates, renames, and deletes theme groups

Important best-practice idea:

- it validates combinations before updating the DB
- for example, a group must belong to the selected theme

### `repositories/watchlist.py`

This owns watchlist persistence.

It:

- lists watchlist items
- creates a watchlist row
- updates theme/group assignments
- deletes rows

Best-practice point:

- it validates relational integrity, such as making sure a group belongs to the chosen theme

### `repositories/imports.py`, `repositories/portfolio.py`, `repositories/taxonomy.py`

These are small barrel modules.

If you know `index.ts` files in TypeScript, it is the same idea.

They re-export the public feature API so callers can import from one stable module path.

Python syntax note:

- `__all__ = [...]` defines the intended public exports of the module

## The Python Data Shapes In This Backend

This repo uses different data containers for different jobs.

That is intentional.

### 1. Pydantic models

Used for API boundaries.

Examples:

- `ImportOwnerRequest`
- `PortfolioViewResponse`
- `PriceItemResponse`

Choose Pydantic when:

- data comes from the outside world
- validation matters
- JSON serialization matters

### 2. Dataclasses

Used for lightweight internal domain objects.

Examples:

- `ImportEntry`
- `PortfolioHolding`

Choose a dataclass when:

- you want a small structured object
- you do not need heavy validation
- you want clearer code than raw tuples or dicts

### 3. `TypedDict`

Used for dict-shaped internal data where keys matter.

Example:

- `CacheEntry` in `prices.py`

Choose `TypedDict` when:

- you want dictionary ergonomics
- the shape is fixed
- you still want static typing help

### 4. `sqlite3.Row`

Used for raw DB rows.

Because `db.py` sets `connection.row_factory = sqlite3.Row`, SQL results can be accessed like:

```python
row["symbol"]
row["portfolio_type"]
```

That is much nicer than tuple-index access like `row[0]`.

## Python Syntax You Should Notice As A JS/TS Developer

These are the main syntax patterns in this backend that are either unfamiliar or subtly different from JavaScript.

### `from __future__ import annotations`

This appears at the top of many files.

It postpones evaluation of type annotations.

Why use it:

- forward references are easier
- type hints stay cheaper and more flexible
- you can refer to classes that are defined later

### `X | None`

Example:

```python
price: float | None
```

This is Python's modern union syntax.

Equivalent idea in TS:

```ts
price: number | null
```

Python uses `None` instead of `null`.

### `Literal["me", "wife"]`

Example:

```python
OwnerName = Literal["me", "wife"]
```

This is basically the Python version of:

```ts
type OwnerName = "me" | "wife";
```

### `Field(...)`

Example:

```python
ticker: str = Field(min_length=1)
```

Think of this as runtime constraints attached to a field.

It is closer to Zod metadata than plain TS typing.

### `ConfigDict(extra="forbid")`

This tells Pydantic to reject unknown fields.

That is a runtime behavior, not just a type hint.

### `with ... as ...`

Example:

```python
with get_connection() as connection:
    rows = connection.execute(...).fetchall()
```

This is a context manager.

In this codebase, it is mostly being used as a transaction boundary.

For `sqlite3.Connection`, success means commit; exception means rollback.

Do not read that as "every `with` block always closes the resource." Context-manager behavior depends on the object being used.

That is a very important Python pattern.

### Decorators like `@router.get(...)`

Example:

```python
@router.get("/portfolio-view", response_model=PortfolioViewResponse)
def get_portfolio_view() -> PortfolioViewResponse:
    return fetch_portfolio_view()
```

Decorators wrap or register functions.

Here, FastAPI reads the decorator and turns the function into an HTTP route.

### `async def` and `await`

Used for non-blocking I/O, mainly in price fetching.

Examples:

- `async def get_prices(...)`
- `await price_service.get_prices(...)`
- `async with self._request_semaphore`

In this backend:

- HTTP calls are async
- most SQLite repository functions are sync

That is a reasonable split for the current app size.

### `@asynccontextmanager`

Used in `main.py` for app lifespan.

This lets one function describe both startup and shutdown:

```python
@asynccontextmanager
async def lifespan(_app: FastAPI):
    ...
    try:
        yield
    finally:
        await price_service.aclose()
```

Think of `yield` here as the point where the app is "running".

Before `yield` is startup.
After `yield` is teardown.

### List comprehensions and set comprehensions

Examples:

```python
[symbol for symbol in symbols.split(",") if symbol.strip()]
```

```python
{str(column["name"]) for column in columns}
```

These are very common in Python and worth getting comfortable with.

### The walrus operator `:=`

Example:

```python
if (normalized := _normalize_ticker_symbol(row.ticker)):
```

It means "assign this value as part of the expression."

Use it when it genuinely improves clarity, not as a trick.

### Keyword-only arguments with `*`

Example:

```python
def upsert_portfolio_target(
    *,
    owner: OwnerName,
    account_type: AccountType,
    ...
) -> PortfolioTargetItemResponse:
```

Everything after `*` must be passed by name.

That is similar to preferring an options object in JS for clarity, except Python enforces the named-argument call style directly.

### Positional-only arguments with `/`

Example:

```python
def domain_call(fn: Callable[P, R], /, *args: P.args, **kwargs: P.kwargs) -> R:
```

Everything before `/` must be passed positionally.

This is uncommon in beginner Python, but good to recognize.

### `*args` and `**kwargs`

These mean:

- `*args`: extra positional arguments
- `**kwargs`: extra keyword arguments

In `domain_call(...)`, they are used to forward any function call shape through the wrapper.

### `ParamSpec` and `TypeVar`

These appear in `errors.py`.

They preserve the wrapped function's type signature.

If you know TS generics, this is the same family of idea: generic typing over a function shape.

### `dataclass(slots=True)`

Example:

```python
@dataclass(slots=True)
class ImportEntry:
    symbol: str
    shares: float
    cash_dollar: float | None
    reported_value: float
```

This gives you a lightweight structured class.

`slots=True` reduces some object overhead and prevents arbitrary new attributes from being added.

### `TypedDict`

Example:

```python
class CacheEntry(TypedDict):
    price: float
    ...
```

It means "this dict has a known shape."

That is useful when you want dict behavior but still want static typing help.

### `cursor.lastrowid`

When SQLite inserts a row with an autoincrement integer primary key, `lastrowid` lets you read the inserted ID.

### `fetchone()` and `fetchall()`

These are common DB cursor methods:

- `fetchone()` returns one row or `None`
- `fetchall()` returns a list of rows

### `raise ... from exc`

Example:

```python
raise ValueError("Theme already exists.") from exc
```

This preserves exception chaining.

It is the Python way of saying "this higher-level error was caused by that lower-level error."

## FastAPI Ideas That Are Worth Learning

### Request parsing is automatic

If a route says:

```python
def post_theme(payload: ThemeUpsertRequest) -> ThemeOptionResponse:
```

FastAPI will:

- read JSON from the request body
- validate it against `ThemeUpsertRequest`
- pass the parsed model into the function

### Response validation is also automatic

If a route declares:

```python
@router.get("/watchlist", response_model=WatchlistItemsResponse)
```

FastAPI validates and serializes the response shape too.

That is very useful because the backend cannot quietly drift from its own API contract.

### Sync routes and async routes can coexist

This repo uses both:

- `def` for mostly local synchronous work
- `async def` for routes that await network I/O

That is a normal FastAPI pattern.

## SQLite Patterns That Matter

### Parameterized queries

This codebase uses:

```python
connection.execute(
    "SELECT id FROM owners WHERE name = ?",
    (owner_name,),
)
```

Never interpolate user input into SQL strings.

This is both a security and correctness best practice.

### `ON CONFLICT`

SQLite supports upsert behavior.

Example:

```sql
INSERT INTO portfolio_targets (...)
VALUES (...)
ON CONFLICT(portfolio_id)
DO UPDATE SET ...
```

This is cleaner and safer than "check if exists, then insert or update" in separate steps.

### Foreign keys are not automatic in SQLite

That is why `get_connection()` runs:

```python
connection.execute("PRAGMA foreign_keys = ON;")
```

That line matters.

Without it, SQLite will not fully enforce relational integrity.

### Pragmatic migration strategy

`init_db()` first runs the full schema, then applies migration helpers like:

- `migrate_tickers_table(...)`
- `migrate_watchlist_tables(...)`
- `migrate_ticker_symbols(...)`

That is a pragmatic pattern for a small app:

- baseline schema lives in SQL
- Python handles local evolution and data repair

## A Few Especially Good Patterns In This Codebase

### Central error mapping

`ValueError` inside the domain layer becomes HTTP `422` through one shared path.

This is cleaner than having each route repeat:

- `try`
- `except ValueError`
- `raise HTTPException(...)`

### UTC-aware timestamps

The backend uses:

```python
datetime.now(tz=UTC).isoformat()
```

That is the right habit.

Use timezone-aware UTC timestamps for system data.

### Tests use isolated temporary databases

Many tests do:

```python
with tempfile.TemporaryDirectory() as temp_dir:
    db_path = Path(temp_dir) / "test.sqlite3"
    with patch("app.db.DB_PATH", db_path):
        init_db()
```

This is excellent practice.

Every test gets a clean database and does not depend on your real local app state.

### Repository functions are easy to call directly in tests

That is a sign of good boundaries.

It means the logic is not trapped inside HTTP layers.

## Things You Might Miss If You Only Know JS

### `None` is its own thing

Python uses `None`, not `null` or `undefined`.

You will see lots of checks like:

- `if row is None:`
- `if value is not None:`

Use `is None` and `is not None`, not `== None`.

### Indentation is syntax

This sounds obvious, but it matters more than braces in JS.

A mis-indented block changes the program.

### Exceptions are normal control flow for invalid operations

Python code often signals domain failure with `raise ValueError(...)`.

That is normal.

In this repo, exceptions are part of the backend design.

### Mutation is common and explicit

Example from `imports_seed.py`:

```python
row.ticker = _normalize_ticker_symbol(row.ticker)
```

Python code often mutates model instances directly when it is clear and local.

### Modules are a big organizational unit

In JS you may think first in terms of classes.

In this backend, modules plus plain functions do most of the work.

That is a very Pythonic style.

## The Tests As Learning Material

If you want to learn the backend actively, the tests are a great next step.

Good files to study in order:

1. `backend/tests/test_api_contracts.py`
2. `backend/tests/test_watchlist.py`
3. `backend/tests/test_import_preview.py`
4. `backend/tests/test_ticker_targets.py`
5. `backend/tests/test_db_ticker_symbol_migration.py`
6. `backend/tests/test_prices.py`

Why these are useful:

- they show expected behavior
- they show how to set up isolated DB state
- they reveal which domain rules matter most

## How I Would Learn Python Development In This Repo

Here is the study path I would use with you.

### Phase 1: Read and trace

Read these files in order:

1. `backend/app/main.py`
2. `backend/app/models.py`
3. `backend/app/api/watchlist.py`
4. `backend/app/repositories/watchlist.py`
5. `backend/app/db.py`
6. `backend/tests/test_watchlist.py`

Goal:

- understand one full CRUD flow end to end

### Phase 2: Learn validation and typing

Read:

1. `backend/app/models.py`
2. `backend/app/errors.py`
3. `backend/tests/test_api_contracts.py`

Goal:

- understand how runtime validation and domain errors work

### Phase 3: Learn DB and normalization rules

Read:

1. `backend/app/schema.sql`
2. `backend/app/ticker_symbol.py`
3. `backend/app/repositories/shared.py`
4. `backend/tests/test_ticker_normalization.py`

Goal:

- understand how data stays canonical

### Phase 4: Learn async I/O

Read:

1. `backend/app/prices.py`
2. `backend/app/api/prices.py`
3. `backend/tests/test_prices.py`

Goal:

- understand `async def`, `await`, caching, and provider protection

### Phase 5: Learn more advanced domain rules

Read:

1. `backend/app/repositories/imports_parsing.py`
2. `backend/app/repositories/imports_preview.py`
3. `backend/app/repositories/portfolio_targets.py`
4. `backend/app/repositories/taxonomy_commands.py`
5. related tests

Goal:

- understand how backend code expresses business rules cleanly

## Small Exercises I Would Give You

These are good beginner exercises in this exact repo.

1. Add one new validated field to a Pydantic request model and trace how the route and tests change.
2. Add a tiny pure helper function in a repository module and write a direct unit test for it.
3. Add one new watchlist validation rule and make the route test assert the `422` message.
4. Add one read-only endpoint and make it return a typed `response_model`.
5. Read one SQL query and explain out loud which table each column is coming from.

## Final Mental Model

If you remember only one thing, remember this:

The backend is a pipeline of trust boundaries.

- FastAPI receives HTTP.
- Pydantic validates shape.
- repositories apply domain rules.
- SQLite enforces relational integrity.
- response models define what leaves the server.

That layering is why the code feels stable.

This is already a good backend to learn from because it prefers:

- plain functions over over-engineering
- explicit contracts over guesswork
- centralized rules over duplication
- tested behavior over implied behavior

If you want, the next step can be a second learning file where I walk you through one backend feature line by line, almost like a private lesson, starting with the watchlist flow or the import flow.
