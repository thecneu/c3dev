import { type ComponentProps } from 'react'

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

function renderThemeManager(overrides: Partial<ComponentProps<typeof ThemeManager>> = {}) {
  return render(
    <ThemeManager
      groups={GROUPS}
      onCreate={vi.fn().mockResolvedValue(undefined)}
      onCreateGroup={vi.fn().mockResolvedValue(undefined)}
      onDelete={vi.fn().mockResolvedValue(undefined)}
      onDeleteGroup={vi.fn().mockResolvedValue(undefined)}
      onRename={vi.fn().mockResolvedValue(undefined)}
      onRenameGroup={vi.fn().mockResolvedValue(undefined)}
      pendingAction={null}
      pendingGroupAction={null}
      pendingGroupId={null}
      pendingGroupThemeId={null}
      pendingThemeId={null}
      themes={THEMES}
      {...overrides}
    />,
  )
}

describe('ThemeManager', () => {
  it('renders growth themes table without a Type column', () => {
    renderThemeManager()

    expect(screen.getByRole('columnheader', { name: 'Theme' })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Type' })).not.toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument()
  })

  it('uses a full-width Theme column so the input fills available space', () => {
    renderThemeManager()

    const themeHeader = screen.getByRole('columnheader', { name: 'Theme' })
    expect(themeHeader).toHaveClass('w-full')
  })

  it('creates a group inline under a theme and renders saved groups indented', async () => {
    const user = userEvent.setup()
    const onCreateGroup = vi.fn().mockResolvedValue(undefined)

    renderThemeManager({ onCreateGroup })

    const roboticsRow = screen.getByDisplayValue('robotics').closest('tr')
    expect(roboticsRow).not.toBeNull()
    expect(within(roboticsRow as HTMLElement).getByRole('button', { name: 'networking' })).toBeInTheDocument()

    await user.click(within(roboticsRow as HTMLElement).getByRole('button', { name: '+' }))
    await user.type(screen.getByLabelText('New group for robotics'), 'Cooling')
    await user.click(screen.getByRole('button', { name: 'Add Group' }))

    await waitFor(() => {
      expect(onCreateGroup).toHaveBeenCalledWith(2, 'cooling')
    })

    expect(screen.queryByLabelText('New group for robotics')).not.toBeInTheDocument()
  })

  it('keeps the add-group button enabled for system themes while rename stays disabled', () => {
    renderThemeManager()

    const broadRow = screen.getByDisplayValue('broad').closest('tr')
    expect(broadRow).not.toBeNull()

    const buttons = within(broadRow as HTMLElement).getAllByRole('button')
    expect(buttons[0]).toHaveAccessibleName('+')
    expect(buttons[0]).toBeEnabled()
    expect(buttons[1]).toBeDisabled()
    expect(buttons[2]).toBeDisabled()
  })

  it('enters inline group edit mode from lowercase text and saves on Enter', async () => {
    const user = userEvent.setup()
    const onRenameGroup = vi.fn().mockResolvedValue(undefined)

    renderThemeManager({ onRenameGroup })

    await user.click(screen.getByRole('button', { name: 'networking' }))

    const input = screen.getByLabelText('Edit group networking')
    await user.clear(input)
    await user.type(input, 'Photonics{Enter}')

    await waitFor(() => {
      expect(onRenameGroup).toHaveBeenCalledWith(10, 'photonics')
    })

    expect(screen.queryByLabelText('Edit group networking')).not.toBeInTheDocument()
  })

  it('exits group edit mode on Escape without renaming', async () => {
    const user = userEvent.setup()
    const onRenameGroup = vi.fn().mockResolvedValue(undefined)

    renderThemeManager({ onRenameGroup })

    await user.click(screen.getByRole('button', { name: 'networking' }))
    const input = screen.getByLabelText('Edit group networking')
    await user.type(input, '{Escape}')

    expect(onRenameGroup).not.toHaveBeenCalled()
    expect(screen.queryByLabelText('Edit group networking')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'networking' })).toBeInTheDocument()
  })

  it('closes group edit mode without renaming when save is clicked with no changes', async () => {
    const user = userEvent.setup()
    const onRenameGroup = vi.fn().mockResolvedValue(undefined)

    renderThemeManager({ onRenameGroup })

    await user.click(screen.getByRole('button', { name: 'networking' }))
    await user.click(screen.getByRole('button', { name: 'Save group' }))

    expect(onRenameGroup).not.toHaveBeenCalled()
    expect(screen.queryByLabelText('Edit group networking')).not.toBeInTheDocument()
  })

  it('deletes a group from edit mode only', async () => {
    const user = userEvent.setup()
    const onDeleteGroup = vi.fn().mockResolvedValue(undefined)

    renderThemeManager({ onDeleteGroup })

    expect(screen.queryByRole('button', { name: 'Delete group' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'networking' }))
    await user.click(screen.getByRole('button', { name: 'Delete group' }))

    await waitFor(() => {
      expect(onDeleteGroup).toHaveBeenCalledWith(10)
    })
  })

  it('renders icon-only save and delete buttons in subgroup edit mode', async () => {
    const user = userEvent.setup()

    renderThemeManager()

    await user.click(screen.getByRole('button', { name: 'networking' }))

    const saveButton = screen.getByRole('button', { name: 'Save group' })
    const deleteButton = screen.getByRole('button', { name: 'Delete group' })

    expect(saveButton.querySelector('svg')).not.toBeNull()
    expect(deleteButton.querySelector('svg')).not.toBeNull()
  })

  it('renders the subgroup text button with a pointer cursor', () => {
    renderThemeManager()

    expect(screen.getByRole('button', { name: 'networking' })).toHaveClass('cursor-pointer')
  })
})
