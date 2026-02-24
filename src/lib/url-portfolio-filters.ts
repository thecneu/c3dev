import { ACCOUNT_TYPES, type AccountType, OWNERS, type OwnerId } from '@/lib/model'
import {
  type AggregatedTableSort,
  type AggregatedTableSortKey,
  DEFAULT_AGGREGATED_TABLE_SORT,
  type SortDirection,
} from '@/lib/portfolio-view'

const OWNERS_PARAM_KEY = 'owners'
const ACCOUNTS_PARAM_KEY = 'accounts'
const SORT_PARAM_KEY = 'sort'
const DIRECTION_PARAM_KEY = 'direction'
const DEFAULT_OWNER: OwnerId = 'me'

export interface PortfolioFilterQueryState {
  owners: OwnerId[]
  accounts: AccountType[]
  sort: AggregatedTableSort
}

export function readPortfolioFilterQuery(search: string): PortfolioFilterQueryState {
  const searchParams = new URLSearchParams(search)
  const ownerTokens = readParamTokens(searchParams, OWNERS_PARAM_KEY)
  const accountTokens = readParamTokens(searchParams, ACCOUNTS_PARAM_KEY)
  const sortTokens = readParamTokens(searchParams, SORT_PARAM_KEY)
  const directionTokens = readParamTokens(searchParams, DIRECTION_PARAM_KEY)
  const sortKey = sanitizeSortKey(sortTokens)
  const sortDirection = sanitizeSortDirection(directionTokens, sortKey)

  return {
    owners: sanitizeOwnerSelection(ownerTokens),
    accounts: sanitizeAccountSelection(accountTokens),
    sort: {
      key: sortKey,
      direction: sortDirection,
    },
  }
}

export function writePortfolioFilterQuery(state: PortfolioFilterQueryState): string {
  const owners = sanitizeOwnerSelection(state.owners)
  const accounts = sanitizeAccountSelection(state.accounts)
  const sortKey = sanitizeSortKey([toSortToken(state.sort.key)])
  const sortDirection = sanitizeSortDirection([state.sort.direction], sortKey)
  return `${OWNERS_PARAM_KEY}=${owners.map(encodeURIComponent).join(',')}&${ACCOUNTS_PARAM_KEY}=${accounts
    .map(encodeURIComponent)
    .join(',')}&${SORT_PARAM_KEY}=${encodeURIComponent(toSortToken(sortKey))}&${DIRECTION_PARAM_KEY}=${encodeURIComponent(sortDirection)}`
}

export function mergePortfolioFilterQuery(search: string, state: PortfolioFilterQueryState): string {
  const searchParams = new URLSearchParams(search)
  searchParams.delete(OWNERS_PARAM_KEY)
  searchParams.delete(ACCOUNTS_PARAM_KEY)
  searchParams.delete(SORT_PARAM_KEY)
  searchParams.delete(DIRECTION_PARAM_KEY)

  const entries: string[] = []
  for (const [key, value] of searchParams.entries()) {
    entries.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
  }
  entries.push(writePortfolioFilterQuery(state))

  if (entries.length === 0) {
    return ''
  }
  return `?${entries.join('&')}`
}

function readParamTokens(searchParams: URLSearchParams, key: string): string[] {
  return searchParams.getAll(key).flatMap((rawValue) =>
    rawValue
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter((entry) => entry.length > 0),
  )
}

function sanitizeOwnerSelection(values: readonly string[]): OwnerId[] {
  const selectedOwners = new Set(values.filter(isOwnerId))
  const orderedOwners = OWNERS.filter((owner) => selectedOwners.has(owner))
  if (orderedOwners.length === 0) {
    return [DEFAULT_OWNER]
  }
  return orderedOwners
}

function sanitizeAccountSelection(values: readonly string[]): AccountType[] {
  const selectedAccounts = new Set(values.filter(isAccountType))
  const orderedAccounts = ACCOUNT_TYPES.filter((accountType) => selectedAccounts.has(accountType))
  if (orderedAccounts.length === 0) {
    return [...ACCOUNT_TYPES]
  }
  return orderedAccounts
}

function isOwnerId(value: string): value is OwnerId {
  return value === 'me' || value === 'wife'
}

function isAccountType(value: string): value is AccountType {
  return value === 'tax' || value === 'trad' || value === 'roth'
}

function sanitizeSortKey(values: readonly string[]): AggregatedTableSortKey {
  const validSortTokens = values.filter(isSortToken)
  if (validSortTokens.length === 0) {
    return DEFAULT_AGGREGATED_TABLE_SORT.key
  }
  return fromSortToken(validSortTokens[validSortTokens.length - 1])
}

function sanitizeSortDirection(
  values: readonly string[],
  key: AggregatedTableSortKey,
): SortDirection {
  const validDirections = values.filter(isSortDirection)
  if (validDirections.length > 0) {
    return validDirections[validDirections.length - 1]
  }
  return defaultDirectionForSortKey(key)
}

function defaultDirectionForSortKey(key: AggregatedTableSortKey): SortDirection {
  return key === 'ticker' ? 'asc' : 'desc'
}

function fromSortToken(token: SortToken): AggregatedTableSortKey {
  switch (token) {
    case 'ticker':
      return 'ticker'
    case 'day':
      return 'dayChangePercent'
    case 'total':
      return 'totalDollar'
    case 'percent':
      return 'percentOfSelectedTotal'
  }
}

function toSortToken(key: AggregatedTableSortKey): SortToken {
  switch (key) {
    case 'ticker':
      return 'ticker'
    case 'dayChangePercent':
      return 'day'
    case 'totalDollar':
      return 'total'
    case 'percentOfSelectedTotal':
      return 'percent'
  }
}

type SortToken = 'ticker' | 'day' | 'total' | 'percent'

function isSortToken(value: string): value is SortToken {
  return value === 'ticker' || value === 'day' || value === 'total' || value === 'percent'
}

function isSortDirection(value: string): value is SortDirection {
  return value === 'asc' || value === 'desc'
}
