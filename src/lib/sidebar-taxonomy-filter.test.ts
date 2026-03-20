import { describe, expect, it } from 'vitest'

import { type AggregatedTableRow } from '@/lib/portfolio-view'
import { type TickerTaxonomyItem } from '@/lib/taxonomy'

import {
  buildGrowthThemeSidebarFilterId,
  parseSidebarFilterId,
  rowMatchesSidebarFilter,
} from './sidebar-taxonomy-filter'

const CORE_ETF_TECH_ROW: AggregatedTableRow = {
  ticker: 'VGT',
  isCash: false,
  quantity: 1,
  price: 100,
  dayChangePercent: 0.1,
  totalDollar: 100,
  percentOfSelectedTotal: 0.2,
  valuationStatus: 'ok',
}

const CASH_ROW: AggregatedTableRow = {
  ticker: 'CASH',
  isCash: true,
  quantity: null,
  price: null,
  dayChangePercent: null,
  totalDollar: 100,
  percentOfSelectedTotal: 0.2,
  valuationStatus: 'ok',
}

const CORE_ETF_TECH_TAXONOMY: TickerTaxonomyItem = {
  ticker: 'VGT',
  isCash: false,
  assetType: 'etf',
  strategyBucket: 'core',
  themeId: 1,
  themeName: 'Tech',
}

describe('sidebar taxonomy filter', () => {
  it('parses known filter ids and rejects unknown values', () => {
    expect(parseSidebarFilterId('strategy:core')).toBe('strategy:core')
    expect(parseSidebarFilterId('growth_theme:space')).toBe('growth_theme:space')
    expect(parseSidebarFilterId('unknown')).toBeNull()
  })

  it('normalizes growth theme ids from display names', () => {
    expect(buildGrowthThemeSidebarFilterId(' Drone / Defense ')).toBe('growth_theme:drone / defense')
  })

  it('matches rows by filter id using taxonomy metadata', () => {
    expect(
      rowMatchesSidebarFilter({
        filterId: 'strategy:core',
        row: CORE_ETF_TECH_ROW,
        taxonomy: CORE_ETF_TECH_TAXONOMY,
      }),
    ).toBe(true)
    expect(
      rowMatchesSidebarFilter({
        filterId: 'core_etf:tech',
        row: CORE_ETF_TECH_ROW,
        taxonomy: CORE_ETF_TECH_TAXONOMY,
      }),
    ).toBe(true)
    expect(
      rowMatchesSidebarFilter({
        filterId: 'core_etf:broad',
        row: CORE_ETF_TECH_ROW,
        taxonomy: CORE_ETF_TECH_TAXONOMY,
      }),
    ).toBe(false)
  })

  it('never matches CASH rows for non-cash sidebar filters', () => {
    expect(
      rowMatchesSidebarFilter({
        filterId: 'strategy:core',
        row: CASH_ROW,
        taxonomy: undefined,
      }),
    ).toBe(false)
  })
})
