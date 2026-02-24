import { describe, expect, it } from 'vitest'

import { type AggregatedTableRow } from '@/lib/portfolio-view'

import {
  type TickerTaxonomyItem,
  buildTargetTaxonomyBreakdown,
  buildTaxonomyBreakdown,
  indexTickerTaxonomyByTicker,
} from './taxonomy'

const ROWS: AggregatedTableRow[] = [
  {
    ticker: 'CASH',
    isCash: true,
    quantity: null,
    price: null,
    dayChangePercent: null,
    totalDollar: 100,
    percentOfSelectedTotal: 0.2,
    valuationStatus: 'ok',
  },
  {
    ticker: 'VGT',
    isCash: false,
    quantity: 1,
    price: 200,
    dayChangePercent: 0.2,
    totalDollar: 200,
    percentOfSelectedTotal: 0.4,
    valuationStatus: 'ok',
  },
  {
    ticker: 'MU',
    isCash: false,
    quantity: 2,
    price: 50,
    dayChangePercent: -0.8,
    totalDollar: 100,
    percentOfSelectedTotal: 0.2,
    valuationStatus: 'ok',
  },
  {
    ticker: 'RKLB',
    isCash: false,
    quantity: 10,
    price: 10,
    dayChangePercent: 1.5,
    totalDollar: 100,
    percentOfSelectedTotal: 0.2,
    valuationStatus: 'ok',
  },
]

const TAXONOMY: TickerTaxonomyItem[] = [
  {
    ticker: 'VGT',
    isCash: false,
    assetType: 'etf',
    strategyBucket: 'core',
    themeId: 1,
    themeName: 'tech',
  },
  {
    ticker: 'MU',
    isCash: false,
    assetType: 'stock',
    strategyBucket: 'core',
    themeId: 2,
    themeName: 'semis',
  },
  {
    ticker: 'RKLB',
    isCash: false,
    assetType: 'stock',
    strategyBucket: 'growth',
    themeId: 3,
    themeName: 'space',
  },
]

describe('buildTaxonomyBreakdown', () => {
  it('builds type and strategy totals with unclassified fallback', () => {
    const result = buildTaxonomyBreakdown({
      rows: [
        ...ROWS,
        {
          ticker: 'SOFI',
          isCash: false,
          quantity: 1,
          price: 10,
          dayChangePercent: 0.1,
          totalDollar: 10,
          percentOfSelectedTotal: 0,
          valuationStatus: 'ok',
        },
      ],
      taxonomyByTicker: indexTickerTaxonomyByTicker(TAXONOMY),
    })

    expect(result.typeTotals.cash).toBe(100)
    expect(result.typeTotals.etf).toBe(200)
    expect(result.typeTotals.stock).toBe(200)
    expect(result.typeTotals.unclassified).toBe(10)
    expect(result.strategyTotals.core).toBe(300)
    expect(result.strategyTotals.growth).toBe(100)
    expect(result.strategyTotals.unclassified).toBe(10)
    expect(
      result.strategyTotals.core +
        result.strategyTotals.growth +
        result.strategyTotals.unclassified,
    ).toBe(410)
  })

  it('builds core and growth breakdown sections', () => {
    const result = buildTaxonomyBreakdown({
      rows: ROWS,
      taxonomyByTicker: indexTickerTaxonomyByTicker(TAXONOMY),
    })

    expect(result.coreBreakdown.coreEtfTech).toBe(200)
    expect(result.coreBreakdown.coreEtfBroad).toBe(0)
    expect(result.coreBreakdown.coreEtfUnclassified).toBe(0)
    expect(result.coreBreakdown.coreStock).toBe(100)
    expect(result.growthBreakdown.growthEtf).toBe(0)
    expect(result.growthBreakdown.growthStock).toBe(100)
    expect(result.growthThemes).toEqual([{ name: 'space', totalDollar: 100 }])
  })
})

describe('buildTargetTaxonomyBreakdown', () => {
  it('aggregates target dollars with the same taxonomy bucket rules', () => {
    const result = buildTargetTaxonomyBreakdown({
      rows: ROWS,
      taxonomyByTicker: indexTickerTaxonomyByTicker(TAXONOMY),
      targetDollarByTicker: {
        CASH: 20,
        VGT: 120,
        MU: 80,
        RKLB: 50,
      },
    })

    expect(result.typeTotals.cash).toBe(20)
    expect(result.typeTotals.etf).toBe(120)
    expect(result.typeTotals.stock).toBe(130)
    expect(result.typeTotals.unclassified).toBe(0)
    expect(result.strategyTotals.core).toBe(200)
    expect(result.strategyTotals.growth).toBe(50)
    expect(result.strategyTotals.unclassified).toBe(0)
    expect(result.coreBreakdown.coreEtfBroad).toBe(0)
    expect(result.coreBreakdown.coreEtfTech).toBe(120)
    expect(result.coreBreakdown.coreEtfUnclassified).toBe(0)
    expect(result.coreBreakdown.coreStock).toBe(80)
    expect(result.growthThemes).toEqual([{ name: 'space', totalDollar: 50 }])
  })

  it('defaults missing ticker targets to zero', () => {
    const result = buildTargetTaxonomyBreakdown({
      rows: ROWS,
      taxonomyByTicker: indexTickerTaxonomyByTicker(TAXONOMY),
      targetDollarByTicker: {},
    })

    expect(result.typeTotals.cash).toBe(0)
    expect(result.typeTotals.etf).toBe(0)
    expect(result.typeTotals.stock).toBe(0)
    expect(result.typeTotals.unclassified).toBe(0)
    expect(result.strategyTotals.core).toBe(0)
    expect(result.strategyTotals.growth).toBe(0)
    expect(result.strategyTotals.unclassified).toBe(0)
    expect(result.growthThemes).toEqual([])
  })
})
