import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { getEffectivePlan } from '@/lib/subscription/entitlements'

export type BroadcastAudience = 'all' | 'paid' | 'free'
export type BroadcastRecipient = { id: string; email: string }

/** Users in the audience who have not unsubscribed from announcements, one per email. */
export async function getBroadcastRecipients(audience: BroadcastAudience): Promise<BroadcastRecipient[]> {
  await connectDB()
  const users = await User.find({ announcementsOptOut: { $ne: true } })
    .select('email plan planExpiresAt')
    .lean() as Array<{
      _id: unknown
      email?: string
      plan?: string
      planExpiresAt?: Date | string | null
    }>

  const byEmail = new Map<string, BroadcastRecipient>()
  for (const user of users) {
    const email = user.email?.trim().toLowerCase()
    if (!email || byEmail.has(email)) continue
    const effective = getEffectivePlan(user.plan, user.planExpiresAt)
    const include =
      audience === 'all' ||
      (audience === 'paid' && effective !== 'free') ||
      (audience === 'free' && effective === 'free')
    if (include) byEmail.set(email, { id: String(user._id), email })
  }

  return Array.from(byEmail.values())
}
