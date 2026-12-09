// ─────────────────────────────────────────────────────────────
//  src/lib/services/clients.ts
//  Client CRM (Platinum). Server only: MongoDB and Swiss Ephemeris.
//  Every query is scoped to the consultant's userId. Routes in
//  src/app/api/clients/ only check access and call these.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import connectDB from '@/lib/db/mongodb'
import { Client } from '@/lib/db/models/Client'
import { calcVimshottari } from '@/lib/engine/dasha/vimshottari'
import { dateToJD, getPlanetPosition, SWISSEPH_IDS } from '@/lib/engine/ephemeris'
import { regexFromSearch } from '@/lib/security/sanitize'
import { objectIdSchema } from '@/lib/security/validation'
import { isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE } from '@/lib/validation/timezone'

export const ClientInputSchema = z.object({
  name:       z.string().min(1).max(100),
  email:      z.string().email().optional().or(z.literal('')),
  phone:      z.string().optional(),
  gender:     z.enum(['male', 'female', 'other']).optional(),
  birthDate:  z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  birthTime:  z.string(),
  birthPlace: z.string().min(1),
  latitude:   z.number(),
  longitude:  z.number(),
  timezone:   z.string().refine(isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE),
  tags:       z.array(z.string()).optional(),
  status:     z.enum(['active', 'inactive', 'prospective']).optional(),
})

export const UpdateClientSchema = z.object({
  name:       z.string().optional(),
  email:      z.string().email().optional().or(z.literal('')),
  phone:      z.string().optional(),
  gender:     z.enum(['male', 'female', 'other']).optional(),
  birthDate:  z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  birthTime:  z.string().optional(),
  birthPlace: z.string().optional(),
  latitude:   z.number().optional(),
  longitude:  z.number().optional(),
  timezone:   z.string().refine(isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE).optional(),
  tags:       z.array(z.string()).optional(),
  status:     z.enum(['active', 'inactive', 'prospective']).optional(),
  lastSessionAt: z.string().optional(),
  nextSessionAt: z.string().optional(),
  remedyAction:  z.enum(['add', 'update', 'delete']).optional(),
  remedyId:      objectIdSchema.optional(),
  remedyStatus:  z.enum(['suggested', 'started', 'completed', 'abandoned']).optional(),
})

export const ClientEntrySchema = z.object({
  type:     z.enum(['note', 'remedy']),
  content:  z.string().optional(),
  category: z.enum(['general', 'remedy', 'prediction', 'session']).optional(),
  title:    z.string().optional(),
  description: z.string().optional(),
  status:   z.enum(['suggested', 'started', 'completed', 'abandoned']).optional(),
})

export type ClientInput = z.output<typeof ClientInputSchema>
export type ClientUpdate = z.output<typeof UpdateClientSchema>
export type ClientEntry = z.output<typeof ClientEntrySchema>

const withSeconds = (time: string) => (time.length === 5 ? `${time}:00` : time)

interface DashaSummary {
  activeDasha: string | null
  activeDashaStart?: string | Date | null
  activeDashaEnd?: string | Date | null
  dashaAlert?: { type: 'MD_CHANGE' | 'AD_CHANGE'; date: string | Date; lord: string } | null
}

/** Running Vimshottari maha/antar dasha and a warning when either changes within 30 days. */
export function clientDashaSummary(client: { birthDate: string; birthTime: string }, now = new Date()): DashaSummary {
  const birthDate = new Date(`${client.birthDate}T${client.birthTime}Z`)
  const jd = dateToJD(birthDate)
  if (isNaN(jd)) throw new Error('Invalid birth date/time')

  const moonLonSid = getPlanetPosition(jd, SWISSEPH_IDS.Mo, true).longitude
  const dashaTree = calcVimshottari(moonLonSid, birthDate, 2)
  const nowMs = now.getTime()
  const running = <T extends { start: string | Date; end: string | Date; isCurrent?: boolean }>(nodes: T[]) =>
    nodes.find(n => n.isCurrent) ??
    nodes.find(n => nowMs >= new Date(n.start).getTime() && nowMs < new Date(n.end).getTime())

  const md = running(dashaTree)
  const ad = md ? running(md.children) : undefined

  const thirtyDaysOut = new Date(nowMs + 30 * 24 * 60 * 60 * 1000)
  let alert: DashaSummary['dashaAlert'] = null
  if (md && new Date(md.end) < thirtyDaysOut) {
    alert = { type: 'MD_CHANGE', date: md.end, lord: dashaTree[dashaTree.indexOf(md) + 1]?.lord || '??' }
  } else if (md && ad && new Date(ad.end) < thirtyDaysOut) {
    alert = { type: 'AD_CHANGE', date: ad.end, lord: md.children[md.children.indexOf(ad) + 1]?.lord || '??' }
  }

  return {
    activeDasha: md ? `${md.lord.slice(0, 2)}-${ad?.lord.slice(0, 2) || '??'}` : null,
    activeDashaStart: ad?.start || md?.start || null,
    activeDashaEnd: ad?.end || md?.end || null,
    dashaAlert: alert,
  }
}

/** The consultant's clients, most recent session first, each with its running dasha. `search` matches name, email or tag. */
export async function listClients(userId: string, search = '') {
  await connectDB()
  const filter: Record<string, unknown> = { userId }
  const textRegex = regexFromSearch(search.trim().slice(0, 200))
  if (textRegex) filter.$or = [{ name: textRegex }, { email: textRegex }, { tags: textRegex }]

  const clients = await Client.find(filter).sort({ lastSessionAt: -1, createdAt: -1 }).lean()
  const now = new Date()
  return clients.map(client => {
    try {
      return { ...client, ...clientDashaSummary({ birthDate: client.birthDate, birthTime: client.birthTime }, now) }
    } catch (e) {
      console.error(`Dasha calc failed for client ${client.name}:`, e)
      return { ...client, activeDasha: null }
    }
  })
}

/** Adds a client. Idempotent: the same name and birth moment returns the existing record. */
export async function createClient(userId: string, input: ClientInput) {
  await connectDB()
  const data = { ...input, userId, birthTime: withSeconds(input.birthTime) }
  const existing = await Client.findOne({
    userId,
    name: data.name.trim(),
    birthDate: data.birthDate,
    birthTime: data.birthTime,
  }).collation({ locale: 'en', strength: 2 })
  if (existing) return { client: existing, existing: true }
  return { client: await Client.create(data), existing: false }
}

export async function getClient(userId: string, id: string) {
  await connectDB()
  return Client.findOne({ _id: id, userId }).lean()
}

/** Edits fields, or changes one remedy's status, or removes a remedy. Null when the client (or remedy) is not found. */
export async function updateClient(userId: string, id: string, update: ClientUpdate) {
  await connectDB()
  const { remedyAction, remedyId, remedyStatus, ...rest } = update
  if (remedyAction === 'update' && remedyId && remedyStatus) {
    return Client.findOneAndUpdate(
      { _id: id, userId, 'remedies._id': remedyId },
      { $set: { 'remedies.$.status': remedyStatus } },
      { returnDocument: 'after' },
    )
  }
  if (remedyAction === 'delete' && remedyId) {
    return Client.findOneAndUpdate({ _id: id, userId }, { $pull: { remedies: { _id: remedyId } } }, { returnDocument: 'after' })
  }
  if (rest.birthTime) rest.birthTime = withSeconds(rest.birthTime)
  return Client.findOneAndUpdate({ _id: id, userId }, { $set: rest }, { returnDocument: 'after' })
}

/** Adds a note (a 'session' note also counts the session) or a prescribed remedy. Null when not found. */
export async function addClientEntry(userId: string, id: string, entry: ClientEntry) {
  await connectDB()
  const { type, content, category, title, description, status } = entry
  const update = type === 'note'
    ? {
        $push: { notes: { content, category, createdAt: new Date() } },
        $inc: { totalSessions: category === 'session' ? 1 : 0 },
        $set: category === 'session' ? { lastSessionAt: new Date() } : {},
      }
    : { $push: { remedies: { title, description, status, prescribedAt: new Date() } } }
  return Client.findOneAndUpdate({ _id: id, userId }, update, { returnDocument: 'after' })
}

/** True when a client was deleted. */
export async function deleteClient(userId: string, id: string): Promise<boolean> {
  await connectDB()
  return Boolean(await Client.findOneAndDelete({ _id: id, userId }))
}
