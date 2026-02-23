import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  type BackendImportedHoldingRow,
  type ImportOwnerPayload,
  type ImportPreviewResponse,
} from '@/adapters/backend-api'
import { useImportOwnerRowsMutation, usePreviewOwnerImportMutation } from '@/adapters/portfolio-hooks'
import { ImportPreview } from '@/components/import-preview/import-preview'
import { OwnerImportForm } from '@/components/owner-import-form/owner-import-form'
import { QueryError } from '@/components/query-error/query-error'
import { Button } from '@/components/ui/button'
import { importHoldingsCsv } from '@/lib/csv'
import { type OwnerId } from '@/lib/model'

interface PendingPreviewState {
  payload: ImportOwnerPayload
  preview: ImportPreviewResponse
  rowWarnings: string[]
}

export function TaggingPage() {
  const [lastWarnings, setLastWarnings] = useState<string[]>([])
  const [pendingPreview, setPendingPreview] = useState<PendingPreviewState | null>(null)

  const previewMutation = usePreviewOwnerImportMutation()
  const importMutation = useImportOwnerRowsMutation()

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

  const handlePreviewErrorRetry = useCallback(() => {
    previewMutation.reset()
  }, [previewMutation])

  const handleImportErrorRetry = useCallback(() => {
    importMutation.reset()
  }, [importMutation])

  return (
    <main className='mx-auto max-w-5xl space-y-5 px-4 py-5'>
      <header className='space-y-1'>
        <div className='flex items-center justify-between gap-3'>
          <h1 className='text-xl font-semibold'>Tagging Workspace</h1>
          <Button asChild size='sm' variant='outline'>
            <Link to='/'>Back to Portfolio</Link>
          </Button>
        </div>
        <p className='text-sm text-muted-foreground'>
          CSV import lives here in Phase 0.2. Ticker tagging and bucket controls are planned for Phase 0.3.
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

      {previewMutation.error ? (
        <QueryError
          title='Preview failed'
          message={previewMutation.error.message}
          onRetry={handlePreviewErrorRetry}
        />
      ) : null}

      {importMutation.error ? (
        <QueryError
          title='Import failed'
          message={importMutation.error.message}
          onRetry={handleImportErrorRetry}
        />
      ) : null}

      {pendingPreview ? <ImportPreview preview={pendingPreview.preview} warnings={pendingPreview.rowWarnings} /> : null}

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
    </main>
  )
}
