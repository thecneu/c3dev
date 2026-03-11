PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS owners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS portfolios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL REFERENCES owners(id),
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('taxable', 'roth', 'traditional', 'other')),
    UNIQUE(owner_id, type)
);

CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    level TEXT NOT NULL CHECK(level IN ('bucket', 'theme')),
    parent_id INTEGER REFERENCES categories(id),
    is_system INTEGER NOT NULL DEFAULT 0 CHECK(is_system IN (0, 1))
);

CREATE TABLE IF NOT EXISTS theme_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    theme_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    UNIQUE(theme_id, name)
);

CREATE TABLE IF NOT EXISTS tickers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    symbol TEXT NOT NULL UNIQUE,
    name TEXT,
    type TEXT NOT NULL CHECK(type IN ('stock', 'etf', 'crypto', 'cash')),
    asset_type TEXT CHECK(asset_type IN ('stock', 'etf')),
    bucket_id INTEGER REFERENCES categories(id),
    theme_id INTEGER REFERENCES categories(id),
    group_id INTEGER REFERENCES theme_groups(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS allocation_nodes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER NOT NULL REFERENCES portfolios(id),
    category_id INTEGER NOT NULL REFERENCES categories(id),
    parent_id INTEGER REFERENCES allocation_nodes(id),
    target_pct_of_parent REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS holdings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER NOT NULL REFERENCES portfolios(id),
    ticker_id INTEGER NOT NULL REFERENCES tickers(id),
    shares REAL NOT NULL DEFAULT 0,
    cash_dollar REAL,
    target_pct_of_node REAL,
    UNIQUE(portfolio_id, ticker_id)
);

CREATE TABLE IF NOT EXISTS portfolio_targets (
    portfolio_id INTEGER PRIMARY KEY REFERENCES portfolios(id) ON DELETE CASCADE,
    cash_target_pct REAL NOT NULL CHECK(cash_target_pct >= 0 AND cash_target_pct <= 1),
    core_target_pct REAL NOT NULL CHECK(core_target_pct >= 0 AND core_target_pct <= 1),
    growth_target_pct REAL NOT NULL CHECK(growth_target_pct >= 0 AND growth_target_pct <= 1),
    updated_at_iso TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ticker_targets (
    portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
    ticker_id INTEGER NOT NULL REFERENCES tickers(id) ON DELETE CASCADE,
    target_pct_of_account REAL NOT NULL CHECK(target_pct_of_account >= 0 AND target_pct_of_account <= 1),
    updated_at_iso TEXT NOT NULL,
    PRIMARY KEY (portfolio_id, ticker_id)
);

CREATE TABLE IF NOT EXISTS watchlist_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticker TEXT NOT NULL,
    theme_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    group_id INTEGER REFERENCES theme_groups(id) ON DELETE SET NULL,
    created_at_iso TEXT NOT NULL,
    updated_at_iso TEXT NOT NULL
);
