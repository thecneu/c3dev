import { useCallback } from 'react'

type SortKey = 'ticker' | 'category' | 'percent'
type SortDirection = 'asc' | 'desc'

type WatchlistCardSortableHeaderProps = {
  activeSortKey: SortKey | null
  label: string
  onSelect: (sortKey: SortKey) => void
  sortDirection: SortDirection
  sortKey: SortKey
}

export function WatchlistCardSortableHeader({
  activeSortKey,
  label,
  onSelect,
  sortDirection,
  sortKey,
}: WatchlistCardSortableHeaderProps) {
  const handleClick = useCallback(() => {
    onSelect(sortKey)
  }, [onSelect, sortKey])

  let ariaSort: 'ascending' | 'descending' | 'none' = 'none'
  if (activeSortKey === sortKey) {
    ariaSort = sortDirection === 'asc' ? 'ascending' : 'descending'
  }

  return (
    <th aria-sort={ariaSort} className='px-2 py-1.5 text-left'>
      <button className='cursor-pointer font-medium' onClick={handleClick} type='button'>
        {label}
      </button>
    </th>
  )
}

export type { SortDirection, SortKey }
