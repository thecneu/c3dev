import { type TickerTargetItem } from '@/api/types'
import { formatThemeDisplayName } from '@/lib/theme-label'
import { ACCOUNT_TYPES, type AccountType, type OwnerId } from '@/lib/model'
import { type PortfolioPosition, type PriceLookupItem, buildAggregatedTableRows } from '@/lib/portfolio-view'
import { type TickerTaxonomyItem } from '@/lib/taxonomy'

export type TickerTargetRow = {
  accountType: AccountType
  ticker: string
  groupId: string
  groupLabel: string
  currentDollar: number
  currentPctOfAccount: number
  accountTotalDollar: number
  groupTotalDollar: number
  existingTargetPctOfAccount: number | null
}

export type TickerTargetGroup = {
  accountType: AccountType
  id: string
  label: string
  currentTotalDollar: number
  rows: TickerTargetRow[]
}

export type TickerTargetAccountSection = {
  accountType: AccountType
  accountTotalDollar: number
  groups: TickerTargetGroup[]
}

type BuildTickerTargetSectionsParams = {
  positions: PortfolioPosition[]
  selectedOwner: OwnerId
  priceByTicker: Record<string, PriceLookupItem> | undefined
  taxonomyByTicker: Record<string, TickerTaxonomyItem>
  tickerTargets: TickerTargetItem[]
}

type RowDraft = {
  accountType: AccountType
  ticker: string
  currentDollar: number
  currentPctOfAccount: number
  existingTargetPctOfAccount: number | null
}

type GroupDescriptor = {
  id: string
  label: string
  rank: number
}

type GroupBucket = {
  accountType: AccountType
  id: string
  label: string
  rank: number
  currentTotalDollar: number
  rows: RowDraft[]
}

export function buildTickerTargetSections({
  positions,
  selectedOwner,
  priceByTicker,
  taxonomyByTicker,
  tickerTargets,
}: BuildTickerTargetSectionsParams): TickerTargetAccountSection[] {
  const targetBySlice = new Map<string, number>()
  for (const target of tickerTargets) {
    if (target.owner !== selectedOwner) {
      continue
    }
    targetBySlice.set(buildTickerTargetKey(target.accountType, target.ticker), target.targetPctOfAccount)
  }

  return ACCOUNT_TYPES.map((accountType) => {
    const rowsResult = buildAggregatedTableRows({
      positions,
      selectedOwners: [selectedOwner],
      selectedAccounts: [accountType],
      priceByTicker,
    })

    const groupsById = new Map<string, GroupBucket>()
    for (const row of rowsResult.rows) {
      if (row.isCash || row.totalDollar === null || row.totalDollar <= 0) {
        continue
      }

      const descriptor = buildGroupDescriptor(taxonomyByTicker[row.ticker])
      const bucket = groupsById.get(descriptor.id)
      const draftRow: RowDraft = {
        accountType,
        ticker: row.ticker,
        currentDollar: row.totalDollar,
        currentPctOfAccount: row.percentOfSelectedTotal,
        existingTargetPctOfAccount:
          targetBySlice.get(buildTickerTargetKey(accountType, row.ticker)) ?? null,
      }

      if (!bucket) {
        groupsById.set(descriptor.id, {
          accountType,
          id: descriptor.id,
          label: descriptor.label,
          rank: descriptor.rank,
          currentTotalDollar: row.totalDollar,
          rows: [draftRow],
        })
        continue
      }

      bucket.currentTotalDollar += row.totalDollar
      bucket.rows.push(draftRow)
    }

    const groups = [...groupsById.values()]
      .sort((left, right) => {
        if (left.rank !== right.rank) {
          return left.rank - right.rank
        }
        return left.label.localeCompare(right.label)
      })
      .map((group) => {
        const rows = [...group.rows]
          .sort((left, right) => {
            if (right.currentDollar !== left.currentDollar) {
              return right.currentDollar - left.currentDollar
            }
            return left.ticker.localeCompare(right.ticker)
          })
          .map((row) => ({
            accountType: row.accountType,
            ticker: row.ticker,
            groupId: group.id,
            groupLabel: group.label,
            currentDollar: row.currentDollar,
            currentPctOfAccount: row.currentPctOfAccount,
            accountTotalDollar: rowsResult.selectedTotalDollar,
            groupTotalDollar: group.currentTotalDollar,
            existingTargetPctOfAccount: row.existingTargetPctOfAccount,
          }))

        return {
          accountType: group.accountType,
          id: group.id,
          label: group.label,
          currentTotalDollar: group.currentTotalDollar,
          rows,
        }
      })

    return {
      accountType,
      accountTotalDollar: rowsResult.selectedTotalDollar,
      groups,
    }
  })
}

export function buildTickerTargetKey(accountType: AccountType, ticker: string): string {
  return `${accountType}:${ticker.toUpperCase()}`
}

function buildGroupDescriptor(
  taxonomy: TickerTaxonomyItem | undefined,
): GroupDescriptor {
  if (
    taxonomy?.assetType === 'etf' &&
    taxonomy.strategyBucket === 'core' &&
    taxonomy.themeName?.trim().toLowerCase() === 'broad'
  ) {
    return {
      id: 'core-etf-broad',
      label: 'ETF Broad',
      rank: 0,
    }
  }

  if (
    taxonomy?.assetType === 'etf' &&
    taxonomy.strategyBucket === 'core' &&
    taxonomy.themeName?.trim().toLowerCase() === 'tech'
  ) {
    return {
      id: 'core-etf-tech',
      label: 'ETF Tech',
      rank: 1,
    }
  }

  if (taxonomy?.strategyBucket === 'growth' && taxonomy.themeName?.trim()) {
    const themeName = taxonomy.themeName.trim()
    return {
      id: `growth-theme:${themeName.toLowerCase()}`,
      label: formatThemeDisplayName(themeName),
      rank: 2,
    }
  }

  if (taxonomy?.strategyBucket === 'core' && taxonomy.assetType === 'stock') {
    return {
      id: 'core-stock',
      label: 'Core Stock',
      rank: 3,
    }
  }

  if (taxonomy?.strategyBucket === 'core' && taxonomy.assetType === 'etf') {
    return {
      id: 'core-etf-other',
      label: 'ETF Other',
      rank: 4,
    }
  }

  if (taxonomy?.strategyBucket === 'growth') {
    return {
      id: 'growth-unclassified',
      label: 'Growth Unclassified',
      rank: 5,
    }
  }

  if (taxonomy?.assetType === 'etf') {
    return {
      id: 'etf-unclassified',
      label: 'ETF Unclassified',
      rank: 6,
    }
  }

  if (taxonomy?.assetType === 'stock') {
    return {
      id: 'stock-unclassified',
      label: 'Stock Unclassified',
      rank: 7,
    }
  }

  return {
    id: 'unclassified',
    label: 'Unclassified',
    rank: 8,
  }
}
