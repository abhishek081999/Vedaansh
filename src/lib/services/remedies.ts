import { z } from 'zod'
import { RouteError } from '@/lib/api/errors'
import connectDB from '@/lib/db/mongodb'
import { RemedyPractice } from '@/lib/db/models/RemedyPractice'
import { getRemedyPractice } from '@/lib/engine/remedyPractices'
import { lkIsTimeZone } from '@/lib/engine/lalKitab/trackerDays'
import { practiceState, toPracticeClient } from '@/lib/remedies/practiceSerialize'
import type { TrackerPatchSchema } from '@/lib/services/remedyTrackerInputs'

export const StartRemedyPracticeSchema = z.object({
  chartKey: z.string().trim().min(3).max(120),
  practiceId: z.string().trim().min(3).max(32),
  length: z.number().int().min(1).max(60).optional(),
  /** The user's IANA time zone; fixes where each tracker day starts. */
  timeZone: z.string().trim().max(64).optional(),
})

/** Cap on active + completed runs per chart, so the list stays small. */
const MAX_ROWS = 40

export async function listRemedyPractice(userId: string, chartKey: string) {
  await connectDB()
  const rows = await RemedyPractice.find({ userId, chartKey, status: { $ne: 'abandoned' } })
    .sort({ updatedAt: -1 })
    .limit(MAX_ROWS)
    .lean()

  const now = new Date()
  return { practices: rows.map((r) => toPracticeClient(r, now)) }
}

export async function startRemedyPractice(userId: string, input: z.output<typeof StartRemedyPracticeSchema>) {
  const def = getRemedyPractice(input.practiceId)
  if (!def) {
    throw new RouteError(400, 'Unknown remedy')
  }
  const length = input.length ?? def.defaultLength
  if (!def.lengths.includes(length)) {
    throw new RouteError(400, 'Unsupported length for this remedy')
  }

  await connectDB()

  // One running tracker per practice for this chart.
  await RemedyPractice.updateMany(
    { userId, chartKey: input.chartKey, practiceId: def.id, status: 'active' },
    { $set: { status: 'abandoned' } },
  )

  const row = await RemedyPractice.create({
    userId,
    chartKey: input.chartKey,
    practiceId: def.id,
    graha: def.graha,
    cadence: def.cadence,
    weekday: def.weekday ?? null,
    startedAt: new Date(),
    timeZone: input.timeZone && lkIsTimeZone(input.timeZone) ? input.timeZone : 'UTC',
    days: Array.from({ length }, () => false),
    status: 'active',
  })

  return { practice: toPracticeClient(row) }
}

export async function updateRemedyPractice(userId: string, id: string, input: z.output<typeof TrackerPatchSchema>) {
  await connectDB()
  const row = await RemedyPractice.findOne({ _id: id, userId })
  if (!row) {
    throw new RouteError(404, 'Tracker not found')
  }

  const action = input.action
  if (action === 'tick' || action === 'untick') {
    const i = input.dayIndex
    if (row.status !== 'active' && !(row.status === 'completed' && action === 'untick')) {
      throw new RouteError(409, 'This remedy is not running.')
    }
    // Only today's practice day can be marked; a missed earlier one breaks the run.
    const state = practiceState(row, new Date())
    if (state.missed) {
      throw new RouteError(409, 'A practice day was missed. Restart from day 1.', { mustRestart: true })
    }
    if (!state.practiceDay || state.over || i !== state.todayIndex) {
      throw new RouteError(400, 'Only today can be marked.')
    }
    row.days[i] = action === 'tick'
    if (row.days.every(Boolean)) row.status = 'completed'
    else if (row.status === 'completed') row.status = 'active'
    row.markModified('days')
  } else if (action === 'restart') {
    row.days = row.days.map(() => false)
    row.startedAt = new Date()
    row.status = 'active'
    row.markModified('days')
  } else {
    row.status = 'abandoned'
  }

  await row.save()
  return { practice: toPracticeClient(row) }
}

export async function deleteRemedyPractice(userId: string, id: string) {
  await connectDB()
  const deleted = await RemedyPractice.deleteOne({ _id: id, userId })
  if (deleted.deletedCount === 0) {
    throw new RouteError(404, 'Tracker not found')
  }
}
