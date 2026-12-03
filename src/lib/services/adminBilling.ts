import { z } from 'zod'
import connectDB from '@/lib/db/mongodb'
import { defaultUsdPrices, getOrCreateBillingConfig } from '@/lib/services/billingConfig'
import { Subscription } from '@/lib/db/models/Subscription'
import { logAdminAction } from '@/lib/services/adminAudit'
import { findDuplicateCouponCodes } from '@/lib/admin/guards'
import type { AdminSessionUser } from '@/lib/services/adminAuth'
import { RouteError } from '@/lib/api/errors'

const CouponSchema = z.object({
  code: z.string().trim().min(2).max(50),
  description: z.string().trim().max(140).default(''),
  type: z.enum(['percent', 'fixed']),
  value: z.coerce.number().positive(),
  active: z.coerce.boolean().default(true),
  newUsersOnly: z.coerce.boolean().default(false),
  allowedUserEmails: z.array(z.string().email()).default([]),
  expiresAt: z.union([z.string(), z.null()]).optional(),
  maxRedemptions: z.coerce.number().int().positive().nullable().optional(),
  redeemedCount: z.coerce.number().int().nonnegative().default(0),
  plans: z.array(z.enum(['gold', 'platinum'])).default(['gold', 'platinum']),
  intervals: z.array(z.enum(['monthly', 'yearly'])).default(['monthly', 'yearly']),
})

// Dollars with up to two decimals, e.g. 4.99.
const usdAmount = z.coerce.number().positive().max(10_000)
  .refine(v => Math.abs(Math.round(v * 100) - v * 100) < 1e-6, 'USD prices can have at most 2 decimals')

export const BillingUpdateSchema = z.object({
  offersEnabled: z.coerce.boolean().default(true),
  internationalEnabled: z.coerce.boolean().optional(),
  usdPrices: z.object({
    gold: z.object({ monthly: usdAmount, yearly: usdAmount }),
    platinum: z.object({ monthly: usdAmount, yearly: usdAmount }),
  }).optional(),
  prices: z.object({
    gold: z.object({
      monthly: z.coerce.number().int().positive(),
      yearly: z.coerce.number().int().positive(),
    }),
    platinum: z.object({
      monthly: z.coerce.number().int().positive(),
      yearly: z.coerce.number().int().positive(),
    }),
  }),
  coupons: z.array(CouponSchema).default([]),
})

function toPaise(amountInRupees: number): number {
  return Math.round(amountInRupees * 100)
}

type SubForTotals = { amount: number; interval: string; currency?: string }

/** Sums active subscriptions per currency, since INR and USD amounts cannot be added. */
function totalsByCurrency(subs: SubForTotals[], currency: 'INR' | 'USD') {
  const matching = subs.filter(s => (s.currency ?? 'INR') === currency)
  return {
    count: matching.length,
    valueMinor: matching.reduce((sum, s) => sum + (s.amount || 0), 0),
    mrrMinor: matching.reduce((sum, s) => sum + (s.interval === 'yearly' ? s.amount / 12 : s.amount), 0),
  }
}

function formatDayKey(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function getWeekStart(date: Date): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const day = d.getUTCDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setUTCDate(d.getUTCDate() + diff)
  return d
}

export async function getBilling() {
  await connectDB()
  const billingConfig = await getOrCreateBillingConfig()
  const activeSubscriptions = await Subscription.find({ status: 'active' }).select('amount interval currency events').lean()

  const subsForTotals = activeSubscriptions as unknown as SubForTotals[]
  const inrTotals = totalsByCurrency(subsForTotals, 'INR')
  const usdTotals = totalsByCurrency(subsForTotals, 'USD')
  const activeSubscriptionValuePaise = inrTotals.valueMinor
  const mrrEstimatePaise = inrTotals.mrrMinor

  // Discount analytics stay in INR: fixed coupons are INR-only.
  const inrSubscriptions = activeSubscriptions.filter(s => (s.currency ?? 'INR') === 'INR')
  const totalDiscountPaise = inrSubscriptions.reduce((sum, s) => {
    const evt = (s.events || []).find((e: { type: string }) => e.type === 'payment.verified')
    const discount = Number((evt?.payload as Record<string, unknown>)?.discountAmount || 0)
    return sum + (Number.isFinite(discount) ? discount : 0)
  }, 0)

  const couponStats = (billingConfig.coupons || []).map(c => ({
    code: c.code,
    redeemedCount: c.redeemedCount,
    estimatedDiscountPaise: c.type === 'percent'
      ? null
      : c.redeemedCount * Math.round(c.value * 100),
  }))

  const dailyMap = new Map<string, { redemptions: number; discountPaise: number }>()
  const weeklyMap = new Map<string, { redemptions: number; discountPaise: number }>()
  const now = new Date()
  const dailyLookback = new Date(now)
  dailyLookback.setUTCDate(dailyLookback.getUTCDate() - 29)
  const weeklyLookback = new Date(now)
  weeklyLookback.setUTCDate(weeklyLookback.getUTCDate() - (7 * 11))

  for (const s of inrSubscriptions) {
    const evt = (s.events || []).find((e: { type: string }) => e.type === 'payment.verified')
    if (!evt) continue
    const payload = (evt.payload as Record<string, unknown>) || {}
    const couponCode = String(payload.couponCode || '').trim()
    if (!couponCode) continue
    const at = evt.receivedAt ? new Date(evt.receivedAt) : null
    if (!at || Number.isNaN(at.getTime())) continue
    const discountPaise = Number(payload.discountAmount || 0)
    const validDiscountPaise = Number.isFinite(discountPaise) ? Math.max(0, discountPaise) : 0

    if (at >= dailyLookback) {
      const dayKey = formatDayKey(at)
      const prev = dailyMap.get(dayKey) || { redemptions: 0, discountPaise: 0 }
      dailyMap.set(dayKey, { redemptions: prev.redemptions + 1, discountPaise: prev.discountPaise + validDiscountPaise })
    }
    if (at >= weeklyLookback) {
      const weekKey = formatDayKey(getWeekStart(at))
      const prev = weeklyMap.get(weekKey) || { redemptions: 0, discountPaise: 0 }
      weeklyMap.set(weekKey, { redemptions: prev.redemptions + 1, discountPaise: prev.discountPaise + validDiscountPaise })
    }
  }

  const dailyRedemptions = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, value]) => ({ date, ...value }))
  const weeklyRedemptions = Array.from(weeklyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([weekStart, value]) => ({ weekStart, ...value }))

  return {
    billing: billingConfig,
    analytics: {
      activeSubscriptionValuePaise,
      mrrEstimatePaise,
      usd: {
        activeSubscriptions: usdTotals.count,
        activeSubscriptionValueCents: usdTotals.valueMinor,
        mrrEstimateCents: usdTotals.mrrMinor,
      },
      totalDiscountPaise,
      couponStats,
      dailyRedemptions,
      weeklyRedemptions,
    },
  }
}

export async function updateBilling(admin: AdminSessionUser, body: z.output<typeof BillingUpdateSchema>) {
  const payload = body
  const duplicateCode = findDuplicateCouponCodes(payload.coupons.map(c => c.code))
  if (duplicateCode) {
    throw new RouteError(400, `Duplicate coupon code: ${duplicateCode}`)
  }

  const normalizedCoupons = payload.coupons.map(c => ({
    ...c,
    code: c.code.trim().toUpperCase(),
    allowedUserEmails: (c.allowedUserEmails || []).map(email => email.toLowerCase()),
    expiresAt: c.expiresAt ? new Date(c.expiresAt) : null,
    plans: (c.plans?.length ? c.plans : ['gold', 'platinum']) as Array<'gold' | 'platinum'>,
    intervals: (c.intervals?.length ? c.intervals : ['monthly', 'yearly']) as Array<'monthly' | 'yearly'>,
  }))

  await connectDB()
  const billingConfig = await getOrCreateBillingConfig()
  billingConfig.offersEnabled = payload.offersEnabled
  billingConfig.prices.gold.monthly = payload.prices.gold.monthly
  billingConfig.prices.gold.yearly = payload.prices.gold.yearly
  billingConfig.prices.gold.monthlyPaise = toPaise(payload.prices.gold.monthly)
  billingConfig.prices.gold.yearlyPaise = toPaise(payload.prices.gold.yearly)

  billingConfig.prices.platinum.monthly = payload.prices.platinum.monthly
  billingConfig.prices.platinum.yearly = payload.prices.platinum.yearly
  billingConfig.prices.platinum.monthlyPaise = toPaise(payload.prices.platinum.monthly)
  billingConfig.prices.platinum.yearlyPaise = toPaise(payload.prices.platinum.yearly)

  if (payload.internationalEnabled !== undefined) {
    billingConfig.internationalEnabled = payload.internationalEnabled
  }
  if (payload.usdPrices) {
    const toCents = (dollars: number) => Math.round(dollars * 100)
    billingConfig.usdPrices = {
      gold: {
        monthly: payload.usdPrices.gold.monthly,
        yearly: payload.usdPrices.gold.yearly,
        monthlyCents: toCents(payload.usdPrices.gold.monthly),
        yearlyCents: toCents(payload.usdPrices.gold.yearly),
      },
      platinum: {
        monthly: payload.usdPrices.platinum.monthly,
        yearly: payload.usdPrices.platinum.yearly,
        monthlyCents: toCents(payload.usdPrices.platinum.monthly),
        yearlyCents: toCents(payload.usdPrices.platinum.yearly),
      },
    }
  } else if (!billingConfig.usdPrices?.gold?.monthlyCents) {
    billingConfig.usdPrices = defaultUsdPrices()
  }

  billingConfig.coupons = normalizedCoupons as typeof billingConfig.coupons
  await billingConfig.save()

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: 'billing.update',
    targetType: 'billing',
    targetId: 'default',
    metadata: {
      offersEnabled: payload.offersEnabled,
      internationalEnabled: billingConfig.internationalEnabled,
      usdPrices: payload.usdPrices ?? null,
      couponCount: normalizedCoupons.length,
    },
  })

  return { billing: billingConfig }
}
