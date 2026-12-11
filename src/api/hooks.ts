import { QueryClient, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from './client'
import type { Category, Me, Page } from './types'

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (count, error) => error instanceof ApiError && error.isTemporary && count < 2,
        staleTime: 10_000,
      },
    },
  })
}

export function useMe() {
  return useQuery({ queryKey: ['me'], queryFn: () => api<Me>('GET', '/users/me'), staleTime: 60_000 })
}

export function useUpdateMe() {
  const client = useQueryClient()
  return async (changes: Partial<Pick<Me, 'language' | 'theme'>>) => {
    const before = client.getQueryData<Me>(['me'])
    // The choice is seen at once and goes back if it could not be saved.
    if (before) client.setQueryData(['me'], { ...before, ...changes })
    try {
      client.setQueryData(['me'], await api<Me>('PATCH', '/users/me', changes))
      await client.invalidateQueries({ queryKey: ['content'] }) // its texts depend on the language
    } catch (error) {
      client.setQueryData(['me'], before)
      throw error
    }
  }
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api<Page<Category>>('GET', '/category/list?size=100')).items,
    staleTime: 300_000,
  })
}

/** A list loaded page by page. */
export function usePages<T>(key: string, path: string, params: Record<string, string> = {}) {
  const query = useInfiniteQuery({
    queryKey: [key, params],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api<Page<T>>('GET', `${path}?${new URLSearchParams({ ...params, page: String(pageParam) })}`),
    getNextPageParam: (last) => (last.page * last.size < last.total ? last.page + 1 : undefined),
  })
  return { ...query, items: query.data?.pages.flatMap((page) => page.items) ?? [] }
}
