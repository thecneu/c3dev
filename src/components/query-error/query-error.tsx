import { Button } from '@/components/ui/button'

interface QueryErrorProps {
  title: string
  message: string
  onRetry: () => void
  isRetrying?: boolean
}

export function QueryError({ title, message, onRetry, isRetrying = false }: QueryErrorProps) {
  return (
    <section className='space-y-2 rounded-md border border-destructive p-3'>
      <p className='text-sm font-semibold text-destructive'>{title}</p>
      <p className='text-sm text-destructive'>{message}</p>
      <Button
        className='h-8 rounded-md border border-destructive text-destructive'
        disabled={isRetrying}
        onClick={onRetry}
        size='sm'
        type='button'
        variant='ghost'
      >
        {isRetrying ? 'Retrying...' : 'Retry'}
      </Button>
    </section>
  )
}
