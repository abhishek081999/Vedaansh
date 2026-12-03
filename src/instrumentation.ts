/**
 * Runs once when the Next.js server starts.
 * - Resolves the MongoDB URI early (on Windows dev this is the SRV → direct-host lookup).
 * - Server-side Sentry (Node + edge). No-op unless SENTRY_DSN / NEXT_PUBLIC_SENTRY_DSN is set.
 */
import * as Sentry from '@sentry/nextjs'
import { baseSentryOptions } from '@/lib/monitoring/sentryOptions'

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { warmupMongoUri } = await import('@/lib/db/mongoClient')
    warmupMongoUri()

    Sentry.init({
      ...baseSentryOptions(),
      // ~120 API catch blocks log with console.error and return 500 without rethrowing.
      // Capture those; scrubEvent() keeps only the `[api/...]` tag and the stack.
      integrations: [Sentry.captureConsoleIntegration({ levels: ['error'] })],
    })
  }
  if (process.env.NEXT_RUNTIME === 'edge') {
    Sentry.init(baseSentryOptions())
  }
}

// Unhandled errors in server components, route handlers and the proxy.
export const onRequestError = Sentry.captureRequestError
