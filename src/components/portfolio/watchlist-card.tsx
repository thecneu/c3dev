import { type ChangeEvent, type FormEvent, type MouseEvent, useCallback, useMemo, useState } from 'react'

import { type PriceItem, type WatchlistItem } from '@/api/types'
import { formatThemeDisplayName } from '@/lib/theme-label'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

type SortKey = 'ticker' | 'category' | 'percent'
type SortDirection = 'asc' | 'desc'

type WatchlistCardProps = {
  createErrorMessage: string | null
  deleteItemId: number | null
  isCreating: boolean
  isLoading: boolean
  items: WatchlistItem[]
  onCreate: (payload: { ticker: string }) => Promise<void>
  onDelete: (itemId: number) => Promise<void>
  pricesByTicker: Record<string, PriceItem>
}

export function WatchlistCard({
  createErrorMessage,
  deleteItemId,
  isCreating,
  isLoading,
  items,
  onCreate,
  onDelete,
  pricesByTicker,
}: WatchlistCardProps) {
  const [ticker, setTicker] = useState('')
  const [localErrorText, setLocalErrorText] = useState<string | null>(null)
  const [sortKey, setSortKey] = useState<SortKey | null>(null)
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')

  const sortedItems = useMemo(() => {
    if (sortKey === null) {
      return items
    }

    return [...items].sort((left, right) => compareItems({ left, right, pricesByTicker, sortDirection, sortKey }))
  }, [items, pricesByTicker, sortDirection, sortKey])
  const errorText = localErrorText ?? createErrorMessage

  const handleSubmit = useCallback(async (): Promise<void> => {
    if (isCreating) {
      return
    }

    if (!ticker.trim()) {
      setLocalErrorText('Ticker is required.')
      return
    }

    await onCreate({
      ticker: ticker.trim(),
    })
    setTicker('')
    setLocalErrorText(null)
  }, [isCreating, onCreate, ticker])

  const handleTickerChange = useCallback((event: ChangeEvent<HTMLInputElement>): void => {
    setTicker(event.target.value)
  }, [])

  const handleFormSubmit = useCallback((event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    void handleSubmit()
  }, [handleSubmit])
  const handleSortSelect = useCallback((nextSortKey: SortKey): void => {
    if (sortKey === nextSortKey) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
      return
    }

    setSortKey(nextSortKey)
    setSortDirection('asc')
  }, [sortKey])

  return (
    <section className="border-border space-y-3 rounded-md border p-3">
      <div>
        <h2 className="text-base font-semibold">Watchlist</h2>
        <p className="text-muted-foreground text-sm">
          Save candidate tickers here. Assign the category later on the Tagging page.
        </p>
      </div>

      <form className="flex gap-2" onSubmit={handleFormSubmit}>
        <label className="min-w-0 flex-1 space-y-1">
          <span className="text-muted-foreground text-xs">Ticker</span>
          <Input
            aria-label="Watchlist ticker"
            disabled={isCreating}
            onChange={handleTickerChange}
            placeholder="NVDA"
            value={ticker}
          />
        </label>

        <div className="flex items-end">
          <Button className="w-full sm:w-auto" disabled={isCreating} size="sm" type="submit" variant="outline">
            {isCreating ? 'Submitting...' : 'Submit'}
          </Button>
        </div>
      </form>

      {errorText ? <p className="text-xs text-destructive">{errorText}</p> : null}

      {isLoading ? <p className="text-muted-foreground text-sm">Loading watchlist...</p> : null}
      {!isLoading && sortedItems.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-muted/40">
                <SortableHeader activeSortKey={sortKey} label="Ticker" onSelect={handleSortSelect} sortDirection={sortDirection} sortKey="ticker" />
                <SortableHeader activeSortKey={sortKey} label="Category" onSelect={handleSortSelect} sortDirection={sortDirection} sortKey="category" />
                <SortableHeader activeSortKey={sortKey} label="%" onSelect={handleSortSelect} sortDirection={sortDirection} sortKey="percent" />
                <th className="px-2 py-1.5 text-right">$</th>
              </tr>
            </thead>
            <tbody>
              {sortedItems.map((item) => (
                <WatchlistRow
                  deleteItemId={deleteItemId}
                  item={item}
                  key={item.id}
                  onDelete={onDelete}
                  price={pricesByTicker[item.ticker]}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  )
}

type SortableHeaderProps = {
  activeSortKey: SortKey | null
  label: string
  onSelect: (sortKey: SortKey) => void
  sortDirection: SortDirection
  sortKey: SortKey
}

function SortableHeader({ activeSortKey, label, onSelect, sortDirection, sortKey }: SortableHeaderProps) {
  const handleClick = useCallback(() => {
    onSelect(sortKey)
  }, [onSelect, sortKey])
  let ariaSort: 'ascending' | 'descending' | 'none' = 'none'
  if (activeSortKey === sortKey) {
    ariaSort = sortDirection === 'asc' ? 'ascending' : 'descending'
  }

  return (
    <th aria-sort={ariaSort} className="px-2 py-1.5 text-left">
      <button className="font-medium" onClick={handleClick} type="button">
        {label}
      </button>
    </th>
  )
}

type WatchlistRowProps = {
  deleteItemId: number | null
  item: WatchlistItem
  onDelete: (itemId: number) => Promise<void>
  price: PriceItem | undefined
}

function WatchlistRow({ deleteItemId, item, onDelete, price }: WatchlistRowProps) {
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

  return (
    <tr
      aria-disabled={isDeleting}
      className={cn(
        'relative border-t border-border transition-colors',
        isDeleting
          ? 'bg-destructive/10 text-muted-foreground'
          : 'cursor-pointer hover:bg-destructive/10',
      )}
      onClick={handleDelete}
    >
      <td className="relative px-2 py-1.5 font-medium">
        <button
          aria-label={`Delete watchlist item ${item.ticker}`}
          className="focus-visible:ring-ring/50 absolute inset-0 z-10 rounded-none outline-none focus-visible:ring-[3px]"
          disabled={isDeleting}
          onClick={handleButtonClick}
          type="button"
        >
          <span className="sr-only">{`Delete watchlist item ${item.ticker}`}</span>
        </button>
        <span aria-hidden="true" className="relative">
          {item.ticker}
        </span>
      </td>
      <td className="px-2 py-1.5">
        {item.themeName ? <p>{formatThemeDisplayName(item.themeName)}</p> : null}
        {item.groupName ? (
          <p className="text-muted-foreground text-xs">{formatThemeDisplayName(item.groupName)}</p>
        ) : null}
      </td>
      <td className={cn('px-2 py-1.5', dayChangeClassName(price))}>{formatDayChange(price)}</td>
      <td className="px-2 py-1.5 text-right">{formatPrice(price)}</td>
    </tr>
  )
}

function compareItems({
  left,
  right,
  pricesByTicker,
  sortDirection,
  sortKey,
}: {
  left: WatchlistItem
  right: WatchlistItem
  pricesByTicker: Record<string, PriceItem>
  sortDirection: SortDirection
  sortKey: SortKey
}): number {
  let result = 0
  if (sortKey === 'ticker') {
    result = left.ticker.localeCompare(right.ticker)
  } else if (sortKey === 'category') {
    return compareCategory(left, right, sortDirection)
  } else {
    result = readPercentValue(pricesByTicker[left.ticker]) - readPercentValue(pricesByTicker[right.ticker])
  }

  return sortDirection === 'asc' ? result : result * -1
}

function compareCategory(
  left: WatchlistItem,
  right: WatchlistItem,
  sortDirection: SortDirection,
): number {
  const themeCompare = formatTheme(left).localeCompare(formatTheme(right))
  if (themeCompare !== 0) {
    return sortDirection === 'asc' ? themeCompare : themeCompare * -1
  }

  const groupCompare = compareGroup(left, right, sortDirection)
  if (groupCompare !== 0) {
    return groupCompare
  }

  return left.ticker.localeCompare(right.ticker)
}

function formatTheme(item: WatchlistItem): string {
  return item.themeName ? formatThemeDisplayName(item.themeName) : ''
}

function compareGroup(
  left: WatchlistItem,
  right: WatchlistItem,
  sortDirection: SortDirection,
): number {
  const leftGroup = left.groupName ? formatThemeDisplayName(left.groupName) : null
  const rightGroup = right.groupName ? formatThemeDisplayName(right.groupName) : null
  if (leftGroup === null && rightGroup === null) {
    return 0
  }
  if (leftGroup === null) {
    return 1
  }
  if (rightGroup === null) {
    return -1
  }
  const groupCompare = leftGroup.localeCompare(rightGroup)
  if (groupCompare === 0) {
    return 0
  }
  return sortDirection === 'asc' ? groupCompare : groupCompare * -1
}

function formatPrice(price: PriceItem | undefined): string {
  if (!price || price.price === null) {
    return '--'
  }
  return MONEY_FORMATTER.format(price.price)
}

function formatDayChange(price: PriceItem | undefined): string {
  if (!price) {
    return '--'
  }
  if (price.source === 'error') {
    return 'error'
  }
  if (price.dayChangePercent === null || !Number.isFinite(price.dayChangePercent)) {
    return price.source === 'stale' ? 'stale' : '--'
  }
  const sign = price.dayChangePercent > 0 ? '+' : ''
  const suffix = price.source === 'stale' ? ' stale' : ''
  return `${sign}${price.dayChangePercent.toFixed(2)}%${suffix}`
}

function dayChangeClassName(price: PriceItem | undefined): string {
  if (!price || price.source === 'error') {
    return 'text-destructive'
  }
  return 'text-muted-foreground'
}

function readPercentValue(price: PriceItem | undefined): number {
  if (!price || price.dayChangePercent === null || !Number.isFinite(price.dayChangePercent)) {
    return Number.NEGATIVE_INFINITY
  }
  return price.dayChangePercent
}
