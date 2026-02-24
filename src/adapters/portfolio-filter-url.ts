import { useCallback, useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { type AccountType, type OwnerId } from '@/lib/model'
import { type AggregatedTableSort } from '@/lib/portfolio-view'
import {
  mergePortfolioFilterQuery,
  readPortfolioFilterQuery,
} from '@/lib/url-portfolio-filters'

interface PortfolioFilterUrlState {
  selectedOwners: OwnerId[]
  selectedAccounts: AccountType[]
  tableSort: AggregatedTableSort
  setSelectedOwners: (owners: OwnerId[]) => void
  setSelectedAccounts: (accounts: AccountType[]) => void
  setTableSort: (sort: AggregatedTableSort) => void
}

export function usePortfolioFilterUrlState(): PortfolioFilterUrlState {
  const location = useLocation()
  const navigate = useNavigate()

  const queryState = useMemo(
    () => readPortfolioFilterQuery(location.search),
    [location.search],
  )

  const canonicalSearch = useMemo(
    () =>
      mergePortfolioFilterQuery(location.search, {
        owners: queryState.owners,
        accounts: queryState.accounts,
        sort: queryState.sort,
      }),
    [location.search, queryState.accounts, queryState.owners, queryState.sort],
  )

  useEffect(() => {
    if (canonicalSearch !== location.search) {
      void navigate(
        {
          search: canonicalSearch,
        },
        { replace: true },
      )
    }
  }, [canonicalSearch, location.search, navigate])

  const setSelectedOwners = useCallback(
    (owners: OwnerId[]) => {
      const nextSearch = mergePortfolioFilterQuery(location.search, {
        owners,
        accounts: queryState.accounts,
        sort: queryState.sort,
      })
      if (nextSearch !== location.search) {
        void navigate(
          {
            search: nextSearch,
          },
          { replace: true },
        )
      }
    },
    [location.search, navigate, queryState.accounts, queryState.sort],
  )

  const setSelectedAccounts = useCallback(
    (accounts: AccountType[]) => {
      const nextSearch = mergePortfolioFilterQuery(location.search, {
        owners: queryState.owners,
        accounts,
        sort: queryState.sort,
      })
      if (nextSearch !== location.search) {
        void navigate(
          {
            search: nextSearch,
          },
          { replace: true },
        )
      }
    },
    [location.search, navigate, queryState.owners, queryState.sort],
  )

  const setTableSort = useCallback(
    (sort: AggregatedTableSort) => {
      const nextSearch = mergePortfolioFilterQuery(location.search, {
        owners: queryState.owners,
        accounts: queryState.accounts,
        sort,
      })
      if (nextSearch !== location.search) {
        void navigate(
          {
            search: nextSearch,
          },
          { replace: true },
        )
      }
    },
    [location.search, navigate, queryState.accounts, queryState.owners],
  )

  return {
    selectedOwners: queryState.owners,
    selectedAccounts: queryState.accounts,
    tableSort: queryState.sort,
    setSelectedOwners,
    setSelectedAccounts,
    setTableSort,
  }
}
