import { describe, expect, it } from 'vitest'

import { type AggregatedTableRow } from '@/lib/portfolio-view'
import { type TickerTaxonomyItem } from '@/lib/taxonomy'

import {
  buildHoldingsLeadPercentByTicker,
  buildHoldingsTargetPercentOfContextByTicker,
} from './holdings-theme-context'

const ROWS: AggregatedTableRow[] = [
  {
    ticker: 'VTI',
    isCash: false,
    quantity: 80,
    price: 100,
    dayChangePercent: null,
    totalDollar: 8000,
    percentOfSelectedTotal: 0.072,
    valuationStatus: 'ok',
  },
  {
    ticker: 'QQQ',
    isCash: false,
    quantity: 120,
    price: 100,
    dayChangePercent: null,
    totalDollar: 12000,
    percentOfSelectedTotal: 0.108,
    valuationStatus: 'ok',
  },
  {
    ticker: 'NVDA',
    isCash: false,
    quantity: 20,
    price: 400,
    dayChangePercent: null,
    totalDollar: 8000,
    percentOfSelectedTotal: 0.072,
    valuationStatus: 'ok',
  },
  {
    ticker: 'AMD',
    isCash: false,
    quantity: 8,
    price: 1000,
    dayChangePercent: null,
    totalDollar: 8000,
    percentOfSelectedTotal: 0.072,
    valuationStatus: 'ok',
  },
  {
    ticker: 'CASH',
    isCash: true,
    quantity: null,
    price: null,
    dayChangePercent: null,
    totalDollar: 1000,
    percentOfSelectedTotal: 0.009,
    valuationStatus: 'ok',
  },
  {
    ticker: 'MISSING',
    isCash: false,
    quantity: 10,
    price: null,
    dayChangePercent: null,
    totalDollar: null,
    percentOfSelectedTotal: 0,
    valuationStatus: 'missing-price',
  },
]

const TAXONOMY_BY_TICKER: Record<string, TickerTaxonomyItem> = {
  VTI: {
    ticker: 'VTI',
    isCash: false,
    assetType: 'etf',
    strategyBucket: 'core',
    themeId: 1,
    themeName: 'broad',
  },
  QQQ: {
    ticker: 'QQQ',
    isCash: false,
    assetType: 'etf',
    strategyBucket: 'core',
    themeId: 2,
    themeName: 'tech',
  },
  NVDA: {
    ticker: 'NVDA',
    isCash: false,
    assetType: 'stock',
    strategyBucket: 'growth',
    themeId: 3,
    themeName: 'ai',
  },
  AMD: {
    ticker: 'AMD',
    isCash: false,
    assetType: 'stock',
    strategyBucket: 'growth',
    themeId: 3,
    themeName: 'ai',
  },
  MISSING: {
    ticker: 'MISSING',
    isCash: false,
    assetType: 'stock',
    strategyBucket: 'growth',
    themeId: 4,
    themeName: 'robotics',
  },
}

const TARGET_DOLLAR_BY_TICKER: Record<string, number> = {
  VTI: 4000,
  QQQ: 6000,
  NVDA: 1000,
  AMD: 500,
}

describe('buildHoldingsLeadPercentByTicker', () => {
  it('uses core ETF total for broad/tech ETFs and theme total for growth-theme stocks', () => {
    const result = buildHoldingsLeadPercentByTicker({
      rows: ROWS,
      taxonomyByTicker: TAXONOMY_BY_TICKER,
    })

    expect(result.VTI).toBeCloseTo(0.4)
    expect(result.QQQ).toBeCloseTo(0.6)
    expect(result.NVDA).toBeCloseTo(0.5)
    expect(result.AMD).toBeCloseTo(0.5)
  })

  it('returns null for cash or rows without a positive total dollar', () => {
    const result = buildHoldingsLeadPercentByTicker({
      rows: ROWS,
      taxonomyByTicker: TAXONOMY_BY_TICKER,
    })

    expect(result.CASH).toBeNull()
    expect(result.MISSING).toBeNull()
  })
})

describe('buildHoldingsTargetPercentOfContextByTicker', () => {
  it('builds target context percentages by core-ETF and growth-theme buckets', () => {
    const result = buildHoldingsTargetPercentOfContextByTicker({
      rows: ROWS,
      taxonomyByTicker: TAXONOMY_BY_TICKER,
      targetDollarByTicker: TARGET_DOLLAR_BY_TICKER,
    })

    expect(result.VTI).toBeCloseTo(0.4)
    expect(result.QQQ).toBeCloseTo(0.6)
    expect(result.NVDA).toBeCloseTo(2 / 3)
    expect(result.AMD).toBeCloseTo(1 / 3)
  })

  it('returns zero values for cash or rows without positive total dollars', () => {
    const result = buildHoldingsTargetPercentOfContextByTicker({
      rows: ROWS,
      taxonomyByTicker: TAXONOMY_BY_TICKER,
      targetDollarByTicker: TARGET_DOLLAR_BY_TICKER,
    })

    expect(result.CASH).toBe(0)
    expect(result.MISSING).toBe(0)
  })
})
