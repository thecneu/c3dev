import { type MouseEvent, useCallback } from 'react'

import { type PriceItem, type WatchlistItem } from '@/api/types'
import { formatGroupDisplayName, formatThemeDisplayName } from '@/lib/theme-label'
import { cn } from '@/lib/utils'

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

type WatchlistCardRowProps = {
  deleteItemId: number | null
  item: WatchlistItem
  onDelete: (itemId: number) => Promise<void>
  price: PriceItem | undefined
}

export function WatchlistCardRow({ deleteItemId, item, onDelete, price }: WatchlistCardRowProps) {
  const isDeleting = deleteItemId === item.id

  const handleDelete = useCallback((): void => {
    if (isDeleting) {
      return
    }
    void onDelete(item.id)
  }, [isDeleting, item.id, onDelete])

  const handleButtonClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>): void => {
      event.stopPropagation()
      handleDelete()
    },
    [handleDelete],
  )

  const handleCategoryCellClick = useCallback((event: MouseEvent<HTMLTableCellElement>): void => {
    event.stopPropagation()
  }, [])

  return (
    <tr
      aria-disabled={isDeleting}
      className={cn(
        'relative border-t border-border transition-colors',
        isDeleting ? 'bg-destructive/10 text-muted-foreground' : 'cursor-pointer hover:bg-destructive/10',
      )}
      onClick={handleDelete}
    >
      <td className='relative px-2 py-1.5 font-medium'>
        <button
          aria-label={`Delete watchlist item ${item.ticker}`}
          className='focus-visible:ring-ring/50 absolute inset-0 z-10 cursor-pointer rounded-none outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed'
          disabled={isDeleting}
          onClick={handleButtonClick}
          type='button'
        >
          <span className='sr-only'>{`Delete watchlist item ${item.ticker}`}</span>
        </button>
        <span aria-hidden='true' className='relative'>
          {item.ticker}
        </span>
      </td>
      <td className='px-2 py-1.5' onClick={handleCategoryCellClick}>
        {item.themeName ? <p>{formatThemeDisplayName(item.themeName)}</p> : null}
        {item.groupName ? <p className='text-muted-foreground text-xs'>{formatGroupDisplayName(item.groupName)}</p> : null}
      </td>
      <td className={cn('px-2 py-1.5', dayChangeClassName(price))}>{formatDayChange(price)}</td>
      <td className='px-2 py-1.5 text-right'>{formatPrice(price)}</td>
    </tr>
  )
}

export function compareWatchlistItems({
  left,
  right,
  pricesByTicker,
  sortDirection,
  sortKey,
}: {
  left: WatchlistItem
  right: WatchlistItem
  pricesByTicker: Record<string, PriceItem>
  sortDirection: 'asc' | 'desc'
  sortKey: 'ticker' | 'category' | 'percent'
}): number {
  let result = 0
  if (sortKey === 'ticker') {
    result = left.ticker.localeCompare(right.ticker)
  } else if (sortKey === 'category') {
    return compareCategory(left, right, sortDirection)
  } else {
    result = readPercentValue(pricesByTicker[left.ticker]) - readPercentValue(pricesByTicker[right.ticker])
  }

  if (result === 0) {
    return left.id - right.id
  }
  return sortDirection === 'asc' ? result : result * -1
}

function compareCategory(left: WatchlistItem, right: WatchlistItem, sortDirection: 'asc' | 'desc'): number {
  const leftCategory = left.themeName ? formatThemeDisplayName(left.themeName) : ''
  const rightCategory = right.themeName ? formatThemeDisplayName(right.themeName) : ''
  const themeResult = leftCategory.localeCompare(rightCategory)
  if (themeResult !== 0) {
    return sortDirection === 'asc' ? themeResult : themeResult * -1
  }

  const leftGroup = left.groupName ? formatGroupDisplayName(left.groupName) : null
  const rightGroup = right.groupName ? formatGroupDisplayName(right.groupName) : null
  if (leftGroup === null && rightGroup !== null) {
    return 1
  }
  if (leftGroup !== null && rightGroup === null) {
    return -1
  }
  if (leftGroup !== null && rightGroup !== null) {
    const groupResult = leftGroup.localeCompare(rightGroup)
    if (groupResult !== 0) {
      return sortDirection === 'asc' ? groupResult : groupResult * -1
    }
  }

  const tickerResult = left.ticker.localeCompare(right.ticker)
  if (tickerResult === 0) {
    return left.id - right.id
  }
  return sortDirection === 'asc' ? tickerResult : tickerResult * -1
}

function readPercentValue(price: PriceItem | undefined): number {
  const value = price?.dayChangePercent
  if (value === null || value === undefined || Number.isNaN(value)) {
    return Number.NEGATIVE_INFINITY
  }
  return value
}

function formatDayChange(price: PriceItem | undefined): string {
  if (price?.dayChangePercent === null || price?.dayChangePercent === undefined) {
    return '--'
  }

  const prefix = price.dayChangePercent > 0 ? '+' : ''
  return `${prefix}${price.dayChangePercent.toFixed(2)}%`
}

function dayChangeClassName(price: PriceItem | undefined): string {
  if (price?.dayChangePercent === null || price?.dayChangePercent === undefined) {
    return 'text-muted-foreground'
  }
  if (price.dayChangePercent > 0) {
    return 'text-emerald-600'
  }
  if (price.dayChangePercent < 0) {
    return 'text-red-600'
  }
  return 'text-muted-foreground'
}

function formatPrice(price: PriceItem | undefined): string {
  if (price?.price === null || price?.price === undefined) {
    return '--'
  }
  return MONEY_FORMATTER.format(price.price)
}
