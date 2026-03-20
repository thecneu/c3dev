import { type ReactNode } from 'react'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useDeleteThemeMutation, useRenameThemeMutation } from './portfolio'
import { queryKeys } from '@/lib/query-keys'

const { deleteTheme, renameTheme } = vi.hoisted(() => ({
  deleteTheme: vi.fn(),
  renameTheme: vi.fn(),
}))

vi.mock('@/api/taxonomy', async () => {
  const actual = await vi.importActual<typeof import('@/api/taxonomy')>('@/api/taxonomy')
  return {
    ...actual,
    deleteTheme,
    renameTheme,
  }
})

describe('theme mutations', () => {
  it('invalidates watchlist and ticker taxonomy after rename', async () => {
    renameTheme.mockResolvedValue(undefined)
    const queryClient = new QueryClient()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    const wrapper = createWrapper(queryClient)

    const { result } = renderHook(() => useRenameThemeMutation(), { wrapper })
    await result.current.mutateAsync({ themeId: 3, name: 'aerospace' })

    await waitFor(() => {
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.tickerTaxonomy() })
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.watchlist() })
    })
  })

  it('invalidates watchlist and ticker taxonomy after delete', async () => {
    deleteTheme.mockResolvedValue(undefined)
    const queryClient = new QueryClient()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    const wrapper = createWrapper(queryClient)

    const { result } = renderHook(() => useDeleteThemeMutation(), { wrapper })
    await result.current.mutateAsync({ themeId: 3 })

    await waitFor(() => {
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.tickerTaxonomy() })
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.watchlist() })
    })
  })
})

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}
