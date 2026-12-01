import * as Sentry from '@sentry/nextjs'
import { SENTRY_DSN } from './sentryOptions'

export interface ErrorContext {
  /** Feature area, e.g. "chart", "prashna", "billing". Becomes a Sentry tag. */
  area: string
  /** React component stack from an error boundary. */
  componentStack?: string | null
  /** Next.js server error digest, when present. */
  digest?: string
}

/**
 * Report a caught error to Sentry (no-op without a DSN). Returns the event id only
 * when the event was actually sent, so the UI never shows an id support can't look up.
 */
export function reportError(error: unknown, ctx: ErrorContext): string | undefined {
  if (process.env.NODE_ENV !== 'production') {
    console.error(`[${ctx.area}]`, error)
  }
  if (!SENTRY_DSN) return undefined
  try {
    return Sentry.captureException(error, {
      tags: { area: ctx.area, ...(ctx.digest ? { digest: ctx.digest } : {}) },
      contexts: ctx.componentStack ? { react: { componentStack: ctx.componentStack } } : undefined,
    })
  } catch {
    return undefined
  }
}
