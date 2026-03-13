import { type ChangeEvent, useCallback } from 'react'

import { type ThemeGroupOption, type ThemeOption } from '@/lib/taxonomy'

import { ThemeManagerGroupListItem } from '@/components/tagging/theme-manager-group-list-item'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type ThemeManagerRowProps = {
  groups: ThemeGroupOption[]
  editingGroupId: number | null
  editingGroupValue: string
  isAddingGroup: boolean
  theme: ThemeOption
  isGroupEditorOpen: boolean
  newGroupValue: string
  renameValue: string
  isRenaming: boolean
  isDeleting: boolean
  pendingGroupAction: 'rename' | 'delete' | null
  pendingGroupId: number | null
  onCreateGroup: (themeId: number) => Promise<void>
  onDelete: (theme: ThemeOption) => Promise<void>
  onDeleteGroup: (groupId: number) => Promise<void>
  onEditingGroupValueChange: (value: string) => void
  onNewGroupValueChange: (themeId: number, value: string) => void
  onRename: (theme: ThemeOption) => Promise<void>
  onRenameGroup: (group: ThemeGroupOption) => Promise<void>
  onRenameValueChange: (themeId: number, value: string) => void
  onStartGroupEdit: (group: ThemeGroupOption) => void
  onCancelGroupEdit: () => void
  onToggleGroupEditor: (themeId: number) => void
}

export function ThemeManagerRow({
  groups,
  editingGroupId,
  editingGroupValue,
  isAddingGroup,
  theme,
  isGroupEditorOpen,
  newGroupValue,
  renameValue,
  isRenaming,
  isDeleting,
  pendingGroupAction,
  pendingGroupId,
  onCreateGroup,
  onDelete,
  onDeleteGroup,
  onEditingGroupValueChange,
  onNewGroupValueChange,
  onRename,
  onRenameGroup,
  onRenameValueChange,
  onStartGroupEdit,
  onCancelGroupEdit,
  onToggleGroupEditor,
}: ThemeManagerRowProps) {
  const isSystemTheme = theme.isSystem
  const hasGroupMutation = pendingGroupId !== null && pendingGroupAction !== null

  const handleRenameInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      onRenameValueChange(theme.id, event.target.value)
    },
    [onRenameValueChange, theme.id],
  )

  const handleGroupInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      onNewGroupValueChange(theme.id, event.target.value)
    },
    [onNewGroupValueChange, theme.id],
  )

  const handleAddGroupClick = useCallback(() => {
    void onCreateGroup(theme.id)
  }, [onCreateGroup, theme.id])

  const handleToggleGroupClick = useCallback(() => {
    onToggleGroupEditor(theme.id)
  }, [onToggleGroupEditor, theme.id])

  const handleRenameClick = useCallback(() => {
    void onRename(theme)
  }, [onRename, theme])

  const handleDeleteClick = useCallback(() => {
    void onDelete(theme)
  }, [onDelete, theme])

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
              <ThemeManagerGroupListItem
                editingGroupId={editingGroupId}
                editingGroupValue={editingGroupValue}
                group={group}
                hasGroupMutation={hasGroupMutation}
                key={group.id}
                onCancelGroupEdit={onCancelGroupEdit}
                onDeleteGroup={onDeleteGroup}
                onEditingGroupValueChange={onEditingGroupValueChange}
                onRenameGroup={onRenameGroup}
                onStartGroupEdit={onStartGroupEdit}
                pendingGroupAction={pendingGroupAction}
                pendingGroupId={pendingGroupId}
              />
            ))}
          </div>
        ) : null}
        {isGroupEditorOpen ? (
          <div className='mt-2 flex max-w-sm items-center gap-2 pl-4'>
            <Input
              aria-label={`New group for ${theme.name}`}
              disabled={isRenaming || isDeleting || isAddingGroup || hasGroupMutation}
              onChange={handleGroupInputChange}
              value={newGroupValue}
            />
            <Button
              disabled={isRenaming || isDeleting || isAddingGroup || hasGroupMutation}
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
            disabled={isRenaming || isDeleting || hasGroupMutation}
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
