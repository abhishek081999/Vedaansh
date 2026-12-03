'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/account/queries.ts
//  TanStack Query hooks for /account: the signed-in user (/api/user/me)
//  and their subscription (/api/user/subscription).
// ─────────────────────────────────────────────────────────────

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'
import { accountKeys, type AccountData, type UserPrefs } from '@/lib/query/user'

export { accountKeys, useAccountQuery } from '@/lib/query/user'
export type { AccountData, AccountUser, PersonalChart, UserPrefs } from '@/lib/query/user'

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
