import { type ChangeEvent, type FormEvent, useCallback, useEffect, useState } from 'react'

import { type PortfolioSliceTarget, type UpsertPortfolioTargetPayload } from '@/api/types'
import {
  labelForAccountType,
  labelForTargetBucket,
  parseTargets,
  toPercentInput,
} from '@/components/tagging/helpers/portfolio-targets-editor-form'
import { type BucketSnapshot } from '@/helpers/portfolio-target-editor-types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { type AccountType } from '@/lib/model'

type PortfolioTargetAccountCardProps = {
  accountType: AccountType
  existingTarget: PortfolioSliceTarget | null
  snapshotTotalDollar: number
  snapshotRows: BucketSnapshot[]
  isSaving: boolean
  saveError: string | null
  onSave: (accountType: AccountType, payload: UpsertPortfolioTargetPayload) => Promise<void>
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

export function PortfolioTargetAccountCard({
  accountType,
  existingTarget,
  snapshotTotalDollar,
  snapshotRows,
  isSaving,
  saveError,
  onSave,
}: PortfolioTargetAccountCardProps) {
  const [cashTarget, setCashTarget] = useState(existingTarget ? toPercentInput(existingTarget.cashTargetPct) : '')
  const [coreTarget, setCoreTarget] = useState(existingTarget ? toPercentInput(existingTarget.coreTargetPct) : '')
  const [growthTarget, setGrowthTarget] = useState(
    existingTarget ? toPercentInput(existingTarget.growthTargetPct) : '',
  )

  useEffect(() => {
    if (!existingTarget) {
      setCashTarget('')
      setCoreTarget('')
      setGrowthTarget('')
      return
    }

    setCashTarget(toPercentInput(existingTarget.cashTargetPct))
    setCoreTarget(toPercentInput(existingTarget.coreTargetPct))
    setGrowthTarget(toPercentInput(existingTarget.growthTargetPct))
  }, [existingTarget, accountType])

  const parsed = parseTargets(
    {
      cash: cashTarget,
      core: coreTarget,
      growth: growthTarget,
    },
    existingTarget,
  )
  const canSubmit = parsed.ok && !isSaving

  const handleCashChange = useCallback((event: ChangeEvent<HTMLInputElement>): void => {
    setCashTarget(event.target.value)
  }, [])

  const handleCoreChange = useCallback((event: ChangeEvent<HTMLInputElement>): void => {
    setCoreTarget(event.target.value)
  }, [])

  const handleGrowthChange = useCallback((event: ChangeEvent<HTMLInputElement>): void => {
    setGrowthTarget(event.target.value)
  }, [])

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault()
      if (!parsed.ok) {
        return
      }

      await onSave(accountType, {
        cashTargetPct: parsed.value.cash,
        coreTargetPct: parsed.value.core,
        growthTargetPct: parsed.value.growth,
      })
    },
    [accountType, onSave, parsed],
  )

  const handleFormSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>): void => {
      void handleSubmit(event)
    },
    [handleSubmit],
  )

  function inputValueForBucket(bucket: BucketSnapshot['bucket']): string {
    if (bucket === 'cash') {
      return cashTarget
    }
    if (bucket === 'core') {
      return coreTarget
    }
    return growthTarget
  }

  function inputOnChangeForBucket(
    bucket: BucketSnapshot['bucket'],
  ): (event: ChangeEvent<HTMLInputElement>) => void {
    if (bucket === 'cash') {
      return handleCashChange
    }
    if (bucket === 'core') {
      return handleCoreChange
    }
    return handleGrowthChange
  }

  const accountLabel = labelForAccountType(accountType)

  return (
    <section className="border-border space-y-3 rounded-md border p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{accountLabel} Targets</h3>
        <p className="text-xs text-muted-foreground">{MONEY_FORMATTER.format(snapshotTotalDollar)}</p>
      </div>

      <form className="space-y-3" onSubmit={handleFormSubmit}>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-muted/40">
                <th className="px-2 py-1.5 text-left">Bucket</th>
                <th className="px-2 py-1.5 text-left">Target %</th>
                <th className="px-2 py-1.5 text-right">{accountLabel}</th>
              </tr>
            </thead>
            <tbody>
              {snapshotRows.map((row) => {
                const inputValue = inputValueForBucket(row.bucket)
                const inputOnChange = inputOnChangeForBucket(row.bucket)

                return (
                  <tr key={row.bucket} className="border-border border-t">
                    <td className="px-1 py-1.5 font-medium">{labelForTargetBucket(row.bucket)}</td>
                    <td className="px-1 py-1.5 text-left">
                      <div className="w-full">
                        <Input
                          inputMode="decimal"
                          onChange={inputOnChange}
                          placeholder=""
                          value={inputValue}
                        />
                      </div>
                    </td>
                    <td className="px-1 py-1.5 text-right">
                      {MONEY_FORMATTER.format(row.dollar)} ({PERCENT_FORMATTER.format(row.percent)})
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {parsed.ok ? (
          <>
            <p className="text-muted-foreground text-xs">Target sum: {(parsed.total * 100).toFixed(2)}%</p>
            {parsed.autoFilledBuckets.length > 0 ? (
              <p className="text-muted-foreground text-xs">
                Auto-filled remaining target for:{' '}
                {parsed.autoFilledBuckets.map((bucket) => labelForTargetBucket(bucket)).join(', ')}.
              </p>
            ) : null}
          </>
        ) : null}

        {saveError ? <p className="text-destructive text-xs">{saveError}</p> : null}

        <Button disabled={!canSubmit} size="sm" type="submit" variant="outline">
          {isSaving ? 'Saving...' : `Save ${accountLabel}`}
        </Button>
      </form>
    </section>
  )
}
