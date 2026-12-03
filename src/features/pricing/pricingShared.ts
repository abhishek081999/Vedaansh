// Pricing page: plan keys and styles, currency choice and amounts, the Razorpay script loader.

import { type PaymentCurrency } from '@/lib/subscription/pricing'

export type CouponValidateResponse = {
  coupon: { code: string; description: string }
  discounts: Record<string, { valid: boolean; discountPaise: number; finalAmountPaise: number }>
}

let razorpayLoadPromise: Promise<void> | null = null

export const CURRENCY_STORAGE_KEY = 'vedaansh:pricing-currency'

export type PlanKey = 'free' | 'gold' | 'platinum'

export type PaidPlan = 'gold' | 'platinum'

export type PlanCopy = {
  name: string
  subtitle: string
  badge?: string
  features: string[]
}

/** Visitors whose browser is on Indian time see INR; everyone else sees USD. */
export function guessCurrency(): PaymentCurrency {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    return tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta' ? 'INR' : 'USD'
  } catch {
    return 'INR'
  }
}

export function readSavedCurrency(): PaymentCurrency | null {
  try {
    const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY)
    return saved === 'INR' || saved === 'USD' ? saved : null
  } catch {
    return null
  }
}

export function saveCurrency(currency: PaymentCurrency) {
  try {
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, currency)
  } catch {
    // Storage blocked: the choice just isn't remembered.
  }
}

/** Amount text without the symbol. INR shows whole rupees; USD keeps cents when there are any. */
export function amountText(minor: number, currency: PaymentCurrency): string {
  if (currency === 'INR') return String(Math.round(minor / 100))
  const cents = Math.round(minor)
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2)
}

/**
 * Visual tokens only — display copy comes from the pricing catalogue.
 * Theme tokens throughout so each plan follows the active theme: Gold (recommended)
 * carries the brand colour and primary button, Platinum the neutral ink, Free stays quiet.
 */
export const TIER_STYLE: Record<PlanKey, { color: string; onColor: string; border: string; bg: string; ctaClass: string }> = {
  free: {
    color: 'var(--text-secondary)',
    onColor: 'var(--surface-1)',
    border: 'var(--border)',
    bg: 'var(--surface-2)',
    ctaClass: 'btn btn-secondary',
  },
  gold: {
    color: 'var(--gold)',
    onColor: 'var(--text-on-gold)',
    border: 'color-mix(in oklab, var(--gold) 45%, transparent)',
    bg: 'color-mix(in oklab, var(--gold) 7%, transparent)',
    ctaClass: 'btn btn-primary',
  },
  platinum: {
    color: 'var(--text-primary)',
    onColor: 'var(--surface-1)',
    border: 'color-mix(in oklab, var(--text-primary) 30%, transparent)',
    bg: 'color-mix(in oklab, var(--text-primary) 4%, transparent)',
    ctaClass: 'btn btn-secondary pricing-cta-platinum',
  },
}

/** Razorpay needs a literal colour — use the active theme's brand colour. */
export function checkoutThemeColor(): string {
  const brand = getComputedStyle(document.documentElement).getPropertyValue('--gold').trim()
  return /^#[0-9a-f]{3,8}$/i.test(brand) ? brand : '#8c0030'
}

export const PLAN_KEYS: PlanKey[] = ['free', 'gold', 'platinum']

export function ensureRazorpayScript(loadErrorMessage: string): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve()
  if (razorpayLoadPromise) return razorpayLoadPromise

  razorpayLoadPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>('script[data-razorpay-checkout="1"]')
    if (existingScript) {
      const done = () => {
        existingScript.removeEventListener('load', done)
        existingScript.removeEventListener('error', fail)
        if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
          resolve()
          return
        }
        razorpayLoadPromise = null
        reject(new Error(loadErrorMessage))
      }
      const fail = () => {
        existingScript.removeEventListener('load', done)
        existingScript.removeEventListener('error', fail)
        razorpayLoadPromise = null
        reject(new Error(loadErrorMessage))
      }

      existingScript.addEventListener('load', done, { once: true })
      existingScript.addEventListener('error', fail, { once: true })

      // If script has already finished loading, resolve immediately.
      if ((existingScript as HTMLScriptElement & { readyState?: string }).readyState === 'complete' || (window as unknown as { Razorpay?: unknown }).Razorpay) {
        done()
      }
      return
    }

    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.setAttribute('data-razorpay-checkout', '1')
    script.onload = () => {
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
        resolve()
        return
      }
      razorpayLoadPromise = null
      reject(new Error(loadErrorMessage))
    }
    script.onerror = () => {
      razorpayLoadPromise = null
      script.remove()
      reject(new Error(loadErrorMessage))
    }
    document.head.appendChild(script)
  })

  return razorpayLoadPromise
}
