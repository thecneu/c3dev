import { useCallback } from 'react'

import { type PortfolioSliceTarget, type UpsertPortfolioTargetPayload } from '@/api/types'
import { PortfolioTargetAccountCard } from '@/components/tagging/portfolio-target-account-card'
import { type BucketSnapshot } from '@/helpers/portfolio-target-editor-types'
import { type AccountType, type OwnerId } from '@/lib/model'

type AccountTargetSection = {
  accountType: AccountType
  existingTarget: PortfolioSliceTarget | null
  snapshotTotalDollar: number
  snapshotRows: BucketSnapshot[]
}

type PortfolioTargetsEditorProps = {
  selectedOwner: OwnerId
  onOwnerChange: (owner: OwnerId) => void
  accountSections: AccountTargetSection[]
  savingAccountType: AccountType | null
  saveError: string | null
  onSaveForAccount: (accountType: AccountType, payload: UpsertPortfolioTargetPayload) => Promise<void>
}

export function PortfolioTargetsEditor({
  selectedOwner,
  onOwnerChange,
  accountSections,
  savingAccountType,
  saveError,
  onSaveForAccount,
}: PortfolioTargetsEditorProps) {
  const handleSelectMe = useCallback(() => {
    onOwnerChange('me')
  }, [onOwnerChange])

  const handleSelectWife = useCallback(() => {
    onOwnerChange('wife')
  }, [onOwnerChange])

  return (
    <section className="border-border space-y-4 rounded-md border p-3">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">Targets</h2>
        <p className="text-muted-foreground text-sm">Set owner-level targets across all account types.</p>
      </div>

      <div className="max-w-sm space-y-1">
        <p className="text-muted-foreground text-xs">Owner</p>
        <div
          aria-label="Owner"
          className="border-border bg-muted/20 grid grid-cols-2 gap-2 rounded-md border p-1"
          role="radiogroup"
        >
          <button
            aria-checked={selectedOwner === 'me'}
            className={
              selectedOwner === 'me'
                ? 'bg-background border-border h-8 w-full cursor-pointer rounded-md border px-3 text-sm font-medium'
                : 'text-muted-foreground h-8 w-full cursor-pointer rounded-md px-3 text-sm'
            }
            onClick={handleSelectMe}
            role="radio"
            type="button"
          >
            Me
          </button>
          <button
            aria-checked={selectedOwner === 'wife'}
            className={
              selectedOwner === 'wife'
                ? 'bg-background border-border h-8 w-full cursor-pointer rounded-md border px-3 text-sm font-medium'
                : 'text-muted-foreground h-8 w-full cursor-pointer rounded-md px-3 text-sm'
            }
            onClick={handleSelectWife}
            role="radio"
            type="button"
          >
            Wife
          </button>
        </div>
      </div>

      <section className="grid gap-3 xl:grid-cols-3">
        {accountSections.map((section) => (
          <PortfolioTargetAccountCard
            key={section.accountType}
            accountType={section.accountType}
            existingTarget={section.existingTarget}
            isSaving={savingAccountType === section.accountType}
            onSave={onSaveForAccount}
            saveError={saveError}
            snapshotRows={section.snapshotRows}
            snapshotTotalDollar={section.snapshotTotalDollar}
          />
        ))}
      </section>
    </section>
  )
}
