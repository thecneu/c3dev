import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { vi } from 'vitest'

import { type TaxonomyBreakdown } from '@/lib/taxonomy'

import { TaxonomySummary } from './taxonomy-summary'

const BREAKDOWN: TaxonomyBreakdown = {
  typeTotals: {
    cash: 100,
    etf: 200,
    stock: 200,
    unclassified: 0,
  },
  strategyTotals: {
    core: 300,
    growth: 200,
    unclassified: 0,
  },
  coreBreakdown: {
    coreEtfBroad: 120,
    coreEtfTech: 80,
    coreEtfUnclassified: 0,
    coreStock: 100,
  },
  growthBreakdown: {
    growthEtf: 0,
    growthStock: 200,
  },
  growthThemes: [
    { name: 'space', totalDollar: 120 },
    { name: 'ai', totalDollar: 80 },
  ],
}

const TARGET_BREAKDOWN: TaxonomyBreakdown = {
  typeTotals: {
    cash: 50,
    etf: 160,
    stock: 190,
    unclassified: 0,
  },
  strategyTotals: {
    core: 260,
    growth: 140,
    unclassified: 0,
  },
  coreBreakdown: {
    coreEtfBroad: 100,
    coreEtfTech: 60,
    coreEtfUnclassified: 0,
    coreStock: 100,
  },
  growthBreakdown: {
    growthEtf: 0,
    growthStock: 140,
  },
  growthThemes: [{ name: 'space', totalDollar: 140 }],
}

const NON_NEGATIVE_GROWTH_TARGET: TaxonomyBreakdown = {
  ...TARGET_BREAKDOWN,
  strategyTotals: {
    ...TARGET_BREAKDOWN.strategyTotals,
    growth: 240,
  },
}

describe('TaxonomySummary', () => {
  it('shows current and target percentages in row labels with delta lines', () => {
    render(
      <TaxonomySummary
        activeSidebarFilter={null}
        breakdown={BREAKDOWN}
        onSidebarFilterChange={vi.fn()}
        targetBreakdown={TARGET_BREAKDOWN}
      />,
    )

    expect(screen.getAllByText('$100.00 (20.0% / 10.0%)')).toHaveLength(2)
    expect(screen.getByText('$80.00 (16.0% / 0.0%)')).toBeInTheDocument()
    const negativeDelta = screen.getByText('-$80.00')
    expect(negativeDelta).toHaveClass('text-red-600')
    expect(negativeDelta).toHaveClass('font-semibold')
    const positiveDelta = screen.getByText('+$20.00')
    expect(positiveDelta).toHaveClass('text-muted-foreground')
  })

  it('shows current/target labels and delta lines in card headers', () => {
    render(
      <TaxonomySummary
        activeSidebarFilter={null}
        breakdown={BREAKDOWN}
        onSidebarFilterChange={vi.fn()}
        targetBreakdown={TARGET_BREAKDOWN}
      />,
    )

    const coreHeader = screen.getByRole('heading', { name: 'Core' }).closest('div')
    const growthHeader = screen.getByRole('heading', { name: 'Growth' }).closest('div')

    expect(coreHeader).not.toBeNull()
    expect(growthHeader).not.toBeNull()
    expect(within(coreHeader as HTMLElement).getByText('$300.00 (60.0% / 52.0%)')).toBeInTheDocument()
    expect(within(growthHeader as HTMLElement).getByText('$200.00 (40.0% / 28.0%)')).toBeInTheDocument()
    const coreHeaderDelta = within(coreHeader as HTMLElement).getByText('-$40.00')
    expect(coreHeaderDelta).toHaveClass('text-red-600')
    expect(coreHeaderDelta).toHaveClass('font-semibold')
    expect(within(growthHeader as HTMLElement).getByText('-$60.00')).toBeInTheDocument()
  })

  it('uses muted styling for non-negative header deltas', () => {
    render(
      <TaxonomySummary
        activeSidebarFilter={null}
        breakdown={BREAKDOWN}
        onSidebarFilterChange={vi.fn()}
        targetBreakdown={NON_NEGATIVE_GROWTH_TARGET}
      />,
    )

    const growthHeader = screen.getByRole('heading', { name: 'Growth' }).closest('div')
    expect(growthHeader).not.toBeNull()
    const growthDelta = within(growthHeader as HTMLElement).getByText('+$40.00')
    expect(growthDelta).toHaveClass('text-muted-foreground')
    expect(growthDelta).not.toHaveClass('text-red-600')
  })

  it('clicks clickable rows and toggles the active row off', async () => {
    const user = userEvent.setup()
    const onSidebarFilterChange = vi.fn()

    const { rerender } = render(
      <TaxonomySummary
        activeSidebarFilter={null}
        breakdown={BREAKDOWN}
        onSidebarFilterChange={onSidebarFilterChange}
        targetBreakdown={TARGET_BREAKDOWN}
      />,
    )

    const coreButton = screen.getByRole('button', { name: 'Core' })
    expect(coreButton).toHaveClass('cursor-pointer')
    await user.click(coreButton)
    expect(onSidebarFilterChange).toHaveBeenCalledWith('strategy:core')

    rerender(
      <TaxonomySummary
        activeSidebarFilter='strategy:core'
        breakdown={BREAKDOWN}
        onSidebarFilterChange={onSidebarFilterChange}
        targetBreakdown={TARGET_BREAKDOWN}
      />,
    )

    const activeCoreButton = screen.getByRole('button', { name: 'Core' })
    expect(activeCoreButton).toHaveAttribute('aria-pressed', 'true')
    await user.click(activeCoreButton)
    expect(onSidebarFilterChange).toHaveBeenLastCalledWith(null)
  })

  it('keeps Cash and Total non-clickable and supports clear button when active', async () => {
    const user = userEvent.setup()
    const onSidebarFilterChange = vi.fn()

    render(
      <TaxonomySummary
        activeSidebarFilter='strategy:growth'
        breakdown={BREAKDOWN}
        onSidebarFilterChange={onSidebarFilterChange}
        targetBreakdown={TARGET_BREAKDOWN}
      />,
    )

    expect(screen.queryByRole('button', { name: 'Cash' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Total' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onSidebarFilterChange).toHaveBeenCalledWith(null)
  })
})
