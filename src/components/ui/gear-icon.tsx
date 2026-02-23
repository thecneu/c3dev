import { type SVGProps } from 'react'

import { cn } from '@/lib/utils'

export function GearIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden='true'
      fill='none'
      viewBox='0 0 24 24'
      className={cn('h-4 w-4', className)}
      {...props}
    >
      <path
        d='M19.5 12a7.5 7.5 0 0 0-.1-1.2l2-1.6-2-3.4-2.5 1a7.8 7.8 0 0 0-2.1-1.2L14.5 3h-5l-.3 2.6a7.8 7.8 0 0 0-2.1 1.2l-2.5-1-2 3.4 2 1.6A7.5 7.5 0 0 0 4.5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.5-1a7.8 7.8 0 0 0 2.1 1.2l.3 2.6h5l.3-2.6a7.8 7.8 0 0 0 2.1-1.2l2.5 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Zm-7.5 2.8a2.8 2.8 0 1 1 0-5.6 2.8 2.8 0 0 1 0 5.6Z'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
    </svg>
  )
}
