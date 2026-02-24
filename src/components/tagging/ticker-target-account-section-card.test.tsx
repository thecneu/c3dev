import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { type TickerTargetAccountSection } from '@/helpers/ticker-targets'

import { TickerTargetAccountSectionCard } from './ticker-target-account-section-card'

const ACCOUNT_SECTION: TickerTargetAccountSection = {
  accountType: 'tax',
  accountTotalDollar: 111111.11,
  groups: [
    {
      accountType: 'tax',
      id: 'growth-theme:ai',
      label: 'AI',
      currentTotalDollar: 23529.41,
      rows: [
        {
          accountType: 'tax',
          ticker: 'NVDA',
          groupId: 'growth-theme:ai',
          groupLabel: 'AI',
          currentDollar: 8000,
          currentPctOfAccount: 0.072,
          accountTotalDollar: 111111.11,
          groupTotalDollar: 23529.41,
          existingTargetPctOfAccount: 0.4,
        },
      ],
    },
  ],
}

const ETF_ACCOUNT_SECTION: TickerTargetAccountSection = {
  accountType: 'tax',
  accountTotalDollar: 111111.11,
  groups: [
    {
      accountType: 'tax',
      id: 'core-etf-broad',
      label: 'ETF Broad',
      currentTotalDollar: 8000,
      rows: [
        {
          accountType: 'tax',
          ticker: 'VTI',
          groupId: 'core-etf-broad',
          groupLabel: 'ETF Broad',
          currentDollar: 8000,
          currentPctOfAccount: 0.072,
          accountTotalDollar: 111111.11,
          groupTotalDollar: 8000,
          existingTargetPctOfAccount: 0.1,
        },
      ],
    },
    {
      accountType: 'tax',
      id: 'core-etf-tech',
      label: 'ETF Tech',
      currentTotalDollar: 12000,
      rows: [
        {
          accountType: 'tax',
          ticker: 'QQQ',
          groupId: 'core-etf-tech',
          groupLabel: 'ETF Tech',
          currentDollar: 12000,
          currentPctOfAccount: 0.108,
          accountTotalDollar: 111111.11,
          groupTotalDollar: 12000,
          existingTargetPctOfAccount: 0.15,
        },
      ],
    },
  ],
}

const EMPTY_DRAFT_BY_KEY = {}

describe('TickerTargetAccountSectionCard', () => {
  it('shows current value as group % (total %)', () => {
    render(
      <TickerTargetAccountSectionCard
        accountSection={ACCOUNT_SECTION}
        draftByKey={EMPTY_DRAFT_BY_KEY}
        onGroupSaveClick={vi.fn().mockResolvedValue(undefined)}
        onInputChange={vi.fn()}
        onRowSaveClick={vi.fn().mockResolvedValue(undefined)}
        savingGroupKey={null}
        savingRowKey={null}
      />,
    )

    const headers = screen.getAllByRole('columnheader').map((header) => header.textContent?.trim())
    expect(headers).toEqual(['Ticker', 'Current', '% Account', '% Group', '$ Target', 'Action'])
    expect(screen.getByText('$8,000.00')).toBeInTheDocument()
    expect(screen.getByText('34% (7.2%)')).toBeInTheDocument()
    expect(screen.getByText('NVDA')).toBeInTheDocument()
  })

  it('shows ETF Broad and ETF Tech headings with % of ETF before (total %)', () => {
    render(
      <TickerTargetAccountSectionCard
        accountSection={ETF_ACCOUNT_SECTION}
        draftByKey={EMPTY_DRAFT_BY_KEY}
        onGroupSaveClick={vi.fn().mockResolvedValue(undefined)}
        onInputChange={vi.fn()}
        onRowSaveClick={vi.fn().mockResolvedValue(undefined)}
        savingGroupKey={null}
        savingRowKey={null}
      />,
    )

    expect(screen.getByText('Current $8,000.00 40% (7.2%)')).toBeInTheDocument()
    expect(screen.getByText('100% (7.2%)')).toBeInTheDocument()
  })
})
