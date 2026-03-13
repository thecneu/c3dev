import { ACCOUNT_TYPES, type AccountType, OWNERS, type OwnerId } from '@/lib/model'
import {
  type AggregatedTableSort,
  type AggregatedTableSortKey,
  DEFAULT_AGGREGATED_TABLE_SORT,
  type SortDirection,
} from '@/lib/portfolio-view'
import { type SidebarFilterId, parseSidebarFilterId } from '@/lib/sidebar-taxonomy-filter'

const OWNERS_PARAM_KEY = 'owners'
const ACCOUNTS_PARAM_KEY = 'accounts'
const SORT_PARAM_KEY = 'sort'
const DIRECTION_PARAM_KEY = 'direction'
const SIDEBAR_FILTER_PARAM_KEY = 'sidebar'
const DEFAULT_OWNER: OwnerId = 'me'

export type PortfolioFilterQueryState = {
  owners: OwnerId[]
  accounts: AccountType[]
  sidebarFilter: SidebarFilterId | null
  sort: AggregatedTableSort
}

export function readPortfolioFilterQuery(search: string): PortfolioFilterQueryState {
  const searchParams = new URLSearchParams(search)
  const ownerParam = readParamState(searchParams, OWNERS_PARAM_KEY)
  const accountParam = readParamState(searchParams, ACCOUNTS_PARAM_KEY)
  const sortTokens = readParamTokens(searchParams, SORT_PARAM_KEY)
  const directionTokens = readParamTokens(searchParams, DIRECTION_PARAM_KEY)
  const sidebarFilterTokens = readParamTokens(searchParams, SIDEBAR_FILTER_PARAM_KEY)
  const sortKey = sanitizeSortKey(sortTokens)
  const sortDirection = sanitizeSortDirection(directionTokens, sortKey)
  const sidebarFilter = sanitizeSidebarFilter(sidebarFilterTokens)

  const normalizedOwners = normalizeOwnerSelection(ownerParam.tokens)
  const normalizedAccounts = normalizeAccountSelection(accountParam.tokens)

  return {
    owners: resolveOwnersSelection(normalizedOwners, ownerParam),
    accounts: resolveAccountsSelection(normalizedAccounts, accountParam),
    sidebarFilter,
    sort: {
      key: sortKey,
      direction: sortDirection,
    },
  }
}

export function writePortfolioFilterQuery(state: PortfolioFilterQueryState): string {
  const owners = normalizeOwnerSelection(state.owners)
  const accounts = normalizeAccountSelection(state.accounts)
  const sortKey = sanitizeSortKey([toSortToken(state.sort.key)])
  const sortDirection = sanitizeSortDirection([state.sort.direction], sortKey)
  const entries = [
    `${OWNERS_PARAM_KEY}=${owners.map(encodeURIComponent).join(',')}`,
    `${ACCOUNTS_PARAM_KEY}=${accounts.map(encodeURIComponent).join(',')}`,
    `${SORT_PARAM_KEY}=${encodeURIComponent(toSortToken(sortKey))}`,
    `${DIRECTION_PARAM_KEY}=${encodeURIComponent(sortDirection)}`,
  ]

  if (state.sidebarFilter) {
    entries.push(`${SIDEBAR_FILTER_PARAM_KEY}=${encodeURIComponent(state.sidebarFilter)}`)
  }

  return entries.join('&')
}

export function mergePortfolioFilterQuery(search: string, state: PortfolioFilterQueryState): string {
  const searchParams = new URLSearchParams(search)
  searchParams.delete(OWNERS_PARAM_KEY)
  searchParams.delete(ACCOUNTS_PARAM_KEY)
  searchParams.delete(SORT_PARAM_KEY)
  searchParams.delete(DIRECTION_PARAM_KEY)
  searchParams.delete(SIDEBAR_FILTER_PARAM_KEY)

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

function normalizeOwnerSelection(values: readonly string[]): OwnerId[] {
  const selectedOwners = new Set(values.filter(isOwnerId))
  return OWNERS.filter((owner) => selectedOwners.has(owner))
}

function normalizeAccountSelection(values: readonly string[]): AccountType[] {
  const selectedAccounts = new Set(values.filter(isAccountType))
  return ACCOUNT_TYPES.filter((accountType) => selectedAccounts.has(accountType))
}

type ParamState = {
  hasKey: boolean
  tokens: string[]
  hasAnyNonEmptyToken: boolean
}

function readParamState(searchParams: URLSearchParams, key: string): ParamState {
  const hasKey = searchParams.has(key)
  const rawValues = searchParams.getAll(key)
  const tokens = rawValues.flatMap((rawValue) =>
    rawValue
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter((entry) => entry.length > 0),
  )
  const hasAnyNonEmptyToken = rawValues.some((rawValue) =>
    rawValue
      .split(',')
      .some((entry) => entry.trim().length > 0),
  )

  return {
    hasKey,
    tokens,
    hasAnyNonEmptyToken,
  }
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
  return key === 'ticker' || key === 'type' || key === 'category' ? 'asc' : 'desc'
}

function fromSortToken(token: SortToken): AggregatedTableSortKey {
  switch (token) {
    case 'ticker':
      return 'ticker'
    case 'type':
      return 'type'
    case 'category':
      return 'category'
    case 'day':
      return 'dayChangePercent'
    case 'total':
      return 'totalDollar'
    case 'context':
      return 'themeEtfPercent'
    case 'percent':
      return 'percentOfSelectedTotal'
  }
}

function toSortToken(key: AggregatedTableSortKey): SortToken {
  switch (key) {
    case 'ticker':
      return 'ticker'
    case 'type':
      return 'type'
    case 'category':
      return 'category'
    case 'dayChangePercent':
      return 'day'
    case 'totalDollar':
      return 'total'
    case 'themeEtfPercent':
      return 'context'
    case 'percentOfSelectedTotal':
      return 'percent'
  }
}

type SortToken = 'ticker' | 'type' | 'category' | 'day' | 'total' | 'context' | 'percent'

function isSortToken(value: string): value is SortToken {
  return (
    value === 'ticker' ||
    value === 'type' ||
    value === 'category' ||
    value === 'day' ||
    value === 'total' ||
    value === 'context' ||
    value === 'percent'
  )
}

function isSortDirection(value: string): value is SortDirection {
  return value === 'asc' || value === 'desc'
}

function resolveOwnersSelection(normalizedOwners: OwnerId[], ownerParam: ParamState): OwnerId[] {
  if (normalizedOwners.length > 0) {
    return normalizedOwners
  }
  if (ownerParam.hasKey && !ownerParam.hasAnyNonEmptyToken) {
    return []
  }
  return [DEFAULT_OWNER]
}

function resolveAccountsSelection(normalizedAccounts: AccountType[], accountParam: ParamState): AccountType[] {
  if (normalizedAccounts.length > 0) {
    return normalizedAccounts
  }
  if (accountParam.hasKey && !accountParam.hasAnyNonEmptyToken) {
    return []
  }
  return [...ACCOUNT_TYPES]
}

function sanitizeSidebarFilter(values: readonly string[]): SidebarFilterId | null {
  for (let index = values.length - 1; index >= 0; index -= 1) {
    const parsed = parseSidebarFilterId(values[index])
    if (parsed) {
      return parsed
    }
  }
  return null
}
