// ─────────────────────────────────────────────────────────────
//  src/lib/services/milan.ts
//  Saved Kundali Milan matches: list, save (with the plan's library cap),
//  open and delete. Server only (MongoDB). Every query is scoped to userId.
//  Routes: /api/milan/{list,save,[id]}
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { KundaliMilan } from '@/lib/db/models/KundaliMilan'
import { RouteError } from '@/lib/api/errors'
import { regexFromSearch } from '@/lib/security/sanitize'
import { getChartSaveLimit, getEffectivePlan } from '@/lib/subscription/entitlements'
import { isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE } from '@/lib/validation/timezone'

/** Fields a library card shows. */
const LIBRARY_FIELDS =
  'name gunaTotal roleA roleB personA.name personA.birthDate personA.birthPlace personB.name personB.birthDate personB.birthPlace createdAt'

export const MilanListQuerySchema = z.object({
  page:  z.coerce.number().int().min(1).max(10_000).catch(1),
  limit: z.coerce.number().int().min(1).catch(24).transform((n) => Math.min(50, n)),
  q:     z.string().catch('').transform((s) => s.trim().slice(0, 80)),
})

const PersonSchema = z.object({
  name:       z.string().trim().min(1).max(100),
  birthDate:  z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  birthTime:  z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  birthPlace: z.string().trim().min(1).max(200),
  latitude:   z.number().min(-90).max(90),
  longitude:  z.number().min(-180).max(180),
  timezone:   z.string().trim().min(1).max(80).refine(isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE),
  gender:     z.enum(['male', 'female', 'other']).default('other'),
  settings:   z.record(z.string(), z.unknown()).optional(),
})

export const SaveMilanSchema = z.object({
  name:       z.string().trim().min(1).max(120).optional(),
  roleA:      z.enum(['boy', 'girl']),
  roleB:      z.enum(['boy', 'girl']),
  ganaSchool: z.enum(['classical', 'parampara']).default('classical'),
  gunaTotal:  z.number().min(0).max(36),
  personA:    PersonSchema,
  personB:    PersonSchema,
})

type Person = z.infer<typeof PersonSchema>

function personForStore(person: Person) {
  return {
    ...person,
    birthTime: person.birthTime.length === 5 ? `${person.birthTime}:00` : person.birthTime,
    settings: person.settings ?? {},
  }
}

/** The owner's matches, newest first, optionally filtered by name. */
export async function listMilans(userId: string, { page, limit, q }: z.output<typeof MilanListQuerySchema>) {
  const filter: Record<string, unknown> = { userId }
  const name = regexFromSearch(q)
  if (name) filter.name = name

  await connectDB()
  const [milans, total] = await Promise.all([
    KundaliMilan.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select(LIBRARY_FIELDS).lean(),
    KundaliMilan.countDocuments(filter),
  ])
  return { milans, pagination: { page, limit, total, pages: Math.ceil(total / limit) } }
}

/** Saves a match. Same library caps as charts: Free 20, Gold 200, Platinum unlimited. */
export async function saveMilan(userId: string, input: z.output<typeof SaveMilanSchema>) {
  await connectDB()
  const user = await User.findById(userId).select('plan planExpiresAt').lean<{ plan?: string; planExpiresAt?: Date | null }>()
  const limit = getChartSaveLimit(user?.plan, user?.planExpiresAt)

  if (Number.isFinite(limit) && (await KundaliMilan.countDocuments({ userId })) >= limit) {
    const free = getEffectivePlan(user?.plan, user?.planExpiresAt) === 'free'
    throw new RouteError(
      403,
      free
        ? 'Free plan allows up to 20 saved Kundali Milan matches. Upgrade to Gold for 200.'
        : 'Gold plan allows up to 200 saved Kundali Milan matches. Upgrade to Platinum for unlimited.',
      { limitReached: true },
    )
  }

  const { roleA, roleB, ganaSchool, gunaTotal, personA, personB } = input
  const milan = await KundaliMilan.create({
    userId,
    name: input.name?.trim() || `${personA.name} & ${personB.name}`.slice(0, 120),
    roleA,
    roleB,
    ganaSchool,
    gunaTotal,
    personA: personForStore(personA),
    personB: personForStore(personB),
  })
  return milan._id.toString()
}

/** One match the user owns, or null. */
export async function getMilan(userId: string, id: string) {
  await connectDB()
  return KundaliMilan.findOne({ _id: id, userId }).lean()
}

/** Deletes a match the user owns; false when there was none. */
export async function deleteMilan(userId: string, id: string) {
  await connectDB()
  const { deletedCount } = await KundaliMilan.deleteOne({ _id: id, userId })
  return deletedCount > 0
}
