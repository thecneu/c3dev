import { type ChangeEvent, useCallback, useState } from 'react'

import { type ThemeGroupOption, type ThemeOption } from '@/lib/taxonomy'

import { ThemeManagerRow } from '@/components/tagging/theme-manager-row'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const EMPTY_GROUPS: ThemeGroupOption[] = []

type ThemeManagerProps = {
  groups: ThemeGroupOption[]
  themes: ThemeOption[]
  pendingGroupThemeId: number | null
  pendingGroupAction: 'rename' | 'delete' | null
  pendingGroupId: number | null
  pendingAction: 'create' | 'rename' | 'delete' | null
  pendingThemeId: number | null
  onCreateGroup: (themeId: number, name: string) => Promise<void>
  onCreate: (name: string) => Promise<void>
  onRenameGroup: (groupId: number, name: string) => Promise<void>
  onRename: (themeId: number, name: string) => Promise<void>
  onDeleteGroup: (groupId: number) => Promise<void>
  onDelete: (themeId: number) => Promise<void>
}

export function ThemeManager({
  groups,
  themes,
  pendingGroupThemeId,
  pendingGroupAction,
  pendingGroupId,
  pendingAction,
  pendingThemeId,
  onCreateGroup,
  onCreate,
  onRenameGroup,
  onRename,
  onDeleteGroup,
  onDelete,
}: ThemeManagerProps) {
  const [newThemeName, setNewThemeName] = useState('')
  const [newGroupByThemeId, setNewGroupByThemeId] = useState<Record<number, string>>({})
  const [expandedGroupThemeId, setExpandedGroupThemeId] = useState<number | null>(null)
  const [renameById, setRenameById] = useState<Record<number, string>>({})
  const [editingGroupId, setEditingGroupId] = useState<number | null>(null)
  const [editingGroupValue, setEditingGroupValue] = useState('')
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

  const closeGroupEdit = useCallback(() => {
    setEditingGroupId(null)
    setEditingGroupValue('')
  }, [])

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
    setExpandedGroupThemeId(null)
    setErrorText(null)
  }, [newGroupByThemeId, onCreateGroup])

  const handleRenameGroup = useCallback(async (group: ThemeGroupOption) => {
    const normalized = normalizeThemeName(editingGroupValue)
    if (!normalized) {
      setErrorText('Group name is required.')
      return
    }

    if (normalized === group.name) {
      closeGroupEdit()
      setErrorText(null)
      return
    }

    await onRenameGroup(group.id, normalized)
    closeGroupEdit()
    setErrorText(null)
  }, [closeGroupEdit, editingGroupValue, onRenameGroup])

  const handleDeleteGroup = useCallback(async (groupId: number) => {
    await onDeleteGroup(groupId)
    closeGroupEdit()
    setErrorText(null)
  }, [closeGroupEdit, onDeleteGroup])

  const handleNewThemeNameChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setNewThemeName(event.target.value)
  }, [])

  const handleRenameValueChange = useCallback((themeId: number, value: string) => {
    setRenameById((current) => ({
      ...current,
      [themeId]: value,
    }))
  }, [])

  const handleNewGroupValueChange = useCallback((themeId: number, value: string) => {
    setNewGroupByThemeId((current) => ({
      ...current,
      [themeId]: value,
    }))
  }, [])

  const handleToggleGroupEditor = useCallback((themeId: number) => {
    closeGroupEdit()
    setExpandedGroupThemeId((current) => (current === themeId ? null : themeId))
  }, [closeGroupEdit])

  const handleStartGroupEdit = useCallback((group: ThemeGroupOption) => {
    setExpandedGroupThemeId(null)
    setEditingGroupId(group.id)
    setEditingGroupValue(group.name)
    setErrorText(null)
  }, [])

  const handleCancelGroupEdit = useCallback(() => {
    closeGroupEdit()
    setErrorText(null)
  }, [closeGroupEdit])

  const handleEditingGroupValueChange = useCallback((value: string) => {
    setEditingGroupValue(value)
  }, [])

  const handleCreateClick = useCallback(() => {
    void handleCreate()
  }, [handleCreate])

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
            {sortedThemes.map((theme) => (
              <ThemeManagerRow
                editingGroupId={editingGroupId}
                editingGroupValue={editingGroupValue}
                groups={groupsByThemeId[theme.id] ?? EMPTY_GROUPS}
                isAddingGroup={pendingGroupThemeId === theme.id}
                isDeleting={pendingAction === 'delete' && pendingThemeId === theme.id}
                isGroupEditorOpen={expandedGroupThemeId === theme.id}
                isRenaming={pendingAction === 'rename' && pendingThemeId === theme.id}
                key={theme.id}
                newGroupValue={newGroupByThemeId[theme.id] ?? ''}
                onCancelGroupEdit={handleCancelGroupEdit}
                onCreateGroup={handleCreateGroup}
                onDelete={handleDelete}
                onDeleteGroup={handleDeleteGroup}
                onEditingGroupValueChange={handleEditingGroupValueChange}
                onNewGroupValueChange={handleNewGroupValueChange}
                onRename={handleRename}
                onRenameGroup={handleRenameGroup}
                onRenameValueChange={handleRenameValueChange}
                onStartGroupEdit={handleStartGroupEdit}
                onToggleGroupEditor={handleToggleGroupEditor}
                pendingGroupAction={pendingGroupAction}
                pendingGroupId={pendingGroupId}
                renameValue={renameById[theme.id] ?? theme.name}
                theme={theme}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function normalizeThemeName(raw: string): string {
  return raw.trim().toLowerCase()
}
