import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { OwnerImportForm } from './owner-import-form'

describe('OwnerImportForm', () => {
  it('shows validation error when preview is attempted without a file', async () => {
    const user = userEvent.setup()
    const onPreview = vi.fn()

    render(
      <OwnerImportForm
        hasPreview={false}
        isConfirming={false}
        isPreviewing={false}
        onCancelPreview={vi.fn()}
        onConfirmImport={vi.fn()}
        onPreview={onPreview}
        previewOwner={null}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Preview CSV' }))

    expect(onPreview).not.toHaveBeenCalled()
    expect(screen.getByText('Select a CSV file first.')).toBeInTheDocument()
  })

  it('renders confirm controls when preview is active', () => {
    render(
      <OwnerImportForm
        hasPreview
        isConfirming={false}
        isPreviewing={false}
        onCancelPreview={vi.fn()}
        onConfirmImport={vi.fn()}
        onPreview={vi.fn()}
        previewOwner='me'
      />,
    )

    expect(screen.getByRole('button', { name: 'Confirm Import' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(screen.getByText('Preview ready for Me. Confirm to replace holdings.')).toBeInTheDocument()
  })
})
