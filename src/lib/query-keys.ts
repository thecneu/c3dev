export const queryKeys = {
  portfolioView: () => ['portfolio-view'] as const,
  prices: (symbols: readonly string[]) => ['prices', normalizeSymbolKey(symbols)] as const,
  portfolioTargets: () => ['portfolio-targets'] as const,
  tickerTargets: (owner: string) => ['ticker-targets', owner] as const,
  tickerTaxonomy: () => ['ticker-taxonomy'] as const,
  watchlist: () => ['watchlist'] as const,
}

function normalizeSymbolKey(symbols: readonly string[]): string {
  return [...new Set(symbols.map((symbol) => symbol.trim().toUpperCase()).filter(Boolean))]
    .sort()
    .join(',')
}
