import { describe, expect, it } from 'vitest'

import { resolveTickerTargetEdit, targetDollarFromPct } from './ticker-target-editor'

describe('resolveTickerTargetEdit', () => {
  it('derives account % and $ from group % input', () => {
    const result = resolveTickerTargetEdit({
      field: 'groupPercent',
      rawValue: '25',
      accountTotalDollar: 100000,
      groupTotalDollar: 20000,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) {
      return
    }
    expect(result.targetPctOfAccount).toBeCloseTo(0.05)
    expect(result.accountPercentInput).toBe('5.00')
    expect(result.groupPercentInput).toBe('25.00')
    expect(result.targetDollarInput).toBe('5000.00')
  })

  it('derives group % and account % from dollar input', () => {
    const result = resolveTickerTargetEdit({
      field: 'targetDollar',
      rawValue: '5000',
      accountTotalDollar: 100000,
      groupTotalDollar: 20000,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) {
      return
    }
    expect(result.targetPctOfAccount).toBeCloseTo(0.05)
    expect(result.accountPercentInput).toBe('5.00')
    expect(result.groupPercentInput).toBe('25.00')
    expect(result.targetDollarInput).toBe('5000.00')
  })

  it('rejects out-of-range account %', () => {
    const result = resolveTickerTargetEdit({
      field: 'accountPercent',
      rawValue: '110',
      accountTotalDollar: 100000,
      groupTotalDollar: 20000,
    })

    expect(result.ok).toBe(false)
    if (result.ok) {
      return
    }
    expect(result.message).toContain('between 0 and 100')
  })
})

describe('targetDollarFromPct', () => {
  it('returns zero when account total is not positive', () => {
    expect(targetDollarFromPct(0.2, 0)).toBe(0)
  })
})
