import { type AccountType, type OwnerId } from '@/lib/model'
import { type OwnerSummaryResult } from '@/lib/portfolio-view'

interface OwnerSummaryProps {
  summary: OwnerSummaryResult
}

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

export function OwnerSummary({ summary }: OwnerSummaryProps) {
  return (
    <section className='space-y-2 rounded-md border border-border p-3'>
      <div className='flex items-center justify-between gap-3'>
        <h2 className='text-base font-semibold'>Owner Summary</h2>
        <p className='text-sm text-muted-foreground'>
          All Owners Total: {MONEY_FORMATTER.format(summary.grandTotalDollar)} (
          {MONEY_FORMATTER.format(summary.grandCashTotalDollar)} cash)
        </p>
      </div>
      <div className='overflow-x-auto'>
        <table className='w-full border-collapse text-sm'>
          <thead>
            <tr className='bg-muted/40'>
              <th className='px-2 py-1.5 text-left'>Owner</th>
              <th className='px-2 py-1.5 text-right'>Owner Total $</th>
              <th className='px-2 py-1.5 text-right'>Tax</th>
              <th className='px-2 py-1.5 text-right'>Trad</th>
              <th className='px-2 py-1.5 text-right'>Roth</th>
            </tr>
          </thead>
          <tbody>
            {summary.owners.flatMap((owner) => [
              <tr key={`${owner.owner}-total`} className='border-t border-border'>
                <td className='px-2 py-1.5 font-medium'>{ownerLabel(owner.owner)}</td>
                <td className='px-2 py-1.5 text-right'>{MONEY_FORMATTER.format(owner.totalDollar)}</td>
                {(['tax', 'trad', 'roth'] as const).map((accountType) => (
                  <td key={accountType} className='px-2 py-1.5 text-right'>
                    {formatAccountCell(owner, accountType)}
                  </td>
                ))}
              </tr>,
              <tr key={`${owner.owner}-cash`} className='border-b border-border bg-muted/20'>
                <td className='px-2 py-1.5 pl-5 text-xs text-muted-foreground'>Cash</td>
                <td className='px-2 py-1.5 text-right text-xs text-muted-foreground'>
                  {MONEY_FORMATTER.format(owner.cashTotalDollar)}
                </td>
                {(['tax', 'trad', 'roth'] as const).map((accountType) => (
                  <td key={accountType} className='px-2 py-1.5 text-right text-xs text-muted-foreground'>
                    {formatAccountCashCell(owner, accountType)}
                  </td>
                ))}
              </tr>,
            ])}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function formatAccountCell(
  owner: OwnerSummaryResult['owners'][number],
  accountType: AccountType,
): string {
  const account = owner.accounts.find((entry) => entry.accountType === accountType)
  if (!account || account.totalDollar <= 0) {
    return '$0.00 (0.00%)'
  }

  return `${MONEY_FORMATTER.format(account.totalDollar)} (${(account.percentOfOwner * 100).toFixed(2)}%)`
}

function formatAccountCashCell(
  owner: OwnerSummaryResult['owners'][number],
  accountType: AccountType,
): string {
  const account = owner.accounts.find((entry) => entry.accountType === accountType)
  if (!account || account.cashTotalDollar <= 0) {
    return '$0.00'
  }

  return MONEY_FORMATTER.format(account.cashTotalDollar)
}

function ownerLabel(owner: OwnerId): string {
  return owner === 'me' ? 'Me' : 'Wife'
}
