import { useCallback, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

import {
  type BackendImportedHoldingRow,
  type ImportOwnerPayload,
  type ImportPreviewResponse,
  type PortfolioViewData,
  fetchPortfolioView,
  fetchPrices,
  importOwnerRows,
  previewOwnerImport,
} from '@/adapters/backend-api'
import { CashSummaryTable } from '@/components/cash-summary-table/cash-summary-table'
import { ImportPreview } from '@/components/import-preview/import-preview'
import { OwnerImportForm } from '@/components/owner-import-form/owner-import-form'
import { PortfolioTable } from '@/components/portfolio-table/portfolio-table'
import { Button } from '@/components/ui/button'
import { importHoldingsCsv } from '@/lib/csv'
import { type OwnerId } from '@/lib/model'

const EMPTY_VIEW_DATA: PortfolioViewData = {
  cashSummary: [],
  tables: [],
}

interface PendingPreviewState {
  payload: ImportOwnerPayload
  preview: ImportPreviewResponse
  rowWarnings: string[]
}

export function HomePage() {
  const [lastWarnings, setLastWarnings] = useState<string[]>([])
  const [pendingPreview, setPendingPreview] = useState<PendingPreviewState | null>(null)
  const queryClient = useQueryClient()

  const portfolioViewQuery = useQuery({
    queryKey: ['portfolio-view'],
    queryFn: fetchPortfolioView,
    staleTime: 30_000,
  })

  const previewMutation = useMutation({
    mutationFn: previewOwnerImport,
  })

  const importMutation = useMutation({
    mutationFn: importOwnerRows,
    onSuccess: (nextView) => {
      queryClient.setQueryData(['portfolio-view'], nextView)
    },
  })

  const tableData = portfolioViewQuery.data ?? EMPTY_VIEW_DATA
  const tickers = useMemo(
    () =>
      [...new Set(tableData.tables.flatMap((table) => table.rows.filter((row) => !row.isCash).map((row) => row.ticker)))].sort(),
    [tableData.tables],
  )
  const pricesQuery = useQuery({
    queryKey: ['prices', tickers.join(',')],
    queryFn: () => fetchPrices(tickers),
    enabled: tickers.length > 0,
    staleTime: 60_000,
    refetchInterval: 120_000,
  })
  const priceByTicker = pricesQuery.data
  const priceStats = useMemo(() => {
    const entries = Object.values(priceByTicker ?? {})
    return {
      live: entries.filter((entry) => entry.source === 'live').length,
      stale: entries.filter((entry) => entry.source === 'stale').length,
      error: entries.filter((entry) => entry.source === 'error').length,
      total: entries.length,
    }
  }, [priceByTicker])

  const handlePreview = useCallback(
    async (owner: OwnerId, file: File): Promise<void> => {
      const csvText = await file.text()
      const parsed = importHoldingsCsv({ owner, fileName: file.name, csvText })

      const payload: ImportOwnerPayload = {
        owner,
        sourceFileName: file.name,
        importedAtIso: new Date().toISOString(),
        rows: parsed.rows.map<BackendImportedHoldingRow>((row) => ({
          ticker: row.ticker,
          taxShares: row.taxShares,
          tradShares: row.tradShares,
          rothShares: row.rothShares,
          taxCash: row.taxCash,
          tradCash: row.tradCash,
          rothCash: row.rothCash,
        })),
      }
      const preview = await previewMutation.mutateAsync(payload)
      setPendingPreview({
        payload,
        preview,
        rowWarnings: parsed.rowWarnings,
      })
    },
    [previewMutation],
  )

  const handleConfirmImport = useCallback(async (): Promise<void> => {
    if (!pendingPreview) {
      return
    }

    await importMutation.mutateAsync(pendingPreview.payload)
    setLastWarnings(pendingPreview.rowWarnings)
    setPendingPreview(null)
  }, [importMutation, pendingPreview])

  const handleCancelPreview = useCallback(() => {
    setPendingPreview(null)
  }, [])

  return (
    <main className='mx-auto max-w-6xl space-y-6 px-4 py-5'>
      <header className='space-y-1'>
        <div className='flex items-center justify-between gap-3'>
          <h1 className='text-xl font-semibold'>CSV Import Validation</h1>
          <Button asChild size='sm' variant='outline'>
            <Link to='/design-v0'>Open V0 Design Baseline</Link>
          </Button>
        </div>
        <p className='text-sm text-muted-foreground'>
          Upload one CSV per owner. Data is persisted in SQLite via FastAPI.
        </p>
      </header>

      <OwnerImportForm
        hasPreview={pendingPreview !== null}
        isConfirming={importMutation.isPending}
        isPreviewing={previewMutation.isPending}
        onCancelPreview={handleCancelPreview}
        onConfirmImport={handleConfirmImport}
        onPreview={handlePreview}
        previewOwner={pendingPreview?.payload.owner ?? null}
      />

      {portfolioViewQuery.isLoading ? (
        <section className='rounded-md border border-border p-3 text-sm text-muted-foreground'>Loading portfolio data...</section>
      ) : null}

      {portfolioViewQuery.error ? (
        <section className='rounded-md border border-destructive p-3 text-sm text-destructive'>
          Failed to load portfolio view: {portfolioViewQuery.error instanceof Error ? portfolioViewQuery.error.message : 'Unknown error'}
        </section>
      ) : null}

      {importMutation.error ? (
        <section className='rounded-md border border-destructive p-3 text-sm text-destructive'>
          Import failed: {importMutation.error instanceof Error ? importMutation.error.message : 'Unknown error'}
        </section>
      ) : null}

      {previewMutation.error ? (
        <section className='rounded-md border border-destructive p-3 text-sm text-destructive'>
          Preview failed: {previewMutation.error instanceof Error ? previewMutation.error.message : 'Unknown error'}
        </section>
      ) : null}

      {pendingPreview ? (
        <ImportPreview preview={pendingPreview.preview} warnings={pendingPreview.rowWarnings} />
      ) : null}

      {pendingPreview === null && lastWarnings.length > 0 ? (
        <section className='space-y-1 rounded-md border border-border p-3'>
          <h2 className='text-sm font-semibold'>Import warnings</h2>
          {lastWarnings.slice(0, 10).map((warning) => (
            <p key={warning} className='text-sm text-muted-foreground'>
              {warning}
            </p>
          ))}
        </section>
      ) : null}

      {tickers.length > 0 ? (
        <section className='rounded-md border border-border p-3 text-sm text-muted-foreground'>
          Prices ({priceStats.total}): live {priceStats.live}, stale {priceStats.stale}, errors {priceStats.error}
          {pricesQuery.isFetching ? ' - refreshing...' : null}
        </section>
      ) : null}

      <CashSummaryTable rows={tableData.cashSummary} />

      <section className='grid gap-6 md:grid-cols-2'>
        {tableData.tables.map((table) => (
          <PortfolioTable
            key={`${table.owner}-${table.type}`}
            title={table.title}
            portfolioTotalDollar={table.portfolioTotalDollar}
            rows={table.rows}
            priceByTicker={priceByTicker}
          />
        ))}
      </section>
    </main>
  )
}
