# c3 Backend (Phase 1)

Requires `Python 3.12` and `uv`.
If `uv` is missing, install it with `python3 -m pip install --user uv`.

## Run

```bash
cd backend
uv lock
uv sync --dev
uv run uvicorn app.main:app --reload
```

The SQLite database file is created at `backend/c3.sqlite3` on startup.

## Environment Variables

- Create `backend/.env` (you can copy `backend/.env.example`).
- Variables from `backend/.env` are loaded automatically on backend startup.
- `FINNHUB_API_KEY`: required for live quotes on `/api/prices`.

## Endpoints

- `GET /health`
- `GET /api/portfolio-view`
- `POST /api/import-owner/preview`
- `POST /api/import-owner`
- `GET /api/prices?symbols=AAPL,MSFT`

## Lint and Format

```bash
uv run ruff check .
uv run ruff format .
```

## Python Backend Standards

- Use `uv` for dependency management and command execution.
- Keep dependencies in `pyproject.toml`; do not add `requirements*.txt`.
- Use modern typing syntax (`X | None`, `list[str]`, `dict[str, int]`).
- Use FastAPI + Pydantic v2 models for request/response boundaries.
- Use parameterized SQL and explicit `httpx` timeouts for outbound calls.
