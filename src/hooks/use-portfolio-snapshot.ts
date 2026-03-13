import { useMemo } from 'react'

import {
  usePortfolioPricesQuery,
  usePortfolioViewQuery,
  useTickerTaxonomyQuery,
} from '@/hooks/portfolio'
import { buildNonCashTickerList } from '@/helpers/tickers'
import { type PortfolioPosition, buildOwnerSummary } from '@/lib/portfolio-view'
import { type TickerTaxonomyItem, indexTickerTaxonomyByTicker } from '@/lib/taxonomy'

const EMPTY_POSITIONS: PortfolioPosition[] = []
const EMPTY_TAXONOMY: TickerTaxonomyItem[] = []

export function usePortfolioSnapshot() {
  const portfolioViewQuery = usePortfolioViewQuery()
  const tickerTaxonomyQuery = useTickerTaxonomyQuery()

  const positions = portfolioViewQuery.data?.positions ?? EMPTY_POSITIONS
  const tickers = useMemo(() => buildNonCashTickerList(positions), [positions])
  const pricesQuery = usePortfolioPricesQuery(tickers)
  const taxonomyItems = tickerTaxonomyQuery.data?.tickers ?? EMPTY_TAXONOMY
  const taxonomyByTicker = useMemo(() => indexTickerTaxonomyByTicker(taxonomyItems), [taxonomyItems])
  const ownerSummary = useMemo(
    () =>
      buildOwnerSummary({
        positions,
        priceByTicker: pricesQuery.data,
      }),
    [positions, pricesQuery.data],
  )

  return {
    ownerSummary,
    portfolioViewQuery,
    positions,
    pricesQuery,
    taxonomyByTicker,
    tickerTaxonomyQuery,
    tickers,
  }
}
