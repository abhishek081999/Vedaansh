import { Types } from 'mongoose'
import { z } from 'zod'
import { RouteError } from '@/lib/api/defineRoute'
import connectDB from '@/lib/db/mongodb'
import { Client } from '@/lib/db/models/Client'
import { NumerologyReading } from '@/lib/db/models/NumerologyReading'
import { User } from '@/lib/db/models/User'
import { buildNumerologyCore, getBhagyank, getMoolank, parseBirthDate } from '@/lib/engine/numerology/calc'
import { buildNumerologyIcs, buildNumerologyYear } from '@/lib/engine/numerology/calendar'
import { buildClientNumerologyNote, pickClientRemedies } from '@/lib/engine/numerology/clientSummary'
import { buildNumerologyPremium, buildNumerologyReport } from '@/lib/engine/numerology/report'
import { getChartSaveLimit, getEffectivePlan } from '@/lib/subscription/entitlements'
import type { Gender } from '@/types/astrology'

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const personName = z.string().trim().max(120)
const gender = z.enum(['male', 'female', 'other'])

export const CalendarQuerySchema = z.object({
  birthDate: isoDate,
  year: z.coerce.number().int().min(1900).max(2100),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  tz: z.string().min(1).max(64).refine(tz => {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: tz })
      return true
    } catch {
      return false
    }
  }, 'Unknown timezone'),
  include: z.enum(['highlights', 'all']).default('highlights'),
  name: z.string().trim().max(80).optional(),
})

export const PremiumNumerologySchema = z.object({
  birthDate: isoDate,
  name: personName.optional(),
  gender: gender.optional(),
  system: z.enum(['chaldean', 'pythagorean']).optional(),
  today: isoDate.optional(),
  lang: z.enum(['en', 'hi']).optional(),
})

export const SaveToClientSchema = z.object({
  clientId: z.string().refine(id => Types.ObjectId.isValid(id), 'Invalid client id'),
  name: personName.optional(),
  includeRemedies: z.boolean().default(false),
  today: isoDate.optional(),
})

export const SaveReadingSchema = z.object({
  label: personName.optional(),
  personName: personName.default(''),
  birthDate: isoDate,
  gender: gender.default('other'),
  friendshipMode: z.enum(['bphs', 'indian']).default('bphs'),
})

export async function buildCalendar({ birthDate, year, lat, lng, tz, include, name }: z.output<typeof CalendarQuerySchema>) {
  const birth = parseBirthDate(birthDate)
  if (!birth) throw new RouteError(400, 'Invalid date of birth')
  // Only the calendar needs the native ephemeris.
  const { tithiAtSunrise } = await import('@/lib/engine/numerology/tithiAtSunrise')
  const days = buildNumerologyYear({
    year, birth, moolank: getMoolank(birth.day).value, bhagyank: getBhagyank(birth).value,
    tithiFor: iso => tithiAtSunrise(iso, lat, lng, tz),
  })
  return buildNumerologyIcs(days, {
    calName: `Numerology ${year}${name ? ` — ${name}` : ''}`,
    include, uidKey: birthDate.replace(/-/g, ''),
  })
}

export function premiumReading({ birthDate, name, gender, system, today, lang }: z.output<typeof PremiumNumerologySchema>) {
  const todayDate = today ? parseBirthDate(today) : null
  if (today && !todayDate) throw new RouteError(400, 'Invalid today date')
  const core = buildNumerologyCore({ birthDate, name: name || undefined, gender, system, today: todayDate ?? undefined, lang })
  if (!core) throw new RouteError(400, 'Invalid date of birth')
  return buildNumerologyPremium(core, lang ?? 'en')
}

/** Free teaser of the Gold layer: this year's theme and today's colours; the rest stays Gold. */
export interface NumerologyPremiumPreview {
  preview: true
  annual: { personalYear: number; theme: string; overview: string }
  wearToday: { colors: string[]; avoid: string[]; metal: string }
}

export function premiumPreview(input: z.output<typeof PremiumNumerologySchema>): NumerologyPremiumPreview {
  const { predictions, remedies } = premiumReading(input)
  const { personalYear, theme, overview } = predictions.annual
  return { preview: true, annual: { personalYear, theme, overview }, wearToday: remedies.wearToday }
}

export async function saveToClient(userId: string, input: z.output<typeof SaveToClientSchema>) {
  await connectDB()
  const filter = { _id: input.clientId, userId }
  const client = await Client.findOne(filter).select('name birthDate gender remedies.title')
    .lean<{ name: string; birthDate: string; gender?: Gender; remedies?: { title: string }[] }>()
  if (!client) throw new RouteError(404, 'Client not found')
  const name = input.name || client.name
  const report = buildNumerologyReport({
    birthDate: client.birthDate, name, gender: client.gender,
    today: (input.today && parseBirthDate(input.today)) || undefined,
  })
  if (!report) throw new RouteError(422, 'Client birth date is invalid')
  const remedies = input.includeRemedies ? pickClientRemedies(report, (client.remedies ?? []).map(r => r.title)) : []
  const now = new Date()
  const result = await Client.updateOne(filter, {
    $push: {
      notes: { content: buildClientNumerologyNote(report, name), category: 'prediction', createdAt: now },
      ...(remedies.length ? { remedies: { $each: remedies.map(r => ({
        title: r.title, description: `${r.detail} (numerology · ${r.priority})`,
        status: 'suggested', prescribedAt: now,
      })) } } : {}),
    },
  })
  if (!result.matchedCount) throw new RouteError(404, 'Client not found')
  return { noteAdded: true, remediesAdded: remedies.length }
}

export async function listReadings(userId: string, searchParams: URLSearchParams) {
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') ?? '24', 10) || 24))
  const q = (searchParams.get('q') ?? '').trim().slice(0, 80)
  const filter: Record<string, unknown> = { userId }
  if (q) {
    const rx = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }
    filter.$or = [{ label: rx }, { personName: rx }]
  }
  await connectDB()
  const [readings, total] = await Promise.all([
    NumerologyReading.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
      .select('label personName birthDate gender moolank bhagyank namank createdAt').lean(),
    NumerologyReading.countDocuments(filter),
  ])
  return { readings, pagination: { page, limit, total, pages: Math.ceil(total / limit) } }
}

export async function saveReading(userId: string, input: z.output<typeof SaveReadingSchema>) {
  const { personName, birthDate, gender, friendshipMode } = input
  const core = buildNumerologyCore({ birthDate, name: personName || undefined, gender })
  if (!core) throw new RouteError(422, 'Invalid date of birth')
  await connectDB()
  const user = await User.findById(userId).select('plan planExpiresAt').lean<{ plan?: string; planExpiresAt?: Date | null }>()
  const limit = getChartSaveLimit(user?.plan, user?.planExpiresAt)
  if (Number.isFinite(limit) && await NumerologyReading.countDocuments({ userId }) >= limit) {
    throw new RouteError(403, getEffectivePlan(user?.plan, user?.planExpiresAt) === 'free'
      ? 'Free plan allows up to 20 saved numerology readings. Upgrade to Gold for 200.'
      : 'Gold plan allows up to 200 saved numerology readings. Upgrade to Platinum for unlimited.', { limitReached: true })
  }
  const label = input.label || personName || `Reading · ${birthDate}`
  const reading = await NumerologyReading.create({
    userId, label, personName, birthDate, gender, friendshipMode,
    moolank: core.moolank.value, bhagyank: core.bhagyank.value, namank: core.name?.value ?? null,
  })
  return reading._id.toString()
}

export async function getReading(userId: string, id: string) {
  await connectDB()
  const reading = await NumerologyReading.findOne({ _id: id, userId })
    .select('label personName birthDate gender friendshipMode createdAt').lean()
  if (!reading) throw new RouteError(404, 'Reading not found')
  return reading
}

export async function deleteReading(userId: string, id: string) {
  await connectDB()
  const deleted = await NumerologyReading.deleteOne({ _id: id, userId })
  if (!deleted.deletedCount) throw new RouteError(404, 'Reading not found')
}
