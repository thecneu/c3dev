import { describe, expect, it } from 'vitest'

import {
  type AggregatedTableSort,
  type PortfolioPosition,
  type PriceLookupItem,
  buildAggregatedTableRows,
  buildOwnerSummary,
} from './portfolio-view'

const LIVE_PRICE = (price: number): PriceLookupItem => ({
  price,
  source: 'live',
  dayChangePercent: null,
})

describe('buildOwnerSummary', () => {
  it('builds stable owner totals and account percentages from all positions', () => {
    const positions: PortfolioPosition[] = [
      { owner: 'me', accountType: 'tax', ticker: 'AAPL', shares: 10, cashDollar: null, isCash: false },
      { owner: 'me', accountType: 'trad', ticker: 'CASH', shares: null, cashDollar: 100, isCash: true },
      { owner: 'me', accountType: 'roth', ticker: 'CASH', shares: null, cashDollar: 200, isCash: true },
      { owner: 'wife', accountType: 'trad', ticker: 'MSFT', shares: 2, cashDollar: null, isCash: false },
    ]

    const summary = buildOwnerSummary({
      positions,
      priceByTicker: {
        AAPL: LIVE_PRICE(50),
        MSFT: LIVE_PRICE(25),
      },
    })

    const me = summary.owners.find((owner) => owner.owner === 'me')
    const wife = summary.owners.find((owner) => owner.owner === 'wife')

    expect(me?.totalDollar).toBe(800)
    expect(me?.accounts.map((account) => ({ type: account.accountType, total: account.totalDollar }))).toEqual([
      { type: 'tax', total: 500 },
      { type: 'trad', total: 100 },
      { type: 'roth', total: 200 },
    ])
    expect(me?.accounts.find((account) => account.accountType === 'tax')?.percentOfOwner).toBeCloseTo(0.625)
    expect(me?.accounts.find((account) => account.accountType === 'trad')?.percentOfOwner).toBeCloseTo(0.125)
    expect(me?.accounts.find((account) => account.accountType === 'roth')?.percentOfOwner).toBeCloseTo(0.25)
    expect(me?.accounts.find((account) => account.accountType === 'tax')?.cashTotalDollar).toBe(0)
    expect(me?.accounts.find((account) => account.accountType === 'trad')?.cashTotalDollar).toBe(100)
    expect(me?.accounts.find((account) => account.accountType === 'roth')?.cashTotalDollar).toBe(200)
    expect(me?.cashTotalDollar).toBe(300)

    expect(wife?.totalDollar).toBe(50)
    expect(wife?.accounts.find((account) => account.accountType === 'trad')?.percentOfOwner).toBe(1)
    expect(wife?.accounts.find((account) => account.accountType === 'tax')?.cashTotalDollar).toBe(0)
    expect(wife?.accounts.find((account) => account.accountType === 'trad')?.cashTotalDollar).toBe(0)
    expect(wife?.accounts.find((account) => account.accountType === 'roth')?.cashTotalDollar).toBe(0)
    expect(wife?.cashTotalDollar).toBe(0)
    expect(summary.grandTotalDollar).toBe(850)
    expect(summary.grandCashTotalDollar).toBe(300)
  })
})

describe('buildAggregatedTableRows', () => {
  it('aggregates by ticker across selected owners/accounts and pins cash first', () => {
    const positions: PortfolioPosition[] = [
      { owner: 'me', accountType: 'tax', ticker: 'AAPL', shares: 1, cashDollar: null, isCash: false },
      { owner: 'wife', accountType: 'roth', ticker: 'AAPL', shares: 2, cashDollar: null, isCash: false },
      { owner: 'me', accountType: 'tax', ticker: 'CASH', shares: null, cashDollar: 100, isCash: true },
    ]

    const result = buildAggregatedTableRows({
      positions,
      selectedOwners: ['me', 'wife'],
      selectedAccounts: ['tax', 'trad', 'roth'],
      priceByTicker: {
        AAPL: {
          price: 10,
          source: 'live',
          dayChangePercent: 2.5,
        },
      },
    })

    expect(result.rows.map((row) => row.ticker)).toEqual(['CASH', 'AAPL'])
    expect(result.rows[0]).toMatchObject({
      ticker: 'CASH',
      totalDollar: 100,
      quantity: null,
      valuationStatus: 'ok',
      dayChangePercent: null,
    })
    expect(result.rows[1]).toMatchObject({
      ticker: 'AAPL',
      totalDollar: 30,
      quantity: 3,
      valuationStatus: 'ok',
      dayChangePercent: 2.5,
    })
    expect(result.selectedTotalDollar).toBe(130)
    expect(result.rows[0]?.percentOfSelectedTotal).toBeCloseTo(100 / 130)
    expect(result.rows[1]?.percentOfSelectedTotal).toBeCloseTo(30 / 130)
  })

  it('excludes missing-price rows from denominator and marks them as missing-price', () => {
    const positions: PortfolioPosition[] = [
      { owner: 'me', accountType: 'tax', ticker: 'AAPL', shares: 2, cashDollar: null, isCash: false },
      { owner: 'me', accountType: 'tax', ticker: 'MSFT', shares: 1, cashDollar: null, isCash: false },
      { owner: 'me', accountType: 'tax', ticker: 'CASH', shares: null, cashDollar: 100, isCash: true },
    ]

    const result = buildAggregatedTableRows({
      positions,
      selectedOwners: ['me'],
      selectedAccounts: ['tax'],
      priceByTicker: {
        AAPL: {
          price: 10,
          source: 'live',
          dayChangePercent: -1.25,
        },
      },
    })

    const msft = result.rows.find((row) => row.ticker === 'MSFT')
    expect(msft?.totalDollar).toBeNull()
    expect(msft?.valuationStatus).toBe('missing-price')
    expect(msft?.percentOfSelectedTotal).toBe(0)
    expect(msft?.dayChangePercent).toBeNull()
    expect(result.selectedTotalDollar).toBe(120)
  })

  it('filters rows by selected owners and selected accounts', () => {
    const positions: PortfolioPosition[] = [
      { owner: 'me', accountType: 'tax', ticker: 'AAPL', shares: 1, cashDollar: null, isCash: false },
      { owner: 'me', accountType: 'roth', ticker: 'VOO', shares: 1, cashDollar: null, isCash: false },
      { owner: 'wife', accountType: 'tax', ticker: 'MSFT', shares: 1, cashDollar: null, isCash: false },
    ]

    const result = buildAggregatedTableRows({
      positions,
      selectedOwners: ['me'],
      selectedAccounts: ['tax'],
      priceByTicker: {
        AAPL: {
          price: 10,
          source: 'live',
          dayChangePercent: 0.5,
        },
        VOO: {
          price: 20,
          source: 'live',
          dayChangePercent: 0.2,
        },
        MSFT: {
          price: 30,
          source: 'live',
          dayChangePercent: -0.1,
        },
      },
    })

    expect(result.rows.map((row) => row.ticker)).toEqual(['AAPL'])
    expect(result.selectedTotalDollar).toBe(10)
    expect(result.rows[0]?.dayChangePercent).toBe(0.5)
  })

  it('sorts by ticker while keeping cash pinned first', () => {
    const result = buildSortingFixture({
      key: 'ticker',
      direction: 'asc',
    })

    expect(result.rows.map((row) => row.ticker)).toEqual(['CASH', 'AAPL', 'AMZN', 'GOOG', 'MSFT', 'TSLA'])
  })

  it('sorts by % 1D while keeping cash pinned first', () => {
    const result = buildSortingFixture({
      key: 'dayChangePercent',
      direction: 'desc',
    })

    expect(result.rows.map((row) => row.ticker)).toEqual(['CASH', 'GOOG', 'AAPL', 'TSLA', 'MSFT', 'AMZN'])
  })

  it('sorts by total while keeping cash pinned first', () => {
    const result = buildSortingFixture({
      key: 'totalDollar',
      direction: 'desc',
    })

    expect(result.rows.map((row) => row.ticker)).toEqual(['CASH', 'GOOG', 'AAPL', 'MSFT', 'TSLA', 'AMZN'])
  })

  it('sorts by percent while keeping cash pinned first', () => {
    const result = buildSortingFixture({
      key: 'percentOfSelectedTotal',
      direction: 'desc',
    })

    expect(result.rows.map((row) => row.ticker)).toEqual(['CASH', 'GOOG', 'AAPL', 'MSFT', 'TSLA', 'AMZN'])
  })

  it('supports ascending total sort while keeping cash pinned first', () => {
    const result = buildSortingFixture({
      key: 'totalDollar',
      direction: 'asc',
    })

    expect(result.rows.map((row) => row.ticker)).toEqual(['CASH', 'AAPL', 'MSFT', 'TSLA', 'GOOG', 'AMZN'])
  })
})

function buildSortingFixture(sort: AggregatedTableSort) {
  const positions: PortfolioPosition[] = [
    { owner: 'me', accountType: 'tax', ticker: 'AAPL', shares: 5, cashDollar: null, isCash: false },
    { owner: 'me', accountType: 'tax', ticker: 'MSFT', shares: 2, cashDollar: null, isCash: false },
    { owner: 'wife', accountType: 'roth', ticker: 'GOOG', shares: 1, cashDollar: null, isCash: false },
    { owner: 'me', accountType: 'trad', ticker: 'TSLA', shares: 4, cashDollar: null, isCash: false },
    { owner: 'wife', accountType: 'tax', ticker: 'AMZN', shares: 3, cashDollar: null, isCash: false },
    { owner: 'me', accountType: 'roth', ticker: 'CASH', shares: null, cashDollar: 500, isCash: true },
  ]

  const result = buildAggregatedTableRows({
    positions,
    selectedOwners: ['me', 'wife'],
    selectedAccounts: ['tax', 'trad', 'roth'],
    priceByTicker: {
      AAPL: { price: 20, source: 'live', dayChangePercent: 1.5 },
      AMZN: { price: null, source: 'error', dayChangePercent: null },
      GOOG: { price: 200, source: 'live', dayChangePercent: 4.1 },
      MSFT: { price: 50, source: 'live', dayChangePercent: -2.3 },
      TSLA: { price: 25, source: 'live', dayChangePercent: 0.2 },
    },
    sort,
  })

  return result
}
