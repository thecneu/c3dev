import { useCallback, useMemo, useState } from 'react'

import { CashSummaryTable } from '@/components/cash-summary-table/cash-summary-table'
import { OwnerImportForm } from '@/components/owner-import-form/owner-import-form'
import { PortfolioTable } from '@/components/portfolio-table/portfolio-table'
import { importHoldingsCsv } from '@/lib/csv'
import { type HoldingsImportState, type OwnerId } from '@/lib/model'
import { loadImportState, saveImportState } from '@/lib/storage'
import { buildPortfolioViewData } from '@/lib/tables'

export function HomePage() {
  const [importState, setImportState] = useState<HoldingsImportState>(() => loadImportState())
  const [lastWarnings, setLastWarnings] = useState<string[]>([])

  const tableData = useMemo(() => buildPortfolioViewData(importState), [importState])

  const handleImport = useCallback(
    async (owner: OwnerId, file: File): Promise<void> => {
      const csvText = await file.text()
      const parsed = importHoldingsCsv({ owner, fileName: file.name, csvText })

      setImportState((previousState) => {
        const nextState: HoldingsImportState = {
          bundles: {
            ...previousState.bundles,
            [owner]: {
              owner,
              rows: parsed.rows,
              sourceFileName: file.name,
              importedAtIso: new Date().toISOString(),
            },
          },
        }
        saveImportState(nextState)
        return nextState
      })

      setLastWarnings(parsed.rowWarnings)
    },
    [],
  )

  return (
    <main className='mx-auto max-w-6xl space-y-6 px-4 py-5'>
      <header className='space-y-1'>
        <h1 className='text-xl font-semibold'>CSV Import Validation</h1>
        <p className='text-sm text-muted-foreground'>
          Upload one CSV per owner and review the six owner/type tables.
        </p>
      </header>

      <OwnerImportForm onImport={handleImport} />

      {lastWarnings.length > 0 ? (
        <section className='space-y-1 rounded-md border border-border p-3'>
          <h2 className='text-sm font-semibold'>Import warnings</h2>
          {lastWarnings.slice(0, 10).map((warning) => (
            <p key={warning} className='text-sm text-muted-foreground'>
              {warning}
            </p>
          ))}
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
          />
        ))}
      </section>
    </main>
  )
}
