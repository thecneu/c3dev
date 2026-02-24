import { Link } from 'react-router-dom'

import { DesignV0Dashboard } from '@/components/design-v0-dashboard/design-v0-dashboard'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

export function DesignV0Page() {
  return (
    <main className='mx-auto max-w-7xl space-y-4 px-4 py-5'>
      <header className='space-y-3'>
        <div className='flex items-center justify-between gap-3'>
          <div className='space-y-1'>
            <p className='text-xs tracking-[0.2em] text-muted-foreground uppercase'>Design Baseline</p>
            <h1 className='font-display text-3xl tracking-tight'>Folio-Inspired Starter</h1>
          </div>
          <Button asChild variant='outline'>
            <Link to='/'>Back to CSV Validation</Link>
          </Button>
        </div>
        <p className='max-w-3xl text-sm text-muted-foreground'>
          This is the selected v0 direction based on your reference design. Next iterations can tune density,
          data mapping, and interaction details while keeping this visual language.
        </p>
      </header>
      <Separator />
      <DesignV0Dashboard />
    </main>
  )
}
