import { type PortfolioPosition } from '@/lib/portfolio-view'

export function normalizeTickerList(tickers: readonly string[]): string[] {
  return [...new Set(tickers.map((ticker) => ticker.trim().toUpperCase()).filter(Boolean))].sort()
}

export function buildNonCashTickerList(positions: readonly PortfolioPosition[]): string[] {
  return normalizeTickerList(
    positions.filter((position) => !position.isCash).map((position) => position.ticker),
  )
}
