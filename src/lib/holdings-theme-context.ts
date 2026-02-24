import { type AggregatedTableRow } from '@/lib/portfolio-view'
import { type TickerTaxonomyItem } from '@/lib/taxonomy'

type BuildHoldingsLeadPercentByTickerParams = {
  rows: AggregatedTableRow[]
  taxonomyByTicker: Record<string, TickerTaxonomyItem>
}

export function buildHoldingsLeadPercentByTicker({
  rows,
  taxonomyByTicker,
}: BuildHoldingsLeadPercentByTickerParams): Record<string, number | null> {
  const totalByBucketId = new Map<string, number>()

  for (const row of rows) {
    const bucketId = resolveBucketId(row, taxonomyByTicker[row.ticker])
    if (!bucketId || row.totalDollar === null || row.totalDollar <= 0) {
      continue
    }
    totalByBucketId.set(bucketId, (totalByBucketId.get(bucketId) ?? 0) + row.totalDollar)
  }

  const leadingPercentByTicker: Record<string, number | null> = {}
  for (const row of rows) {
    const bucketId = resolveBucketId(row, taxonomyByTicker[row.ticker])
    if (!bucketId || row.totalDollar === null || row.totalDollar <= 0) {
      leadingPercentByTicker[row.ticker] = null
      continue
    }
    const bucketTotal = totalByBucketId.get(bucketId) ?? 0
    leadingPercentByTicker[row.ticker] =
      bucketTotal > 0 ? row.totalDollar / bucketTotal : null
  }

  return leadingPercentByTicker
}

type BuildHoldingsTargetPercentOfContextByTickerParams = {
  rows: AggregatedTableRow[]
  taxonomyByTicker: Record<string, TickerTaxonomyItem>
  targetDollarByTicker: Record<string, number>
}

export function buildHoldingsTargetPercentOfContextByTicker({
  rows,
  taxonomyByTicker,
  targetDollarByTicker,
}: BuildHoldingsTargetPercentOfContextByTickerParams): Record<string, number> {
  const targetContextTotalByBucketId = new Map<string, number>()

  for (const row of rows) {
    if (row.isCash || row.totalDollar === null || row.totalDollar <= 0) {
      continue
    }

    const bucketId = resolveBucketId(row, taxonomyByTicker[row.ticker])
    if (!bucketId) {
      continue
    }
    const targetDollar = targetDollarByTicker[row.ticker.toUpperCase()] ?? 0
    targetContextTotalByBucketId.set(
      bucketId,
      (targetContextTotalByBucketId.get(bucketId) ?? 0) + targetDollar,
    )
  }

  const targetPercentOfContextByTicker: Record<string, number> = {}
  for (const row of rows) {
    if (row.isCash || row.totalDollar === null || row.totalDollar <= 0) {
      targetPercentOfContextByTicker[row.ticker] = 0
      continue
    }

    const targetDollar = targetDollarByTicker[row.ticker.toUpperCase()] ?? 0
    const bucketId = resolveBucketId(row, taxonomyByTicker[row.ticker])
    if (!bucketId) {
      targetPercentOfContextByTicker[row.ticker] = 0
      continue
    }
    const targetContextTotal = targetContextTotalByBucketId.get(bucketId) ?? 0
    targetPercentOfContextByTicker[row.ticker] =
      targetContextTotal > 0 ? targetDollar / targetContextTotal : 0
  }

  return targetPercentOfContextByTicker
}

function resolveBucketId(
  row: AggregatedTableRow,
  taxonomy: TickerTaxonomyItem | undefined,
): string | null {
  if (row.isCash) {
    return null
  }

  const normalizedTheme = normalizeThemeName(taxonomy?.themeName)
  if (taxonomy?.strategyBucket === 'core' && taxonomy.assetType === 'etf') {
    return 'core-etf'
  }
  if (taxonomy?.strategyBucket === 'growth' && normalizedTheme) {
    return `growth-theme:${normalizedTheme}`
  }
  if (taxonomy?.strategyBucket === 'core' && taxonomy.assetType === 'stock') {
    return 'core-stock'
  }
  if (taxonomy?.strategyBucket === 'core') {
    return 'core-unclassified'
  }
  if (taxonomy?.strategyBucket === 'growth' && taxonomy.assetType === 'etf') {
    return 'growth-etf-unclassified'
  }
  if (taxonomy?.strategyBucket === 'growth' && taxonomy.assetType === 'stock') {
    return 'growth-stock-unclassified'
  }
  if (taxonomy?.strategyBucket === 'growth') {
    return 'growth-unclassified'
  }
  if (taxonomy?.assetType === 'etf') {
    return 'etf-unclassified'
  }
  if (taxonomy?.assetType === 'stock') {
    return 'stock-unclassified'
  }
  return 'unclassified'
}

function normalizeThemeName(value: string | null | undefined): string | null {
  if (!value) {
    return null
  }
  return value.trim().toLowerCase()
}
