export function TaxonomySummarySkeleton() {
  return (
    <section className='border-border space-y-3 rounded-md border p-3'>
      <div className='bg-muted h-5 w-48 animate-pulse rounded' />
      <div className='grid gap-3 lg:grid-cols-2'>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </section>
  )
}

function SkeletonCard() {
  return (
    <div className='border-border space-y-2 rounded-md border p-3'>
      <div className='bg-muted h-4 w-24 animate-pulse rounded' />
      <div className='bg-muted/70 h-3 w-full animate-pulse rounded' />
      <div className='bg-muted/70 h-3 w-5/6 animate-pulse rounded' />
      <div className='bg-muted/70 h-3 w-2/3 animate-pulse rounded' />
    </div>
  )
}
