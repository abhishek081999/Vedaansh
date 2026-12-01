'use client'
// Tags Sentry errors and PostHog events with the account id and plan only:
// never the name or email. PostHog identification waits for analytics consent.

import { useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import * as Sentry from '@sentry/nextjs'
import { CONSENT_EVENT } from '@/lib/monitoring/consent'
import { identifyUser, resetAnalyticsUser } from '@/lib/monitoring/analytics'

export function MonitoringIdentity() {
  const { data: session, status } = useSession()
  const userId = session?.user?.id || undefined
  const plan = session?.user?.plan ?? 'free'
  const wasSignedIn = useRef(false)

  useEffect(() => {
    if (status === 'loading') return
    if (userId) {
      wasSignedIn.current = true
      Sentry.setUser({ id: userId })
      Sentry.setTag('plan', plan)
      identifyUser(userId, { plan })
      const onConsent = () => identifyUser(userId, { plan })
      window.addEventListener(CONSENT_EVENT, onConsent)
      return () => window.removeEventListener(CONSENT_EVENT, onConsent)
    }
    Sentry.setUser(null)
    Sentry.setTag('plan', 'anonymous')
    if (wasSignedIn.current) {
      wasSignedIn.current = false
      resetAnalyticsUser()
    }
  }, [status, userId, plan])

  return null
}
