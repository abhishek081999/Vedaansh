// ─────────────────────────────────────────────────────────────
//  src/lib/services/account.ts
//  The signed-in user's own account: profile, personal chart,
//  preferences and branding, plan and subscription. Server only.
//  Routes: /api/user/me, /api/user/subscription(/cancel)
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { Chart } from '@/lib/db/models/Chart'
import { LOCALES } from '@/i18n/config'
import { getEffectivePlanForUserId } from '@/lib/security/planAccess'
import { brandLogoSchema } from '@/lib/security/validation'
import { cancelSubscriptionAtPeriodEnd, getActiveSubscription } from '@/lib/services/accountLifecycle'
import { RouteError } from '@/lib/api/errors'
import {
  AYANAMSHA_NAMES,
  HOUSE_SYSTEM_NAMES,
  type AyanamshaMode,
  type HouseSystem,
} from '@/types/astrology'

const AYANAMSHA_MODES = Object.keys(AYANAMSHA_NAMES) as [AyanamshaMode, ...AyanamshaMode[]]
const HOUSE_SYSTEMS = Object.keys(HOUSE_SYSTEM_NAMES) as [HouseSystem, ...HouseSystem[]]

/** An unknown preference value is dropped (not written), so one stale value can't block the save. */
const pref = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined)

const trimmed = (value: unknown) => (typeof value === 'string' ? value.trim() : value)

const PreferencesPatchSchema = z.object({
  defaultAyanamsha:   pref(z.enum(AYANAMSHA_MODES)),
  defaultChartStyle:  pref(z.enum(['south', 'north', 'circle', 'sarvatobhadra'])),
  defaultHouseSystem: pref(z.enum(HOUSE_SYSTEMS)),
  defaultNodeMode:    pref(z.enum(['mean', 'true'])),
  karakaScheme:       pref(z.union([z.literal(7), z.literal(8)])),
  // Only locales the app ships (en, hi); the model type still lists sa/ru, which nothing renders.
  language:           pref(z.enum(LOCALES)),
  showDegrees:        pref(z.boolean()),
  showNakshatra:      pref(z.boolean()),
  showKaraka:         pref(z.boolean()),
})

const PREFERENCE_KEYS = Object.keys(PreferencesPatchSchema.shape) as (keyof typeof PreferencesPatchSchema.shape)[]

export const UserPatchSchema = PreferencesPatchSchema.extend({
  name:      z.preprocess(trimmed, z.string().transform((v) => v.slice(0, 100)).optional().catch(undefined)),
  brandName: z.preprocess(trimmed, z.string().transform((v) => v.slice(0, 100)).nullable().optional()),
  // Checked only for Platinum (the only plan that writes it) — see brandLogoSchema.
  brandLogo: z.unknown().optional(),
})

export type UserPatch = z.output<typeof UserPatchSchema>

/** Fields the account page, home and chart style read. Tokens, payment ids and the password hash never leave the server. */
const PROFILE_FIELDS =
  'name email image role plan planExpiresAt preferences brandName brandLogo defaultChartId emailVerified createdAt'

type PersonalChartDoc = {
  _id?: { toString(): string }
  name?: string; birthDate?: string; birthTime?: string; birthPlace?: string
  latitude?: number; longitude?: number; timezone?: string
  gender?: string; settings?: unknown; tags?: unknown
}

/** Profile, whether a password is set, and the personal chart (the default chart, else the one marked personal). Null when the user is gone. */
export async function getAccount(userId: string) {
  await connectDB()
  const doc = await User.findById(userId).select(`${PROFILE_FIELDS} +passwordHash`).lean<{
    passwordHash?: string | null
    defaultChartId?: unknown
    [key: string]: unknown
  }>()
  if (!doc) return null
  const { passwordHash, ...user } = doc

  const personalChart = user.defaultChartId
    ? await Chart.findOne({ _id: user.defaultChartId, userId }).lean<PersonalChartDoc>()
    : await Chart.findOne({ userId, isPersonal: true }).lean<PersonalChartDoc>()

  return {
    user,
    hasPassword: Boolean(passwordHash),
    personalChart: personalChart ? {
      chartId:    personalChart._id?.toString(),
      name:       personalChart.name,
      birthDate:  personalChart.birthDate,
      birthTime:  personalChart.birthTime,
      birthPlace: personalChart.birthPlace,
      latitude:   personalChart.latitude,
      longitude:  personalChart.longitude,
      timezone:   personalChart.timezone,
      gender:     personalChart.gender,
      settings:   personalChart.settings,
      tags:       Array.isArray(personalChart.tags) ? personalChart.tags : [],
    } : null,
  }
}

/** Writes the given preferences and name; brand name and logo only for Platinum (plan from MongoDB). */
export async function updateAccount(userId: string, body: UserPatch): Promise<void> {
  const update: Record<string, unknown> = {}
  for (const key of PREFERENCE_KEYS) {
    if (body[key] !== undefined) update[`preferences.${key}`] = body[key]
  }
  if (body.name) update['name'] = body.name

  await connectDB()
  if ((await getEffectivePlanForUserId(userId)) === 'platinum') {
    if (body.brandName !== undefined) update['brandName'] = body.brandName || null
    if (body.brandLogo !== undefined) {
      const logo = brandLogoSchema.safeParse(body.brandLogo)
      if (!logo.success) {
        throw new RouteError(400, logo.error.issues[0]?.message ?? 'Invalid logo link', { code: 'invalid_logo' })
      }
      update['brandLogo'] = logo.data || null
    }
  }

  if (Object.keys(update).length === 0) throw new RouteError(400, 'No valid fields to update')
  await User.findByIdAndUpdate(userId, { $set: update })
}

/** Stored plan, its expiry and the active paid subscription. Null when the user is gone. */
export async function getSubscription(userId: string) {
  await connectDB()
  const user = await User.findById(userId).select('plan planExpiresAt').lean<{ plan: string; planExpiresAt: Date | null }>()
  if (!user) return null
  return { plan: user.plan, planExpiresAt: user.planExpiresAt, subscription: await getActiveSubscription(userId) }
}

/** Stops renewal at the end of the paid period. Null when there is no active paid subscription. */
export function cancelRenewal(userId: string) {
  return cancelSubscriptionAtPeriodEnd(userId)
}
