import { type ChangeEventHandler, type FormEventHandler, useCallback, useState } from 'react'

import { OWNERS, type OwnerId } from '@/lib/model'

type OwnerImportFormProps = {
  hasPreview: boolean
  isConfirming: boolean
  isPreviewing: boolean
  onCancelPreview: () => void
  onConfirmImport: () => Promise<void>
  onPreview: (owner: OwnerId, file: File) => Promise<void>
  previewOwner: OwnerId | null
}

export function OwnerImportForm({
  hasPreview,
  isConfirming,
  isPreviewing,
  onCancelPreview,
  onConfirmImport,
  onPreview,
  previewOwner,
}: OwnerImportFormProps) {
  const [owner, setOwner] = useState<OwnerId>('me')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit: FormEventHandler<HTMLFormElement> = useCallback(
    async (event) => {
      event.preventDefault()
      if (hasPreview) {
        return
      }

      const formData = new FormData(event.currentTarget)
      const fileInput = formData.get('csv_file')

      if (!(fileInput instanceof File) || fileInput.size === 0) {
        setError('Select a CSV file first.')
        return
      }

      setError(null)

      try {
        await onPreview(owner, fileInput)
      } catch (previewError) {
        const message =
          previewError instanceof Error ? previewError.message : 'Preview failed. Try another CSV.'
        setError(message)
      }
    },
    [hasPreview, onPreview, owner],
  )

  const handleOwnerChange: ChangeEventHandler<HTMLSelectElement> = useCallback((event) => {
    setOwner(event.target.value as OwnerId)
  }, [])

  const handleConfirm = useCallback(async () => {
    setError(null)
    try {
      await onConfirmImport()
    } catch (confirmError) {
      const message =
        confirmError instanceof Error ? confirmError.message : 'Import failed. Try confirming again.'
      setError(message)
    }
  }, [onConfirmImport])

  const isDisabled = hasPreview || isPreviewing || isConfirming

  return (
    <form onSubmit={handleSubmit} className='mt-4 grid w-full gap-3 rounded-md border border-border p-3'>
      <p className='text-sm font-semibold'>Import CSV</p>
      {hasPreview ? (
        <p className='text-sm text-muted-foreground'>
          Preview ready for {previewOwner === 'wife' ? 'Wife' : 'Me'}. Confirm to replace holdings.
          {' '}Existing ticker targets are preserved.
        </p>
      ) : null}
      <label className='grid gap-1 text-sm'>
        Owner
        <select
          name='owner'
          value={owner}
          onChange={handleOwnerChange}
          disabled={isDisabled}
          className='rounded border border-input bg-background px-2 py-1.5'
        >
          {OWNERS.map((ownerOption) => (
            <option key={ownerOption} value={ownerOption}>
              {ownerOption === 'me' ? 'Me' : 'Wife'}
            </option>
          ))}
        </select>
      </label>

      <label className='grid gap-1 text-sm'>
        CSV File
        <input
          name='csv_file'
          type='file'
          accept='.csv,text/csv'
          disabled={isDisabled}
          className='rounded border border-input bg-background px-2 py-1.5'
        />
      </label>

      {hasPreview ? (
        <div className='flex gap-2'>
          <button
            disabled={isConfirming}
            type='button'
            onClick={handleConfirm}
            className='w-fit cursor-pointer rounded border border-input bg-secondary px-3 py-1.5 text-sm disabled:cursor-not-allowed'
          >
            {isConfirming ? 'Importing...' : 'Confirm Import'}
          </button>
          <button
            disabled={isConfirming}
            type='button'
            onClick={onCancelPreview}
            className='w-fit cursor-pointer rounded border border-input bg-background px-3 py-1.5 text-sm disabled:cursor-not-allowed'
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          disabled={isPreviewing}
          type='submit'
          className='w-fit cursor-pointer rounded border border-input bg-secondary px-3 py-1.5 text-sm disabled:cursor-not-allowed'
        >
          {isPreviewing ? 'Previewing...' : 'Preview CSV'}
        </button>
      )}

      {error ? <p className='text-sm text-destructive'>{error}</p> : null}
    </form>
  )
}
