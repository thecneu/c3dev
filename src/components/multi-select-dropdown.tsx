import { type MouseEvent, useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export type MultiSelectOption = {
  id: string
  label: string
}

type MultiSelectDropdownProps = {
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

  const selectedOptions = options.filter((option) => selectedIds.includes(option.id))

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
    if (selectedIds.length === options.length) {
      onChange([])
      return
    }

    onChange(options.map((option) => option.id))
  }, [onChange, options, selectedIds.length])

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
    <div className="relative" ref={containerRef}>
      <div className="space-y-1">
        <p className="text-muted-foreground text-xs">{label}</p>
        <Button
          className="border-input bg-background hover:bg-muted h-auto min-h-9 w-full justify-between rounded-md border px-2 py-1.5 text-left"
          onClick={handleToggleOpen}
          size="sm"
          type="button"
          variant="ghost"
        >
          <span className="flex min-h-5 flex-wrap items-center gap-1">
            {selectedOptions.length === 0 ? (
              <span className="text-muted-foreground text-xs">None selected</span>
            ) : (
              selectedOptions.map((option) => (
                <span
                  key={option.id}
                  className="border-border bg-muted rounded border px-1.5 py-0.5 text-[0.7rem] font-medium"
                >
                  {option.label}
                </span>
              ))
            )}
          </span>
          <span className="text-muted-foreground">
            <svg
              aria-hidden="true"
              className={cn('h-3 w-3 transition-transform', isOpen ? 'rotate-180' : '')}
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                d="m6 9 6 6 6-6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.75"
              />
            </svg>
          </span>
        </Button>
      </div>

      {isOpen ? (
        <Card className="border-border bg-background absolute top-full left-0 z-30 mt-2 w-full shadow-lg">
          <CardContent className="space-y-2 p-2">
            <div className="grid gap-1">
              {options.map((option) => {
                const isSelected = selectedIds.includes(option.id)
                return (
                  <button
                    key={option.id}
                    className={cn(
                      'flex cursor-pointer items-center justify-between rounded-md border px-2 py-1.5 text-left text-xs',
                      isSelected
                        ? 'border-border bg-muted text-foreground'
                        : 'border-border bg-background text-muted-foreground hover:bg-muted',
                    )}
                    data-option-id={option.id}
                    onClick={handleToggleOption}
                    type="button"
                  >
                    <span>{option.label}</span>
                    <span className="text-[0.7rem]">{isSelected ? '✓' : '○'}</span>
                  </button>
                )
              })}
            </div>
            <Button
              className="border-input h-7 w-full rounded-md border text-xs"
              onClick={handleSelectAll}
              size="sm"
              type="button"
              variant="ghost"
            >
              {selectedIds.length === options.length ? 'Select None' : 'Select All'}
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
