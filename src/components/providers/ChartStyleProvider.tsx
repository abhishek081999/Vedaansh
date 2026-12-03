'use client'
// ─────────────────────────────────────────────────────────────
//  src/components/providers/ChartStyleProvider.tsx
//  Global chart-style store — one style applies to every chart.
//  Persists to localStorage (instant, cross-page) and, for signed-in
//  users, syncs to the `defaultChartStyle` DB preference.
// ─────────────────────────────────────────────────────────────

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import type { ChartStyle } from '@/types/astrology'
import { apiFetch } from '@/lib/query/api'
import { accountKeys, useAccountQuery, type AccountData } from '@/lib/query/user'

const STORAGE_KEY = 'jyotish-chart-style'
const VALID_STYLES: ChartStyle[] = ['north', 'south', 'sarvatobhadra', 'circle']
const DEFAULT_STYLE: ChartStyle = 'north'

function isValidStyle(v: unknown): v is ChartStyle {
  return typeof v === 'string' && VALID_STYLES.includes(v as ChartStyle)
}

interface ChartStyleContextType {
  chartStyle: ChartStyle
  setChartStyle: (style: ChartStyle) => void
}

const ChartStyleContext = createContext<ChartStyleContextType | undefined>(undefined)

export function ChartStyleProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession()
  const queryClient = useQueryClient()
  // Start from a stable default on both server and first client render to
  // avoid hydration mismatch; localStorage / DB value is applied after mount.
  // `style` is the visitor's explicit stored choice (localStorage), if any.
  const [stored, setStored] = useState<{ read: boolean; style: ChartStyle | null }>({ read: false, style: null })

  // 1. Hydrate from localStorage on mount.
  useEffect(() => {
    let saved: string | null = null
    try { saved = localStorage.getItem(STORAGE_KEY) } catch { /* ignore storage errors */ }
    setStored({ read: true, style: isValidStyle(saved) ? saved : null })
  }, [])

  // 2. Signed-in users with no local choice take their saved preference.
  const me = useAccountQuery(status === 'authenticated' && stored.read && stored.style === null)
  const dbStyle = me.data?.user.preferences?.defaultChartStyle
  const chartStyle: ChartStyle = stored.style ?? (status === 'authenticated' && isValidStyle(dbStyle) ? dbStyle : DEFAULT_STYLE)

  const setChartStyle = useCallback((style: ChartStyle) => {
    if (!isValidStyle(style)) return
    setStored({ read: true, style })
    try {
      localStorage.setItem(STORAGE_KEY, style)
    } catch {
      /* ignore */
    }
    // Best-effort DB sync for signed-in users (keeps /account in sync).
    if (status === 'authenticated') {
      queryClient.setQueryData<AccountData>(accountKeys.me, data =>
        data?.user.preferences
          ? { ...data, user: { ...data.user, preferences: { ...data.user.preferences, defaultChartStyle: style } } }
          : data,
      )
      apiFetch('/api/user/me', {
        method: 'PATCH',
        json: { defaultChartStyle: style },
      }).catch(() => { /* ignore */ })
    }
  }, [status, queryClient])

  return (
    <ChartStyleContext.Provider value={{ chartStyle, setChartStyle }}>
      {children}
    </ChartStyleContext.Provider>
  )
}

/** Returns the global chart-style store, or null when used outside the provider. */
export function useChartStyleOptional(): ChartStyleContextType | null {
  return useContext(ChartStyleContext) ?? null
}

/** Returns the global chart-style store. Throws when used outside the provider. */
export function useChartStyle(): ChartStyleContextType {
  const ctx = useContext(ChartStyleContext)
  if (!ctx) throw new Error('useChartStyle must be used within ChartStyleProvider')
  return ctx
}
