import { type AggregatedTableRow } from '@/lib/portfolio-view'
import { type TickerTaxonomyItem } from '@/lib/taxonomy'

const STATIC_SIDEBAR_FILTER_IDS = [
  'type:etf',
  'type:stock',
  'type:unclassified',
  'strategy:core',
  'strategy:growth',
  'core_asset:etf',
  'core_asset:stock',
  'core_etf:broad',
  'core_etf:tech',
  'core_etf:unclassified',
] as const

type StaticSidebarFilterId = (typeof STATIC_SIDEBAR_FILTER_IDS)[number]

export type SidebarFilterId = StaticSidebarFilterId | `growth_theme:${string}`

type RowMatchesSidebarFilterParams = {
  filterId: SidebarFilterId
  row: AggregatedTableRow
  taxonomy: TickerTaxonomyItem | undefined
}

const SIDEBAR_FILTER_IDS_SET = new Set<string>(STATIC_SIDEBAR_FILTER_IDS)

export function parseSidebarFilterId(value: string | null | undefined): SidebarFilterId | null {
  if (!value) {
    return null
  }

  const normalized = value.trim().toLowerCase()
  if (!normalized) {
    return null
  }

  if (SIDEBAR_FILTER_IDS_SET.has(normalized)) {
    return normalized as StaticSidebarFilterId
  }

  if (normalized.startsWith('growth_theme:')) {
    const theme = normalizeThemeName(normalized.slice('growth_theme:'.length))
    if (!theme) {
      return null
    }
    return `growth_theme:${theme}`
  }

  return null
}

export function buildGrowthThemeSidebarFilterId(themeName: string): SidebarFilterId | null {
  const normalizedTheme = normalizeThemeName(themeName)
  if (!normalizedTheme) {
    return null
  }
  return `growth_theme:${normalizedTheme}`
}

export function rowMatchesSidebarFilter({
  filterId,
  row,
  taxonomy,
}: RowMatchesSidebarFilterParams): boolean {
  if (row.isCash) {
    return false
  }

  const assetType = taxonomy?.assetType ?? null
  const strategyBucket = taxonomy?.strategyBucket ?? null
  const normalizedTheme = normalizeThemeName(taxonomy?.themeName)

  if (filterId === 'type:etf') {
    return assetType === 'etf'
  }
  if (filterId === 'type:stock') {
    return assetType === 'stock'
  }
  if (filterId === 'type:unclassified') {
    return assetType === null
  }
  if (filterId === 'strategy:core') {
    return strategyBucket === 'core'
  }
  if (filterId === 'strategy:growth') {
    return strategyBucket === 'growth'
  }
  if (filterId === 'core_asset:etf') {
    return strategyBucket === 'core' && assetType === 'etf'
  }
  if (filterId === 'core_asset:stock') {
    return strategyBucket === 'core' && assetType === 'stock'
  }
  if (filterId === 'core_etf:broad') {
    return strategyBucket === 'core' && assetType === 'etf' && normalizedTheme === 'broad'
  }
  if (filterId === 'core_etf:tech') {
    return strategyBucket === 'core' && assetType === 'etf' && normalizedTheme === 'tech'
  }
  if (filterId === 'core_etf:unclassified') {
    return (
      strategyBucket === 'core' &&
      assetType === 'etf' &&
      normalizedTheme !== 'broad' &&
      normalizedTheme !== 'tech'
    )
  }

  const growthThemePrefix = 'growth_theme:'
  if (filterId.startsWith(growthThemePrefix)) {
    const filterTheme = normalizeThemeName(filterId.slice(growthThemePrefix.length))
    return strategyBucket === 'growth' && normalizedTheme === filterTheme
  }

  return false
}

function normalizeThemeName(value: string | null | undefined): string {
  if (!value) {
    return ''
  }
  return value.trim().toLowerCase()
}
