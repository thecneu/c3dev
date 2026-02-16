# c3 Premise

## Problem
I manage 6 portfolios across taxable and tax-advantaged accounts (mine and my wife's). On red days, decisions are slow and stressful because holdings, allocations, and cash are spread across tools.

## User
- Primary user (phase 1): me
- Secondary user (later): wife

## Core Goal
Create a portfolio intelligence workspace that makes daily capital allocation decisions easier by showing:
- What I own
- How it is allocated (by owner/type and overall)
- Where allocation gaps are
- What actions are most reasonable with available cash

## Why This Matters
- Reduce decision fatigue
- Increase buying consistency and DCA discipline
- Replace fragmented spreadsheet checks with a single trusted workflow

## Product Principles
- Learning-first development with clear explanations
- Simplicity first, then iterate
- Explainable outputs over black-box recommendations
- Incremental automation only when bottlenecks are real

## Phase 1 Scope (High-Level)
- CSV/manual holdings import
- Unified snapshot across all 6 portfolios
- Allocation visibility by filtered view and overall
- Cash position as percent
- Performance windows: day, week, 2 weeks, month, YTD
- Minimal watchlist

## View Strategy (Core Requirement)
Phase 1 uses two global multi-select filters:

1. Owner
- Me
- Wife

2. Type
- Taxable
- Roth
- Traditional

This allows combined and split views (example: Roth + Traditional only, Me only, or Me + Wife).

## Out of Scope (For Now)
- Auto trade execution
- Full transaction ledger analytics
- Public multi-user SaaS/auth
- Complex feature sprawl before core workflows are reliable

## Success Criteria
- Review all portfolios in minutes
- Identify allocation gaps without manual spreadsheet work
- Build same-day cash deployment plan with less friction
- Trust the metrics enough to support consistent action

## Constraints
- Local-first in early phases
- Single private user in phase 1
- Start with CSV/manual ingestion
- Human approval gates for major changes

## Long-Term Direction
Progression:
1. Visibility
2. Recommendations
3. Paper-trading validation
4. Constrained intelligent automation

