import { type UpdateTickerTaxonomyPayload } from '@/api/types'
import { type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'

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
  return payload.themeId !== row.themeId
}

export function validatePayload(
  row: TickerTaxonomyItem,
  payload: UpdateTickerTaxonomyPayload,
  themeById: Record<number, ThemeOption>,
): string | null {
  if (row.isCash) {
    if (payload.assetType !== null || payload.strategyBucket !== null || payload.themeId !== null) {
      return 'Cash ticker cannot set type, strategy, or theme.'
    }
    return null
  }

  if (payload.assetType === null) {
    if (payload.strategyBucket !== null || payload.themeId !== null) {
      return 'Unclassified ticker must leave strategy and theme empty.'
    }
    return null
  }

  if (payload.strategyBucket === null && payload.themeId !== null) {
    return 'Theme cannot be set without strategy.'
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
