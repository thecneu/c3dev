import { describe, expect, it } from 'vitest'

import { importHoldingsCsv } from './csv'

describe('importHoldingsCsv', () => {
  it('parses share quantity columns and dollar columns', () => {
    const csvText = [
      'ticker,t#,i#,r#,t$,i$,r$',
      'AAPL,10,2,1,2000,400,250',
    ].join('\n')

    const result = importHoldingsCsv({
      owner: 'me',
      fileName: 'holdings.csv',
      csvText,
    })

    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({
      ticker: 'AAPL',
      taxShares: 10,
      tradShares: 2,
      rothShares: 1,
      taxCash: 2000,
      tradCash: 400,
      rothCash: 250,
    })
  })

  it('uses the latest duplicate ticker row to avoid doubled quantities', () => {
    const csvText = [
      'ticker,t#,i#,r#,t$,i$,r$',
      'RKLB,10,,,1000,,',
      'RKLB,4,1,,420,80,',
    ].join('\n')

    const result = importHoldingsCsv({
      owner: 'me',
      fileName: 'holdings.csv',
      csvText,
    })

    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({
      ticker: 'RKLB',
      taxShares: 4,
      tradShares: 1,
      taxCash: 420,
      tradCash: 80,
    })
    expect(result.rowWarnings.some((warning) => warning.includes('duplicate ticker "RKLB"'))).toBe(
      true,
    )
  })

  it('normalizes exchange-prefixed tickers and deduplicates against plain symbols', () => {
    const csvText = [
      'ticker,t#,i#,r#,t$,i$,r$',
      'nysearca:sofi,10,,,1000,,',
      'SOFI,4,1,,420,80,',
    ].join('\n')

    const result = importHoldingsCsv({
      owner: 'me',
      fileName: 'holdings.csv',
      csvText,
    })

    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({
      ticker: 'SOFI',
      taxShares: 4,
      tradShares: 1,
      taxCash: 420,
      tradCash: 80,
    })
    expect(result.rowWarnings.some((warning) => warning.includes('duplicate ticker "SOFI"'))).toBe(
      true,
    )
  })
})
