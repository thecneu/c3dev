import { type ReactNode } from 'react'

import { type TaxonomyBreakdown } from '@/lib/taxonomy'
import { formatThemeDisplayName } from '@/lib/theme-label'

type TaxonomySummaryProps = {
  breakdown: TaxonomyBreakdown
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

export function TaxonomySummary({ breakdown }: TaxonomySummaryProps) {
  const totalDollar =
    breakdown.typeTotals.cash +
    breakdown.typeTotals.etf +
    breakdown.typeTotals.stock +
    breakdown.typeTotals.unclassified
  const cashTotalDollar = breakdown.typeTotals.cash
  const coreTotalDollar = breakdown.strategyTotals.core
  const growthTotalDollar = breakdown.strategyTotals.growth
  const coreEtfBroadAndTechTotal =
    breakdown.coreBreakdown.coreEtfBroad + breakdown.coreBreakdown.coreEtfTech
  const corePercentOfTotal = totalDollar > 0 ? coreTotalDollar / totalDollar : 0
  const growthPercentOfTotal = totalDollar > 0 ? growthTotalDollar / totalDollar : 0

  return (
    <section className="border-border space-y-3 rounded-md border p-3">
      <div>
        <h2 className="text-base font-semibold">Taxonomy Breakdown</h2>
        <p className="text-muted-foreground text-sm">
          Type, strategy, and growth-theme allocation from selected rows.
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <BreakdownCard title="By Type">
            <BreakdownRow label="Total" value={totalDollar} totalDollar={totalDollar} emphasize />
            <BreakdownRow
              label="Cash"
              value={breakdown.typeTotals.cash}
              totalDollar={totalDollar}
            />
            <BreakdownRow label="ETF" value={breakdown.typeTotals.etf} totalDollar={totalDollar} />
            <BreakdownRow
              label="Stock"
              value={breakdown.typeTotals.stock}
              totalDollar={totalDollar}
            />
            {breakdown.typeTotals.unclassified > 0 ? (
              <BreakdownRow
                label="Unclassified"
                value={breakdown.typeTotals.unclassified}
                totalDollar={totalDollar}
              />
            ) : null}
          </BreakdownCard>
        </div>

        <div className="lg:col-span-2">
          <BreakdownCard showHeader={false} title="Breakdown">
            <BreakdownRow
              isFirst
              label="Cash"
              value={cashTotalDollar}
              totalDollar={totalDollar}
            />
            <BreakdownRow label="Core" value={coreTotalDollar} totalDollar={totalDollar} />
            <BreakdownRow label="Growth" value={growthTotalDollar} totalDollar={totalDollar} />
          </BreakdownCard>
        </div>

        <div className="lg:col-span-2">
          <BreakdownCard
            popHeader
            title="Core"
            rightLabel={`${MONEY_FORMATTER.format(coreTotalDollar)} (${PERCENT_FORMATTER.format(corePercentOfTotal)})`}
          >
            <BreakdownRow
              label="ETF - Broad"
              value={breakdown.coreBreakdown.coreEtfBroad}
              totalDollar={totalDollar}
            />
            <BreakdownRow
              label="ETF - Tech"
              value={breakdown.coreBreakdown.coreEtfTech}
              totalDollar={totalDollar}
            />
            {breakdown.coreBreakdown.coreEtfUnclassified > 0 ? (
              <BreakdownRow
                label="ETF - Unclassified"
                value={breakdown.coreBreakdown.coreEtfUnclassified}
                totalDollar={totalDollar}
              />
            ) : null}
            <BreakdownRow label="ETF" value={coreEtfBroadAndTechTotal} totalDollar={totalDollar} />
            <BreakdownRow
              label="Stock"
              value={breakdown.coreBreakdown.coreStock}
              totalDollar={totalDollar}
            />
          </BreakdownCard>
        </div>
      </div>

      <BreakdownCard
        emptyLabel="No growth positions yet."
        isEmpty={breakdown.growthThemes.length === 0}
        popHeader
        rightLabel={`${MONEY_FORMATTER.format(growthTotalDollar)} (${PERCENT_FORMATTER.format(growthPercentOfTotal)})`}
        title="Growth"
      >
        {breakdown.growthThemes.map((theme) => (
          <BreakdownRow
            key={theme.name}
            label={formatThemeDisplayName(theme.name)}
            value={theme.totalDollar}
            totalDollar={totalDollar}
          />
        ))}
      </BreakdownCard>
    </section>
  )
}

type BreakdownCardProps = {
  children: ReactNode
  emptyLabel?: string
  isEmpty?: boolean
  popHeader?: boolean
  rightLabel?: string
  showHeader?: boolean
  title: string
}

function BreakdownCard({
  children,
  emptyLabel = 'No rows to show.',
  isEmpty = false,
  popHeader = false,
  rightLabel,
  showHeader = true,
  title,
}: BreakdownCardProps) {
  return (
    <section className="border-border rounded-md border p-3">
      {showHeader ? (
        <div
          className={
            popHeader
              ? 'border-border/70 bg-muted/40 -mx-1 mb-2 flex items-center justify-between gap-2 rounded-md border px-2 py-1.5'
              : 'flex items-center justify-between gap-2'
          }
        >
          <h3 className="text-sm font-semibold">{title}</h3>
          {rightLabel ? <p className="text-sm font-semibold">{rightLabel}</p> : null}
        </div>
      ) : null}
      {isEmpty ? (
        <p className="text-muted-foreground mt-2 text-sm">{emptyLabel}</p>
      ) : (
        <table className="mt-2 w-full border-collapse text-sm">
          <tbody>{children}</tbody>
        </table>
      )}
    </section>
  )
}

type BreakdownRowProps = {
  emphasize?: boolean
  isFirst?: boolean
  label: string
  totalDollar: number
  value: number
}

function BreakdownRow({
  emphasize = false,
  isFirst = false,
  label,
  totalDollar,
  value,
}: BreakdownRowProps) {
  const percentOfTotal = totalDollar > 0 ? value / totalDollar : 0
  const valueLabel = `${MONEY_FORMATTER.format(value)} (${PERCENT_FORMATTER.format(percentOfTotal)})`

  return (
    <tr className={isFirst ? '' : 'border-border border-t'}>
      <td className={emphasize ? 'px-1 py-1.5 font-semibold' : 'px-1 py-1.5'}>{label}</td>
      <td className={emphasize ? 'px-1 py-1.5 text-right font-semibold' : 'px-1 py-1.5 text-right'}>
        {valueLabel}
      </td>
    </tr>
  )
}

export function TaxonomySummarySkeleton() {
  return (
    <section className="border-border space-y-3 rounded-md border p-3">
      <div className="bg-muted h-5 w-48 animate-pulse rounded" />
      <div className="grid gap-3 lg:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </section>
  )
}

function SkeletonCard() {
  return (
    <div className="border-border space-y-2 rounded-md border p-3">
      <div className="bg-muted h-4 w-24 animate-pulse rounded" />
      <div className="bg-muted/70 h-3 w-full animate-pulse rounded" />
      <div className="bg-muted/70 h-3 w-5/6 animate-pulse rounded" />
      <div className="bg-muted/70 h-3 w-2/3 animate-pulse rounded" />
    </div>
  )
}
