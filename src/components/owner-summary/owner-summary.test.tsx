import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { type OwnerSummaryResult } from '@/lib/portfolio-view'

import { OwnerSummary } from './owner-summary'

const SUMMARY: OwnerSummaryResult = {
  owners: [
    {
      owner: 'me',
      totalDollar: 800,
      cashTotalDollar: 300,
      accounts: [
        { accountType: 'tax', totalDollar: 500, percentOfOwner: 0.625, cashTotalDollar: 26 },
        { accountType: 'trad', totalDollar: 100, percentOfOwner: 0.125, cashTotalDollar: 14 },
        { accountType: 'roth', totalDollar: 200, percentOfOwner: 0.25, cashTotalDollar: 260 },
      ],
    },
    {
      owner: 'wife',
      totalDollar: 50,
      cashTotalDollar: 10,
      accounts: [
        { accountType: 'tax', totalDollar: 0, percentOfOwner: 0, cashTotalDollar: 0 },
        { accountType: 'trad', totalDollar: 50, percentOfOwner: 1, cashTotalDollar: 10 },
        { accountType: 'roth', totalDollar: 0, percentOfOwner: 0, cashTotalDollar: 0 },
      ],
    },
  ],
  grandTotalDollar: 850,
  grandCashTotalDollar: 310,
}

describe('OwnerSummary', () => {
  it('shows overall total with total cash in parentheses', () => {
    render(<OwnerSummary summary={SUMMARY} />)

    expect(screen.getByText('All Owners Total: $850.00 ($310.00 cash)')).toBeInTheDocument()
  })

  it('renders an extra cash row under each owner with per-account cash values', () => {
    render(<OwnerSummary summary={SUMMARY} />)

    expect(screen.getByText('Me')).toBeInTheDocument()
    expect(screen.getByText('Wife')).toBeInTheDocument()
    expect(screen.getAllByText('Cash')).toHaveLength(2)
    expect(screen.getByText('$26.00')).toBeInTheDocument()
    expect(screen.getByText('$14.00')).toBeInTheDocument()
    expect(screen.getByText('$260.00')).toBeInTheDocument()
    expect(screen.getAllByText('$10.00')).toHaveLength(2)
  })
})
