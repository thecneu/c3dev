export function PortfolioLoadingSkeleton() {
  return (
    <section className='space-y-3 rounded-md border border-border p-3'>
      <div className='h-5 w-40 animate-pulse rounded bg-muted' />
      <div className='grid gap-2 md:grid-cols-3'>
        <div className='h-14 animate-pulse rounded bg-muted' />
        <div className='h-14 animate-pulse rounded bg-muted' />
        <div className='h-14 animate-pulse rounded bg-muted' />
      </div>
      <div className='h-9 animate-pulse rounded bg-muted' />
      <div className='h-48 animate-pulse rounded bg-muted' />
    </section>
  )
}
