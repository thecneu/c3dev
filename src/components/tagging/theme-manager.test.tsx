import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { type ThemeGroupOption, type ThemeOption } from '@/lib/taxonomy'

import { ThemeManager } from './theme-manager'

const THEMES: ThemeOption[] = [
  { id: 1, name: 'broad', isSystem: true },
  { id: 2, name: 'robotics', isSystem: false },
]

const GROUPS: ThemeGroupOption[] = [
  { id: 10, themeId: 2, name: 'networking' },
]

describe('ThemeManager', () => {
  it('renders growth themes table without a Type column', () => {
    render(
      <ThemeManager
        groups={GROUPS}
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onCreateGroup={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onRename={vi.fn().mockResolvedValue(undefined)}
        pendingAction={null}
        pendingGroupThemeId={null}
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
        groups={GROUPS}
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onCreateGroup={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onRename={vi.fn().mockResolvedValue(undefined)}
        pendingAction={null}
        pendingGroupThemeId={null}
        pendingThemeId={null}
        themes={THEMES}
      />,
    )

    const themeHeader = screen.getByRole('columnheader', { name: 'Theme' })
    expect(themeHeader).toHaveClass('w-full')
  })

  it('creates a group inline under a theme and renders saved groups indented', async () => {
    const user = userEvent.setup()
    const onCreateGroup = vi.fn().mockResolvedValue(undefined)

    render(
      <ThemeManager
        groups={GROUPS}
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onCreateGroup={onCreateGroup}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onRename={vi.fn().mockResolvedValue(undefined)}
        pendingAction={null}
        pendingGroupThemeId={null}
        pendingThemeId={null}
        themes={THEMES}
      />,
    )

    const roboticsRow = screen.getByDisplayValue('robotics').closest('tr')
    expect(roboticsRow).not.toBeNull()
    expect(within(roboticsRow as HTMLElement).getByText('Networking')).toBeInTheDocument()

    await user.click(within(roboticsRow as HTMLElement).getByRole('button', { name: '+' }))
    await user.type(screen.getByLabelText('New group for robotics'), 'Cooling')
    await user.click(screen.getByRole('button', { name: 'Add Group' }))

    await waitFor(() => {
      expect(onCreateGroup).toHaveBeenCalledWith(2, 'cooling')
    })
  })

  it('keeps the add-group button enabled for system themes while rename stays disabled', () => {
    render(
      <ThemeManager
        groups={GROUPS}
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onCreateGroup={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onRename={vi.fn().mockResolvedValue(undefined)}
        pendingAction={null}
        pendingGroupThemeId={null}
        pendingThemeId={null}
        themes={THEMES}
      />,
    )

    const broadRow = screen.getByDisplayValue('broad').closest('tr')
    expect(broadRow).not.toBeNull()

    const buttons = within(broadRow as HTMLElement).getAllByRole('button')
    expect(buttons[0]).toHaveAccessibleName('+')
    expect(buttons[0]).toBeEnabled()
    expect(buttons[1]).toBeDisabled()
    expect(buttons[2]).toBeDisabled()
  })
})
