import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { type ImportPreviewResponse } from '@/api/types'

import { ImportPreview } from './import-preview'

const WARNINGS: string[] = []

describe('ImportPreview', () => {
  it('renders stale ticker targets that will be preserved after import', () => {
    render(
      <ImportPreview
        preview={buildPreview()}
        warnings={WARNINGS}
      />,
    )

    expect(screen.getByText('Stale targets after import')).toBeInTheDocument()
    expect(
      screen.getByText('Targets are preserved. Importing will not delete them automatically.'),
    ).toBeInTheDocument()
    expect(screen.getByText('RKLB')).toBeInTheDocument()
    expect(screen.getByText('15.00%')).toBeInTheDocument()
  })
})

function buildPreview(): ImportPreviewResponse {
  return {
    summary: {
      owner: 'me',
      parsedRowCount: 2,
      uniqueTickerCount: 2,
      currentDbRowsToReplace: 3,
      currentDbRowsByAccount: {
        tax: 1,
        trad: 1,
        roth: 1,
      },
      accountBreakdown: [
        {
          accountType: 'tax',
          rowCount: 1,
          totalReportedValue: 1000,
          cashTotalDollar: 0,
          nonCashTotalDollar: 1000,
        },
      ],
    },
    sampleRows: [
      {
        ticker: 'VOO',
        taxShares: 10,
        tradShares: null,
        rothShares: null,
        taxCash: null,
        tradCash: null,
        rothCash: null,
      },
    ],
    staleTickerTargets: [
      {
        accountType: 'tax',
        ticker: 'RKLB',
        targetPctOfAccount: 0.15,
      },
    ],
  }
}
