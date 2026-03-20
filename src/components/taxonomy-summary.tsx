import { useCallback } from 'react'

import {
  buildSummaryDisplay,
  normalizeThemeName,
} from '@/helpers/taxonomy-summary'
import { BreakdownCard, BreakdownRow } from '@/components/taxonomy-summary-parts'
import { Button } from '@/components/ui/button'
import {
  type SidebarFilterId,
  buildGrowthThemeSidebarFilterId,
} from '@/lib/sidebar-taxonomy-filter'
import { type TaxonomyBreakdown } from '@/lib/taxonomy'
import { formatThemeDisplayName } from '@/lib/theme-label'

type TaxonomySummaryProps = {
  activeSidebarFilter: SidebarFilterId | null
  breakdown: TaxonomyBreakdown
  onSidebarFilterChange: (next: SidebarFilterId | null) => void
  targetBreakdown: TaxonomyBreakdown
}
export function TaxonomySummary({
  activeSidebarFilter,
  breakdown,
  onSidebarFilterChange,
  targetBreakdown,
}: TaxonomySummaryProps) {
  const handleClearSidebarFilter = useCallback(() => {
    onSidebarFilterChange(null)
  }, [onSidebarFilterChange])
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
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Taxonomy Breakdown</h2>
          <p className="text-muted-foreground text-sm">
            Type, strategy, and growth-theme allocation from selected rows.
          </p>
        </div>
        {activeSidebarFilter ? (
          <Button
            className="h-7 cursor-pointer px-2 text-xs"
            onClick={handleClearSidebarFilter}
            size="sm"
            type="button"
            variant="outline"
          >
            Clear
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <BreakdownCard title="By Type">
            <BreakdownRow
              summary={buildSummaryDisplay({
                value: totalDollar,
                targetValue: targetTotalDollar,
                totalDollar,
              })}
              label="Total"
              activeSidebarFilter={activeSidebarFilter}
              emphasize
              onSidebarFilterChange={onSidebarFilterChange}
            />
            <BreakdownRow
              summary={buildSummaryDisplay({
                value: breakdown.typeTotals.cash,
                targetValue: targetBreakdown.typeTotals.cash,
                totalDollar,
              })}
              label="Cash"
              activeSidebarFilter={activeSidebarFilter}
              onSidebarFilterChange={onSidebarFilterChange}
            />
            <BreakdownRow
              summary={buildSummaryDisplay({
                value: breakdown.typeTotals.etf,
                targetValue: targetBreakdown.typeTotals.etf,
                totalDollar,
              })}
              label="ETF"
              activeSidebarFilter={activeSidebarFilter}
              filterId="type:etf"
              onSidebarFilterChange={onSidebarFilterChange}
            />
            <BreakdownRow
              summary={buildSummaryDisplay({
                value: breakdown.typeTotals.stock,
                targetValue: targetBreakdown.typeTotals.stock,
                totalDollar,
              })}
              label="Stock"
              activeSidebarFilter={activeSidebarFilter}
              filterId="type:stock"
              onSidebarFilterChange={onSidebarFilterChange}
            />
            {breakdown.typeTotals.unclassified > 0 ? (
              <BreakdownRow
                summary={buildSummaryDisplay({
                  value: breakdown.typeTotals.unclassified,
                  targetValue: targetBreakdown.typeTotals.unclassified,
                  totalDollar,
                })}
                label="Unclassified"
                activeSidebarFilter={activeSidebarFilter}
                filterId="type:unclassified"
                onSidebarFilterChange={onSidebarFilterChange}
              />
            ) : null}
          </BreakdownCard>
        </div>

        <div className="lg:col-span-2">
          <BreakdownCard showHeader={false} title="Breakdown">
            <BreakdownRow
              summary={buildSummaryDisplay({
                value: cashTotalDollar,
                targetValue: targetCashTotalDollar,
                totalDollar,
              })}
              isFirst
              label="Cash"
              activeSidebarFilter={activeSidebarFilter}
              onSidebarFilterChange={onSidebarFilterChange}
            />
            <BreakdownRow
              summary={buildSummaryDisplay({
                value: coreTotalDollar,
                targetValue: targetCoreTotalDollar,
                totalDollar,
              })}
              label="Core"
              activeSidebarFilter={activeSidebarFilter}
              filterId="strategy:core"
              onSidebarFilterChange={onSidebarFilterChange}
            />
            <BreakdownRow
              summary={buildSummaryDisplay({
                value: growthTotalDollar,
                targetValue: targetGrowthTotalDollar,
                totalDollar,
              })}
              label="Growth"
              activeSidebarFilter={activeSidebarFilter}
              filterId="strategy:growth"
              onSidebarFilterChange={onSidebarFilterChange}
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
              summary={buildSummaryDisplay({
                value: breakdown.coreBreakdown.coreEtfBroad,
                targetValue: targetBreakdown.coreBreakdown.coreEtfBroad,
                totalDollar,
              })}
              label="ETF - Broad"
              activeSidebarFilter={activeSidebarFilter}
              filterId="core_etf:broad"
              onSidebarFilterChange={onSidebarFilterChange}
            />
            <BreakdownRow
              summary={buildSummaryDisplay({
                value: breakdown.coreBreakdown.coreEtfTech,
                targetValue: targetBreakdown.coreBreakdown.coreEtfTech,
                totalDollar,
              })}
              label="ETF - Tech"
              activeSidebarFilter={activeSidebarFilter}
              filterId="core_etf:tech"
              onSidebarFilterChange={onSidebarFilterChange}
            />
            {breakdown.coreBreakdown.coreEtfUnclassified > 0 ? (
              <BreakdownRow
                summary={buildSummaryDisplay({
                  value: breakdown.coreBreakdown.coreEtfUnclassified,
                  targetValue: targetBreakdown.coreBreakdown.coreEtfUnclassified,
                  totalDollar,
                })}
                label="ETF - Unclassified"
                activeSidebarFilter={activeSidebarFilter}
                filterId="core_etf:unclassified"
                onSidebarFilterChange={onSidebarFilterChange}
              />
            ) : null}
            <BreakdownRow
              summary={buildSummaryDisplay({
                value: coreEtfBroadAndTechTotal,
                targetValue: targetCoreEtfBroadAndTechTotal,
                totalDollar,
              })}
              label="ETF"
              activeSidebarFilter={activeSidebarFilter}
              filterId="core_asset:etf"
              onSidebarFilterChange={onSidebarFilterChange}
            />
            <BreakdownRow
              summary={buildSummaryDisplay({
                value: breakdown.coreBreakdown.coreStock,
                targetValue: targetBreakdown.coreBreakdown.coreStock,
                totalDollar,
              })}
              label="Stock"
              activeSidebarFilter={activeSidebarFilter}
              filterId="core_asset:stock"
              onSidebarFilterChange={onSidebarFilterChange}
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
            summary={buildSummaryDisplay({
              value: theme.totalDollar,
              targetValue: targetGrowthThemeDollarByName[normalizeThemeName(theme.name)] ?? 0,
              totalDollar,
            })}
            key={theme.name}
            label={formatThemeDisplayName(theme.name)}
            activeSidebarFilter={activeSidebarFilter}
            filterId={buildGrowthThemeSidebarFilterId(theme.name) ?? undefined}
            onSidebarFilterChange={onSidebarFilterChange}
          />
        ))}
      </BreakdownCard>
    </section>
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
