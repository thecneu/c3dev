import { type AggregatedTableRow } from '@/lib/portfolio-view'
import { type TickerTaxonomyItem } from '@/lib/taxonomy'

import {
  formatCategoryGroup,
  formatCategoryTheme,
  formatDayChangePercent,
  formatDollarDelta,
  formatHoldingTypeLabel,
  formatPercent,
  formatPrice,
  formatQuantity,
  formatTargetPercent,
  formatThemeEtfPercent,
  formatTotal,
  formatTotalTargetDeltaClassName,
} from '@/components/portfolio/holdings-table-helpers'

type HoldingsTableRowProps = {
  row: AggregatedTableRow
  taxonomy: TickerTaxonomyItem | undefined
  leadingPercent: number | null | undefined
  targetDollar: number | undefined
  targetPercentOfContext: number | undefined
  targetPercentOfSelected: number | undefined
}

export function HoldingsTableRow({
  row,
  taxonomy,
  leadingPercent,
  targetDollar,
  targetPercentOfContext,
  targetPercentOfSelected,
}: HoldingsTableRowProps) {
  const typeLabel = formatHoldingTypeLabel(row, taxonomy)

  return (
    <tr className='border-t border-border'>
      <td className='px-2 py-1.5 font-medium'>{row.ticker}</td>
      <td className='px-2 py-1.5'>{typeLabel.length > 0 ? typeLabel : null}</td>
      <td className='px-2 py-1.5'>
        {taxonomy?.themeName ? <p>{formatCategoryTheme(taxonomy.themeName)}</p> : null}
        {taxonomy?.groupName ? <p className='text-xs text-muted-foreground'>{formatCategoryGroup(taxonomy.groupName)}</p> : null}
      </td>
      <td className='px-2 py-1.5 text-right'>{formatQuantity(row)}</td>
      <td className='px-2 py-1.5 text-right'>{formatPrice(row)}</td>
      <td className='px-2 py-1.5 text-right'>{formatDayChangePercent(row.dayChangePercent)}</td>
      <td className='px-2 py-1.5 text-right'>{formatTotal(row)}</td>
      <td className='px-2 py-1.5 text-right'>{formatThemeEtfPercent(leadingPercent, targetPercentOfContext)}</td>
      <td className='px-2 py-1.5 text-right'>
        <p>{formatPercent(row.percentOfSelectedTotal)}</p>
        <p className={formatTotalTargetDeltaClassName(row, targetDollar)}>
          ({formatTargetPercent(targetPercentOfSelected)}) {formatDollarDelta(row, targetDollar)}
        </p>
      </td>
    </tr>
  )
}
