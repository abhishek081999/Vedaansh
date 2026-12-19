// ─────────────────────────────────────────────────────────────
//  src/lib/services/payment.ts
//  Checkout, verify, manual payment requests, public pricing and
//  coupon checks. Server only (Mongo + Razorpay).
//  Routes: /api/payment/{checkout,verify,request},
//          /api/subscription/{pricing,coupon/validate}
// ─────────────────────────────────────────────────────────────

import crypto from 'crypto'
import Razorpay from 'razorpay'
import { z } from 'zod'
import { RouteError } from '@/lib/api/errors'
import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { Subscription } from '@/lib/db/models/Subscription'
import {
  PaymentRequest,
  PAYMENT_REQUEST_METHODS,
  PAYMENT_REQUEST_REASONS,
} from '@/lib/db/models/PaymentRequest'
import { sendPaymentRequestReceivedEmail, sendPaymentRequestTeamEmail } from '@/lib/email'
import { LEGAL_CONTACT } from '@/lib/legal/content'
import { engineLangFromRequest } from '@/lib/requestLang'
import { logSecurityEvent } from '@/lib/security/events'
import { recordPaymentEvent } from '@/lib/services/paymentEvents'
import { redactForLog } from '@/lib/security/safeLog'
import { activatePayment } from '@/lib/services/activation'
import {
  areOffersEnabled,
  computeDiscount,
  getApplicableCoupon,
  getOrCreateBillingConfig,
  getPlanAmountMinor,
  isInternationalEnabled,
} from '@/lib/services/billingConfig'
import { isDowngradePurchase, parsePaymentMetadata } from '@/lib/subscription/paymentRules'

// ── Schemas ──────────────────────────────────────────────────

export const CheckoutSchema = z.object({
  plan:     z.enum(['gold', 'platinum']),
  interval: z.enum(['monthly', 'yearly']),
  couponCode: z.string().trim().max(50).optional(),
  currency: z.enum(['INR', 'USD']).default('INR'),
})

export const VerifySchema = z.object({
  paymentId: z.string().min(1),
  orderId:   z.string().min(1),
  signature: z.string().min(1),
})

export const PaymentRequestSchema = z.object({
  plan: z.enum(['gold', 'platinum']),
  interval: z.enum(['monthly', 'yearly']),
  currency: z.enum(['INR', 'USD']).default('USD'),
  country: z.string().trim().max(60).default(''),
  method: z.enum(PAYMENT_REQUEST_METHODS),
  reason: z.enum(PAYMENT_REQUEST_REASONS).default('other'),
  message: z.string().trim().max(1000).default(''),
  failureNote: z.string().trim().max(300).default(''),
})

export const ValidateCouponSchema = z.object({
  couponCode: z.string().trim().min(1).max(50),
  interval: z.enum(['monthly', 'yearly']),
  currency: z.enum(['INR', 'USD']).default('INR'),
})

/** Open requests updated within this window are edited in place instead of creating another one. */
const DEDUPE_WINDOW_MS = 24 * 60 * 60 * 1000

// ── Razorpay ─────────────────────────────────────────────────

let rzp: Razorpay | null = null
function getRazorpay(): Razorpay {
  if (!rzp) {
    const keyId     = process.env.RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET
    if (!keyId || !keySecret) {
      throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set')
    }
    rzp = new Razorpay({ key_id: keyId, key_secret: keySecret })
  }
  return rzp
}

function razorpayErrorDescription(err: unknown): string {
  const e = err as { error?: { description?: unknown } } | null
  return typeof e?.error?.description === 'string' ? e.error.description : ''
}

function signatureMatches(expected: string, signature: string): boolean {
  const a = Buffer.from(expected)
  const b = Buffer.from(signature)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

function teamRecipients(): string[] {
  const configured = (process.env.PAYMENT_REQUEST_EMAIL || '')
    .split(',')
    .map(e => e.trim())
    .filter(Boolean)
  return configured.length ? configured : [LEGAL_CONTACT.support, LEGAL_CONTACT.primary]
}

// ── Pricing (public) ─────────────────────────────────────────

export async function getPublicPricing() {
  await connectDB()
  const billingConfig = await getOrCreateBillingConfig()
  return {
    prices: billingConfig.prices,
    usdPrices: billingConfig.usdPrices,
    internationalEnabled: isInternationalEnabled(billingConfig),
  }
}

// ── Coupon validate (optional auth) ──────────────────────────

export async function validateCoupon(
  userId: string | undefined,
  input: z.output<typeof ValidateCouponSchema>,
) {
  const { couponCode, interval, currency } = input
  await connectDB()

  const billingConfig = await getOrCreateBillingConfig()
  if (!areOffersEnabled(billingConfig)) {
    throw new RouteError(400, 'Offers are currently disabled in admin settings')
  }

  let userContext: { email?: string; isNewUser?: boolean } | undefined
  if (userId) {
    const user = await User.findById(userId).select('email').lean<{ email?: string }>()
    const hasAnySubscription = await Subscription.exists({ userId })
    userContext = { email: user?.email, isNewUser: !hasAnySubscription }
  }

  const plans = ['gold', 'platinum'] as const
  const discounts: Record<string, {
    valid: boolean
    baseAmountPaise: number
    discountPaise: number
    finalAmountPaise: number
    type?: 'percent' | 'fixed'
    value?: number
  }> = {}

  for (const plan of plans) {
    const baseAmountPaise = getPlanAmountMinor(billingConfig, currency, plan, interval)
    const coupon = getApplicableCoupon(
      billingConfig.coupons,
      couponCode,
      plan,
      interval,
      userContext,
      new Date(),
      currency,
    )
    const { discountPaise, finalAmountPaise } = computeDiscount(baseAmountPaise, coupon)
    discounts[plan] = {
      valid: !!coupon,
      baseAmountPaise,
      discountPaise,
      finalAmountPaise,
      type: coupon?.type,
      value: coupon?.value,
    }
  }

  // One response for every unusable code, so the endpoint cannot be used to
  // learn which codes exist (inactive, used up, new-subscriber-only, …).
  const anyValid = plans.some(plan => discounts[plan].valid)
  if (!anyValid) {
    throw new RouteError(400, 'Invalid coupon code', { code: 'coupon_invalid' })
  }

  const couponMeta = billingConfig.coupons.find(c => c.code === couponCode.trim().toUpperCase())
  return {
    coupon: {
      code: couponMeta?.code ?? couponCode.trim().toUpperCase(),
      description: couponMeta?.description ?? '',
      type: couponMeta?.type,
      value: couponMeta?.value,
    },
    discounts,
  }
}

// ── Checkout ─────────────────────────────────────────────────

export async function createCheckoutOrder(userId: string, input: z.output<typeof CheckoutSchema>) {
  const { plan, interval, couponCode, currency } = input
  await connectDB()
  const billingConfig = await getOrCreateBillingConfig()
  if (currency !== 'INR' && !isInternationalEnabled(billingConfig)) {
    throw new RouteError(400, 'International payments are not available yet. Please contact support.')
  }
  // In the smallest unit of `currency`: paise for INR, cents for USD.
  const amountPaise = getPlanAmountMinor(billingConfig, currency, plan, interval)

  const user = await User.findById(userId)
  if (!user) throw new RouteError(404, 'User not found')
  if (isDowngradePurchase(user.plan, user.planExpiresAt, plan)) {
    throw new RouteError(409, 'Your Platinum plan already includes everything in Gold.')
  }

  const hasAnySubscription = await Subscription.exists({ userId })
  const coupon = areOffersEnabled(billingConfig)
    ? getApplicableCoupon(
        billingConfig.coupons,
        couponCode,
        plan,
        interval,
        { email: user.email, isNewUser: !hasAnySubscription },
        new Date(),
        currency,
      )
    : null
  const { discountPaise, finalAmountPaise } = computeDiscount(amountPaise, coupon)

  const razorpay = getRazorpay()

  let customerId = user.razorpayCustomerId
  if (!customerId) {
    try {
      const customer = await razorpay.customers.create({
        name:  user.name,
        email: user.email,
        fail_existing: 0,
      } as Parameters<typeof razorpay.customers.create>[0])
      customerId = customer.id
      await User.findByIdAndUpdate(user._id, { razorpayCustomerId: customerId })
    } catch (err) {
      console.error('[payment/checkout] Customer creation failed', err)
      // Non-blocking for now, continue with order
    }
  }

  let order: { id: string }
  try {
    order = await razorpay.orders.create({
      amount:   finalAmountPaise,
      currency,
      notes: {
        userId,
        plan,
        interval,
        currency,
        email:    user.email,
        couponCode: coupon?.code ?? '',
        baseAmount: String(amountPaise),
        discountAmount: String(discountPaise),
        finalAmount: String(finalAmountPaise),
      },
    })
  } catch (err) {
    await recordPaymentEvent({
      kind: 'checkout_failed', userId, plan, interval, amount: finalAmountPaise, currency,
      message: razorpayErrorDescription(err) || (err instanceof Error ? err.message : 'Order could not be created'),
    })
    if (currency === 'INR') throw err
    console.error('[payment/checkout] International order failed:', razorpayErrorDescription(err) || 'unknown')
    throw new RouteError(503, 'International payments are temporarily unavailable. Please try INR or contact support.')
  }

  await recordPaymentEvent({
    kind: 'checkout_created', userId, orderId: order.id, plan, interval, amount: finalAmountPaise, currency,
    message: coupon ? `Coupon ${coupon.code}` : undefined,
  })

  return {
    orderId:    order.id,
    amount:     finalAmountPaise,
    currency,
    keyId:      process.env.RAZORPAY_KEY_ID,
    planLabel:  plan === 'gold' ? 'Gold' : 'Platinum',
    userName:   user.name,
    userEmail:  user.email,
    coupon: coupon ? {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      discountPaise,
      baseAmountPaise: amountPaise,
      finalAmountPaise,
    } : null,
  }
}

// ── Verify ───────────────────────────────────────────────────

export async function verifyPayment(userId: string, input: z.output<typeof VerifySchema>) {
  const { paymentId, orderId, signature } = input

  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!secret) throw new Error('RAZORPAY_KEY_SECRET not set')

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')

  if (!signatureMatches(expectedSig, signature)) {
    logSecurityEvent('payment_verify_failed', redactForLog({ reason: 'signature_mismatch', orderId, paymentId }))
    await recordPaymentEvent({ kind: 'verify_failed', userId, orderId, paymentId, message: 'Signature did not match' })
    throw new RouteError(400, 'Payment verification failed')
  }

  const keyId = process.env.RAZORPAY_KEY_ID
  if (!keyId) throw new Error('Razorpay credentials not configured')
  const razorpay = new Razorpay({ key_id: keyId, key_secret: secret })
  let payment = await razorpay.payments.fetch(paymentId)

  if (!payment || payment.id !== paymentId || payment.order_id !== orderId) {
    throw new RouteError(400, 'Payment correlation failed')
  }
  if (payment.status !== 'captured' && payment.status !== 'authorized') {
    await recordPaymentEvent({ kind: 'verify_failed', userId, orderId, paymentId, message: `Payment status is ${payment.status}` })
    throw new RouteError(400, 'Payment not successful')
  }

  const metadata = parsePaymentMetadata(
    payment.notes as Record<string, unknown>,
    payment.amount,
    payment.currency,
  )
  if (!metadata.ok) throw new RouteError(400, metadata.error)
  if (metadata.data.userId !== userId) {
    throw new RouteError(403, 'User mismatch in payment metadata')
  }

  if (payment.status === 'authorized') {
    try {
      payment = await razorpay.payments.capture(paymentId, metadata.data.finalAmount, metadata.data.currency)
    } catch (err) {
      console.warn('[payment/verify] Capture failed, re-checking:', err instanceof Error ? err.message : 'unknown')
      payment = await razorpay.payments.fetch(paymentId)
    }
    if (payment.status !== 'captured') {
      throw new RouteError(409, 'Payment is still processing. Your plan will activate once it is confirmed.')
    }
  }

  const activated = await activatePayment(payment, 'payment.verified')
  if (!activated.ok) {
    await recordPaymentEvent({
      kind: 'activation_rejected', userId, orderId, paymentId, plan: metadata.data.plan, interval: metadata.data.interval,
      amount: payment.amount, currency: payment.currency, message: activated.error,
    })
    throw new RouteError(400, activated.error)
  }

  return { plan: activated.plan, expiresAt: activated.expiresAt }
}

// ── Manual payment request ───────────────────────────────────

export async function getOpenPaymentRequest(userId: string) {
  await connectDB()
  const open = await PaymentRequest.findOne({
    userId,
    status: { $in: ['pending', 'invoiced'] },
  })
    .sort({ createdAt: -1 })
    .select('plan interval currency method status createdAt')
    .lean()
  return { request: open ?? null }
}

export async function submitPaymentRequest(
  userId: string,
  input: z.output<typeof PaymentRequestSchema>,
  req: Request,
) {
  await connectDB()
  const user = await User.findById(userId).select('name email plan planExpiresAt preferences.language').lean<{
    name?: string
    email?: string
    plan?: string
    planExpiresAt?: Date | null
    preferences?: { language?: string }
  }>()
  if (!user?.email) throw new RouteError(404, 'User not found')
  if (isDowngradePurchase(user.plan, user.planExpiresAt, input.plan)) {
    throw new RouteError(409, 'Your Platinum plan already includes everything in Gold.')
  }
  const lang = engineLangFromRequest(req, user.preferences?.language)

  const fields = {
    plan: input.plan,
    interval: input.interval,
    currency: input.currency,
    country: input.country,
    method: input.method,
    reason: input.reason,
    message: input.message,
    failureNote: input.failureNote,
  }

  const recent = await PaymentRequest.findOneAndUpdate(
    {
      userId,
      status: 'pending',
      updatedAt: { $gt: new Date(Date.now() - DEDUPE_WINDOW_MS) },
    },
    { $set: fields },
    { returnDocument: 'after', sort: { createdAt: -1 } },
  ).lean<{ _id: unknown }>()

  if (recent) {
    return { requestId: String(recent._id), updated: true }
  }

  const created = await PaymentRequest.create({
    userId,
    email: user.email,
    name: user.name ?? '',
    ...fields,
    status: 'pending',
  })

  const emailData = {
    requestId: String(created._id),
    name: user.name ?? '',
    email: user.email,
    ...fields,
  }
  const [teamResult] = await Promise.all([
    sendPaymentRequestTeamEmail(teamRecipients(), emailData),
    sendPaymentRequestReceivedEmail(user.email, fields, lang),
  ])
  if (!teamResult.success) {
    console.error('[payment/request] Team notification email failed')
  }

  return { requestId: String(created._id), updated: false }
}
