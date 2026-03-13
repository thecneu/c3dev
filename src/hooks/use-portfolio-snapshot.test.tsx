import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { usePortfolioSnapshot } from './use-portfolio-snapshot'

const {
  usePortfolioPricesQueryMock,
  usePortfolioViewQueryMock,
  useTickerTaxonomyQueryMock,
} = vi.hoisted(() => ({
  usePortfolioPricesQueryMock: vi.fn(),
  usePortfolioViewQueryMock: vi.fn(),
  useTickerTaxonomyQueryMock: vi.fn(),
}))

vi.mock('@/hooks/portfolio', () => ({
  usePortfolioPricesQuery: usePortfolioPricesQueryMock,
  usePortfolioViewQuery: usePortfolioViewQueryMock,
  useTickerTaxonomyQuery: useTickerTaxonomyQueryMock,
}))

describe('usePortfolioSnapshot', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('derives non-cash tickers, taxonomy index, and owner summary from shared portfolio data', () => {
    usePortfolioViewQueryMock.mockReturnValue({
      data: {
        positions: [
          {
            owner: 'me',
            accountType: 'tax',
            ticker: 'NVDA',
            shares: 2,
            cashDollar: null,
            isCash: false,
          },
          {
            owner: 'me',
            accountType: 'tax',
            ticker: 'cash',
            shares: null,
            cashDollar: 50,
            isCash: true,
          },
          {
            owner: 'wife',
            accountType: 'roth',
            ticker: 'AAPL',
            shares: 1,
            cashDollar: null,
            isCash: false,
          },
        ],
      },
    })
    useTickerTaxonomyQueryMock.mockReturnValue({
      data: {
        tickers: [
          {
            ticker: 'NVDA',
            isCash: false,
            assetType: 'stock',
            strategyBucket: 'growth',
            themeId: 1,
            themeName: 'semis',
            groupId: null,
            groupName: null,
          },
          {
            ticker: 'AAPL',
            isCash: false,
            assetType: 'stock',
            strategyBucket: 'core',
            themeId: null,
            themeName: null,
            groupId: null,
            groupName: null,
          },
        ],
      },
    })
    usePortfolioPricesQueryMock.mockReturnValue({
      data: {
        AAPL: {
          symbol: 'AAPL',
          price: 200,
          dayChangePercent: null,
          asOfIso: null,
          source: 'live',
          error: null,
        },
        NVDA: {
          symbol: 'NVDA',
          price: 100,
          dayChangePercent: null,
          asOfIso: null,
          source: 'live',
          error: null,
        },
      },
    })

    const { result } = renderHook(() => usePortfolioSnapshot())

    expect(usePortfolioPricesQueryMock).toHaveBeenCalledWith(['AAPL', 'NVDA'])
    expect(result.current.tickers).toEqual(['AAPL', 'NVDA'])
    expect(result.current.taxonomyByTicker.NVDA?.themeName).toBe('semis')
    expect(result.current.ownerSummary.grandTotalDollar).toBe(450)
    expect(result.current.ownerSummary.grandCashTotalDollar).toBe(50)
  })
})
