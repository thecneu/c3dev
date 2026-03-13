import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Button } from './button'

describe('Button', () => {
  it('uses a pointer cursor by default', () => {
    render(<Button type='button'>Save</Button>)

    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('cursor-pointer')
  })
})
