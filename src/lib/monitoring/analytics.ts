// Product analytics (PostHog). Initialised from src/instrumentation-client.ts.
// Every call is a no-op when NEXT_PUBLIC_POSTHOG_KEY is not set.
//
// Only send ids, enums and counts as properties, never names, birth details or emails.

import posthog from 'posthog-js'
import { readConsent, type ConsentChoice } from './consent'
import { scrubAnalyticsProperties } from './scrub'

export const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY || ''
export const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com'

// The journey, in order: landing → form → chart → account → save/share →
// teaser → pricing → checkout. Upgrade clicks on any /pricing link are caught
// in one place (AnalyticsJourney) with the page they came from.
export type AnalyticsEvent =
  | 'birth_form_started'
  | 'signup_started'
  | 'signup_completed'
  | 'email_verified'
  | 'login_completed'
  | 'teaser_viewed'
  | 'pricing_viewed'
  | 'chart_share_toggled'
  | 'milan_saved'
  | 'chart_calculated'
  | 'chart_saved'
  | 'chart_save_limit_reached'
  | 'pdf_exported'
  | 'upgrade_cta_clicked'
  | 'checkout_started'
  | 'checkout_failed'
  | 'checkout_completed'
  | 'landing_cta_click'
  | 'learn_cta_click'

type Props = Record<string, string | number | boolean | null | undefined>

let started = false

export function initAnalytics(): void {
  if (started || !POSTHOG_KEY || typeof window === 'undefined') return
  started = true
  const consent = readConsent()
  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    defaults: '2025-05-24',
    // Cookieless until consent: memory-only state, no cross-visit id.
    persistence: consent === 'granted' ? 'localStorage+cookie' : 'memory',
    person_profiles: 'identified_only',
    capture_pageview: 'history_change',
    capture_pageleave: true,
    // Named events only: autocapture and replays could pick up names and birth details.
    autocapture: false,
    disable_session_recording: true,
    disable_surveys: true,
    respect_dnt: true,
    before_send: (event) => {
      if (!event) return null
      event.properties = scrubAnalyticsProperties(event.properties ?? {}) as typeof event.properties
      return event
    },
  })
}

export function applyAnalyticsConsent(choice: ConsentChoice): void {
  if (!started) return
  posthog.set_config({ persistence: choice === 'granted' ? 'localStorage+cookie' : 'memory' })
  if (choice === 'denied') posthog.reset()
}

export function track(event: AnalyticsEvent, props: Props = {}): void {
  if (!started) return
  try {
    posthog.capture(event, props)
  } catch {
    // Analytics must never break the app.
  }
}

export function identifyUser(userId: string, traits: Props = {}): void {
  if (!started || readConsent() !== 'granted') return
  posthog.identify(userId, traits)
}

export function resetAnalyticsUser(): void {
  if (started) posthog.reset()
}
