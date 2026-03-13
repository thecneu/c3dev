import { useCallback } from 'react'

import { type AggregatedTableSort, type AggregatedTableSortKey } from '@/lib/portfolio-view'

import { Button } from '@/components/ui/button'

type HoldingsTableSortHeaderProps = {
  align: 'left' | 'right'
  currentSort: AggregatedTableSort
  label: string
  onSortChange: (sort: AggregatedTableSort) => void
  sortKey: AggregatedTableSortKey
}

export function HoldingsTableSortHeader({
  align,
  currentSort,
  label,
  onSortChange,
  sortKey,
}: HoldingsTableSortHeaderProps) {
  const isActive = currentSort.key === sortKey
  const indicator = sortIndicator(isActive, currentSort.direction)
  const nextSort = buildNextSort(currentSort, sortKey)
  const handleSortClick = useCallback(() => {
    onSortChange(nextSort)
  }, [nextSort, onSortChange])

  return (
    <th className={`px-2 py-1.5 ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <Button
        aria-label={`Sort by ${label}`}
        className={`h-auto px-0 py-0 font-semibold ${align === 'right' ? 'justify-end' : 'justify-start'}`}
        onClick={handleSortClick}
        size='sm'
        type='button'
        variant='ghost'
      >
        {label}
        {indicator}
      </Button>
    </th>
  )
}

function buildNextSort(currentSort: AggregatedTableSort, sortKey: AggregatedTableSortKey): AggregatedTableSort {
  if (currentSort.key === sortKey) {
    return {
      key: sortKey,
      direction: currentSort.direction === 'asc' ? 'desc' : 'asc',
    }
  }

  return {
    key: sortKey,
    direction: sortKey === 'ticker' || sortKey === 'type' || sortKey === 'category' ? 'asc' : 'desc',
  }
}

function sortIndicator(isActive: boolean, direction: AggregatedTableSort['direction']): string {
  if (!isActive) {
    return ''
  }
  if (direction === 'asc') {
    return ' ^'
  }
  return ' v'
}
