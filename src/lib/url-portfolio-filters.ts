import { ACCOUNT_TYPES, type AccountType, OWNERS, type OwnerId } from '@/lib/model'

const OWNERS_PARAM_KEY = 'owners'
const ACCOUNTS_PARAM_KEY = 'accounts'

export interface PortfolioFilterQueryState {
  owners: OwnerId[]
  accounts: AccountType[]
}

export function readPortfolioFilterQuery(search: string): PortfolioFilterQueryState {
  const searchParams = new URLSearchParams(search)
  const ownerTokens = readParamTokens(searchParams, OWNERS_PARAM_KEY)
  const accountTokens = readParamTokens(searchParams, ACCOUNTS_PARAM_KEY)

  return {
    owners: sanitizeOwnerSelection(ownerTokens),
    accounts: sanitizeAccountSelection(accountTokens),
  }
}

export function writePortfolioFilterQuery(state: PortfolioFilterQueryState): string {
  const owners = sanitizeOwnerSelection(state.owners)
  const accounts = sanitizeAccountSelection(state.accounts)
  return `${OWNERS_PARAM_KEY}=${owners.map(encodeURIComponent).join(',')}&${ACCOUNTS_PARAM_KEY}=${accounts
    .map(encodeURIComponent)
    .join(',')}`
}

export function mergePortfolioFilterQuery(search: string, state: PortfolioFilterQueryState): string {
  const searchParams = new URLSearchParams(search)
  searchParams.delete(OWNERS_PARAM_KEY)
  searchParams.delete(ACCOUNTS_PARAM_KEY)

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
    return [...OWNERS]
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
