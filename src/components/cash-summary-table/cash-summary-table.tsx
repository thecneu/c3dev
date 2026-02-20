import { type CashSummaryRow } from '@/lib/tables'

interface CashSummaryTableProps {
  rows: CashSummaryRow[]
}

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

export function CashSummaryTable({ rows }: CashSummaryTableProps) {
  return (
    <section className='space-y-2'>
      <h2 className='text-base font-semibold'>Cash Summary</h2>
      <table className='w-full border-collapse text-sm'>
        <thead>
          <tr className='bg-muted/40'>
            <th>Owner - Type</th>
            <th>Cash Total $</th>
            <th>Portfolio Total $</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.title} className='border-t border-border'>
              <td className='px-2 py-1.5'>{row.title}</td>
              <td className='px-2 py-1.5 text-right'>{MONEY_FORMATTER.format(row.cashTotalDollar)}</td>
              <td className='px-2 py-1.5 text-right'>{MONEY_FORMATTER.format(row.portfolioTotalDollar)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
