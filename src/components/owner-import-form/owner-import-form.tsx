import { type ChangeEventHandler, type FormEventHandler, useCallback, useState } from 'react'

import { OWNERS, type OwnerId } from '@/lib/model'

interface OwnerImportFormProps {
  onImport: (owner: OwnerId, file: File) => Promise<void>
}

export function OwnerImportForm({ onImport }: OwnerImportFormProps) {
  const [owner, setOwner] = useState<OwnerId>('me')
  const [isImporting, setIsImporting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit: FormEventHandler<HTMLFormElement> = useCallback(
    async (event) => {
      event.preventDefault()
      const formData = new FormData(event.currentTarget)
      const fileInput = formData.get('csv_file')

      if (!(fileInput instanceof File) || fileInput.size === 0) {
        setError('Select a CSV file first.')
        return
      }

      setError(null)
      setIsImporting(true)

      try {
        await onImport(owner, fileInput)
        event.currentTarget.reset()
      } catch (importError) {
        const message =
          importError instanceof Error ? importError.message : 'Import failed. Try another CSV.'
        setError(message)
      } finally {
        setIsImporting(false)
      }
    },
    [onImport, owner],
  )

  const handleOwnerChange: ChangeEventHandler<HTMLSelectElement> = useCallback((event) => {
    setOwner(event.target.value as OwnerId)
  }, [])

  return (
    <form onSubmit={handleSubmit} className='mt-4 grid gap-3 rounded-md border border-border p-3 sm:max-w-xl'>
      <p className='text-sm font-semibold'>Import CSV</p>
      <label className='grid gap-1 text-sm'>
        Owner
        <select
          name='owner'
          value={owner}
          onChange={handleOwnerChange}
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
          className='rounded border border-input bg-background px-2 py-1.5'
        />
      </label>

      <button
        disabled={isImporting}
        type='submit'
        className='w-fit rounded border border-input bg-secondary px-3 py-1.5 text-sm'
      >
        {isImporting ? 'Importing...' : 'Import CSV'}
      </button>

      {error ? <p className='text-sm text-destructive'>{error}</p> : null}
    </form>
  )
}
