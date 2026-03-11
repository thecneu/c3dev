import { type UpdateTickerTaxonomyPayload } from '@/api/types'
import { type ThemeGroupOption, type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'

export function getAllowedThemes(
  payload: UpdateTickerTaxonomyPayload,
  themes: ThemeOption[],
): ThemeOption[] {
  if (payload.assetType === 'etf' && payload.strategyBucket === 'core') {
    return themes.filter((theme) => theme.name === 'broad' || theme.name === 'tech')
  }
  return themes
}

export function toPayload(row: TickerTaxonomyItem): UpdateTickerTaxonomyPayload {
  return {
    assetType: row.assetType,
    strategyBucket: row.strategyBucket,
    themeId: row.themeId,
    groupId: row.groupId,
  }
}

export function isPayloadChanged(
  payload: UpdateTickerTaxonomyPayload,
  row: TickerTaxonomyItem,
): boolean {
  if (payload.assetType !== row.assetType) {
    return true
  }
  if (payload.strategyBucket !== row.strategyBucket) {
    return true
  }
  if (payload.themeId !== row.themeId) {
    return true
  }
  return payload.groupId !== row.groupId
}

export function getAllowedGroups(
  payload: UpdateTickerTaxonomyPayload,
  groups: ThemeGroupOption[],
): ThemeGroupOption[] {
  if (payload.themeId === null) {
    return []
  }
  return groups.filter((group) => group.themeId === payload.themeId)
}

export function validatePayload(
  row: TickerTaxonomyItem,
  payload: UpdateTickerTaxonomyPayload,
  themeById: Record<number, ThemeOption>,
  groupById: Record<number, ThemeGroupOption>,
): string | null {
  if (row.isCash) {
    if (
      payload.assetType !== null ||
      payload.strategyBucket !== null ||
      payload.themeId !== null ||
      payload.groupId !== null
    ) {
      return 'Cash ticker cannot set type, strategy, theme, or group.'
    }
    return null
  }

  if (payload.assetType === null) {
    if (payload.strategyBucket !== null || payload.themeId !== null || payload.groupId !== null) {
      return 'Unclassified ticker must leave strategy, theme, and group empty.'
    }
    return null
  }

  if (payload.strategyBucket === null && payload.themeId !== null) {
    return 'Theme cannot be set without strategy.'
  }
  if (payload.themeId === null && payload.groupId !== null) {
    return 'Group cannot be set without theme.'
  }
  if (payload.groupId !== null) {
    const group = groupById[payload.groupId]
    if (!group || group.themeId !== payload.themeId) {
      return 'Group must belong to the selected theme.'
    }
  }

  if (payload.assetType === 'etf' && payload.strategyBucket === 'core') {
    if (payload.themeId === null) {
      return "Core ETF requires 'broad' or 'tech' theme."
    }
    const themeName = themeById[payload.themeId]?.name
    if (themeName !== 'broad' && themeName !== 'tech') {
      return "Core ETF requires 'broad' or 'tech' theme."
    }
  }

  return null
}
