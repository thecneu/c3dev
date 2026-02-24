import { type OwnerId } from '@/lib/model'
import { type StrategyBucket, type TaxonomyAssetType } from '@/lib/taxonomy'

const ACCOUNT_TYPES = ['tax', 'trad', 'roth'] as const

export function readRecord(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Invalid ${field} format.`)
  }
  return value as Record<string, unknown>
}

export function readArray(value: unknown, field: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`Invalid ${field} format.`)
  }
  return value
}

export function readOwnerId(value: unknown): OwnerId {
  if (value === 'me' || value === 'wife') {
    return value
  }
  throw new Error('Invalid owner value.')
}

export function readAccountType(value: unknown): 'tax' | 'trad' | 'roth' {
  if (ACCOUNT_TYPES.includes(value as (typeof ACCOUNT_TYPES)[number])) {
    return value as 'tax' | 'trad' | 'roth'
  }
  throw new Error('Invalid accountType value.')
}

export function readPriceSource(value: unknown): 'live' | 'stale' | 'error' {
  if (value === 'live' || value === 'stale' || value === 'error') {
    return value
  }
  throw new Error('Invalid price source value.')
}

export function readTaxonomyAssetTypeOrNull(value: unknown): TaxonomyAssetType | null {
  if (value === null) {
    return null
  }
  if (value === 'stock' || value === 'etf') {
    return value
  }
  throw new Error('Invalid taxonomy assetType value.')
}

export function readStrategyBucketOrNull(value: unknown): StrategyBucket | null {
  if (value === null) {
    return null
  }
  return readStrategyBucket(value)
}

export function readStrategyBucket(value: unknown): StrategyBucket {
  if (value === 'core' || value === 'growth') {
    return value
  }
  throw new Error('Invalid strategy bucket value.')
}

export function readString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new Error(`Invalid ${field} format.`)
  }
  return value
}

export function readStringOrNull(value: unknown, field: string): string | null {
  if (value === null) {
    return null
  }
  return readString(value, field)
}

export function readNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Invalid ${field} format.`)
  }
  return value
}

export function readNumberOrNull(value: unknown, field: string): number | null {
  if (value === null) {
    return null
  }
  return readNumber(value, field)
}

export function readPositiveNumber(value: unknown, field: string): number {
  const parsed = readNumber(value, field)
  if (parsed <= 0) {
    throw new Error(`Invalid ${field} format.`)
  }
  return parsed
}

export function readPositiveNumberOrNull(value: unknown, field: string): number | null {
  if (value === null) {
    return null
  }
  return readPositiveNumber(value, field)
}

export function readBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') {
    throw new Error(`Invalid ${field} format.`)
  }
  return value
}
