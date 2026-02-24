import { describe, expect, it } from 'vitest'

import { buildSummaryDisplay } from './taxonomy-summary'

describe('buildSummaryDisplay', () => {
  it('builds value and negative delta labels', () => {
    const result = buildSummaryDisplay({
      value: 100,
      targetValue: 50,
      totalDollar: 500,
    })

    expect(result.valueLabel).toBe('$100.00 (20.0% / 10.0%)')
    expect(result.deltaLabel).toBe('-$50.00')
    expect(result.deltaTone).toBe('negative')
  })

  it('builds positive delta and default tone', () => {
    const result = buildSummaryDisplay({
      value: 120,
      targetValue: 140,
      totalDollar: 500,
    })

    expect(result.deltaLabel).toBe('+$20.00')
    expect(result.deltaTone).toBe('default')
  })

  it('returns $0.00 when target equals current', () => {
    const result = buildSummaryDisplay({
      value: 100,
      targetValue: 100,
      totalDollar: 500,
    })

    expect(result.deltaLabel).toBe('$0.00')
    expect(result.deltaTone).toBe('default')
  })
})
