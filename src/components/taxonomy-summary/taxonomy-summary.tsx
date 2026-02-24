import { type ReactNode } from 'react'

import { formatThemeDisplayName } from '@/lib/theme-label'
import { type TaxonomyBreakdown } from '@/lib/taxonomy'

type TaxonomySummaryProps = {
  breakdown: TaxonomyBreakdown
}

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

export function TaxonomySummary({ breakdown }: TaxonomySummaryProps) {
  return (
    <section className='space-y-3 rounded-md border border-border p-3'>
      <div>
        <h2 className='text-base font-semibold'>Taxonomy Breakdown</h2>
        <p className='text-sm text-muted-foreground'>Type, strategy, and growth-theme allocation from selected rows.</p>
      </div>

      <div className='grid gap-3 lg:grid-cols-2'>
        <BreakdownCard title='By Type'>
          <BreakdownRow label='Cash' value={breakdown.typeTotals.cash} />
          <BreakdownRow label='ETF' value={breakdown.typeTotals.etf} />
          <BreakdownRow label='Stock' value={breakdown.typeTotals.stock} />
          <BreakdownRow label='Unclassified' value={breakdown.typeTotals.unclassified} />
        </BreakdownCard>

        <BreakdownCard title='By Strategy'>
          <BreakdownRow label='Core' value={breakdown.strategyTotals.core} />
          <BreakdownRow label='Growth' value={breakdown.strategyTotals.growth} />
          <BreakdownRow label='Unclassified' value={breakdown.strategyTotals.unclassified} />
        </BreakdownCard>

        <BreakdownCard title='Core Detail'>
          <BreakdownRow label='Core ETF - Broad' value={breakdown.coreBreakdown.coreEtfBroad} />
          <BreakdownRow label='Core ETF - Tech' value={breakdown.coreBreakdown.coreEtfTech} />
          <BreakdownRow label='Core ETF - Unclassified' value={breakdown.coreBreakdown.coreEtfUnclassified} />
          <BreakdownRow label='Core Stock' value={breakdown.coreBreakdown.coreStock} />
        </BreakdownCard>

        <BreakdownCard title='Growth Type Split'>
          <BreakdownRow label='Growth ETF' value={breakdown.growthBreakdown.growthEtf} />
          <BreakdownRow label='Growth Stock' value={breakdown.growthBreakdown.growthStock} />
        </BreakdownCard>
      </div>

      <BreakdownCard
        emptyLabel='No growth positions yet.'
        isEmpty={breakdown.growthThemes.length === 0}
        title='Growth Themes'
      >
        {breakdown.growthThemes.map((theme) => (
          <BreakdownRow
            key={theme.name}
            label={formatThemeDisplayName(theme.name)}
            value={theme.totalDollar}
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
  title: string
}

function BreakdownCard({
  children,
  emptyLabel = 'No rows to show.',
  isEmpty = false,
  title,
}: BreakdownCardProps) {
  return (
    <section className='rounded-md border border-border p-3'>
      <h3 className='text-sm font-semibold'>{title}</h3>
      {isEmpty ? (
        <p className='mt-2 text-sm text-muted-foreground'>{emptyLabel}</p>
      ) : (
        <table className='mt-2 w-full border-collapse text-sm'>
          <tbody>{children}</tbody>
        </table>
      )}
    </section>
  )
}

type BreakdownRowProps = {
  label: string
  value: number
}

function BreakdownRow({ label, value }: BreakdownRowProps) {
  return (
    <tr className='border-t border-border'>
      <td className='px-1 py-1.5'>{label}</td>
      <td className='px-1 py-1.5 text-right'>{MONEY_FORMATTER.format(value)}</td>
    </tr>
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
