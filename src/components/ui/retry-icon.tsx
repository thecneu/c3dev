import { type SVGProps } from 'react'

import { cn } from '@/lib/utils'

export function RetryIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden='true'
      fill='none'
      viewBox='0 0 24 24'
      className={cn('h-4 w-4', className)}
      {...props}
    >
      <path
        d='M21 2v6h-6'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
      <path
        d='M3 22v-6h6'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
      <path
        d='M3.5 9a9 9 0 0 1 14.1-3.4L21 8'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
      <path
        d='M20.5 15a9 9 0 0 1-14.1 3.4L3 16'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeWidth='1.5'
      />
    </svg>
  )
}
