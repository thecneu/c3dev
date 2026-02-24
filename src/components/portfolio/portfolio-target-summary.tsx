import { type AccountType, type OwnerId } from '@/lib/model'

import { type TargetBreakdownRow } from '@/helpers/portfolio-targets'

type PortfolioTargetSummaryProps = {
  rows: TargetBreakdownRow[]
  selectedTotalDollar: number
  coveredTotalDollar: number
  missingSlices: Array<{ owner: OwnerId; accountType: AccountType }>
}

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

const PERCENT_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 1,
})

export function PortfolioTargetSummary({
  rows,
  selectedTotalDollar,
  coveredTotalDollar,
  missingSlices,
}: PortfolioTargetSummaryProps) {
  return (
    <section className="border-border space-y-3 rounded-md border p-3">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">Target View</h2>
        <p className="text-muted-foreground text-sm">Actual vs implied target allocation for selected owners/accounts.</p>
      </div>

      {coveredTotalDollar <= 0 ? (
        <div className="border-border bg-muted/30 rounded-md border p-3 text-sm text-muted-foreground">
          No targets configured for the current selection.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-muted/40">
                <th className="px-2 py-1.5 text-left">Bucket</th>
                <th className="px-2 py-1.5 text-right">Actual $</th>
                <th className="px-2 py-1.5 text-right">Actual %</th>
                <th className="px-2 py-1.5 text-right">Target $</th>
                <th className="px-2 py-1.5 text-right">Target %</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.bucket} className="border-border border-t">
                  <td className="px-2 py-1.5 font-medium">{bucketLabel(row.bucket)}</td>
                  <td className="px-2 py-1.5 text-right">{MONEY_FORMATTER.format(row.actualDollar)}</td>
                  <td className="px-2 py-1.5 text-right">{PERCENT_FORMATTER.format(row.actualPercentOfSelected)}</td>
                  <td className="px-2 py-1.5 text-right">{MONEY_FORMATTER.format(row.targetDollar)}</td>
                  <td className="px-2 py-1.5 text-right">{PERCENT_FORMATTER.format(row.targetPercentOfSelected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-muted-foreground text-xs">
        Target coverage: {MONEY_FORMATTER.format(coveredTotalDollar)} of {MONEY_FORMATTER.format(selectedTotalDollar)} selected.
      </p>

      {missingSlices.length > 0 ? (
        <p className="text-xs text-amber-600">
          Missing targets for: {missingSlices.map((slice) => formatSlice(slice.owner, slice.accountType)).join(', ')}.
        </p>
      ) : null}
    </section>
  )
}

export function PortfolioTargetSummarySkeleton() {
  return (
    <section className="border-border space-y-3 rounded-md border p-3">
      <div className="bg-muted h-5 w-28 animate-pulse rounded" />
      <div className="bg-muted/70 h-3 w-full animate-pulse rounded" />
      <div className="bg-muted/70 h-3 w-11/12 animate-pulse rounded" />
      <div className="bg-muted/70 h-3 w-9/12 animate-pulse rounded" />
    </section>
  )
}

function bucketLabel(bucket: TargetBreakdownRow['bucket']): string {
  if (bucket === 'cash') {
    return 'Cash'
  }
  if (bucket === 'core') {
    return 'Core'
  }
  return 'Growth'
}

function formatSlice(owner: OwnerId, accountType: AccountType): string {
  const ownerLabel = owner === 'me' ? 'Me' : 'Wife'
  const accountLabel = labelForAccountType(accountType)
  return `${ownerLabel} / ${accountLabel}`
}

function labelForAccountType(accountType: AccountType): string {
  if (accountType === 'tax') {
    return 'Tax'
  }
  if (accountType === 'trad') {
    return 'IRA'
  }
  return 'Roth'
}
