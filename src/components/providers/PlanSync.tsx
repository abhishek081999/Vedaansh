'use client'
// ─────────────────────────────────────────────────────────────
//  src/components/providers/PlanSync.tsx
//  Keeps NextAuth JWT plan in sync with MongoDB (admin upgrades,
//  payment webhooks, expiry). UI and middleware read session.plan.
// ─────────────────────────────────────────────────────────────

import { useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import type { UserPlan } from '@/types/astrology'
import { apiFetch } from '@/lib/query/api'

async function fetchEffectivePlan(): Promise<UserPlan | null> {
  try {
    const data = await apiFetch<{ plan?: UserPlan }>('/api/auth/refresh-plan')
    return data.plan ?? null
  } catch {
    return null
  }
}

export function PlanSync() {
  const { data: session, status, update } = useSession()
  const syncing = useRef(false)

  useEffect(() => {
    if (status !== 'authenticated' || !session?.user) return

    let cancelled = false

    async function syncPlan() {
      if (syncing.current) return
      syncing.current = true
      try {
        const effectivePlan = await fetchEffectivePlan()
        if (cancelled || !effectivePlan) return

        const sessionPlan = (session?.user?.plan ?? 'free')
        if (effectivePlan !== sessionPlan) {
          await update({ plan: effectivePlan })
        }
      } catch {
        // Non-fatal — user can re-login to refresh
      } finally {
        syncing.current = false
      }
    }

    void syncPlan()

    const onFocus = () => { void syncPlan() }
    window.addEventListener('focus', onFocus)
    return () => {
      cancelled = true
      window.removeEventListener('focus', onFocus)
    }
  }, [status, session?.user, update])

  return null
}
