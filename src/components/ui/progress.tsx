import { cn } from '@/lib/utils'

interface ProgressProps {
  value: number
  className?: string
}

const WIDTH_CLASS_BY_PERCENT_STEP = {
  0: 'w-0',
  5: 'w-[5%]',
  10: 'w-[10%]',
  15: 'w-[15%]',
  20: 'w-[20%]',
  25: 'w-[25%]',
  30: 'w-[30%]',
  35: 'w-[35%]',
  40: 'w-[40%]',
  45: 'w-[45%]',
  50: 'w-[50%]',
  55: 'w-[55%]',
  60: 'w-[60%]',
  65: 'w-[65%]',
  70: 'w-[70%]',
  75: 'w-[75%]',
  80: 'w-[80%]',
  85: 'w-[85%]',
  90: 'w-[90%]',
  95: 'w-[95%]',
  100: 'w-full',
} as const

export function Progress({ className, value }: ProgressProps) {
  const safeValue = Math.max(0, Math.min(100, value))
  const step = Math.round(safeValue / 5) * 5
  const widthClass = WIDTH_CLASS_BY_PERCENT_STEP[step as keyof typeof WIDTH_CLASS_BY_PERCENT_STEP]

  return (
    <div className={cn('relative h-2 w-full overflow-hidden rounded-full bg-secondary', className)}>
      <div className={cn('h-full bg-primary transition-all', widthClass)} />
    </div>
  )
}
