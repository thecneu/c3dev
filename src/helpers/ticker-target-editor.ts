export type TickerTargetEditField = 'accountPercent' | 'groupPercent' | 'targetDollar'

export type ResolveTickerTargetEditResult =
  | {
      ok: true
      targetPctOfAccount: number
      accountPercentInput: string
      groupPercentInput: string
      targetDollarInput: string
    }
  | {
      ok: false
      message: string
    }

type ResolveTickerTargetEditParams = {
  field: TickerTargetEditField
  rawValue: string
  accountTotalDollar: number
  groupTotalDollar: number
}

export function resolveTickerTargetEdit({
  field,
  rawValue,
  accountTotalDollar,
  groupTotalDollar,
}: ResolveTickerTargetEditParams): ResolveTickerTargetEditResult {
  const parsed = parseOptionalNumber(rawValue)
  if (parsed === null) {
    return { ok: false, message: 'Enter a number.' }
  }

  if (field === 'accountPercent') {
    if (parsed < 0 || parsed > 100) {
      return { ok: false, message: 'Target % of account must be between 0 and 100.' }
    }
    if (accountTotalDollar <= 0) {
      return { ok: false, message: 'Account total must be greater than zero.' }
    }
    const targetPctOfAccount = parsed / 100
    return buildResolvedResult(targetPctOfAccount, accountTotalDollar, groupTotalDollar)
  }

  if (field === 'groupPercent') {
    if (parsed < 0 || parsed > 100) {
      return { ok: false, message: 'Target % in group must be between 0 and 100.' }
    }
    if (groupTotalDollar <= 0) {
      return { ok: false, message: 'Group total must be greater than zero.' }
    }
    if (accountTotalDollar <= 0) {
      return { ok: false, message: 'Account total must be greater than zero.' }
    }

    const targetDollar = (parsed / 100) * groupTotalDollar
    const targetPctOfAccount = targetDollar / accountTotalDollar
    return buildResolvedResult(targetPctOfAccount, accountTotalDollar, groupTotalDollar)
  }

  if (parsed < 0) {
    return { ok: false, message: 'Target $ must be zero or greater.' }
  }
  if (accountTotalDollar <= 0) {
    return { ok: false, message: 'Account total must be greater than zero.' }
  }

  const targetPctOfAccount = parsed / accountTotalDollar
  return buildResolvedResult(targetPctOfAccount, accountTotalDollar, groupTotalDollar)
}

export function targetDollarFromPct(
  targetPctOfAccount: number,
  accountTotalDollar: number,
): number {
  if (
    !Number.isFinite(targetPctOfAccount) ||
    !Number.isFinite(accountTotalDollar) ||
    accountTotalDollar <= 0
  ) {
    return 0
  }
  return targetPctOfAccount * accountTotalDollar
}

function buildResolvedResult(
  targetPctOfAccount: number,
  accountTotalDollar: number,
  groupTotalDollar: number,
): ResolveTickerTargetEditResult {
  const targetDollar = targetDollarFromPct(targetPctOfAccount, accountTotalDollar)
  const targetPctOfGroup = groupTotalDollar > 0 ? targetDollar / groupTotalDollar : 0

  return {
    ok: true,
    targetPctOfAccount,
    accountPercentInput: toPercentInput(targetPctOfAccount),
    groupPercentInput: toPercentInput(targetPctOfGroup),
    targetDollarInput: toDollarInput(targetDollar),
  }
}

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed.length === 0) {
    return null
  }
  const value = Number.parseFloat(trimmed)
  if (!Number.isFinite(value)) {
    return null
  }
  return value
}

function toPercentInput(value: number): string {
  return (value * 100).toFixed(2)
}

function toDollarInput(value: number): string {
  return value.toFixed(2)
}
