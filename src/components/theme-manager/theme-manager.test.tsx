import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { type ThemeOption } from '@/lib/taxonomy'

import { ThemeManager } from './theme-manager'

const THEMES: ThemeOption[] = [
  { id: 1, name: 'broad', isSystem: true },
  { id: 2, name: 'robotics', isSystem: false },
]

describe('ThemeManager', () => {
  it('renders growth themes table without a Type column', () => {
    render(
      <ThemeManager
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onRename={vi.fn().mockResolvedValue(undefined)}
        pendingAction={null}
        pendingThemeId={null}
        themes={THEMES}
      />,
    )

    expect(screen.getByRole('columnheader', { name: 'Theme' })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Type' })).not.toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument()
  })

  it('uses a full-width Theme column so the input fills available space', () => {
    render(
      <ThemeManager
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onRename={vi.fn().mockResolvedValue(undefined)}
        pendingAction={null}
        pendingThemeId={null}
        themes={THEMES}
      />,
    )

    const themeHeader = screen.getByRole('columnheader', { name: 'Theme' })
    expect(themeHeader).toHaveClass('w-full')
  })
})
