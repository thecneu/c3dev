import { type SidebarFilterId } from '@/lib/sidebar-taxonomy-filter'
import { type AggregatedTableRow } from '@/lib/portfolio-view'

type BuildTableDisplayRowsParams = {
  baseRows: AggregatedTableRow[]
  sidebarMatchedRows: AggregatedTableRow[]
  sidebarFilter: SidebarFilterId | null
}

export function buildTableDisplayRows({
  baseRows,
  sidebarMatchedRows,
  sidebarFilter,
}: BuildTableDisplayRowsParams): AggregatedTableRow[] {
  if (!sidebarFilter) {
    return baseRows
  }

  const cashRow = baseRows.find((row) => row.isCash)
  if (!cashRow) {
    return sidebarMatchedRows
  }

  return [cashRow, ...sidebarMatchedRows]
}

export function sumRowsTotalDollar(rows: AggregatedTableRow[]): number {
  return rows.reduce((accumulator, row) => {
    if (row.totalDollar === null || !Number.isFinite(row.totalDollar) || row.totalDollar <= 0) {
      return accumulator
    }
    return accumulator + row.totalDollar
  }, 0)
}
