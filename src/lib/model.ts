export const OWNERS = ['me', 'wife'] as const

export type OwnerId = (typeof OWNERS)[number]

export type AccountType = 'tax' | 'trad' | 'roth'

export const ACCOUNT_TYPES: AccountType[] = ['tax', 'trad', 'roth']

export type ImportedHoldingRow = {
  owner: OwnerId
  ticker: string
  taxShares: number | null
  tradShares: number | null
  rothShares: number | null
  taxCash: number | null
  tradCash: number | null
  rothCash: number | null
  sourceFileName: string
}

export type OwnerImportBundle = {
  owner: OwnerId
  rows: ImportedHoldingRow[]
  sourceFileName: string
  importedAtIso: string
}

export type HoldingsImportState = {
  bundles: Record<OwnerId, OwnerImportBundle | null>
}

export const EMPTY_IMPORT_STATE: HoldingsImportState = {
  bundles: {
    me: null,
    wife: null,
  },
}
