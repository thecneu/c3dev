import { type ReactNode, useCallback } from 'react'

import { type SummaryDisplay, summaryDeltaClassName } from '@/helpers/taxonomy-summary'
import { type SidebarFilterId } from '@/lib/sidebar-taxonomy-filter'
import { cn } from '@/lib/utils'

type BreakdownCardProps = {
  children: ReactNode
  emptyLabel?: string
  isEmpty?: boolean
  popHeader?: boolean
  rightSummary?: SummaryDisplay
  showHeader?: boolean
  title: string
}

export function BreakdownCard({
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
  activeSidebarFilter: SidebarFilterId | null
  emphasize?: boolean
  filterId?: SidebarFilterId
  isFirst?: boolean
  label: string
  onSidebarFilterChange: (next: SidebarFilterId | null) => void
  summary: SummaryDisplay
}

export function BreakdownRow({
  activeSidebarFilter,
  emphasize = false,
  filterId,
  isFirst = false,
  label,
  onSidebarFilterChange,
  summary,
}: BreakdownRowProps) {
  const isClickable = filterId !== undefined
  const isActive = filterId !== undefined && activeSidebarFilter === filterId
  const nextFilter = isActive ? null : (filterId ?? null)
  const handleClick = useCallback(() => {
    onSidebarFilterChange(nextFilter)
  }, [nextFilter, onSidebarFilterChange])

  return (
    <tr className={cn(isFirst ? '' : 'border-border border-t', isActive ? 'bg-muted/40' : '')}>
      <td className={emphasize ? 'px-1 py-1.5 font-semibold' : 'px-1 py-1.5'}>
        {isClickable ? (
          <button
            aria-pressed={isActive}
            className={cn(
              'focus-visible:outline-ring w-full cursor-pointer rounded-sm text-left underline-offset-2 focus-visible:outline-2',
              isActive ? 'font-semibold' : 'hover:underline',
            )}
            onClick={handleClick}
            type="button"
          >
            {label}
          </button>
        ) : (
          label
        )}
      </td>
      <td className="px-1 py-1.5 text-right">
        <p className={emphasize ? 'font-semibold' : undefined}>{summary.valueLabel}</p>
        <p className={summaryDeltaClassName(summary.deltaTone)}>{summary.deltaLabel}</p>
      </td>
    </tr>
  )
}
