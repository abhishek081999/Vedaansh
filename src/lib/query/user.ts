'use client'
// ─────────────────────────────────────────────────────────────
//  src/lib/query/user.ts
//  The signed-in user (/api/user/me): profile, preferences and
//  personal chart. Shared by /account, the home workspace and the
//  chart-style provider, so they read one cached answer.
// ─────────────────────────────────────────────────────────────

import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'
import type { Gender } from '@/types/astrology'

export interface UserPrefs {
  defaultAyanamsha:   string
  defaultChartStyle:  string
  defaultHouseSystem: string
  defaultNodeMode:    string
  karakaScheme:       number
  showDegrees:        boolean
  showNakshatra:      boolean
  showKaraka:         boolean
}

export interface PersonalChart {
  name: string; birthDate: string; birthTime: string
  birthPlace: string; latitude: number; longitude: number; timezone: string
  /** Saved chart behind the profile, when there is one. */
  chartId?: string
  gender?: Gender
  tags?: string[]
  [key: string]: unknown
}

export interface AccountUser {
  name?: string
  email?: string
  plan?: string
  planExpiresAt?: string | null
  role?: string
  brandName?: string
  brandLogo?: string
  preferences?: UserPrefs
  [key: string]: unknown
}

export interface AccountData {
  user: AccountUser
  personalChart: PersonalChart | null
  hasPassword: boolean
}

export const accountKeys = {
  me: ['account', 'me'] as const,
  subscription: ['account', 'subscription'] as const,
  planStatus: ['account', 'planStatus'] as const,
}

export function useAccountQuery(enabled: boolean) {
  return useQuery({
    queryKey: accountKeys.me,
    queryFn: async (): Promise<AccountData> => {
      const json = await apiFetch<{ user: AccountUser; personalChart?: PersonalChart | null; hasPassword?: boolean }>('/api/user/me')
      return { user: json.user, personalChart: json.personalChart ?? null, hasPassword: Boolean(json.hasPassword) }
    },
    enabled,
    staleTime: 0,
  })
}

/** Renewal status from /api/user/plan-status (shape: PlanStatus in src/lib/services/planExpiry.ts). */
export type PlanStatus =
  | { stage: null }
  | {
      stage: '7d' | '1d' | '0d'
      plan: 'gold' | 'platinum'
      expiresAt: string
      daysLeft: number
      renewPath: string
      renewalOff: boolean
    }

/** Whether the signed-in user's paid plan ends soon, for the renewal banner and pricing page. */
export function usePlanStatusQuery(enabled: boolean) {
  return useQuery({
    queryKey: accountKeys.planStatus,
    queryFn: () => apiFetch<PlanStatus>('/api/user/plan-status'),
    enabled,
    // Stages change by the day; one check per half hour is plenty.
    staleTime: 30 * 60_000,
    retry: false,
  })
}
