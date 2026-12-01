// Runs in the browser before the app hydrates (Next.js 15.3+ client instrumentation).
import * as Sentry from '@sentry/nextjs'
import { baseSentryOptions } from '@/lib/monitoring/sentryOptions'
import { initAnalytics } from '@/lib/monitoring/analytics'

Sentry.init({
  ...baseSentryOptions(),
  // Session replay stays off: chart screens show names and birth details.
  integrations: [],
})

initAnalytics()

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
