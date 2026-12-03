import { z } from 'zod'
import { RouteError } from '@/lib/api/errors'
import mongoose from 'mongoose'
import connectDB from '@/lib/db/mongodb'
import { LalKitabRemedy } from '@/lib/db/models/LalKitabRemedy'
import { LK_UPAY } from '@/lib/engine/lalKitab/catalogue/upay'
import { lkIsTimeZone, lkTrackerState } from '@/lib/engine/lalKitab/trackerDays'
import { toTrackerClient } from '@/lib/lalKitab/trackerSerialize'
import type { TrackerPatchSchema } from '@/lib/services/remedyTrackerInputs'
import { generateLalKitabHTML } from '@/lib/pdf/lalKitabHtml'
import { printableChart, printableResponse } from '@/lib/services/printableChart'
import type { UserPlan } from '@/types/astrology'

export const StartLalKitabRemedySchema = z.object({
  chartKey: z.string().trim().min(3).max(120),
  chartId: z.string().trim().optional(),
  upayId: z.string().trim().min(2).max(64),
  /** The user's IANA time zone; fixes where each tracker day starts. */
  timeZone: z.string().trim().max(64).optional(),
})

export async function listLalKitabRemedy(userId: string, chartKey: string) {
  await connectDB()
  const remedies = await LalKitabRemedy.find({ userId, chartKey })
    .sort({ updatedAt: -1 })
    .limit(40)
    .lean()

  const now = new Date()
  return { remedies: remedies.map((r) => toTrackerClient(r, now)) }
}

export async function startLalKitabRemedy(userId: string, input: z.output<typeof StartLalKitabRemedySchema>) {
  const upay = LK_UPAY.find((u) => u.id === input.upayId)
  if (!upay) {
    throw new RouteError(400, 'Unknown remedy')
  }

  const daysCount = Math.min(60, Math.max(1, upay.days || 43))
  const chartId =
    input.chartId && mongoose.isValidObjectId(input.chartId)
      ? new mongoose.Types.ObjectId(input.chartId)
      : null

  await connectDB()

  // One active remedy per planet for this chart.
  await LalKitabRemedy.updateMany(
    { userId, chartKey: input.chartKey, planet: upay.planet, status: 'active' },
    { $set: { status: 'abandoned' } },
  )

  const remedy = await LalKitabRemedy.create({
    userId,
    chartId,
    chartKey: input.chartKey,
    upayId: upay.id,
    planet: upay.planet,
    startedAt: new Date(),
    timeZone: input.timeZone && lkIsTimeZone(input.timeZone) ? input.timeZone : 'UTC',
    days: Array.from({ length: daysCount }, () => false),
    status: 'active',
  })

  return { remedy: toTrackerClient(remedy) }
}

export async function updateLalKitabRemedy(userId: string, id: string, input: z.output<typeof TrackerPatchSchema>) {
  await connectDB()
  const remedy = await LalKitabRemedy.findOne({ _id: id, userId })
  if (!remedy) {
    throw new RouteError(404, 'Remedy not found')
  }

  if (input.action === 'tick' || input.action === 'untick') {
    const i = input.dayIndex
    if (remedy.status !== 'active' && !(remedy.status === 'completed' && input.action === 'untick')) {
      throw new RouteError(409, 'This remedy is not running.')
    }
    // Days follow the calendar in the tracker's time zone: only today
    // can be ticked or unticked, and a missed earlier day breaks the run.
    const state = lkTrackerState(remedy.days, remedy.startedAt, new Date(), remedy.timeZone || 'UTC')
    if (state.missed) {
      throw new RouteError(409, 'A day was missed. Restart the remedy from day 1.', { mustRestart: true })
    }
    if (state.over || i !== state.todayIndex) {
      throw new RouteError(400, 'Only today can be marked.')
    }
    remedy.days[i] = input.action === 'tick'
    if (remedy.days.every(Boolean)) remedy.status = 'completed'
    else if (remedy.status === 'completed') remedy.status = 'active'
    remedy.markModified('days')
  } else if (input.action === 'restart') {
    remedy.days = remedy.days.map(() => false)
    remedy.startedAt = new Date()
    remedy.status = 'active'
    remedy.markModified('days')
  } else {
    remedy.status = 'abandoned'
  }

  await remedy.save()
  return { remedy: toTrackerClient(remedy) }
}

export async function deleteLalKitabRemedy(userId: string, id: string) {
  await connectDB()
  const deleted = await LalKitabRemedy.deleteOne({ _id: id, userId })
  if (deleted.deletedCount === 0) {
    throw new RouteError(404, 'Remedy not found')
  }
}

export async function exportLalKitab(userId: string, plan: UserPlan, body: unknown, req: Request) {
  const { chart, branding, lang } = await printableChart(userId, plan, body, req)
  return printableResponse(generateLalKitabHTML(chart, { branding, lang }), chart.meta.name, 'lal-kitab')
}
