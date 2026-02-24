import { type ChangeEvent, type MouseEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { type TickerTargetAccountSection, buildTickerTargetKey } from '@/helpers/ticker-targets'
import {
  type TickerTargetRowDraft,
  buildTickerTargetGroupSummary,
  labelForAccountType,
  resolveTickerTargetRowDisplay,
} from '@/helpers/ticker-target-view'

type TickerTargetAccountSectionCardProps = {
  accountSection: TickerTargetAccountSection
  draftByKey: Record<string, TickerTargetRowDraft>
  savingRowKey: string | null
  savingGroupKey: string | null
  onInputChange: (event: ChangeEvent<HTMLInputElement>) => void
  onRowSaveClick: (event: MouseEvent<HTMLButtonElement>) => Promise<void>
  onGroupSaveClick: (event: MouseEvent<HTMLButtonElement>) => Promise<void>
}

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

const PERCENT_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 1,
})

export function TickerTargetAccountSectionCard({
  accountSection,
  draftByKey,
  savingRowKey,
  savingGroupKey,
  onInputChange,
  onRowSaveClick,
  onGroupSaveClick,
}: TickerTargetAccountSectionCardProps) {
  const coreEtfTotalDollar = accountSection.groups.reduce((sum, group) => {
    if (!isCoreEtfGroup(group.id)) {
      return sum
    }
    return sum + group.currentTotalDollar
  }, 0)

  return (
    <section className="border-border space-y-3 rounded-md border p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{labelForAccountType(accountSection.accountType)}</h3>
        <p className="text-xs text-muted-foreground">{MONEY_FORMATTER.format(accountSection.accountTotalDollar)}</p>
      </div>

      {accountSection.groups.length === 0 ? (
        <p className="text-muted-foreground text-xs">No held tickers in this account yet.</p>
      ) : null}

      {accountSection.groups.map((group) => {
        const groupKey = `${group.accountType}:${group.id}`
        const summary = buildTickerTargetGroupSummary(group, draftByKey)
        const currentPercentOfAccount =
          accountSection.accountTotalDollar > 0
            ? group.currentTotalDollar / accountSection.accountTotalDollar
            : 0
        const leadingHeadingPercent =
          isBroadOrTechEtfGroup(group.id) && coreEtfTotalDollar > 0
            ? `${PERCENT_FORMATTER.format(group.currentTotalDollar / coreEtfTotalDollar)} `
            : ''
        return (
          <section className="border-border space-y-2 rounded-md border p-2" key={groupKey}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold">{group.label}</h4>
                <p className="text-muted-foreground text-[11px]">
                  Current {MONEY_FORMATTER.format(group.currentTotalDollar)} {leadingHeadingPercent}(
                  {PERCENT_FORMATTER.format(currentPercentOfAccount)}
                  )
                </p>
                <p className="text-muted-foreground text-[11px]">
                  Target {MONEY_FORMATTER.format(summary.targetTotalDollar)} (
                  {PERCENT_FORMATTER.format(summary.targetPercentOfGroup)} of group)
                </p>
              </div>
              <Button
                data-group-key={groupKey}
                disabled={summary.savableCount === 0 || savingGroupKey === groupKey}
                onClick={onGroupSaveClick}
                size="sm"
                type="button"
                variant="outline"
              >
                {savingGroupKey === groupKey ? 'Saving...' : `Save Group (${summary.savableCount})`}
              </Button>
            </div>

            {summary.isOverAllocated ? (
              <p className="text-amber-600 text-[11px]">
                Group target exceeds 100% ({(summary.targetPercentOfGroup * 100).toFixed(2)}%). Save is allowed in v1.
              </p>
            ) : null}

            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-muted/30">
                  <th className="px-1 py-1 text-left">Ticker</th>
                  <th className="px-1 py-1 pr-4 text-right w-[4rem]">Current</th>
                  <th className="px-1 py-1 text-left">% Account</th>
                  <th className="px-1 py-1 text-left">% Group</th>
                  <th className="px-1 py-1 text-left">$ Target</th>
                  <th className="px-1 py-1 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((row) => {
                  const rowKey = buildTickerTargetKey(row.accountType, row.ticker)
                  const display = resolveTickerTargetRowDisplay(row, draftByKey[rowKey])
                  const currentPctOfGroup =
                    row.groupTotalDollar > 0 ? row.currentDollar / row.groupTotalDollar : 0
                  return (
                    <tr className="border-border border-t align-top" key={rowKey}>
                      <td className="px-1 py-1 font-medium">{row.ticker}</td>
                      <td className="px-1 py-1 pr-4 text-right min-w-[4rem]">
                        <p>{MONEY_FORMATTER.format(row.currentDollar)}</p>
                        <p className="text-muted-foreground text-[10px] whitespace-nowrap">
                          {PERCENT_FORMATTER.format(currentPctOfGroup)} (
                          {PERCENT_FORMATTER.format(row.currentPctOfAccount)})
                        </p>
                      </td>
                      <td className="px-1 py-1">
                        <Input
                          data-field="accountPercent"
                          data-row-key={rowKey}
                          inputMode="decimal"
                          onChange={onInputChange}
                          value={display.accountPercentInput}
                        />
                      </td>
                      <td className="px-1 py-1">
                        <Input
                          data-field="groupPercent"
                          data-row-key={rowKey}
                          inputMode="decimal"
                          onChange={onInputChange}
                          value={display.groupPercentInput}
                        />
                      </td>
                      <td className="px-1 py-1">
                        <Input
                          data-field="targetDollar"
                          data-row-key={rowKey}
                          inputMode="decimal"
                          onChange={onInputChange}
                          value={display.targetDollarInput}
                        />
                        {display.message ? (
                          <p className="text-destructive mt-1 text-[10px]">{display.message}</p>
                        ) : null}
                      </td>
                      <td className="px-1 py-1 text-right">
                        <Button
                          data-row-key={rowKey}
                          disabled={!display.canSave || savingRowKey === rowKey}
                          onClick={onRowSaveClick}
                          size="sm"
                          type="button"
                          variant="outline"
                        >
                          {savingRowKey === rowKey ? 'Saving...' : 'Save'}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
        )
      })}
    </section>
  )
}

function isCoreEtfGroup(groupId: string): boolean {
  return groupId.startsWith('core-etf-')
}

function isBroadOrTechEtfGroup(groupId: string): boolean {
  return groupId === 'core-etf-broad' || groupId === 'core-etf-tech'
}
