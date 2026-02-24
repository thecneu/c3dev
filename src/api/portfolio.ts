import { fetchJson } from './client'
import { parsePortfolioViewData, parsePricesResponse } from './parsers'
import { type PortfolioViewData, type PriceItem } from './types'

export async function fetchPortfolioView(): Promise<PortfolioViewData> {
  const raw = await fetchJson('/api/portfolio-view')
  return parsePortfolioViewData(raw)
}

export async function fetchPrices(symbols: string[]): Promise<Record<string, PriceItem>> {
  const normalized = [...new Set(symbols.map((symbol) => symbol.trim().toUpperCase()))].filter(Boolean)
  if (normalized.length === 0) {
    return {}
  }

  const params = new URLSearchParams({ symbols: normalized.join(',') })
  const response = parsePricesResponse(await fetchJson(`/api/prices?${params.toString()}`))
  return response.prices.reduce<Record<string, PriceItem>>((map, item) => {
    map[item.symbol] = item
    return map
  }, {})
}
