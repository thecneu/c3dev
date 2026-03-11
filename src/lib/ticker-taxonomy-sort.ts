import { type UpdateTickerTaxonomyPayload } from '@/api/types'
import { type ThemeGroupOption, type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'

export function compareTickerRowsByStrategyThemeTicker(
  leftRow: TickerTaxonomyItem,
  leftPayload: UpdateTickerTaxonomyPayload,
  rightRow: TickerTaxonomyItem,
  rightPayload: UpdateTickerTaxonomyPayload,
  themeById: Record<number, ThemeOption>,
  groupById: Record<number, ThemeGroupOption>,
): number {
  const leftStrategyPriority = getStrategyPriority(leftPayload.strategyBucket)
  const rightStrategyPriority = getStrategyPriority(rightPayload.strategyBucket)
  if (leftStrategyPriority !== rightStrategyPriority) {
    return leftStrategyPriority - rightStrategyPriority
  }

  if (leftPayload.strategyBucket === 'core' && rightPayload.strategyBucket === 'core') {
    const leftAssetTypePriority = getCoreAssetTypePriority(leftPayload.assetType)
    const rightAssetTypePriority = getCoreAssetTypePriority(rightPayload.assetType)
    if (leftAssetTypePriority !== rightAssetTypePriority) {
      return leftAssetTypePriority - rightAssetTypePriority
    }
  }

  const themeCompare = compareThemeSortName(leftRow, leftPayload, rightRow, rightPayload, themeById)
  if (themeCompare !== 0) {
    return themeCompare
  }

  const groupCompare = compareGroupSortName(leftRow, leftPayload, rightRow, rightPayload, groupById)
  if (groupCompare !== 0) {
    return groupCompare
  }

  return leftRow.ticker.localeCompare(rightRow.ticker)
}

function compareThemeSortName(
  leftRow: TickerTaxonomyItem,
  leftPayload: UpdateTickerTaxonomyPayload,
  rightRow: TickerTaxonomyItem,
  rightPayload: UpdateTickerTaxonomyPayload,
  themeById: Record<number, ThemeOption>,
): number {
  const leftThemeName = getThemeSortName(leftRow, leftPayload, themeById)
  const rightThemeName = getThemeSortName(rightRow, rightPayload, themeById)
  if (leftThemeName !== rightThemeName) {
    if (leftThemeName === null) {
      return 1
    }
    if (rightThemeName === null) {
      return -1
    }
    const themeCompare = leftThemeName.localeCompare(rightThemeName)
    if (themeCompare !== 0) {
      return themeCompare
    }
  }
  return 0
}

function compareGroupSortName(
  leftRow: TickerTaxonomyItem,
  leftPayload: UpdateTickerTaxonomyPayload,
  rightRow: TickerTaxonomyItem,
  rightPayload: UpdateTickerTaxonomyPayload,
  groupById: Record<number, ThemeGroupOption>,
): number {
  const leftGroupName = getGroupSortName(leftRow, leftPayload, groupById)
  const rightGroupName = getGroupSortName(rightRow, rightPayload, groupById)
  if (leftGroupName !== rightGroupName) {
    if (leftGroupName === null) {
      return 1
    }
    if (rightGroupName === null) {
      return -1
    }
    const groupCompare = leftGroupName.localeCompare(rightGroupName)
    if (groupCompare !== 0) {
      return groupCompare
    }
  }
  return 0
}

function getStrategyPriority(value: UpdateTickerTaxonomyPayload['strategyBucket']): number {
  if (value === 'core') {
    return 0
  }
  if (value === 'growth') {
    return 1
  }
  return 2
}

function getCoreAssetTypePriority(value: UpdateTickerTaxonomyPayload['assetType']): number {
  if (value === 'etf') {
    return 0
  }
  if (value === 'stock') {
    return 1
  }
  return 2
}

function getThemeSortName(
  row: TickerTaxonomyItem,
  payload: UpdateTickerTaxonomyPayload,
  themeById: Record<number, ThemeOption>,
): string | null {
  if (payload.themeId === null) {
    return null
  }
  const fromMap = themeById[payload.themeId]?.name
  const fromRow = payload.themeId === row.themeId ? row.themeName : null
  const resolved = fromMap ?? fromRow
  if (!resolved) {
    return null
  }
  return resolved.toLowerCase()
}

function getGroupSortName(
  row: TickerTaxonomyItem,
  payload: UpdateTickerTaxonomyPayload,
  groupById: Record<number, ThemeGroupOption>,
): string | null {
  if (payload.groupId === null) {
    return null
  }
  const fromMap = groupById[payload.groupId]?.name
  const fromRow = payload.groupId === row.groupId ? row.groupName : null
  const resolved = fromMap ?? fromRow
  if (!resolved) {
    return null
  }
  return resolved.toLowerCase()
}
