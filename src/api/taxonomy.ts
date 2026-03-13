import { type ThemeGroupOption, type ThemeOption, type TickerTaxonomyItem } from '@/lib/taxonomy'

import { fetchJson } from './client'
import {
  parseThemeGroupOption,
  parseThemeOption,
  parseTickerTaxonomyData,
  parseTickerTaxonomyItem,
} from './parsers'
import { type TickerTaxonomyData, type UpdateTickerTaxonomyPayload } from './types'

export async function fetchTickerTaxonomy(): Promise<TickerTaxonomyData> {
  return parseTickerTaxonomyData(await fetchJson('/api/ticker-taxonomy'))
}

export async function updateTickerTaxonomy(
  ticker: string,
  payload: UpdateTickerTaxonomyPayload,
): Promise<TickerTaxonomyItem> {
  return parseTickerTaxonomyItem(
    await fetchJson(`/api/ticker-taxonomy/${encodeURIComponent(ticker)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  )
}

export async function createTheme(name: string): Promise<ThemeOption> {
  return parseThemeOption(
    await fetchJson('/api/themes', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  )
}

export async function createThemeGroup(themeId: number, name: string): Promise<ThemeGroupOption> {
  return parseThemeGroupOption(
    await fetchJson(`/api/themes/${themeId}/groups`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  )
}

export async function renameThemeGroup(groupId: number, name: string): Promise<ThemeGroupOption> {
  return parseThemeGroupOption(
    await fetchJson(`/api/theme-groups/${groupId}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),
  )
}

export async function renameTheme(themeId: number, name: string): Promise<ThemeOption> {
  return parseThemeOption(
    await fetchJson(`/api/themes/${themeId}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),
  )
}

export async function deleteTheme(themeId: number): Promise<void> {
  await fetchJson(`/api/themes/${themeId}`, {
    method: 'DELETE',
  })
}

export async function deleteThemeGroup(groupId: number): Promise<void> {
  await fetchJson(`/api/theme-groups/${groupId}`, {
    method: 'DELETE',
  })
}
