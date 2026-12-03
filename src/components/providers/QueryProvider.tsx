'use client'
// ─────────────────────────────────────────────────────────────
//  src/components/providers/QueryProvider.tsx
//  TanStack Query cache for browser data (readings, CRM, saved charts).
//  One client per browser tab; on the server one per request.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { retryServerErrors } from '@/lib/query/api'

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Readings and charts change only when their inputs do; inputs are in the key.
        staleTime: 5 * 60_000,
        gcTime: 15 * 60_000,
        refetchOnWindowFocus: false,
        retry: retryServerErrors,
      },
      mutations: { retry: false },
    },
  })
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(makeQueryClient)
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
