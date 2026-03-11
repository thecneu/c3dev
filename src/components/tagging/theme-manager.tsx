import { useCallback, useState } from 'react'
import { type ChangeEvent } from 'react'

import { formatThemeDisplayName } from '@/lib/theme-label'
import { type ThemeGroupOption, type ThemeOption } from '@/lib/taxonomy'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const EMPTY_GROUPS: ThemeGroupOption[] = []

type ThemeManagerProps = {
  groups: ThemeGroupOption[]
  themes: ThemeOption[]
  pendingGroupThemeId: number | null
  pendingAction: 'create' | 'rename' | 'delete' | null
  pendingThemeId: number | null
  onCreateGroup: (themeId: number, name: string) => Promise<void>
  onCreate: (name: string) => Promise<void>
  onRename: (themeId: number, name: string) => Promise<void>
  onDelete: (themeId: number) => Promise<void>
}

export function ThemeManager({
  groups,
  themes,
  pendingGroupThemeId,
  pendingAction,
  pendingThemeId,
  onCreateGroup,
  onCreate,
  onRename,
  onDelete,
}: ThemeManagerProps) {
  const [newThemeName, setNewThemeName] = useState('')
  const [newGroupByThemeId, setNewGroupByThemeId] = useState<Record<number, string>>({})
  const [expandedGroupThemeId, setExpandedGroupThemeId] = useState<number | null>(null)
  const [renameById, setRenameById] = useState<Record<number, string>>({})
  const [errorText, setErrorText] = useState<string | null>(null)
  const sortedThemes = [...themes].sort((left, right) => left.name.localeCompare(right.name))
  const groupsByThemeId = groups.reduce<Record<number, ThemeGroupOption[]>>((accumulator, group) => {
    if (!accumulator[group.themeId]) {
      accumulator[group.themeId] = []
    }
    accumulator[group.themeId]?.push(group)
    return accumulator
  }, {})

  for (const themeId of Object.keys(groupsByThemeId)) {
    groupsByThemeId[Number(themeId)]?.sort((left, right) => left.name.localeCompare(right.name))
  }

  const handleCreate = useCallback(async () => {
    const normalized = normalizeThemeName(newThemeName)
    if (!normalized) {
      setErrorText('Theme name is required.')
      return
    }
    await onCreate(normalized)
    setNewThemeName('')
    setErrorText(null)
  }, [newThemeName, onCreate])

  const handleRename = useCallback(async (theme: ThemeOption) => {
    const nextName = normalizeThemeName(renameById[theme.id] ?? theme.name)
    if (!nextName) {
      setErrorText('Theme name is required.')
      return
    }
    await onRename(theme.id, nextName)
    setErrorText(null)
  }, [onRename, renameById])

  const handleDelete = useCallback(async (theme: ThemeOption) => {
    await onDelete(theme.id)
    setErrorText(null)
  }, [onDelete])

  const handleNewThemeNameChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target
    setNewThemeName(value)
  }, [])

  const handleRenameValueChange = useCallback((themeId: number, value: string) => {
    setRenameById((current) => ({
      ...current,
      [themeId]: value,
    }))
  }, [])

  const handleCreateClick = useCallback(() => {
    void handleCreate()
  }, [handleCreate])

  const handleNewGroupValueChange = useCallback((themeId: number, value: string) => {
    setNewGroupByThemeId((current) => ({
      ...current,
      [themeId]: value,
    }))
  }, [])

  const handleToggleGroupEditor = useCallback((themeId: number) => {
    setExpandedGroupThemeId((current) => (current === themeId ? null : themeId))
  }, [])

  const handleCreateGroup = useCallback(async (themeId: number) => {
    const normalized = normalizeThemeName(newGroupByThemeId[themeId] ?? '')
    if (!normalized) {
      setErrorText('Group name is required.')
      return
    }

    await onCreateGroup(themeId, normalized)
    setNewGroupByThemeId((current) => ({
      ...current,
      [themeId]: '',
    }))
    setExpandedGroupThemeId(themeId)
    setErrorText(null)
  }, [newGroupByThemeId, onCreateGroup])

  return (
    <section className='space-y-2 rounded-md border border-border p-3'>
      <h2 className='text-sm font-semibold'>Growth Themes</h2>
      <p className='text-sm text-muted-foreground'>
        Add, rename, or delete non-system themes. Deleting reassigns linked tickers to Unclassified.
      </p>

      <div className='flex flex-wrap items-center gap-2'>
        <Input
          className='max-w-xs'
          onChange={handleNewThemeNameChange}
          placeholder='Add theme (e.g., robotics)'
          value={newThemeName}
        />
        <Button
          disabled={pendingAction === 'create'}
          onClick={handleCreateClick}
          size='sm'
          type='button'
          variant='outline'
        >
          {pendingAction === 'create' ? 'Adding...' : 'Add Theme'}
        </Button>
      </div>

      {errorText ? <p className='text-xs text-destructive'>{errorText}</p> : null}

      <div className='overflow-x-auto'>
        <table className='w-full border-collapse text-sm'>
          <thead>
            <tr className='bg-muted/40'>
              <th className='w-full px-2 py-1.5 text-left'>Theme</th>
              <th className='w-0 px-2 py-1.5 text-right whitespace-nowrap'>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedThemes.map((theme) => {
              const renameValue = renameById[theme.id] ?? theme.name
              const isRenaming = pendingAction === 'rename' && pendingThemeId === theme.id
              const isDeleting = pendingAction === 'delete' && pendingThemeId === theme.id

              return (
                <ThemeRow
                  key={theme.id}
                  isDeleting={isDeleting}
                  isRenaming={isRenaming}
                  groups={groupsByThemeId[theme.id] ?? EMPTY_GROUPS}
                  isAddingGroup={pendingGroupThemeId === theme.id}
                  isGroupEditorOpen={expandedGroupThemeId === theme.id}
                  newGroupValue={newGroupByThemeId[theme.id] ?? ''}
                  onCreateGroup={handleCreateGroup}
                  onDelete={handleDelete}
                  onRename={handleRename}
                  onToggleGroupEditor={handleToggleGroupEditor}
                  onNewGroupValueChange={handleNewGroupValueChange}
                  onRenameValueChange={handleRenameValueChange}
                  renameValue={renameValue}
                  theme={theme}
                />
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function normalizeThemeName(raw: string): string {
  return raw.trim().toLowerCase()
}

type ThemeRowProps = {
  groups: ThemeGroupOption[]
  isAddingGroup: boolean
  theme: ThemeOption
  isGroupEditorOpen: boolean
  newGroupValue: string
  renameValue: string
  isRenaming: boolean
  isDeleting: boolean
  onCreateGroup: (themeId: number) => Promise<void>
  onRenameValueChange: (themeId: number, value: string) => void
  onNewGroupValueChange: (themeId: number, value: string) => void
  onToggleGroupEditor: (themeId: number) => void
  onRename: (theme: ThemeOption) => Promise<void>
  onDelete: (theme: ThemeOption) => Promise<void>
}

function ThemeRow({
  groups,
  isAddingGroup,
  theme,
  isGroupEditorOpen,
  newGroupValue,
  renameValue,
  isRenaming,
  isDeleting,
  onCreateGroup,
  onRenameValueChange,
  onNewGroupValueChange,
  onToggleGroupEditor,
  onRename,
  onDelete,
}: ThemeRowProps) {
  const isSystemTheme = theme.isSystem
  const handleRenameInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      onRenameValueChange(theme.id, event.target.value)
    },
    [onRenameValueChange, theme.id],
  )
  const handleRenameClick = useCallback(() => {
    void onRename(theme)
  }, [onRename, theme])
  const handleDeleteClick = useCallback(() => {
    void onDelete(theme)
  }, [onDelete, theme])
  const handleToggleGroupClick = useCallback(() => {
    onToggleGroupEditor(theme.id)
  }, [onToggleGroupEditor, theme.id])
  const handleGroupInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      onNewGroupValueChange(theme.id, event.target.value)
    },
    [onNewGroupValueChange, theme.id],
  )
  const handleAddGroupClick = useCallback(() => {
    void onCreateGroup(theme.id)
  }, [onCreateGroup, theme.id])

  return (
    <tr className='border-t border-border'>
      <td className='w-full px-2 py-1.5'>
        <Input
          disabled={isSystemTheme || isRenaming || isDeleting}
          onChange={handleRenameInputChange}
          value={renameValue}
        />
        {groups.length > 0 ? (
          <div className='mt-2 space-y-1'>
            {groups.map((group) => (
              <p className='pl-4 text-xs text-muted-foreground' key={group.id}>
                {formatThemeDisplayName(group.name)}
              </p>
            ))}
          </div>
        ) : null}
        {isGroupEditorOpen ? (
          <div className='mt-2 flex max-w-sm items-center gap-2 pl-4'>
            <Input
              aria-label={`New group for ${theme.name}`}
              disabled={isSystemTheme || isRenaming || isDeleting || isAddingGroup}
              onChange={handleGroupInputChange}
              value={newGroupValue}
            />
            <Button
              disabled={isSystemTheme || isRenaming || isDeleting || isAddingGroup}
              onClick={handleAddGroupClick}
              size='sm'
              type='button'
              variant='outline'
            >
              {isAddingGroup ? 'Adding...' : 'Add Group'}
            </Button>
          </div>
        ) : null}
      </td>
      <td className='w-0 px-2 py-1.5 text-right whitespace-nowrap'>
        <div className='flex justify-end gap-2'>
          <Button
            aria-label='+'
            disabled={isRenaming || isDeleting}
            onClick={handleToggleGroupClick}
            size='sm'
            type='button'
            variant='outline'
          >
            +
          </Button>
          <Button
            disabled={isSystemTheme || isRenaming || isDeleting || renameValue.trim() === theme.name}
            onClick={handleRenameClick}
            size='sm'
            type='button'
            variant='outline'
          >
            {isRenaming ? 'Saving...' : 'Rename'}
          </Button>
          <Button
            disabled={isSystemTheme || isRenaming || isDeleting}
            onClick={handleDeleteClick}
            size='sm'
            type='button'
            variant='outline'
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </Button>
        </div>
      </td>
    </tr>
  )
}
