'use client'
// Shared TanStack access to GET /api/subscription/pricing.

import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'

export const pricingKeys = {
  all: ['pricing'] as const,
  public: () => [...pricingKeys.all, 'public'] as const,
}

export async function fetchPublicPricing<T = Record<string, unknown>>(): Promise<T> {
  return apiFetch<T>('/api/subscription/pricing')
}

export function usePublicPricingQuery<T = Record<string, unknown>>(enabled = true) {
  return useQuery({
    queryKey: pricingKeys.public(),
    queryFn: () => fetchPublicPricing<T>(),
    enabled,
    staleTime: 5 * 60_000,
  })
}
