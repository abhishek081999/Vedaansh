import connectDB from '@/lib/db/mongodb'
import { z } from 'zod'
import { redis, CACHE_CLEANUP_PREFIXES, type CacheCleanupTarget } from '@/lib/redis'
import { logAdminAction } from '@/lib/services/adminAudit'
import type { AdminSessionUser } from '@/lib/services/adminAuth'
import { RouteError } from '@/lib/api/errors'
import { getBroadcastRecipients, type BroadcastRecipient } from '@/lib/services/adminBroadcast'
import { isEmailConfigured, sendAdminBroadcastEmails } from '@/lib/email'

const TARGETS = Object.keys(CACHE_CLEANUP_PREFIXES) as CacheCleanupTarget[]

export const CleanupSchema = z.object({
  targets: z.array(z.enum(['chart', 'panchang', 'atlas', 'horoscope', 'all'])).min(1),
})

export async function cleanCache(admin: AdminSessionUser, body: z.output<typeof CleanupSchema>) {
  if (!redis.isConfigured) {
    throw new RouteError(400, 'Redis is not configured. No cache keys to clear.')
  }

  const targets = body.targets.includes('all')
    ? TARGETS
    : body.targets.filter((t): t is CacheCleanupTarget => t !== 'all')

  const cleared: string[] = []
  for (const target of targets) {
    for (const prefix of CACHE_CLEANUP_PREFIXES[target]) {
      await redis.delByPrefix(prefix)
    }
    cleared.push(target)
  }

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: 'cache.cleanup',
    targetType: 'system',
    targetId: 'redis',
    metadata: { targets: cleared },
  })

  return {
    cleared,
    message: `Cleared Redis cache prefixes: ${cleared.join(', ')}`,
  }
}

export async function getCacheStatus() {
  const ping = await redis.ping()
  return {
    redis: {
      configured: redis.isConfigured,
      reachable: ping,
    },
  }
}

const BroadcastAudienceSchema = z.enum(['all', 'paid', 'free'])

export const BroadcastSchema = z.object({
  subject: z.string().trim().min(1).max(120),
  message: z.string().trim().min(1).max(5000),
  audience: BroadcastAudienceSchema.default('all'),
  /** Send only to the admin who is sending, with "[Test]" in the subject. */
  test: z.boolean().default(false),
})

export const BroadcastCountQuerySchema = z.object({
  audience: BroadcastAudienceSchema.default('all'),
})

/** How many people a broadcast would reach (unsubscribed users excluded). */
export async function countBroadcastRecipients(query: z.output<typeof BroadcastCountQuerySchema>) {
  const recipients = await getBroadcastRecipients(query.audience)
  return { recipientCount: recipients.length, emailConfigured: isEmailConfigured() }
}

export async function broadcast(admin: AdminSessionUser, body: z.output<typeof BroadcastSchema>) {
  const { message, audience, test } = body
  const subject = test ? `[Test] ${body.subject}` : body.subject
  let recipients: BroadcastRecipient[]
  if (test) {
    if (!admin.email) throw new RouteError(400, 'Your admin account has no email address for a test send.')
    recipients = [{ id: admin.id, email: admin.email }]
  } else {
    recipients = await getBroadcastRecipients(audience)
  }

  let delivery = { sent: 0, failed: 0, errors: [] as string[] }
  if (isEmailConfigured()) {
    delivery = await sendAdminBroadcastEmails({ recipients, subject, message })
  }

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: test ? 'broadcast.test' : 'broadcast.create',
    targetType: 'system',
    targetId: test ? 'self' : audience,
    metadata: {
      subject,
      message,
      audience: test ? 'self' : audience,
      recipientCount: recipients.length,
      emailsSent: delivery.sent,
      emailsFailed: delivery.failed,
      emailConfigured: isEmailConfigured(),
      ...(delivery.errors.length ? { error: delivery.errors[0].slice(0, 300) } : {}),
    },
  })

  if (!isEmailConfigured()) {
    return {
      recipientCount: recipients.length,
      emailsSent: 0,
      emailsFailed: 0,
      message: `Broadcast logged for ${recipients.length} recipients. Set RESEND_API_KEY to deliver emails.`,
    }
  }

  if (delivery.sent === 0 && recipients.length > 0) {
    throw new RouteError(502, delivery.errors[0] || 'Email delivery failed', {
      recipientCount: recipients.length,
      emailsSent: delivery.sent,
      emailsFailed: delivery.failed,
    })
  }

  return {
    recipientCount: recipients.length,
    emailsSent: delivery.sent,
    emailsFailed: delivery.failed,
    message: test
      ? `Test sent to ${admin.email}.`
      : `Broadcast sent to ${delivery.sent} of ${recipients.length} recipients${delivery.failed ? ` (${delivery.failed} failed)` : ''}.`,
  }
}
