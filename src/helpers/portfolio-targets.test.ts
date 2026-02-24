import { describe, expect, it } from 'vitest'

import { buildImpliedTargetBreakdown, buildTickerTargetDollarByTicker } from './portfolio-targets'

describe('buildImpliedTargetBreakdown', () => {
  it('computes implied target dollars and percentages across selected slices', () => {
    const result = buildImpliedTargetBreakdown({
      actualByBucket: {
        cash: 20000,
        core: 80000,
        growth: 50000,
      },
      selectedAccounts: ['tax', 'trad'],
      selectedOwners: ['me'],
      selectedTotalDollar: 150000,
      sliceTotals: [
        { owner: 'me', accountType: 'tax', totalDollar: 100000 },
        { owner: 'me', accountType: 'trad', totalDollar: 50000 },
      ],
      targets: [
        { owner: 'me', accountType: 'tax', cashTargetPct: 0.10, coreTargetPct: 0.50, growthTargetPct: 0.40 },
        { owner: 'me', accountType: 'trad', cashTargetPct: 0.20, coreTargetPct: 0.60, growthTargetPct: 0.20 },
      ],
    })

    expect(result.coveredTotalDollar).toBe(150000)
    expect(result.missingSlices).toEqual([])
    expect(result.rows).toEqual([
      {
        bucket: 'cash',
        actualDollar: 20000,
        actualPercentOfSelected: 20000 / 150000,
        targetDollar: 20000,
        targetPercentOfSelected: 20000 / 150000,
      },
      {
        bucket: 'core',
        actualDollar: 80000,
        actualPercentOfSelected: 80000 / 150000,
        targetDollar: 80000,
        targetPercentOfSelected: 80000 / 150000,
      },
      {
        bucket: 'growth',
        actualDollar: 50000,
        actualPercentOfSelected: 50000 / 150000,
        targetDollar: 50000,
        targetPercentOfSelected: 50000 / 150000,
      },
    ])
  })

  it('tracks missing target slices and limits target coverage to configured slices', () => {
    const result = buildImpliedTargetBreakdown({
      actualByBucket: {
        cash: 15000,
        core: 90000,
        growth: 45000,
      },
      selectedAccounts: ['tax', 'trad'],
      selectedOwners: ['me', 'wife'],
      selectedTotalDollar: 150000,
      sliceTotals: [
        { owner: 'me', accountType: 'tax', totalDollar: 100000 },
        { owner: 'wife', accountType: 'trad', totalDollar: 50000 },
      ],
      targets: [
        { owner: 'me', accountType: 'tax', cashTargetPct: 0.10, coreTargetPct: 0.60, growthTargetPct: 0.30 },
      ],
    })

    expect(result.coveredTotalDollar).toBe(100000)
    expect(result.missingSlices).toEqual([{ owner: 'wife', accountType: 'trad' }])
    expect(result.rows[0]?.targetDollar).toBe(10000)
    expect(result.rows[1]?.targetDollar).toBe(60000)
    expect(result.rows[2]?.targetDollar).toBe(30000)

    expect(result.rows[0]?.targetPercentOfSelected).toBeCloseTo(10000 / 150000)
    expect(result.rows[1]?.targetPercentOfSelected).toBeCloseTo(60000 / 150000)
    expect(result.rows[2]?.targetPercentOfSelected).toBeCloseTo(30000 / 150000)
  })
})

describe('buildTickerTargetDollarByTicker', () => {
  it('aggregates target dollars by ticker across selected owner/account slices', () => {
    const result = buildTickerTargetDollarByTicker({
      sliceTotals: [
        { owner: 'me', accountType: 'tax', totalDollar: 100000 },
        { owner: 'me', accountType: 'trad', totalDollar: 50000 },
        { owner: 'wife', accountType: 'roth', totalDollar: 30000 },
      ],
      tickerTargets: [
        { owner: 'me', accountType: 'tax', ticker: 'VTI', targetPctOfAccount: 0.1 },
        { owner: 'me', accountType: 'trad', ticker: 'vti', targetPctOfAccount: 0.05 },
        { owner: 'me', accountType: 'tax', ticker: 'QQQ', targetPctOfAccount: 0.07 },
        { owner: 'wife', accountType: 'roth', ticker: 'QQQ', targetPctOfAccount: 0.2 },
      ],
      selectedOwners: ['me'],
      selectedAccounts: ['tax', 'trad'],
    })

    expect(result.VTI).toBeCloseTo(12500)
    expect(result.QQQ).toBeCloseTo(7000)
  })

  it('ignores targets outside selected slices or invalid target values', () => {
    const result = buildTickerTargetDollarByTicker({
      sliceTotals: [{ owner: 'me', accountType: 'tax', totalDollar: 100000 }],
      tickerTargets: [
        { owner: 'me', accountType: 'tax', ticker: 'AAPL', targetPctOfAccount: -1 },
        { owner: 'wife', accountType: 'tax', ticker: 'MSFT', targetPctOfAccount: 0.2 },
      ],
      selectedOwners: ['me'],
      selectedAccounts: ['tax'],
    })

    expect(result).toEqual({})
  })
})
