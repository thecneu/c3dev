import { type PortfolioSliceTarget } from '@/api/types'
import { type BucketSnapshot } from '@/helpers/portfolio-target-editor-types'
import { type AccountType } from '@/lib/model'

export type TargetBucket = BucketSnapshot['bucket']

export type ParseTargetsResult =
  | {
      ok: true
      value: {
        cash: number
        core: number
        growth: number
      }
      total: number
      autoFilledBuckets: TargetBucket[]
    }
  | {
      ok: false
      message: string
    }

const TARGET_BUCKETS: TargetBucket[] = ['cash', 'core', 'growth']

export function parseTargets(
  valuesRaw: Record<TargetBucket, string>,
  existingTarget: PortfolioSliceTarget | null,
): ParseTargetsResult {
  const hasAnyInput = TARGET_BUCKETS.some((bucket) => valuesRaw[bucket].trim().length > 0)
  if (!hasAnyInput && !existingTarget) {
    return { ok: false, message: 'Enter at least one target value.' }
  }

  const baseValues: Record<TargetBucket, number | null> = existingTarget
    ? {
        cash: existingTarget.cashTargetPct * 100,
        core: existingTarget.coreTargetPct * 100,
        growth: existingTarget.growthTargetPct * 100,
      }
    : {
        cash: null,
        core: null,
        growth: null,
      }

  const resolvedValues: Record<TargetBucket, number | null> = {
    cash: null,
    core: null,
    growth: null,
  }

  for (const bucket of TARGET_BUCKETS) {
    const parsed = parseOptionalPercentInput(valuesRaw[bucket])
    if (parsed === 'invalid') {
      return { ok: false, message: 'Each target must be a number between 0 and 100.' }
    }

    resolvedValues[bucket] = parsed === null ? baseValues[bucket] : parsed
  }

  const unresolvedBuckets = TARGET_BUCKETS.filter((bucket) => resolvedValues[bucket] === null)
  const providedTotal = TARGET_BUCKETS.reduce((sum, bucket) => sum + (resolvedValues[bucket] ?? 0), 0)

  if (providedTotal > 100.01) {
    return { ok: false, message: 'Target total cannot exceed 100%.' }
  }

  const remaining = 100 - providedTotal
  if (remaining < -0.01) {
    return { ok: false, message: 'Target total cannot exceed 100%.' }
  }

  if (unresolvedBuckets.length > 0) {
    const fillPerBucket = remaining / unresolvedBuckets.length
    for (const bucket of unresolvedBuckets) {
      resolvedValues[bucket] = fillPerBucket
    }
  }

  const totalPercent = TARGET_BUCKETS.reduce((sum, bucket) => sum + (resolvedValues[bucket] ?? 0), 0)
  if (Math.abs(totalPercent - 100) > 0.01) {
    return { ok: false, message: 'Cash + Core + Growth must equal 100%.' }
  }

  return {
    ok: true,
    value: {
      cash: (resolvedValues.cash ?? 0) / 100,
      core: (resolvedValues.core ?? 0) / 100,
      growth: (resolvedValues.growth ?? 0) / 100,
    },
    total: totalPercent / 100,
    autoFilledBuckets: unresolvedBuckets,
  }
}

export function labelForTargetBucket(bucket: TargetBucket): string {
  if (bucket === 'cash') {
    return 'Cash'
  }
  if (bucket === 'core') {
    return 'Core'
  }
  return 'Growth'
}

export function labelForAccountType(accountType: AccountType): string {
  if (accountType === 'tax') {
    return 'Tax'
  }
  if (accountType === 'trad') {
    return 'IRA'
  }
  return 'Roth'
}

export function toPercentInput(value: number): string {
  return (value * 100).toFixed(2)
}

function parseOptionalPercentInput(raw: string): number | null | 'invalid' {
  const trimmed = raw.trim()
  if (trimmed.length === 0) {
    return null
  }
  const parsed = Number.parseFloat(trimmed)
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    return 'invalid'
  }
  return parsed
}
