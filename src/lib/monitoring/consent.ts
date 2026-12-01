// Analytics consent, stored per browser. Until the visitor accepts, PostHog keeps
// its state in memory only and Google Analytics runs in consent-mode "denied".

export type ConsentChoice = 'granted' | 'denied'

export const CONSENT_STORAGE_KEY = 'vedaansh-analytics-consent'
export const CONSENT_EVENT = 'vedaansh:consent'
export const OPEN_CONSENT_EVENT = 'vedaansh:open-consent'

export function readConsent(): ConsentChoice | null {
  try {
    const value = window.localStorage.getItem(CONSENT_STORAGE_KEY)
    return value === 'granted' || value === 'denied' ? value : null
  } catch {
    return null
  }
}

export function writeConsent(choice: ConsentChoice): void {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice)
  } catch {
    // Private mode / blocked storage: the choice lasts for this page only.
  }
  window.dispatchEvent(new CustomEvent<ConsentChoice>(CONSENT_EVENT, { detail: choice }))
}

/** Re-open the consent banner (e.g. from the privacy page). */
export function openConsentSettings(): void {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))
}
