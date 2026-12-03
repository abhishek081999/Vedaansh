'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/account/queries.ts
//  TanStack Query hooks for /account: the signed-in user (/api/user/me)
//  and their subscription (/api/user/subscription).
// ─────────────────────────────────────────────────────────────

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'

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

export interface BillingInfo {
  plan: string
  planExpiresAt: string | null
  subscription: {
    plan: string
    interval: string
    currentPeriodEnd: string
    cancelAtPeriodEnd: boolean
    amountPaise: number
  } | null
}

export const accountKeys = {
  me: ['account', 'me'] as const,
  subscription: ['account', 'subscription'] as const,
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

export function useSubscriptionQuery(enabled: boolean) {
  return useQuery({
    queryKey: accountKeys.subscription,
    queryFn: async (): Promise<BillingInfo> => {
      const json = await apiFetch<BillingInfo>('/api/user/subscription')
      return { plan: json.plan, planExpiresAt: json.planExpiresAt, subscription: json.subscription }
    },
    enabled,
    staleTime: 0,
  })
}

export type AccountSave = UserPrefs & { name: string; brandName: string; brandLogo: string }

/** Save profile, branding and preferences; the cached user takes the saved values. */
export function useSaveAccount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (save: AccountSave) => apiFetch('/api/user/me', { method: 'PATCH', json: save }),
    onSuccess: (_json, { name, brandName, brandLogo, ...preferences }) =>
      qc.setQueryData<AccountData>(accountKeys.me, data =>
        data && { ...data, user: { ...data.user, name, brandName, brandLogo, preferences } },
      ),
  })
}

export function useCancelRenewal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => apiFetch('/api/user/subscription/cancel', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: accountKeys.subscription }),
  })
}
