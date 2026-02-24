import { useCallback, useMemo, useState } from 'react'
import { type ChangeEvent } from 'react'

import { type ThemeOption } from '@/lib/taxonomy'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface ThemeManagerProps {
  themes: ThemeOption[]
  pendingAction: 'create' | 'rename' | 'delete' | null
  pendingThemeId: number | null
  onCreate: (name: string) => Promise<void>
  onRename: (themeId: number, name: string) => Promise<void>
  onDelete: (themeId: number) => Promise<void>
}

export function ThemeManager({
  themes,
  pendingAction,
  pendingThemeId,
  onCreate,
  onRename,
  onDelete,
}: ThemeManagerProps) {
  const [newThemeName, setNewThemeName] = useState('')
  const [renameById, setRenameById] = useState<Record<number, string>>({})
  const [errorText, setErrorText] = useState<string | null>(null)

  const sortedThemes = useMemo(() => [...themes].sort((left, right) => left.name.localeCompare(right.name)), [themes])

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
              <th className='px-2 py-1.5 text-left'>Theme</th>
              <th className='px-2 py-1.5 text-left'>Type</th>
              <th className='px-2 py-1.5 text-right'>Actions</th>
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
                  onDelete={handleDelete}
                  onRename={handleRename}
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

interface ThemeRowProps {
  theme: ThemeOption
  renameValue: string
  isRenaming: boolean
  isDeleting: boolean
  onRenameValueChange: (themeId: number, value: string) => void
  onRename: (theme: ThemeOption) => Promise<void>
  onDelete: (theme: ThemeOption) => Promise<void>
}

function ThemeRow({
  theme,
  renameValue,
  isRenaming,
  isDeleting,
  onRenameValueChange,
  onRename,
  onDelete,
}: ThemeRowProps) {
  const isSystemTheme = theme.isSystem

  const handleRenameInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target
      onRenameValueChange(theme.id, value)
    },
    [onRenameValueChange, theme.id],
  )

  const handleRenameClick = useCallback(() => {
    void onRename(theme)
  }, [onRename, theme])

  const handleDeleteClick = useCallback(() => {
    void onDelete(theme)
  }, [onDelete, theme])

  return (
    <tr className='border-t border-border'>
      <td className='px-2 py-1.5'>
        <Input
          disabled={isSystemTheme || isRenaming || isDeleting}
          onChange={handleRenameInputChange}
          value={renameValue}
        />
      </td>
      <td className='px-2 py-1.5 text-muted-foreground'>{isSystemTheme ? 'system' : 'custom'}</td>
      <td className='px-2 py-1.5 text-right'>
        <div className='flex justify-end gap-2'>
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
