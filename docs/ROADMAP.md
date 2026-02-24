# c3 Roadmap

## Product North Star

Single portfolio operating system across owners and account types, with clear allocation views and a DCA decision helper.

## Documentation Sources

- Active phase execution board: `docs/tasks/PHASE-0.4.md`
- Future parking lot: `docs/future.md`
- Completed phase archive: `docs/PHASELOG.md`
- Implementation rationale/tutorial log: `docs/guide.md`

## Current Phase Theme (0.4)

Start Phase 0.4 with a fresh board and define the next smallest shippable slice based on immediate workflow pain points.

## Future Direction

### Phase 2 - Broader Price Context

- Expand momentum context beyond `% 1D` into additional windows (`1w`, `2w`, `1m`, `ytd`).
- Improve ranking usefulness by integrating multi-window movement into allocation review surfaces.

### Phase 3 - DCA Rules Engine v1

- Add deterministic candidate scoring for "what to buy today."
- Provide explainability for every score decision.
- Add portfolio-concentration guardrails.
- Tighten visual system integration for decision velocity.

### Phase 4+ - Platform Hardening and Data Layer Evolution

- Mature backend domain boundaries and operational readiness.
- Introduce richer provider abstraction/fallback strategy for quotes and related market data.
- Progress toward Postgres + GraphQL target architecture when product scope justifies migration cost.
