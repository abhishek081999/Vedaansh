// Shared Sentry.init options for browser, Node and edge runtimes.
// Nothing is sent unless a DSN is configured.

import { scrubEvent, scrubText, stripQuery } from './scrub'

type SentryEvent = Parameters<typeof scrubEvent>[0]

export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN || ''

function sampleRate(value: string | undefined, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 && n <= 1 ? n : fallback
}

export function baseSentryOptions() {
  return {
    dsn: SENTRY_DSN || undefined,
    enabled: Boolean(SENTRY_DSN),
    environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || process.env.NODE_ENV,
    release: process.env.NEXT_PUBLIC_SENTRY_RELEASE || undefined,
    // No IP addresses, cookies or request bodies: birth data is personal data.
    sendDefaultPii: false,
    tracesSampleRate: sampleRate(process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE, 0.05),
    beforeSend<E>(event: E): E {
      return scrubEvent(event as SentryEvent) as E
    },
    beforeSendTransaction<E>(event: E): E {
      return scrubEvent(event as SentryEvent) as E
    },
    beforeBreadcrumb<B extends { message?: string; data?: Record<string, unknown> }>(crumb: B): B {
      if (crumb.message) crumb.message = scrubText(crumb.message)
      if (crumb.data && typeof crumb.data.url === 'string') crumb.data.url = stripQuery(crumb.data.url)
      return crumb
    },
  }
}
