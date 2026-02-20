import { describe, expect, it } from 'vitest'

import { EMPTY_IMPORT_STATE, type HoldingsImportState } from './model'
import { buildPortfolioViewData } from './tables'

describe('buildPortfolioViewData', () => {
  it('always returns six owner/type tables and six summary rows', () => {
    const result = buildPortfolioViewData(EMPTY_IMPORT_STATE)

    expect(result.tables).toHaveLength(6)
    expect(result.cashSummary).toHaveLength(6)
  })

  it('excludes rows when matching dollar column is missing', () => {
    const state = buildState({
      me: [
        {
          ticker: 'AAPL',
          taxShares: 10,
          taxCash: null,
          tradShares: 2,
          tradCash: 400,
          rothShares: null,
          rothCash: null,
        },
      ],
    })

    const result = buildPortfolioViewData(state)
    const meTax = result.tables.find((table) => table.owner === 'me' && table.type === 'tax')
    const meTrad = result.tables.find((table) => table.owner === 'me' && table.type === 'trad')

    expect(meTax?.rows).toHaveLength(0)
    expect(meTrad?.rows).toHaveLength(1)
    expect(meTrad?.rows[0]?.ticker).toBe('AAPL')
  })

  it('pins cash first and sorts the rest by percent descending', () => {
    const state = buildState({
      me: [
        {
          ticker: 'MSFT',
          taxShares: 2,
          taxCash: 100,
          tradShares: null,
          tradCash: null,
          rothShares: null,
          rothCash: null,
        },
        {
          ticker: 'AAPL',
          taxShares: 5,
          taxCash: 200,
          tradShares: null,
          tradCash: null,
          rothShares: null,
          rothCash: null,
        },
        {
          ticker: 'CASH',
          taxShares: null,
          taxCash: 50,
          tradShares: null,
          tradCash: null,
          rothShares: null,
          rothCash: null,
        },
      ],
    })

    const result = buildPortfolioViewData(state)
    const meTax = result.tables.find((table) => table.owner === 'me' && table.type === 'tax')

    expect(meTax?.rows.map((row) => row.ticker)).toEqual(['CASH', 'AAPL', 'MSFT'])
    expect(meTax?.portfolioTotalDollar).toBe(350)
    expect(meTax?.rows[1]?.percentOfPortfolio).toBeCloseTo(200 / 350)
    expect(meTax?.rows[2]?.percentOfPortfolio).toBeCloseTo(100 / 350)
  })

  it('creates cash summary rows using owner/type cash totals', () => {
    const state = buildState({
      me: [
        {
          ticker: 'CASH',
          taxShares: null,
          taxCash: 123.45,
          tradShares: null,
          tradCash: 50,
          rothShares: null,
          rothCash: null,
        },
      ],
      wife: [
        {
          ticker: 'CASH',
          taxShares: null,
          taxCash: 80,
          tradShares: null,
          tradCash: null,
          rothShares: null,
          rothCash: 20,
        },
      ],
    })

    const result = buildPortfolioViewData(state)
    const meTaxCash = result.cashSummary.find((row) => row.owner === 'me' && row.type === 'tax')
    const wifeRothCash = result.cashSummary.find((row) => row.owner === 'wife' && row.type === 'roth')
    const meRothCash = result.cashSummary.find((row) => row.owner === 'me' && row.type === 'roth')

    expect(meTaxCash?.cashTotalDollar).toBe(123.45)
    expect(wifeRothCash?.cashTotalDollar).toBe(20)
    expect(meRothCash?.cashTotalDollar).toBe(0)
  })

  it('excludes non-cash tickers when amount is zero', () => {
    const state = buildState({
      me: [
        {
          ticker: 'ZERO',
          taxShares: 0,
          taxCash: 12,
          tradShares: null,
          tradCash: null,
          rothShares: null,
          rothCash: null,
        },
        {
          ticker: 'LIVE',
          taxShares: 3,
          taxCash: 33,
          tradShares: null,
          tradCash: null,
          rothShares: null,
          rothCash: null,
        },
      ],
    })

    const result = buildPortfolioViewData(state)
    const meTax = result.tables.find((table) => table.owner === 'me' && table.type === 'tax')

    expect(meTax?.rows.map((row) => row.ticker)).toEqual(['LIVE'])
  })
})

interface InputRow {
  ticker: string
  taxShares: number | null
  tradShares: number | null
  rothShares: number | null
  taxCash: number | null
  tradCash: number | null
  rothCash: number | null
}

interface InputState {
  me?: InputRow[]
  wife?: InputRow[]
}

function buildState(input: InputState): HoldingsImportState {
  return {
    bundles: {
      me: {
        owner: 'me',
        sourceFileName: 'me.csv',
        importedAtIso: '2026-02-20T00:00:00.000Z',
        rows: (input.me ?? []).map((row) => ({
          owner: 'me',
          ticker: row.ticker,
          taxShares: row.taxShares,
          tradShares: row.tradShares,
          rothShares: row.rothShares,
          taxCash: row.taxCash,
          tradCash: row.tradCash,
          rothCash: row.rothCash,
          sourceFileName: 'me.csv',
        })),
      },
      wife: {
        owner: 'wife',
        sourceFileName: 'wife.csv',
        importedAtIso: '2026-02-20T00:00:00.000Z',
        rows: (input.wife ?? []).map((row) => ({
          owner: 'wife',
          ticker: row.ticker,
          taxShares: row.taxShares,
          tradShares: row.tradShares,
          rothShares: row.rothShares,
          taxCash: row.taxCash,
          tradCash: row.tradCash,
          rothCash: row.rothCash,
          sourceFileName: 'wife.csv',
        })),
      },
    },
  }
}
