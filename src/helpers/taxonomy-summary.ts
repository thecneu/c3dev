const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

type FormatSummaryLabelParams = {
  value: number
  targetValue: number
  totalDollar: number
}

export type SummaryDeltaTone = 'negative' | 'default'

export type SummaryDisplay = {
  valueLabel: string
  deltaLabel: string
  deltaTone: SummaryDeltaTone
}

export function buildSummaryDisplay({
  value,
  targetValue,
  totalDollar,
}: FormatSummaryLabelParams): SummaryDisplay {
  const safeValue = Number.isFinite(value) ? value : 0
  const safeTargetValue = Number.isFinite(targetValue) ? targetValue : 0
  const currentPercentOfTotal = totalDollar > 0 ? value / totalDollar : 0
  const targetPercentOfTotal = totalDollar > 0 ? targetValue / totalDollar : 0

  const delta = safeTargetValue - safeValue
  return {
    valueLabel: `${MONEY_FORMATTER.format(safeValue)} (${formatPercent(currentPercentOfTotal)} / ${formatPercent(targetPercentOfTotal)})`,
    deltaLabel: formatDollarDelta(delta),
    deltaTone: delta < 0 ? 'negative' : 'default',
  }
}

export function normalizeThemeName(value: string): string {
  return value.trim().toLowerCase()
}

export function summaryDeltaClassName(tone: SummaryDeltaTone): string {
  const baseClass = 'text-[10px] whitespace-nowrap'
  if (tone === 'negative') {
    return `${baseClass} text-red-600 font-semibold`
  }
  return `${baseClass} text-muted-foreground`
}

function formatPercent(value: number): string {
  if (!Number.isFinite(value)) {
    return '0.0%'
  }
  return `${(value * 100).toFixed(1)}%`
}

function formatDollarDelta(delta: number): string {
  const absoluteLabel = MONEY_FORMATTER.format(Math.abs(delta))
  if (delta > 0) {
    return `+${absoluteLabel}`
  }
  if (delta < 0) {
    return `-${absoluteLabel}`
  }
  return '$0.00'
}
