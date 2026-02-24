import { type ReactNode } from 'react'

import {
  type SummaryDisplay,
  buildSummaryDisplay,
  normalizeThemeName,
  summaryDeltaClassName,
} from '@/helpers/taxonomy-summary'
import { type TaxonomyBreakdown } from '@/lib/taxonomy'
import { formatThemeDisplayName } from '@/lib/theme-label'

type TaxonomySummaryProps = {
  breakdown: TaxonomyBreakdown
  targetBreakdown: TaxonomyBreakdown
}
export function TaxonomySummary({ breakdown, targetBreakdown }: TaxonomySummaryProps) {
  const totalDollar =
    breakdown.typeTotals.cash +
    breakdown.typeTotals.etf +
    breakdown.typeTotals.stock +
    breakdown.typeTotals.unclassified
  const targetTotalDollar =
    targetBreakdown.typeTotals.cash +
    targetBreakdown.typeTotals.etf +
    targetBreakdown.typeTotals.stock +
    targetBreakdown.typeTotals.unclassified
  const cashTotalDollar = breakdown.typeTotals.cash
  const targetCashTotalDollar = targetBreakdown.typeTotals.cash
  const coreTotalDollar = breakdown.strategyTotals.core
  const targetCoreTotalDollar = targetBreakdown.strategyTotals.core
  const growthTotalDollar = breakdown.strategyTotals.growth
  const targetGrowthTotalDollar = targetBreakdown.strategyTotals.growth
  const coreEtfBroadAndTechTotal =
    breakdown.coreBreakdown.coreEtfBroad + breakdown.coreBreakdown.coreEtfTech
  const targetCoreEtfBroadAndTechTotal =
    targetBreakdown.coreBreakdown.coreEtfBroad + targetBreakdown.coreBreakdown.coreEtfTech
  const targetGrowthThemeDollarByName = targetBreakdown.growthThemes.reduce<Record<string, number>>(
    (accumulator, theme) => {
      accumulator[normalizeThemeName(theme.name)] = theme.totalDollar
      return accumulator
    },
    {},
  )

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
            <BreakdownRow
              label="Total"
              value={totalDollar}
              targetValue={targetTotalDollar}
              totalDollar={totalDollar}
              emphasize
            />
            <BreakdownRow
              label="Cash"
              value={breakdown.typeTotals.cash}
              targetValue={targetBreakdown.typeTotals.cash}
              totalDollar={totalDollar}
            />
            <BreakdownRow
              label="ETF"
              value={breakdown.typeTotals.etf}
              targetValue={targetBreakdown.typeTotals.etf}
              totalDollar={totalDollar}
            />
            <BreakdownRow
              label="Stock"
              value={breakdown.typeTotals.stock}
              targetValue={targetBreakdown.typeTotals.stock}
              totalDollar={totalDollar}
            />
            {breakdown.typeTotals.unclassified > 0 ? (
              <BreakdownRow
                label="Unclassified"
                value={breakdown.typeTotals.unclassified}
                targetValue={targetBreakdown.typeTotals.unclassified}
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
              targetValue={targetCashTotalDollar}
              totalDollar={totalDollar}
            />
            <BreakdownRow
              label="Core"
              value={coreTotalDollar}
              targetValue={targetCoreTotalDollar}
              totalDollar={totalDollar}
            />
            <BreakdownRow
              label="Growth"
              value={growthTotalDollar}
              targetValue={targetGrowthTotalDollar}
              totalDollar={totalDollar}
            />
          </BreakdownCard>
        </div>

        <div className="lg:col-span-2">
          <BreakdownCard
            popHeader
            title="Core"
            rightSummary={buildSummaryDisplay({
              value: coreTotalDollar,
              targetValue: targetCoreTotalDollar,
              totalDollar,
            })}
          >
            <BreakdownRow
              label="ETF - Broad"
              value={breakdown.coreBreakdown.coreEtfBroad}
              targetValue={targetBreakdown.coreBreakdown.coreEtfBroad}
              totalDollar={totalDollar}
            />
            <BreakdownRow
              label="ETF - Tech"
              value={breakdown.coreBreakdown.coreEtfTech}
              targetValue={targetBreakdown.coreBreakdown.coreEtfTech}
              totalDollar={totalDollar}
            />
            {breakdown.coreBreakdown.coreEtfUnclassified > 0 ? (
              <BreakdownRow
                label="ETF - Unclassified"
                value={breakdown.coreBreakdown.coreEtfUnclassified}
                targetValue={targetBreakdown.coreBreakdown.coreEtfUnclassified}
                totalDollar={totalDollar}
              />
            ) : null}
            <BreakdownRow
              label="ETF"
              value={coreEtfBroadAndTechTotal}
              targetValue={targetCoreEtfBroadAndTechTotal}
              totalDollar={totalDollar}
            />
            <BreakdownRow
              label="Stock"
              value={breakdown.coreBreakdown.coreStock}
              targetValue={targetBreakdown.coreBreakdown.coreStock}
              totalDollar={totalDollar}
            />
          </BreakdownCard>
        </div>
      </div>

      <BreakdownCard
        emptyLabel="No growth positions yet."
        isEmpty={breakdown.growthThemes.length === 0}
        popHeader
        rightSummary={buildSummaryDisplay({
          value: growthTotalDollar,
          targetValue: targetGrowthTotalDollar,
          totalDollar,
        })}
        title="Growth"
      >
        {breakdown.growthThemes.map((theme) => (
          <BreakdownRow
            key={theme.name}
            label={formatThemeDisplayName(theme.name)}
            value={theme.totalDollar}
            targetValue={targetGrowthThemeDollarByName[normalizeThemeName(theme.name)] ?? 0}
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
  rightSummary?: SummaryDisplay
  showHeader?: boolean
  title: string
}

function BreakdownCard({
  children,
  emptyLabel = 'No rows to show.',
  isEmpty = false,
  popHeader = false,
  rightSummary,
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
          {rightSummary ? (
            <div className="text-right">
              <p className="text-sm font-semibold">{rightSummary.valueLabel}</p>
              <p className={summaryDeltaClassName(rightSummary.deltaTone)}>{rightSummary.deltaLabel}</p>
            </div>
          ) : null}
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
  targetValue: number
  value: number
}

function BreakdownRow({
  emphasize = false,
  isFirst = false,
  label,
  totalDollar,
  targetValue,
  value,
}: BreakdownRowProps) {
  const summary = buildSummaryDisplay({
    value,
    targetValue,
    totalDollar,
  })

  return (
    <tr className={isFirst ? '' : 'border-border border-t'}>
      <td className={emphasize ? 'px-1 py-1.5 font-semibold' : 'px-1 py-1.5'}>{label}</td>
      <td className="px-1 py-1.5 text-right">
        <p className={emphasize ? 'font-semibold' : undefined}>{summary.valueLabel}</p>
        <p className={summaryDeltaClassName(summary.deltaTone)}>{summary.deltaLabel}</p>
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
