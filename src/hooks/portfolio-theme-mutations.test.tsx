import { type ReactNode } from 'react'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import {
  useDeleteThemeGroupMutation,
  useDeleteThemeMutation,
  useRenameThemeGroupMutation,
  useRenameThemeMutation,
} from './portfolio'
import { queryKeys } from '@/lib/query-keys'

const { deleteTheme, deleteThemeGroup, renameTheme, renameThemeGroup } = vi.hoisted(() => ({
  deleteTheme: vi.fn(),
  deleteThemeGroup: vi.fn(),
  renameTheme: vi.fn(),
  renameThemeGroup: vi.fn(),
}))

vi.mock('@/api/taxonomy', async () => {
  const actual = await vi.importActual<typeof import('@/api/taxonomy')>('@/api/taxonomy')
  return {
    ...actual,
    deleteTheme,
    deleteThemeGroup,
    renameTheme,
    renameThemeGroup,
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

  it('invalidates watchlist and ticker taxonomy after group rename', async () => {
    renameThemeGroup.mockResolvedValue(undefined)
    const queryClient = new QueryClient()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    const wrapper = createWrapper(queryClient)

    const { result } = renderHook(() => useRenameThemeGroupMutation(), { wrapper })
    await result.current.mutateAsync({ groupId: 10, name: 'networking' })

    await waitFor(() => {
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.tickerTaxonomy() })
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.watchlist() })
    })
  })

  it('invalidates watchlist and ticker taxonomy after group delete', async () => {
    deleteThemeGroup.mockResolvedValue(undefined)
    const queryClient = new QueryClient()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    const wrapper = createWrapper(queryClient)

    const { result } = renderHook(() => useDeleteThemeGroupMutation(), { wrapper })
    await result.current.mutateAsync({ groupId: 10 })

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
