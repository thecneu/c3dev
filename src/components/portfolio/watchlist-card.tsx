import { type ChangeEvent, type FormEvent, useCallback, useMemo, useState } from 'react'

import { type PriceItem, type WatchlistItem } from '@/api/types'

import { WatchlistCardRow, compareWatchlistItems } from '@/components/portfolio/watchlist-card-row'
import {
  type SortDirection,
  type SortKey,
  WatchlistCardSortableHeader,
} from '@/components/portfolio/watchlist-card-sortable-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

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

    return [...items].sort((left, right) =>
      compareWatchlistItems({ left, right, pricesByTicker, sortDirection, sortKey }),
    )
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

  const handleSortSelect = useCallback(
    (nextSortKey: SortKey): void => {
      if (sortKey === nextSortKey) {
        setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
        return
      }

      setSortKey(nextSortKey)
      setSortDirection('asc')
    },
    [sortKey],
  )

  return (
    <section className='border-border space-y-3 rounded-md border p-3'>
      <div>
        <h2 className='text-base font-semibold'>Watchlist</h2>
        <p className='text-muted-foreground text-sm'>
          Save candidate tickers here. Assign the category later on the Tagging page.
        </p>
      </div>

      <form className='flex gap-2' onSubmit={handleFormSubmit}>
        <label className='min-w-0 flex-1 space-y-1'>
          <span className='text-muted-foreground text-xs'>Ticker</span>
          <Input
            aria-label='Watchlist ticker'
            disabled={isCreating}
            onChange={handleTickerChange}
            placeholder='NVDA'
            value={ticker}
          />
        </label>

        <div className='flex items-end'>
          <Button className='w-full sm:w-auto' disabled={isCreating} size='sm' type='submit' variant='outline'>
            {isCreating ? 'Submitting...' : 'Submit'}
          </Button>
        </div>
      </form>

      {errorText ? <p className='text-xs text-destructive'>{errorText}</p> : null}
      {isLoading ? <p className='text-muted-foreground text-sm'>Loading watchlist...</p> : null}
      {!isLoading && sortedItems.length > 0 ? (
        <div className='overflow-x-auto'>
          <table className='w-full border-collapse text-sm'>
            <thead>
              <tr className='bg-muted/40'>
                <WatchlistCardSortableHeader activeSortKey={sortKey} label='Ticker' onSelect={handleSortSelect} sortDirection={sortDirection} sortKey='ticker' />
                <WatchlistCardSortableHeader activeSortKey={sortKey} label='Category' onSelect={handleSortSelect} sortDirection={sortDirection} sortKey='category' />
                <WatchlistCardSortableHeader activeSortKey={sortKey} label='%' onSelect={handleSortSelect} sortDirection={sortDirection} sortKey='percent' />
                <th className='px-2 py-1.5 text-right'>$</th>
              </tr>
            </thead>
            <tbody>
              {sortedItems.map((item) => (
                <WatchlistCardRow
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
