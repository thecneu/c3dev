import { type AggregatedTableRow } from '@/lib/portfolio-view'

export type TaxonomyAssetType = 'stock' | 'etf'
export type StrategyBucket = 'core' | 'growth'

export type ThemeOption = {
  id: number
  name: string
  isSystem: boolean
}

export type ThemeGroupOption = {
  id: number
  themeId: number
  name: string
}

export type TickerTaxonomyItem = {
  ticker: string
  isCash: boolean
  assetType: TaxonomyAssetType | null
  strategyBucket: StrategyBucket | null
  themeId: number | null
  themeName: string | null
  groupId?: number | null
  groupName?: string | null
}

export type TaxonomyBreakdown = {
  typeTotals: {
    cash: number
    etf: number
    stock: number
    unclassified: number
  }
  strategyTotals: {
    core: number
    growth: number
    unclassified: number
  }
  coreBreakdown: {
    coreEtfBroad: number
    coreEtfTech: number
    coreEtfUnclassified: number
    coreStock: number
  }
  growthBreakdown: {
    growthEtf: number
    growthStock: number
  }
  growthThemes: Array<{
    name: string
    totalDollar: number
  }>
}

type BuildTaxonomyBreakdownParams = {
  rows: AggregatedTableRow[]
  taxonomyByTicker: Record<string, TickerTaxonomyItem>
}

export function indexTickerTaxonomyByTicker(
  items: readonly TickerTaxonomyItem[],
): Record<string, TickerTaxonomyItem> {
  return items.reduce<Record<string, TickerTaxonomyItem>>((accumulator, item) => {
    accumulator[item.ticker] = item
    return accumulator
  }, {})
}

export function buildTaxonomyBreakdown({
  rows,
  taxonomyByTicker,
}: BuildTaxonomyBreakdownParams): TaxonomyBreakdown {
  return buildTaxonomyBreakdownFromValues({
    rows,
    taxonomyByTicker,
    getValue: (row) => row.totalDollar ?? 0,
  })
}

type BuildTargetTaxonomyBreakdownParams = {
  rows: AggregatedTableRow[]
  taxonomyByTicker: Record<string, TickerTaxonomyItem>
  targetDollarByTicker: Record<string, number>
}

export function buildTargetTaxonomyBreakdown({
  rows,
  taxonomyByTicker,
  targetDollarByTicker,
}: BuildTargetTaxonomyBreakdownParams): TaxonomyBreakdown {
  return buildTaxonomyBreakdownFromValues({
    rows,
    taxonomyByTicker,
    getValue: (row) => {
      if (row.totalDollar === null || row.totalDollar <= 0) {
        return 0
      }
      return targetDollarByTicker[row.ticker.toUpperCase()] ?? 0
    },
  })
}

type BuildTaxonomyBreakdownFromValuesParams = {
  rows: AggregatedTableRow[]
  taxonomyByTicker: Record<string, TickerTaxonomyItem>
  getValue: (row: AggregatedTableRow) => number
}

function buildTaxonomyBreakdownFromValues({
  rows,
  taxonomyByTicker,
  getValue,
}: BuildTaxonomyBreakdownFromValuesParams): TaxonomyBreakdown {
  const typeTotals = {
    cash: 0,
    etf: 0,
    stock: 0,
    unclassified: 0,
  }
  const strategyTotals = {
    core: 0,
    growth: 0,
    unclassified: 0,
  }
  const coreBreakdown = {
    coreEtfBroad: 0,
    coreEtfTech: 0,
    coreEtfUnclassified: 0,
    coreStock: 0,
  }
  const growthBreakdown = {
    growthEtf: 0,
    growthStock: 0,
  }
  const growthThemeTotals = new Map<string, number>()

  for (const row of rows) {
    const value = getValue(row)
    if (!Number.isFinite(value) || value <= 0) {
      continue
    }

    if (row.isCash) {
      typeTotals.cash += value
      continue
    }

    const taxonomy = taxonomyByTicker[row.ticker]
    const assetType = taxonomy?.assetType ?? null
    const strategy = taxonomy?.strategyBucket ?? null
    const normalizedTheme = normalizeThemeName(taxonomy?.themeName)

    if (assetType === 'etf') {
      typeTotals.etf += value
    } else if (assetType === 'stock') {
      typeTotals.stock += value
    } else {
      typeTotals.unclassified += value
    }

    if (strategy === 'core') {
      strategyTotals.core += value
      if (assetType === 'etf') {
        if (normalizedTheme === 'broad') {
          coreBreakdown.coreEtfBroad += value
        } else if (normalizedTheme === 'tech') {
          coreBreakdown.coreEtfTech += value
        } else {
          coreBreakdown.coreEtfUnclassified += value
        }
      } else if (assetType === 'stock') {
        coreBreakdown.coreStock += value
      } else {
        coreBreakdown.coreEtfUnclassified += value
      }
      continue
    }

    if (strategy === 'growth') {
      strategyTotals.growth += value
      if (assetType === 'etf') {
        growthBreakdown.growthEtf += value
      } else if (assetType === 'stock') {
        growthBreakdown.growthStock += value
      }

      const growthThemeName = taxonomy?.themeName?.trim()
      if (growthThemeName) {
        growthThemeTotals.set(growthThemeName, (growthThemeTotals.get(growthThemeName) ?? 0) + value)
      }
      continue
    }

    strategyTotals.unclassified += value
  }

  const growthThemes = [...growthThemeTotals.entries()]
    .map(([name, totalDollar]) => ({ name, totalDollar }))
    .sort((left, right) => {
      if (right.totalDollar !== left.totalDollar) {
        return right.totalDollar - left.totalDollar
      }
      return left.name.localeCompare(right.name)
    })

  return {
    typeTotals,
    strategyTotals,
    coreBreakdown,
    growthBreakdown,
    growthThemes,
  }
}

function normalizeThemeName(value: string | null | undefined): string | null {
  if (!value) {
    return null
  }
  return value.trim().toLowerCase()
}
