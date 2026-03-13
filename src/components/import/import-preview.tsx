import { type ImportPreviewResponse } from '@/api/types'

type ImportPreviewProps = {
  preview: ImportPreviewResponse
  warnings: string[]
}

const ACCOUNT_LABELS: Record<'tax' | 'trad' | 'roth', string> = {
  tax: 'Tax',
  trad: 'Trad',
  roth: 'Roth',
}

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

const QUANTITY_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 4,
})

const TARGET_PERCENT_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function ImportPreview({ preview, warnings }: ImportPreviewProps) {
  return (
    <section className='space-y-3 rounded-md border border-border p-3'>
      <div className='flex flex-wrap gap-3 text-sm'>
        <PreviewStat label='Owner' value={preview.summary.owner === 'me' ? 'Me' : 'Wife'} />
        <PreviewStat label='Parsed rows' value={preview.summary.parsedRowCount.toString()} />
        <PreviewStat label='Unique tickers' value={preview.summary.uniqueTickerCount.toString()} />
        <PreviewStat
          label='Rows to replace'
          value={preview.summary.currentDbRowsToReplace.toString()}
        />
      </div>

      <div className='overflow-x-auto'>
        <table className='w-full border-collapse text-sm'>
          <thead>
            <tr className='bg-muted/40'>
              <th className='px-2 py-1.5 text-left'>Account</th>
              <th className='px-2 py-1.5 text-right'>Rows</th>
              <th className='px-2 py-1.5 text-right'>Current rows</th>
              <th className='px-2 py-1.5 text-right'>Total $</th>
              <th className='px-2 py-1.5 text-right'>Cash $</th>
              <th className='px-2 py-1.5 text-right'>Non-cash $</th>
            </tr>
          </thead>
          <tbody>
            {preview.summary.accountBreakdown.map((entry) => (
              <tr key={entry.accountType} className='border-t border-border'>
                <td className='px-2 py-1.5 font-medium'>{ACCOUNT_LABELS[entry.accountType]}</td>
                <td className='px-2 py-1.5 text-right'>{entry.rowCount}</td>
                <td className='px-2 py-1.5 text-right'>
                  {preview.summary.currentDbRowsByAccount[entry.accountType]}
                </td>
                <td className='px-2 py-1.5 text-right'>
                  {MONEY_FORMATTER.format(entry.totalReportedValue)}
                </td>
                <td className='px-2 py-1.5 text-right'>
                  {MONEY_FORMATTER.format(entry.cashTotalDollar)}
                </td>
                <td className='px-2 py-1.5 text-right'>
                  {MONEY_FORMATTER.format(entry.nonCashTotalDollar)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {warnings.length > 0 ? (
        <div className='space-y-1 rounded-md border border-border p-2 text-sm'>
          <p className='font-medium'>Preview warnings ({warnings.length})</p>
          {warnings.slice(0, 10).map((warning) => (
            <p key={warning} className='text-muted-foreground'>
              {warning}
            </p>
          ))}
        </div>
      ) : null}

      {preview.staleTickerTargets.length > 0 ? (
        <div className='space-y-2 rounded-md border border-border p-2 text-sm'>
          <div className='space-y-1'>
            <p className='font-medium'>Stale targets after import</p>
            <p className='text-muted-foreground'>
              Targets are preserved. Importing will not delete them automatically.
            </p>
          </div>

          <div className='overflow-x-auto'>
            <table className='w-full border-collapse text-sm'>
              <thead>
                <tr className='bg-muted/40'>
                  <th className='px-2 py-1.5 text-left'>Account</th>
                  <th className='px-2 py-1.5 text-left'>Ticker</th>
                  <th className='px-2 py-1.5 text-right'>Target %</th>
                </tr>
              </thead>
              <tbody>
                {preview.staleTickerTargets.map((target) => (
                  <tr
                    key={`${target.accountType}:${target.ticker}`}
                    className='border-t border-border'
                  >
                    <td className='px-2 py-1.5 font-medium'>{ACCOUNT_LABELS[target.accountType]}</td>
                    <td className='px-2 py-1.5'>{target.ticker}</td>
                    <td className='px-2 py-1.5 text-right'>
                      {TARGET_PERCENT_FORMATTER.format(target.targetPctOfAccount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className='space-y-1'>
        <p className='text-sm font-medium'>Sample rows (first {preview.sampleRows.length})</p>
        <div className='overflow-x-auto'>
          <table className='w-full border-collapse text-sm'>
            <thead>
              <tr className='bg-muted/40'>
                <th className='px-2 py-1.5 text-left'>Ticker</th>
                <th className='px-2 py-1.5 text-right'>t#</th>
                <th className='px-2 py-1.5 text-right'>i#</th>
                <th className='px-2 py-1.5 text-right'>r#</th>
                <th className='px-2 py-1.5 text-right'>t$</th>
                <th className='px-2 py-1.5 text-right'>i$</th>
                <th className='px-2 py-1.5 text-right'>r$</th>
              </tr>
            </thead>
            <tbody>
              {preview.sampleRows.map((row) => (
                <tr key={row.ticker} className='border-t border-border'>
                  <td className='px-2 py-1.5 font-medium'>{row.ticker}</td>
                  <td className='px-2 py-1.5 text-right'>{formatQuantity(row.taxShares)}</td>
                  <td className='px-2 py-1.5 text-right'>{formatQuantity(row.tradShares)}</td>
                  <td className='px-2 py-1.5 text-right'>{formatQuantity(row.rothShares)}</td>
                  <td className='px-2 py-1.5 text-right'>{formatMoney(row.taxCash)}</td>
                  <td className='px-2 py-1.5 text-right'>{formatMoney(row.tradCash)}</td>
                  <td className='px-2 py-1.5 text-right'>{formatMoney(row.rothCash)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

function PreviewStat({ label, value }: { label: string; value: string }) {
  return (
    <div className='rounded border border-border px-2 py-1.5'>
      <p className='text-xs text-muted-foreground'>{label}</p>
      <p className='font-medium'>{value}</p>
    </div>
  )
}

function formatQuantity(value: number | null): string {
  if (value === null) {
    return ''
  }
  return QUANTITY_FORMATTER.format(value)
}

function formatMoney(value: number | null): string {
  if (value === null) {
    return ''
  }
  return MONEY_FORMATTER.format(value)
}
