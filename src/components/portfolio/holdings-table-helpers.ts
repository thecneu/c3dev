import { type AggregatedTableRow, type AggregatedTableSort } from '@/lib/portfolio-view'
import { formatGroupDisplayName, formatThemeDisplayName } from '@/lib/theme-label'
import { type TickerTaxonomyItem } from '@/lib/taxonomy'

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

const AMOUNT_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 4,
})

const CONTEXT_PERCENT_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 1,
})

export function formatSelectedTotal(value: number): string {
  return MONEY_FORMATTER.format(value)
}

export function formatQuantity(row: AggregatedTableRow): string {
  if (row.quantity === null) {
    return ''
  }
  return AMOUNT_FORMATTER.format(row.quantity)
}

export function formatPrice(row: AggregatedTableRow): string {
  if (row.isCash) {
    return ''
  }

  if (row.price === null) {
    return row.valuationStatus === 'missing-price' ? 'missing' : '--'
  }

  return MONEY_FORMATTER.format(row.price)
}

export function formatTotal(row: AggregatedTableRow): string {
  if (row.totalDollar === null) {
    return '--'
  }
  return MONEY_FORMATTER.format(row.totalDollar)
}

export function formatDayChangePercent(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return '--'
  }

  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(2)}%`
}

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`
}

export function formatTargetPercent(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) {
    return '0.00%'
  }
  return formatPercent(value)
}

export function formatThemeEtfPercent(
  leadingPercent: number | null | undefined,
  targetContextPercent: number | undefined,
): string {
  if (leadingPercent === null || leadingPercent === undefined || !Number.isFinite(leadingPercent)) {
    return '--'
  }
  return `${CONTEXT_PERCENT_FORMATTER.format(leadingPercent)} (${formatTargetPercent(targetContextPercent)})`
}

export function formatDollarDelta(row: AggregatedTableRow, targetDollar: number | undefined): string {
  if (row.isCash || row.totalDollar === null) {
    return '--'
  }

  const safeTargetDollar = Number.isFinite(targetDollar) ? (targetDollar ?? 0) : 0
  const deltaDollar = safeTargetDollar - row.totalDollar
  const abs = MONEY_FORMATTER.format(Math.abs(deltaDollar))
  if (deltaDollar > 0) {
    return `+${abs}`
  }
  if (deltaDollar < 0) {
    return `-${abs}`
  }
  return '$0.00'
}

export function formatTotalTargetDeltaClassName(
  row: AggregatedTableRow,
  targetDollar: number | undefined,
): string {
  const baseClass = 'text-[10px] whitespace-nowrap'
  if (row.isCash || row.totalDollar === null) {
    return `${baseClass} text-muted-foreground`
  }

  const safeTargetDollar = Number.isFinite(targetDollar) ? (targetDollar ?? 0) : 0
  const deltaDollar = safeTargetDollar - row.totalDollar
  if (deltaDollar < 0) {
    return `${baseClass} text-red-600 font-semibold`
  }

  return `${baseClass} text-muted-foreground`
}

export function formatHoldingTypeLabel(
  row: AggregatedTableRow,
  taxonomy: TickerTaxonomyItem | undefined,
): string {
  if (row.isCash) {
    return 'Cash'
  }
  if (taxonomy?.assetType === 'etf') {
    return 'ETF'
  }
  if (taxonomy?.assetType === 'stock') {
    return 'Stock'
  }
  return ''
}

export function formatCategoryTheme(themeName: string): string {
  return formatThemeDisplayName(themeName)
}

export function formatCategoryGroup(groupName: string): string {
  return formatGroupDisplayName(groupName)
}

export function compareThemeEtfRows(
  left: AggregatedTableRow,
  right: AggregatedTableRow,
  direction: AggregatedTableSort['direction'],
  leadingPercentByTicker: Record<string, number | null>,
): number {
  if (left.isCash !== right.isCash) {
    return left.isCash ? -1 : 1
  }

  const leftValue = normalizeContextPercent(leadingPercentByTicker[left.ticker])
  const rightValue = normalizeContextPercent(leadingPercentByTicker[right.ticker])
  const valueOrder = compareNullableNumbers(leftValue, rightValue, direction)
  if (valueOrder !== 0) {
    return valueOrder
  }

  return left.ticker.localeCompare(right.ticker)
}

export function compareCategoryRows(
  left: AggregatedTableRow,
  right: AggregatedTableRow,
  direction: 'asc' | 'desc',
  taxonomyByTicker: Record<string, TickerTaxonomyItem>,
): number {
  const cashPriority = compareCashPinnedRows(left, right)
  if (cashPriority !== 0) {
    return cashPriority
  }

  const leftTaxonomy = taxonomyByTicker[left.ticker]
  const rightTaxonomy = taxonomyByTicker[right.ticker]
  const themeCompare = compareCategoryTheme(leftTaxonomy, rightTaxonomy, direction)
  if (themeCompare !== 0) {
    return themeCompare
  }

  const groupCompare = compareCategoryGroup(leftTaxonomy, rightTaxonomy, direction)
  if (groupCompare !== 0) {
    return groupCompare
  }

  const tickerCompare = left.ticker.localeCompare(right.ticker)
  return direction === 'asc' ? tickerCompare : tickerCompare * -1
}

export function compareTypeRows(
  left: AggregatedTableRow,
  right: AggregatedTableRow,
  direction: 'asc' | 'desc',
  taxonomyByTicker: Record<string, TickerTaxonomyItem>,
): number {
  const cashPriority = compareCashPinnedRows(left, right)
  if (cashPriority !== 0) {
    return cashPriority
  }

  const leftLabel = formatHoldingTypeLabel(left, taxonomyByTicker[left.ticker])
  const rightLabel = formatHoldingTypeLabel(right, taxonomyByTicker[right.ticker])
  const typeCompare = compareNullableText(
    leftLabel.length > 0 ? leftLabel : null,
    rightLabel.length > 0 ? rightLabel : null,
    direction,
  )
  if (typeCompare !== 0) {
    return typeCompare
  }

  const categoryCompare = compareCategoryRows(left, right, direction, taxonomyByTicker)
  if (categoryCompare !== 0) {
    return categoryCompare
  }

  const tickerCompare = left.ticker.localeCompare(right.ticker)
  return direction === 'asc' ? tickerCompare : tickerCompare * -1
}

function compareCashPinnedRows(left: AggregatedTableRow, right: AggregatedTableRow): number {
  if (left.isCash === right.isCash) {
    return 0
  }
  return left.isCash ? -1 : 1
}

function compareCategoryTheme(
  left: TickerTaxonomyItem | undefined,
  right: TickerTaxonomyItem | undefined,
  direction: 'asc' | 'desc',
): number {
  const leftTheme = left?.themeName ? formatThemeDisplayName(left.themeName) : ''
  const rightTheme = right?.themeName ? formatThemeDisplayName(right.themeName) : ''
  const themeCompare = leftTheme.localeCompare(rightTheme)
  if (themeCompare === 0) {
    return 0
  }
  return direction === 'asc' ? themeCompare : themeCompare * -1
}

function compareCategoryGroup(
  left: TickerTaxonomyItem | undefined,
  right: TickerTaxonomyItem | undefined,
  direction: 'asc' | 'desc',
): number {
  const leftGroup = left?.groupName ? formatGroupDisplayName(left.groupName) : null
  const rightGroup = right?.groupName ? formatGroupDisplayName(right.groupName) : null
  if (leftGroup === null && rightGroup === null) {
    return 0
  }
  if (leftGroup === null) {
    return 1
  }
  if (rightGroup === null) {
    return -1
  }
  const groupCompare = leftGroup.localeCompare(rightGroup)
  if (groupCompare === 0) {
    return 0
  }
  return direction === 'asc' ? groupCompare : groupCompare * -1
}

function compareNullableText(
  left: string | null,
  right: string | null,
  direction: 'asc' | 'desc',
): number {
  if (left === null && right === null) {
    return 0
  }
  if (left === null) {
    return 1
  }
  if (right === null) {
    return -1
  }

  const valueCompare = left.localeCompare(right)
  if (valueCompare === 0) {
    return 0
  }
  return direction === 'asc' ? valueCompare : valueCompare * -1
}

function compareNullableNumbers(
  left: number | null,
  right: number | null,
  direction: AggregatedTableSort['direction'],
): number {
  if (left === null && right === null) {
    return 0
  }
  if (left === null) {
    return 1
  }
  if (right === null) {
    return -1
  }
  if (left === right) {
    return 0
  }
  return direction === 'asc' ? left - right : right - left
}

function normalizeContextPercent(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null
  }
  return value
}
