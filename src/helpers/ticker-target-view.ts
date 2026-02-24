import { type TickerTargetAccountSection, type TickerTargetGroup, type TickerTargetRow, buildTickerTargetKey } from '@/helpers/ticker-targets'
import { targetDollarFromPct } from '@/helpers/ticker-target-editor'

export type TickerTargetRowDraft = {
  targetPctOfAccount: number | null
  accountPercentInput: string
  groupPercentInput: string
  targetDollarInput: string
  message: string | null
  dirty: boolean
}

export type TickerTargetRowDisplay = {
  accountPercentInput: string
  groupPercentInput: string
  targetDollarInput: string
  targetPctOfAccount: number | null
  message: string | null
  dirty: boolean
  canSave: boolean
}

export type TickerTargetGroupSummary = {
  targetTotalDollar: number
  targetPercentOfAccount: number
  targetPercentOfGroup: number
  dirtyCount: number
  savableCount: number
  isOverAllocated: boolean
}

export function buildTickerTargetIndexMaps(accountSections: TickerTargetAccountSection[]): {
  rowByKey: Record<string, TickerTargetRow>
  groupByKey: Record<string, { accountType: TickerTargetRow['accountType']; rowKeys: string[] }>
} {
  const rowByKey: Record<string, TickerTargetRow> = {}
  const groupByKey: Record<
    string,
    { accountType: TickerTargetRow['accountType']; rowKeys: string[] }
  > = {}

  for (const section of accountSections) {
    for (const group of section.groups) {
      const groupKey = `${group.accountType}:${group.id}`
      groupByKey[groupKey] = { accountType: group.accountType, rowKeys: [] }
      for (const row of group.rows) {
        const rowKey = buildTickerTargetKey(row.accountType, row.ticker)
        rowByKey[rowKey] = row
        groupByKey[groupKey]?.rowKeys.push(rowKey)
      }
    }
  }

  return { rowByKey, groupByKey }
}

export function resolveTickerTargetRowDisplay(
  row: TickerTargetRow,
  draft: TickerTargetRowDraft | undefined,
): TickerTargetRowDisplay {
  if (draft) {
    return {
      accountPercentInput: draft.accountPercentInput,
      groupPercentInput: draft.groupPercentInput,
      targetDollarInput: draft.targetDollarInput,
      targetPctOfAccount: draft.targetPctOfAccount,
      message: draft.message,
      dirty: draft.dirty,
      canSave:
        draft.dirty &&
        draft.message === null &&
        draft.targetPctOfAccount !== null &&
        Number.isFinite(draft.targetPctOfAccount),
    }
  }

  if (row.existingTargetPctOfAccount === null) {
    return {
      accountPercentInput: '',
      groupPercentInput: '',
      targetDollarInput: '',
      targetPctOfAccount: null,
      message: null,
      dirty: false,
      canSave: false,
    }
  }

  const targetDollar = targetDollarFromPct(row.existingTargetPctOfAccount, row.accountTotalDollar)
  const targetPctOfGroup = row.groupTotalDollar > 0 ? targetDollar / row.groupTotalDollar : 0

  return {
    accountPercentInput: (row.existingTargetPctOfAccount * 100).toFixed(2),
    groupPercentInput: (targetPctOfGroup * 100).toFixed(2),
    targetDollarInput: targetDollar.toFixed(2),
    targetPctOfAccount: row.existingTargetPctOfAccount,
    message: null,
    dirty: false,
    canSave: false,
  }
}

export function buildTickerTargetGroupSummary(
  group: TickerTargetGroup,
  draftByKey: Record<string, TickerTargetRowDraft>,
): TickerTargetGroupSummary {
  let targetTotalDollar = 0
  let dirtyCount = 0
  let savableCount = 0
  const accountTotalDollar = group.rows[0]?.accountTotalDollar ?? 0

  for (const row of group.rows) {
    const rowKey = buildTickerTargetKey(row.accountType, row.ticker)
    const display = resolveTickerTargetRowDisplay(row, draftByKey[rowKey])
    if (display.dirty) {
      dirtyCount += 1
    }
    if (display.canSave) {
      savableCount += 1
    }

    if (display.targetPctOfAccount !== null) {
      targetTotalDollar += targetDollarFromPct(display.targetPctOfAccount, row.accountTotalDollar)
    }
  }

  const targetPercentOfAccount =
    accountTotalDollar > 0 ? targetTotalDollar / accountTotalDollar : 0
  const targetPercentOfGroup =
    group.currentTotalDollar > 0 ? targetTotalDollar / group.currentTotalDollar : 0

  return {
    targetTotalDollar,
    targetPercentOfAccount,
    targetPercentOfGroup,
    dirtyCount,
    savableCount,
    isOverAllocated: targetPercentOfGroup > 1.0 + 1e-6,
  }
}

export function labelForAccountType(accountType: TickerTargetRow['accountType']): string {
  if (accountType === 'tax') {
    return 'Tax'
  }
  if (accountType === 'trad') {
    return 'IRA'
  }
  return 'Roth'
}
