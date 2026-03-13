import { PortfolioTargetsEditor } from '@/components/tagging/portfolio-targets-editor'
import { TickerTargetsEditor } from '@/components/tagging/ticker-targets-editor'
import { QueryError } from '@/components/query-error'
import { type BucketSnapshot } from '@/helpers/portfolio-target-editor-types'
import { type AccountType, type OwnerId } from '@/lib/model'

type TargetsAccountSection = {
  accountType: AccountType
  existingTarget: {
    owner: OwnerId
    accountType: AccountType
    cashTargetPct: number
    coreTargetPct: number
    growthTargetPct: number
  } | null
  snapshotRows: BucketSnapshot[]
  snapshotTotalDollar: number
}

type TickerTargetAccountSection = {
  accountType: AccountType
  accountLabel: string
  rows: Array<{
    key: string
    ticker: string
    currentDollar: number
    currentPercentOfAccount: number
    targetPercentOfAccount: number | null
    targetDollar: number | null
    groupName: string | null
    groupPercentOfAccount: number
    groupDollarTotal: number
    groupWeightWithinGroup: number
  }>
  groupSummaries: Array<{
    key: string
    name: string
    currentDollar: number
    currentPercentOfAccount: number
    targetDollar: number
    targetPercentOfAccount: number
  }>
  accountTotalDollar: number
}

type TaggingTargetsTabContentProps = {
  accountSections: TargetsAccountSection[]
  isLoadingSnapshot: boolean
  onOwnerChange: (owner: OwnerId) => void
  onRetryPortfolioTargets: () => void
  onRetrySnapshot: () => void
  onRetryTargetSave: () => void
  onRetryTickerTargetLoad: () => void
  onRetryTickerTargetSave: () => void
  onSaveForAccount: (
    accountType: AccountType,
    payload: {
      cashTargetPct: number
      coreTargetPct: number
      growthTargetPct: number
    },
  ) => Promise<void>
  onSaveGroup: (
    accountType: AccountType,
    targets: Array<{ ticker: string; targetPctOfAccount: number }>,
  ) => Promise<void>
  onSaveRow: (
    accountType: AccountType,
    ticker: string,
    targetPctOfAccount: number,
  ) => Promise<void>
  portfolioTargetsErrorMessage: string | null
  saveTargetsErrorMessage: string | null
  savingAccountType: AccountType | null
  selectedOwner: OwnerId
  snapshotErrorMessage: string | null
  tickerTargetSections: TickerTargetAccountSection[]
  tickerTargetsErrorMessage: string | null
  tickerTargetsSaveErrorMessage: string | null
}

export function TaggingTargetsTabContent({
  accountSections,
  isLoadingSnapshot,
  onOwnerChange,
  onRetryPortfolioTargets,
  onRetrySnapshot,
  onRetryTargetSave,
  onRetryTickerTargetLoad,
  onRetryTickerTargetSave,
  onSaveForAccount,
  onSaveGroup,
  onSaveRow,
  portfolioTargetsErrorMessage,
  saveTargetsErrorMessage,
  savingAccountType,
  selectedOwner,
  snapshotErrorMessage,
  tickerTargetSections,
  tickerTargetsErrorMessage,
  tickerTargetsSaveErrorMessage,
}: TaggingTargetsTabContentProps) {
  return (
    <>
      {snapshotErrorMessage ? (
        <QueryError
          title="Failed to load target snapshot"
          message={snapshotErrorMessage}
          onRetry={onRetrySnapshot}
        />
      ) : null}

      {portfolioTargetsErrorMessage ? (
        <QueryError
          title="Failed to load targets"
          message={portfolioTargetsErrorMessage}
          onRetry={onRetryPortfolioTargets}
        />
      ) : null}

      {saveTargetsErrorMessage ? (
        <QueryError
          title="Failed to save targets"
          message={saveTargetsErrorMessage}
          onRetry={onRetryTargetSave}
        />
      ) : null}

      {tickerTargetsErrorMessage ? (
        <QueryError
          title="Failed to load ticker targets"
          message={tickerTargetsErrorMessage}
          onRetry={onRetryTickerTargetLoad}
        />
      ) : null}

      {tickerTargetsSaveErrorMessage ? (
        <QueryError
          title="Failed to save ticker targets"
          message={tickerTargetsSaveErrorMessage}
          onRetry={onRetryTickerTargetSave}
        />
      ) : null}

      {!isLoadingSnapshot && !snapshotErrorMessage && !portfolioTargetsErrorMessage ? (
        <PortfolioTargetsEditor
          accountSections={accountSections}
          onOwnerChange={onOwnerChange}
          onSaveForAccount={onSaveForAccount}
          saveError={null}
          selectedOwner={selectedOwner}
          savingAccountType={savingAccountType}
        />
      ) : null}

      {!isLoadingSnapshot && !snapshotErrorMessage && !tickerTargetsErrorMessage ? (
        <TickerTargetsEditor
          accountSections={tickerTargetSections}
          batchSaveError={tickerTargetsSaveErrorMessage}
          onSaveGroup={onSaveGroup}
          onSaveRow={onSaveRow}
          saveError={tickerTargetsSaveErrorMessage}
          selectedOwner={selectedOwner}
        />
      ) : null}

      {isLoadingSnapshot ? <TargetsEditorSkeleton /> : null}
    </>
  )
}

function TargetsEditorSkeleton() {
  return (
    <section className="border-border space-y-2 rounded-md border p-3">
      <div className="bg-muted h-5 w-24 animate-pulse rounded" />
      <div className="grid gap-2 md:grid-cols-2">
        <div className="bg-muted/70 h-9 w-full animate-pulse rounded" />
        <div className="bg-muted/70 h-9 w-full animate-pulse rounded" />
      </div>
      <div className="bg-muted/70 h-20 w-full animate-pulse rounded" />
      <div className="bg-muted/70 h-9 w-full animate-pulse rounded" />
    </section>
  )
}
