import { useCallback, useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { type AccountType, type OwnerId } from '@/lib/model'
import {
  mergePortfolioFilterQuery,
  readPortfolioFilterQuery,
} from '@/lib/url-portfolio-filters'

interface PortfolioFilterUrlState {
  selectedOwners: OwnerId[]
  selectedAccounts: AccountType[]
  setSelectedOwners: (owners: OwnerId[]) => void
  setSelectedAccounts: (accounts: AccountType[]) => void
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
      }),
    [location.search, queryState.accounts, queryState.owners],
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
    [location.search, navigate, queryState.accounts],
  )

  const setSelectedAccounts = useCallback(
    (accounts: AccountType[]) => {
      const nextSearch = mergePortfolioFilterQuery(location.search, {
        owners: queryState.owners,
        accounts,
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
    [location.search, navigate, queryState.owners],
  )

  return {
    selectedOwners: queryState.owners,
    selectedAccounts: queryState.accounts,
    setSelectedOwners,
    setSelectedAccounts,
  }
}
