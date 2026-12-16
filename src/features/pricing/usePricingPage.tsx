'use client'
// Pricing page state: session plan, currency, billing period, coupon, checkout and payment help.
import { useRouter } from '@/i18n/navigation'
import { useEffect, useRef, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useLocale, useTranslations } from 'next-intl'
import { PLAN_PRICES, PLAN_PRICES_USD, type PaymentCurrency } from '@/lib/subscription/pricing'
import { type PaymentHelpReason } from './PaymentHelpRequest'
import { track } from '@/lib/monitoring/analytics'
import { ApiError, apiFetch } from '@/lib/query/api'
import { usePublicPricingQuery } from '@/lib/query/pricing'
import { usePlanStatusQuery } from '@/lib/query/user'
import { guessCurrency, readSavedCurrency, saveCurrency, checkoutThemeColor, ensureRazorpayScript } from './pricingShared'
import type { CouponValidateResponse, PaidPlan } from './pricingShared'

export function usePricingPage() {

  const router = useRouter()
  const t = useTranslations('pricing')
  const locale = useLocale()
  const { data: session, status: sessionStatus } = useSession()
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly')
  // /pricing?plan=gold&interval=monthly&renew=1 (renewal email or banner): open checkout once.
  const [renewRequest, setRenewRequest] = useState<PaidPlan | null>(null)
  const renewStartedRef = useRef(false)
  // A paid plan ending within 7 days (or just ended) gets a Renew button on its card.
  const planStatus = usePlanStatusQuery(sessionStatus === 'authenticated').data
  const renewablePlan: PaidPlan | null = planStatus?.stage ? planStatus.plan : null
  const renewEndsLabel = planStatus?.stage
    ? t('cta.renewEnds', {
        date: new Date(planStatus.expiresAt).toLocaleDateString(locale === 'hi' ? 'hi-IN' : 'en-IN', {
          day: 'numeric', month: 'short', year: 'numeric',
        }),
      })
    : null
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null)  // plan key being loaded
  const [checkoutError,  setCheckoutError]  = useState<string | null>(null)
  const [failedPlan, setFailedPlan] = useState<PaidPlan | null>(null)
  // Paid, waiting for the server to confirm: the button says "Confirming payment…".
  const [verifyingPlan, setVerifyingPlan] = useState<PaidPlan | null>(null)
  // Paid but not confirmed: poll the plan until the webhook activates it.
  const [pendingActivation, setPendingActivation] = useState<PaidPlan | null>(null)
  // /pricing?plan=gold (from a locked feature) highlights that plan.
  const [highlightPlan, setHighlightPlan] = useState<PaidPlan | null>(null)
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string
    description: string
    discounts: Record<string, { valid: boolean; discountPaise: number; finalAmountPaise: number }>
  } | null>(null)
  const [couponLoading, setCouponLoading] = useState(false)
  const [couponMessage, setCouponMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  // Admin-configured prices (BillingConfig); the built-in table until they load.
  const pricing = usePublicPricingQuery<{
    prices?: typeof PLAN_PRICES
    usdPrices?: typeof PLAN_PRICES_USD
    internationalEnabled?: boolean
  }>().data
  const runtimePrices = pricing?.prices ?? PLAN_PRICES
  const runtimeUsdPrices = pricing?.usdPrices?.gold?.monthlyCents ? pricing.usdPrices : PLAN_PRICES_USD
  const internationalEnabled = Boolean(pricing?.internationalEnabled)
  const [currency, setCurrency] = useState<PaymentCurrency>('INR')
  // Once international payments are known to be on, start from the visitor's saved or guessed currency.
  const [currencySeeded, setCurrencySeeded] = useState(false)
  if (internationalEnabled && !currencySeeded) {
    setCurrencySeeded(true)
    setCurrency(readSavedCurrency() ?? guessCurrency())
  }
  const [help, setHelp] = useState<{
    open: boolean
    plan: PaidPlan
    reason: PaymentHelpReason
    failureNote: string | null
  }>({ open: false, plan: 'gold', reason: 'international', failureNote: null })
  // Set while the Razorpay modal is open if a payment attempt fails inside it.
  const paymentFailureRef = useRef<string | null>(null)
  // Coupon code being re-validated after a billing/currency switch. Kept here so a
  // second switch before the answer arrives still re-validates the same code.
  const revalidatingCouponRef = useRef<string | null>(null)

  const faqItems = t.raw('faq.items') as Array<{ q: string; a: string }>

  function openHelp(plan: PaidPlan, reason: PaymentHelpReason, failureNote: string | null = null) {
    if (!session) {
      router.push('/login?callbackUrl=%2Fpricing%3Fhelp%3D1')
      return
    }
    setHelp({ open: true, plan, reason, failureNote })
  }
  const symbol = currency === 'USD' ? '$' : '₹'

  function planMinor(plan: PaidPlan, interval: 'monthly' | 'yearly'): number {
    if (currency === 'USD') {
      return runtimeUsdPrices[plan][interval === 'monthly' ? 'monthlyCents' : 'yearlyCents']
    }
    return runtimePrices[plan][interval === 'monthly' ? 'monthlyPaise' : 'yearlyPaise']
  }

  function chooseCurrency(next: PaymentCurrency) {
    setCurrency(next)
    saveCurrency(next)
  }

  const currentPlan = session?.user?.plan ?? 'free'
  const PLAN_RANK: Record<string, number> = { free: 0, gold: 1, platinum: 2 }

  // /pricing?help=1 (e.g. after signing in from the help link) opens the request form.
  useEffect(() => {
    if (!session) return
    try {
      if (new URLSearchParams(window.location.search).get('help') === '1') {
        setHelp(h => ({ ...h, open: true }))
      }
    } catch {
      // ignore
    }
  }, [session])

  // /pricing?plan=gold|platinum: scroll to and highlight the plan the user came for.
  // &interval=monthly|yearly picks the billing period; &renew=1 opens checkout (effect below).
  useEffect(() => {
    let params: URLSearchParams | null = null
    try {
      params = new URLSearchParams(window.location.search)
    } catch {
      // ignore
    }
    const plan = params?.get('plan')
    if (plan !== 'gold' && plan !== 'platinum') return
    const interval = params?.get('interval')
    if (interval === 'monthly' || interval === 'yearly') setBilling(interval)
    if (params?.get('renew') === '1') setRenewRequest(plan)
    setHighlightPlan(plan)
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    requestAnimationFrame(() => {
      document.getElementById(`plan-${plan}`)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    })
  }, [])

  // One-click renew from the reminder email or banner: open checkout for that plan
  // once the session is known. Signed out: sign in first, then come back here.
  useEffect(() => {
    if (!renewRequest || sessionStatus === 'loading' || renewStartedRef.current) return
    renewStartedRef.current = true
    if (sessionStatus === 'unauthenticated') {
      const back = `${window.location.pathname}${window.location.search}`
      router.push(`/login?callbackUrl=${encodeURIComponent(back)}`)
      return
    }
    // A higher plan is already active: the card shows "Included", nothing to buy.
    if ((PLAN_RANK[currentPlan] ?? 0) > PLAN_RANK[renewRequest]) return
    void handleSubscribe(renewRequest)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per renew link; handleSubscribe reads the billing period set with it
  }, [renewRequest, sessionStatus])

  // After an unconfirmed payment, check the plan every few seconds (for up to 10 minutes)
  // and move on as soon as the webhook has activated it.
  useEffect(() => {
    if (!pendingActivation) return
    const target = pendingActivation
    const startedAt = Date.now()
    let stopped = false
    const timer = window.setInterval(async () => {
      if (stopped) return
      if (Date.now() - startedAt > 10 * 60_000) {
        // Give up polling and re-enable the button; the error box still offers help.
        window.clearInterval(timer)
        setPendingActivation(null)
        return
      }
      try {
        const data = await apiFetch<{ plan?: string }>('/api/auth/refresh-plan', { cache: 'no-store' })
        const rank: Record<string, number> = { free: 0, gold: 1, platinum: 2 }
        if (!stopped && (rank[data.plan ?? ''] ?? 0) >= rank[target]) {
          stopped = true
          window.clearInterval(timer)
          track('checkout_completed', { plan: target, interval: billing, currency, late: true })
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.href = '/account?upgraded=1'
        }
      } catch {
        // network blip: try again on the next tick
      }
    }, 6000)
    return () => {
      stopped = true
      window.clearInterval(timer)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- billing/currency only label the analytics event
  }, [pendingActivation])

  useEffect(() => {
    // Warm up SDK after first render so checkout opens faster and more reliably.
    void ensureRazorpayScript(t('errors.razorpayLoad'))
  // eslint-disable-next-line react-hooks/exhaustive-deps -- warm SDK once; locale message is fine if stale briefly
  }, [])

  async function applyCoupon() {
    const code = couponCode.trim()
    if (!code) {
      setCouponMessage({ type: 'error', text: t('coupon.enterFirst') })
      return
    }

    setCouponLoading(true)
    setCouponMessage(null)

    try {
      let data: CouponValidateResponse
      try {
        data = await apiFetch<CouponValidateResponse>('/api/subscription/coupon/validate', {
          method: 'POST',
          json: { couponCode: code, interval: billing, currency },
        })
      } catch (err) {
        setAppliedCoupon(null)
        const apiErr = err instanceof ApiError ? err : null
        setCouponMessage({
          type: 'error',
          text: apiErr?.body?.code === 'coupon_invalid' ? t('coupon.invalid') : (apiErr?.message ?? t('coupon.invalid')),
        })
        return
      }

      setAppliedCoupon({
        code: data.coupon.code,
        description: data.coupon.description,
        discounts: data.discounts,
      })
      setCouponCode(data.coupon.code)
      setCouponMessage({ type: 'success', text: t('coupon.applied', { code: data.coupon.code }) })
    } catch {
      setCouponMessage({ type: 'error', text: t('coupon.validateRetry') })
    } finally {
      setCouponLoading(false)
    }
  }

  function removeCoupon() {
    revalidatingCouponRef.current = null
    setAppliedCoupon(null)
    setCouponCode('')
    setCouponMessage(null)
  }

  useEffect(() => {
    const code = appliedCoupon?.code ?? revalidatingCouponRef.current
    if (!code) return
    revalidatingCouponRef.current = code
    setAppliedCoupon(null)
    setCouponMessage(null)

    // A newer switch supersedes this one: its answer would carry discounts for
    // the old billing period or currency.
    let superseded = false
    void (async () => {
      setCouponLoading(true)
      try {
        const data = await apiFetch<CouponValidateResponse>('/api/subscription/coupon/validate', {
          method: 'POST',
          json: { couponCode: code, interval: billing, currency },
        })
        if (superseded) return
        revalidatingCouponRef.current = null
        setAppliedCoupon({
          code: data.coupon.code,
          description: data.coupon.description,
          discounts: data.discounts,
        })
        setCouponMessage({ type: 'success', text: t('coupon.applied', { code: data.coupon.code }) })
      } catch {
        // Re-validation after a billing/currency switch is best-effort: leave the coupon cleared.
        if (!superseded) revalidatingCouponRef.current = null
      } finally {
        if (!superseded) setCouponLoading(false)
      }
    })()
    return () => { superseded = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-validate on a billing/currency switch only, not when the coupon itself is set
  }, [billing, currency])

  // ── Razorpay checkout ────────────────────────────────────────
  async function handleSubscribe(planKey: PaidPlan) {
    if (!session) {
      router.push('/login?callbackUrl=/pricing')
      return
    }
    setCheckoutLoading(planKey)
    setCheckoutError(null)
    setFailedPlan(null)
    paymentFailureRef.current = null

    try {
      // 1. Create order on server
      const data = await apiFetch<{
        keyId: string
        amount: number
        currency: string
        orderId: string
        userName?: string
        userEmail?: string
      }>('/api/payment/checkout', {
        method: 'POST',
        json: {
          plan: planKey,
          interval: billing,
          currency,
          couponCode: appliedCoupon?.code || couponCode.trim() || undefined,
        },
      })
      track('checkout_started', { plan: planKey, interval: billing, currency, coupon: Boolean(appliedCoupon?.code || couponCode.trim()) })

      // 2. Load Razorpay script if not already present
      await ensureRazorpayScript(t('errors.razorpayLoad'))

      // 3. Open Razorpay modal
      const rzp = new (window as unknown as { Razorpay: new (opts: object) => { on: (e: string, cb: (r: unknown) => void) => void; open: () => void } }).Razorpay({
        key:         data.keyId,
        amount:      data.amount,
        currency:    data.currency,
        order_id:    data.orderId,
        name:        'Vedaansh',
        description: t('checkout.description', {
          plan: t(`plans.${planKey}.name`),
          billing: t(`billing.${billing}`),
        }),
        prefill: {
          name:  data.userName,
          email: data.userEmail,
        },
        theme: { color: checkoutThemeColor() },
        // Non-INR payments go through PayPal: the account cannot take international
        // cards, so show only PayPal instead of card / Apple Pay options that would fail.
        // Razorpay lists PayPal both as a wallet and as a Pay Later provider (this account
        // shows it under Pay Later), so ask for both or the block may come up empty.
        ...(data.currency !== 'INR' && {
          config: {
            display: {
              blocks: {
                paypal: {
                  name: 'PayPal',
                  instruments: [
                    { method: 'wallet', wallets: ['paypal'] },
                    { method: 'paylater', providers: ['paypal'] },
                  ],
                },
              },
              sequence: ['block.paypal'],
              preferences: { show_default_blocks: false },
            },
          },
        }),
        handler: async function (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) {
          // 4. Verify the signature and activate the plan. Activation is idempotent,
          //    so network errors and 5xx/429 are retried; a 4xx is final. Only a
          //    confirmed activation counts as success — otherwise the webhook may
          //    still activate it, and the user is told so instead of a false "upgraded".
          setVerifyingPlan(planKey)
          let verified = false
          for (let attempt = 0; attempt < 3 && !verified; attempt++) {
            if (attempt > 0) await new Promise((r) => setTimeout(r, 1500 * attempt))
            try {
              await apiFetch('/api/payment/verify', {
                method: 'POST',
                json: {
                  paymentId:  response.razorpay_payment_id,
                  orderId:    response.razorpay_order_id,
                  signature:  response.razorpay_signature,
                  plan:       planKey,
                  interval:   billing,
                },
              })
              verified = true
              break
            } catch (err) {
              // A 4xx is final; network errors, 5xx and 429 are retried.
              if (err instanceof ApiError && err.status < 500 && err.status !== 429) break
            }
          }
          if (!verified) {
            track('checkout_failed', { plan: planKey, interval: billing, stage: 'verify' })
            setVerifyingPlan(null)
            setPendingActivation(planKey)
            setCheckoutLoading(null)
            setFailedPlan(planKey)
            setCheckoutError(t('errors.verifyPending', { paymentId: response.razorpay_payment_id }))
            return
          }
          track('checkout_completed', { plan: planKey, interval: billing, currency })
          // Full reload on purpose: the account page must render with the refreshed session plan.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.href = '/account?upgraded=1'
        },
        modal: {
          ondismiss: () => {
            setCheckoutLoading(null)
            // The user closed the modal after a failed attempt: offer the team's help.
            if (paymentFailureRef.current) {
              track('checkout_failed', { plan: planKey, interval: billing, stage: 'payment' })
              setCheckoutError(paymentFailureRef.current)
              setFailedPlan(planKey)
            }
          },
        },
      })
      rzp.on('payment.failed', (response: unknown) => {
        const err = response as { error?: { description?: string; reason?: string } }
        paymentFailureRef.current = err?.error?.description || t('errors.paymentIncomplete')
      })
      rzp.open()

    } catch (err) {
      track('checkout_failed', { plan: planKey, interval: billing, stage: 'order' })
      setCheckoutError(err instanceof Error ? err.message : t('errors.paymentFailed'))
      setFailedPlan(planKey)
      setCheckoutLoading(null)
    }
  }

  return {
    router,
    t,
    session,
    billing,
    setBilling,
    renewablePlan,
    renewEndsLabel,
    openFaq,
    setOpenFaq,
    checkoutLoading,
    setCheckoutLoading,
    checkoutError,
    setCheckoutError,
    failedPlan,
    setFailedPlan,
    verifyingPlan,
    setVerifyingPlan,
    pendingActivation,
    setPendingActivation,
    highlightPlan,
    setHighlightPlan,
    couponCode,
    setCouponCode,
    appliedCoupon,
    setAppliedCoupon,
    couponLoading,
    setCouponLoading,
    couponMessage,
    setCouponMessage,
    runtimePrices,
    runtimeUsdPrices,
    internationalEnabled,
    currency,
    setCurrency,
    help,
    setHelp,
    paymentFailureRef,
    faqItems,
    openHelp,
    symbol,
    planMinor,
    chooseCurrency,
    currentPlan,
    PLAN_RANK,
    applyCoupon,
    removeCoupon,
    handleSubscribe,
  }
}

export type PricingPageState = ReturnType<typeof usePricingPage>
