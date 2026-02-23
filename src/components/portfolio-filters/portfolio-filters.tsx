import { useCallback } from 'react'

import { type AccountType, OWNERS, type OwnerId } from '@/lib/model'

import {
  MultiSelectDropdown,
  type MultiSelectOption,
} from '@/components/multi-select-dropdown/multi-select-dropdown'

interface PortfolioFiltersProps {
  selectedOwners: OwnerId[]
  selectedAccounts: AccountType[]
  onOwnersChange: (owners: OwnerId[]) => void
  onAccountsChange: (accounts: AccountType[]) => void
}

const OWNER_OPTIONS: MultiSelectOption[] = OWNERS.map((owner) => ({
  id: owner,
  label: owner === 'me' ? 'Me' : 'Wife',
}))

const ACCOUNT_OPTIONS: MultiSelectOption[] = [
  { id: 'tax', label: 'Tax' },
  { id: 'trad', label: 'Trad' },
  { id: 'roth', label: 'Roth' },
]

export function PortfolioFilters({
  selectedOwners,
  selectedAccounts,
  onOwnersChange,
  onAccountsChange,
}: PortfolioFiltersProps) {
  const handleOwnersChange = useCallback(
    (nextOwners: string[]) => {
      onOwnersChange(nextOwners.filter(isOwnerId))
    },
    [onOwnersChange],
  )

  const handleAccountsChange = useCallback(
    (nextAccounts: string[]) => {
      onAccountsChange(nextAccounts.filter(isAccountType))
    },
    [onAccountsChange],
  )

  return (
    <section className='grid gap-3 rounded-md border border-border p-3 md:grid-cols-2'>
      <MultiSelectDropdown
        label='Owners'
        onChange={handleOwnersChange}
        options={OWNER_OPTIONS}
        selectedIds={selectedOwners}
      />
      <MultiSelectDropdown
        label='Account Types'
        onChange={handleAccountsChange}
        options={ACCOUNT_OPTIONS}
        selectedIds={selectedAccounts}
      />
    </section>
  )
}

function isOwnerId(value: string): value is OwnerId {
  return value === 'me' || value === 'wife'
}

function isAccountType(value: string): value is AccountType {
  return value === 'tax' || value === 'trad' || value === 'roth'
}
