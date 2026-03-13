import { type ChangeEvent, type KeyboardEvent, useCallback } from 'react'

import { type ThemeGroupOption } from '@/lib/taxonomy'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type ThemeManagerGroupListItemProps = {
  group: ThemeGroupOption
  editingGroupId: number | null
  editingGroupValue: string
  hasGroupMutation: boolean
  pendingGroupAction: 'rename' | 'delete' | null
  pendingGroupId: number | null
  onCancelGroupEdit: () => void
  onDeleteGroup: (groupId: number) => Promise<void>
  onEditingGroupValueChange: (value: string) => void
  onRenameGroup: (group: ThemeGroupOption) => Promise<void>
  onStartGroupEdit: (group: ThemeGroupOption) => void
}

export function ThemeManagerGroupListItem({
  group,
  editingGroupId,
  editingGroupValue,
  hasGroupMutation,
  pendingGroupAction,
  pendingGroupId,
  onCancelGroupEdit,
  onDeleteGroup,
  onEditingGroupValueChange,
  onRenameGroup,
  onStartGroupEdit,
}: ThemeManagerGroupListItemProps) {
  const isEditingGroup = editingGroupId === group.id
  const isSavingGroup = pendingGroupAction === 'rename' && pendingGroupId === group.id
  const isDeletingGroup = pendingGroupAction === 'delete' && pendingGroupId === group.id

  const handleEditChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>): void => {
      onEditingGroupValueChange(event.target.value)
    },
    [onEditingGroupValueChange],
  )

  const handleEditKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancelGroupEdit()
        return
      }

      if (event.key === 'Enter') {
        event.preventDefault()
        void onRenameGroup(group)
      }
    },
    [group, onCancelGroupEdit, onRenameGroup],
  )

  const handleSaveClick = useCallback(() => {
    void onRenameGroup(group)
  }, [group, onRenameGroup])

  const handleDeleteClick = useCallback(() => {
    void onDeleteGroup(group.id)
  }, [group.id, onDeleteGroup])

  const handleStartEditClick = useCallback(() => {
    onStartGroupEdit(group)
  }, [group, onStartGroupEdit])

  return (
    <div className='pl-4'>
      {isEditingGroup ? (
        <div className='flex max-w-sm items-center gap-2'>
          <Input
            aria-label={`Edit group ${group.name}`}
            disabled={isSavingGroup || isDeletingGroup}
            onChange={handleEditChange}
            onKeyDown={handleEditKeyDown}
            value={editingGroupValue}
          />
          <Button
            aria-label='Save group'
            disabled={isSavingGroup || isDeletingGroup}
            onClick={handleSaveClick}
            size='sm'
            type='button'
            variant='outline'
          >
            <DiskIcon />
          </Button>
          <Button
            aria-label='Delete group'
            disabled={isSavingGroup || isDeletingGroup}
            onClick={handleDeleteClick}
            size='sm'
            type='button'
            variant='outline'
          >
            <TrashIcon />
          </Button>
        </div>
      ) : (
        <button
          className='cursor-pointer text-xs text-muted-foreground'
          disabled={hasGroupMutation}
          onClick={handleStartEditClick}
          type='button'
        >
          {formatManagerGroupName(group.name)}
        </button>
      )}
    </div>
  )
}

function formatManagerGroupName(name: string): string {
  return name.trim().toLowerCase()
}

function DiskIcon() {
  return (
    <svg
      aria-hidden='true'
      className='size-3.5'
      fill='none'
      viewBox='0 0 24 24'
      xmlns='http://www.w3.org/2000/svg'
    >
      <path
        d='M5 4H16.586L19 6.414V20H5V4Z'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
      <path
        d='M8 4V9H15V4'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
      <path
        d='M8 20V14H16V20'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg
      aria-hidden='true'
      className='size-3.5'
      fill='none'
      viewBox='0 0 24 24'
      xmlns='http://www.w3.org/2000/svg'
    >
      <path
        d='M4 7H20'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
      <path
        d='M9 4H15'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
      <path
        d='M6 7L7 20H17L18 7'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
      <path
        d='M10 11V16'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
      <path
        d='M14 11V16'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
    </svg>
  )
}
