'use client'
// ─────────────────────────────────────────────────────────────
//  src/components/providers/QueryProvider.tsx
//  TanStack Query cache for browser data (readings, CRM, saved charts).
//  One client per browser tab; on the server one per request.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import { QueryClient, QueryClientProvider, isServer } from '@tanstack/react-query'
import { retryServerErrors } from '@/lib/query/api'

/** Browser only. A finite gcTime on the server starts a timer per query per render. */
const BROWSER_GC_TIME = 15 * 60_000

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Readings and charts change only when their inputs do; inputs are in the key.
        staleTime: 5 * 60_000,
        // Server: Infinity (TanStack's own server default) starts no gc timer. A 15-minute
        // timer kept each rendered request (response, gzip stream, query data) alive for
        // 15 minutes through its async context, and ran production out of heap.
        gcTime: isServer ? Infinity : BROWSER_GC_TIME,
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
