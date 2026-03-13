import { describe, expect, it } from 'vitest'

import { buildNonCashTickerList, normalizeTickerList } from './tickers'

describe('normalizeTickerList', () => {
  it('trims, uppercases, deduplicates, and sorts symbols', () => {
    expect(normalizeTickerList([' nvda ', 'AAPL', '', 'nvda', ' msft '])).toEqual([
      'AAPL',
      'MSFT',
      'NVDA',
    ])
  })
})

describe('buildNonCashTickerList', () => {
  it('returns unique sorted non-cash tickers from positions', () => {
    expect(
      buildNonCashTickerList([
        {
          owner: 'me',
          accountType: 'tax',
          ticker: 'nvda',
          shares: 1,
          cashDollar: null,
          isCash: false,
        },
        {
          owner: 'me',
          accountType: 'trad',
          ticker: 'CASH',
          shares: null,
          cashDollar: 10,
          isCash: true,
        },
        {
          owner: 'wife',
          accountType: 'roth',
          ticker: ' NVDA ',
          shares: 2,
          cashDollar: null,
          isCash: false,
        },
        {
          owner: 'wife',
          accountType: 'roth',
          ticker: 'aapl',
          shares: 3,
          cashDollar: null,
          isCash: false,
        },
      ]),
    ).toEqual(['AAPL', 'NVDA'])
  })
})
