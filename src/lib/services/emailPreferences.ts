import { z } from 'zod'
import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { objectIdSchema } from '@/lib/security/validation'
import { verifyUnsubscribeToken } from '@/lib/security/unsubscribeToken'
import { RouteError } from '@/lib/api/errors'

export const UnsubscribeQuerySchema = z.object({
  u: objectIdSchema,
  t: z.string().min(1).max(100),
})

/** Opts a user out of admin announcement emails. Account emails are unaffected. */
export async function unsubscribeFromAnnouncements(query: z.output<typeof UnsubscribeQuerySchema>) {
  if (!verifyUnsubscribeToken(query.u, query.t)) {
    throw new RouteError(400, 'Invalid unsubscribe link')
  }
  await connectDB()
  // Keep the first date when the link is used twice.
  await User.updateOne({ _id: query.u, announcementsOptOut: { $ne: true } }, { $set: { announcementsOptOut: true, announcementsOptOutAt: new Date() } })
  return { unsubscribed: true }
}
