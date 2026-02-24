import { useMemo } from 'react'

import { formatThemeDisplayName } from '@/lib/theme-label'
import { type TaxonomyBreakdown } from '@/lib/taxonomy'

interface TaxonomySummaryProps {
  breakdown: TaxonomyBreakdown
}

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

export function TaxonomySummary({ breakdown }: TaxonomySummaryProps) {
  const typeRows = useMemo(
    () => [
      { label: 'Cash', value: breakdown.typeTotals.cash },
      { label: 'ETF', value: breakdown.typeTotals.etf },
      { label: 'Stock', value: breakdown.typeTotals.stock },
      { label: 'Unclassified', value: breakdown.typeTotals.unclassified },
    ],
    [breakdown.typeTotals.cash, breakdown.typeTotals.etf, breakdown.typeTotals.stock, breakdown.typeTotals.unclassified],
  )

  const strategyRows = useMemo(
    () => [
      { label: 'Core', value: breakdown.strategyTotals.core },
      { label: 'Growth', value: breakdown.strategyTotals.growth },
      { label: 'Unclassified', value: breakdown.strategyTotals.unclassified },
    ],
    [breakdown.strategyTotals.core, breakdown.strategyTotals.growth, breakdown.strategyTotals.unclassified],
  )

  const coreRows = useMemo(
    () => [
      { label: 'Core ETF - Broad', value: breakdown.coreBreakdown.coreEtfBroad },
      { label: 'Core ETF - Tech', value: breakdown.coreBreakdown.coreEtfTech },
      { label: 'Core ETF - Unclassified', value: breakdown.coreBreakdown.coreEtfUnclassified },
      { label: 'Core Stock', value: breakdown.coreBreakdown.coreStock },
    ],
    [
      breakdown.coreBreakdown.coreEtfBroad,
      breakdown.coreBreakdown.coreEtfTech,
      breakdown.coreBreakdown.coreEtfUnclassified,
      breakdown.coreBreakdown.coreStock,
    ],
  )

  const growthTypeRows = useMemo(
    () => [
      { label: 'Growth ETF', value: breakdown.growthBreakdown.growthEtf },
      { label: 'Growth Stock', value: breakdown.growthBreakdown.growthStock },
    ],
    [breakdown.growthBreakdown.growthEtf, breakdown.growthBreakdown.growthStock],
  )

  const growthThemeRows = useMemo(
    () =>
      breakdown.growthThemes.map((theme) => ({
        label: formatThemeDisplayName(theme.name),
        value: theme.totalDollar,
      })),
    [breakdown.growthThemes],
  )

  return (
    <section className='space-y-3 rounded-md border border-border p-3'>
      <div>
        <h2 className='text-base font-semibold'>Taxonomy Breakdown</h2>
        <p className='text-sm text-muted-foreground'>Type, strategy, and growth-theme allocation from selected rows.</p>
      </div>

      <div className='grid gap-3 lg:grid-cols-2'>
        <BreakdownCard rows={typeRows} title='By Type' />

        <BreakdownCard rows={strategyRows} title='By Strategy' />

        <BreakdownCard rows={coreRows} title='Core Detail' />

        <BreakdownCard rows={growthTypeRows} title='Growth Type Split' />
      </div>

      <BreakdownCard emptyLabel='No growth positions yet.' rows={growthThemeRows} title='Growth Themes' />
    </section>
  )
}

interface BreakdownCardProps {
  title: string
  rows: Array<{
    label: string
    value: number
  }>
  emptyLabel?: string
}

function BreakdownCard({ title, rows, emptyLabel = 'No rows to show.' }: BreakdownCardProps) {
  return (
    <section className='rounded-md border border-border p-3'>
      <h3 className='text-sm font-semibold'>{title}</h3>
      {rows.length === 0 ? (
        <p className='mt-2 text-sm text-muted-foreground'>{emptyLabel}</p>
      ) : (
        <table className='mt-2 w-full border-collapse text-sm'>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className='border-t border-border'>
                <td className='px-1 py-1.5'>{row.label}</td>
                <td className='px-1 py-1.5 text-right'>{MONEY_FORMATTER.format(row.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

export function TaxonomySummarySkeleton() {
  return (
    <section className='space-y-3 rounded-md border border-border p-3'>
      <div className='h-5 w-48 animate-pulse rounded bg-muted' />
      <div className='grid gap-3 lg:grid-cols-2'>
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
    <div className='space-y-2 rounded-md border border-border p-3'>
      <div className='h-4 w-24 animate-pulse rounded bg-muted' />
      <div className='h-3 w-full animate-pulse rounded bg-muted/70' />
      <div className='h-3 w-5/6 animate-pulse rounded bg-muted/70' />
      <div className='h-3 w-2/3 animate-pulse rounded bg-muted/70' />
    </div>
  )
}
