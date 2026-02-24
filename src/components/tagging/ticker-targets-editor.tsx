import { type ChangeEvent, type MouseEvent, useCallback, useEffect, useMemo, useState } from 'react'

import { TickerTargetAccountSectionCard } from '@/components/tagging/ticker-target-account-section-card'
import { type TickerTargetEditField, resolveTickerTargetEdit } from '@/helpers/ticker-target-editor'
import { type TickerTargetAccountSection, type TickerTargetRow } from '@/helpers/ticker-targets'
import { type TickerTargetRowDraft, buildTickerTargetIndexMaps } from '@/helpers/ticker-target-view'

type TickerTargetsEditorProps = {
  accountSections: TickerTargetAccountSection[]
  selectedOwner: 'me' | 'wife'
  saveError: string | null
  batchSaveError: string | null
  onSaveRow: (
    accountType: TickerTargetRow['accountType'],
    ticker: string,
    targetPctOfAccount: number,
  ) => Promise<void>
  onSaveGroup: (
    accountType: TickerTargetRow['accountType'],
    targets: Array<{ ticker: string; targetPctOfAccount: number }>,
  ) => Promise<void>
}

export function TickerTargetsEditor({
  accountSections,
  selectedOwner,
  saveError,
  batchSaveError,
  onSaveRow,
  onSaveGroup,
}: TickerTargetsEditorProps) {
  const [draftByKey, setDraftByKey] = useState<Record<string, TickerTargetRowDraft>>({})
  const [savingRowKey, setSavingRowKey] = useState<string | null>(null)
  const [savingGroupKey, setSavingGroupKey] = useState<string | null>(null)

  useEffect(() => {
    setDraftByKey({})
    setSavingRowKey(null)
    setSavingGroupKey(null)
  }, [selectedOwner])

  const { rowByKey, groupByKey } = useMemo(
    () => buildTickerTargetIndexMaps(accountSections),
    [accountSections],
  )

  const handleInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>): void => {
      const {
        currentTarget: {
          dataset: { rowKey, field: fieldRaw },
        },
      } = event
      const field = fieldRaw as TickerTargetEditField | undefined
      if (!rowKey || !field) {
        return
      }

      const row = rowByKey[rowKey]
      if (!row) {
        return
      }

      const result = resolveTickerTargetEdit({
        field,
        rawValue: event.currentTarget.value,
        accountTotalDollar: row.accountTotalDollar,
        groupTotalDollar: row.groupTotalDollar,
      })

      if (!result.ok) {
        setDraftByKey((current) => ({
          ...current,
          [rowKey]: {
            targetPctOfAccount: null,
            accountPercentInput:
              field === 'accountPercent'
                ? event.currentTarget.value
                : current[rowKey]?.accountPercentInput ?? '',
            groupPercentInput:
              field === 'groupPercent'
                ? event.currentTarget.value
                : current[rowKey]?.groupPercentInput ?? '',
            targetDollarInput:
              field === 'targetDollar'
                ? event.currentTarget.value
                : current[rowKey]?.targetDollarInput ?? '',
            message: result.message,
            dirty: false,
          },
        }))
        return
      }

      const base = row.existingTargetPctOfAccount
      const dirty = base === null || Math.abs(base - result.targetPctOfAccount) > 1e-6

      setDraftByKey((current) => ({
        ...current,
        [rowKey]: {
          targetPctOfAccount: result.targetPctOfAccount,
          accountPercentInput: result.accountPercentInput,
          groupPercentInput: result.groupPercentInput,
          targetDollarInput: result.targetDollarInput,
          message: null,
          dirty,
        },
      }))
    },
    [rowByKey],
  )

  const handleRowSaveClick = useCallback(
    async (event: MouseEvent<HTMLButtonElement>): Promise<void> => {
      const {
        currentTarget: {
          dataset: { rowKey },
        },
      } = event
      if (!rowKey) {
        return
      }

      const row = rowByKey[rowKey]
      const draft = draftByKey[rowKey]
      if (!row || !draft || !draft.dirty || draft.message !== null || draft.targetPctOfAccount === null) {
        return
      }

      setSavingRowKey(rowKey)
      try {
        await onSaveRow(row.accountType, row.ticker, draft.targetPctOfAccount)
        setDraftByKey((current) => {
          const next = { ...current }
          delete next[rowKey]
          return next
        })
      } finally {
        setSavingRowKey(null)
      }
    },
    [draftByKey, onSaveRow, rowByKey],
  )

  const handleGroupSaveClick = useCallback(
    async (event: MouseEvent<HTMLButtonElement>): Promise<void> => {
      const {
        currentTarget: {
          dataset: { groupKey },
        },
      } = event
      if (!groupKey) {
        return
      }

      const group = groupByKey[groupKey]
      if (!group) {
        return
      }

      const targets: Array<{ ticker: string; targetPctOfAccount: number }> = []
      for (const rowKey of group.rowKeys) {
        const row = rowByKey[rowKey]
        const draft = draftByKey[rowKey]
        if (!row || !draft || !draft.dirty || draft.message !== null || draft.targetPctOfAccount === null) {
          continue
        }
        targets.push({
          ticker: row.ticker,
          targetPctOfAccount: draft.targetPctOfAccount,
        })
      }

      if (targets.length === 0) {
        return
      }

      setSavingGroupKey(groupKey)
      try {
        await onSaveGroup(group.accountType, targets)
        setDraftByKey((current) => {
          const next = { ...current }
          for (const rowKey of group.rowKeys) {
            delete next[rowKey]
          }
          return next
        })
      } finally {
        setSavingGroupKey(null)
      }
    },
    [draftByKey, groupByKey, onSaveGroup, rowByKey],
  )

  return (
    <section className="border-border space-y-3 rounded-md border p-3">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">Ticker Targets</h2>
        <p className="text-muted-foreground text-sm">
          Held tickers only. Edit `% of account`, `% in group`, or `$` per row; persisted value is `% of account`.
        </p>
      </div>

      {saveError || batchSaveError ? (
        <p className="text-destructive text-xs">{saveError ?? batchSaveError}</p>
      ) : null}

      <section className="grid gap-3 xl:grid-cols-3">
        {accountSections.map((section) => (
          <TickerTargetAccountSectionCard
            accountSection={section}
            draftByKey={draftByKey}
            key={section.accountType}
            onGroupSaveClick={handleGroupSaveClick}
            onInputChange={handleInputChange}
            onRowSaveClick={handleRowSaveClick}
            savingGroupKey={savingGroupKey}
            savingRowKey={savingRowKey}
          />
        ))}
      </section>
    </section>
  )
}
