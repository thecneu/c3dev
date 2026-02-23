import { type MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export interface MultiSelectOption {
  id: string
  label: string
}

interface MultiSelectDropdownProps {
  label: string
  options: MultiSelectOption[]
  selectedIds: string[]
  onChange: (nextIds: string[]) => void
  minSelected?: number
}

export function MultiSelectDropdown({
  label,
  options,
  selectedIds,
  onChange,
  minSelected = 1,
}: MultiSelectDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const selectedOptions = useMemo(
    () => options.filter((option) => selectedIds.includes(option.id)),
    [options, selectedIds],
  )

  const handleToggleOpen = useCallback(() => {
    setIsOpen((current) => !current)
  }, [])

  const handleToggleOption = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      const {
        currentTarget: {
          dataset: { optionId },
        },
      } = event
      if (!optionId) {
        return
      }

      if (selectedIds.includes(optionId)) {
        if (selectedIds.length <= minSelected) {
          return
        }
        onChange(selectedIds.filter((entry) => entry !== optionId))
        return
      }

      onChange([...selectedIds, optionId])
    },
    [minSelected, onChange, selectedIds],
  )

  const handleSelectAll = useCallback(() => {
    onChange(options.map((option) => option.id))
  }, [onChange, options])

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handleMouseDown = (event: globalThis.MouseEvent) => {
      if (!containerRef.current || !(event.target instanceof Node)) {
        return
      }
      if (!containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    window.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('keydown', handleEscape)

    return () => {
      window.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  return (
    <div className='relative space-y-1' ref={containerRef}>
      <p className='text-xs text-muted-foreground'>{label}</p>
      <Button
        className='h-auto min-h-9 w-full justify-between rounded-md border border-input bg-background px-2 py-1.5 text-left hover:bg-muted'
        onClick={handleToggleOpen}
        size='sm'
        type='button'
        variant='ghost'
      >
        <span className='flex flex-wrap gap-1'>
          {selectedOptions.map((option) => (
            <span
              key={option.id}
              className='rounded border border-border bg-muted px-1.5 py-0.5 text-[0.7rem] font-medium'
            >
              {option.label}
            </span>
          ))}
        </span>
        <span className='text-xs text-muted-foreground'>{isOpen ? '▲' : '▼'}</span>
      </Button>

      {isOpen ? (
        <Card className='absolute z-30 mt-1 w-full border-border bg-background shadow-lg'>
          <CardContent className='space-y-2 p-2'>
            <div className='grid gap-1'>
              {options.map((option) => {
                const isSelected = selectedIds.includes(option.id)
                return (
                  <button
                    key={option.id}
                    className={cn(
                      'flex items-center justify-between rounded-md border px-2 py-1.5 text-left text-xs',
                      isSelected
                        ? 'border-border bg-muted text-foreground'
                        : 'border-border bg-background text-muted-foreground hover:bg-muted',
                    )}
                    data-option-id={option.id}
                    onClick={handleToggleOption}
                    type='button'
                  >
                    <span>{option.label}</span>
                    <span className='text-[0.7rem]'>{isSelected ? '✓' : '○'}</span>
                  </button>
                )
              })}
            </div>
            <Button
              className='h-7 w-full rounded-md border border-input text-xs'
              onClick={handleSelectAll}
              size='sm'
              type='button'
              variant='ghost'
            >
              Select All
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
