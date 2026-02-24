import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { type AccountType, type OwnerId } from '@/lib/model'
import { type AggregatedTableSort } from '@/lib/portfolio-view'
import {
  mergePortfolioFilterQuery,
  readPortfolioFilterQuery,
} from '@/lib/url-portfolio-filters'

type PortfolioFilterUrlState = {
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

  const queryState = readPortfolioFilterQuery(location.search)
  const canonicalSearch = mergePortfolioFilterQuery(location.search, {
    owners: queryState.owners,
    accounts: queryState.accounts,
    sort: queryState.sort,
  })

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

  const setSelectedOwners = (owners: OwnerId[]) => {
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
  }

  const setSelectedAccounts = (accounts: AccountType[]) => {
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
  }

  const setTableSort = (sort: AggregatedTableSort) => {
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
  }

  return {
    selectedOwners: queryState.owners,
    selectedAccounts: queryState.accounts,
    tableSort: queryState.sort,
    setSelectedOwners,
    setSelectedAccounts,
    setTableSort,
  }
}
