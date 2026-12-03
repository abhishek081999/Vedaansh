import connectDB from '@/lib/db/mongodb'
import { AdminAuditLog } from '@/lib/db/models/AdminAuditLog'
import { parsePaginationParams, paginationMeta } from '@/lib/admin/pagination'
import { regexFromSearch } from '@/lib/security/sanitize'
import { z } from 'zod'
import { redis, CACHE_CLEANUP_PREFIXES, type CacheCleanupTarget } from '@/lib/redis'
import { logAdminAction } from '@/lib/services/adminAudit'
import type { AdminSessionUser } from '@/lib/services/adminAuth'
import { RouteError } from '@/lib/api/errors'
import { getBroadcastRecipientEmails } from '@/lib/services/adminBroadcast'
import { isEmailConfigured, sendAdminBroadcastEmails } from '@/lib/email'

export async function listAuditLogs(searchParams: URLSearchParams) {
  const { page, limit, skip } = parsePaginationParams(searchParams, { limit: 30 })
  const action = searchParams.get('action')?.trim() || ''

  const filter: Record<string, unknown> = {}
  const actionRegex = action ? regexFromSearch(action.slice(0, 100)) : null
  if (actionRegex) filter.action = actionRegex

  await connectDB()
  const [logs, total] = await Promise.all([
    AdminAuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AdminAuditLog.countDocuments(filter),
  ])

  return {
    logs,
    pagination: paginationMeta(page, limit, total),
  }
}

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

export const BroadcastSchema = z.object({
  subject: z.string().trim().min(1).max(120),
  message: z.string().trim().min(1).max(5000),
  audience: z.enum(['all', 'paid', 'free']).default('all'),
})

export async function broadcast(admin: AdminSessionUser, body: z.output<typeof BroadcastSchema>) {
  const { subject, message, audience } = body
  const recipients = await getBroadcastRecipientEmails(audience)

  let delivery = { sent: 0, failed: 0, errors: [] as string[] }
  if (isEmailConfigured()) {
    delivery = await sendAdminBroadcastEmails({ recipients, subject, message })
  }

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: 'broadcast.create',
    targetType: 'system',
    targetId: audience,
    metadata: {
      subject,
      message,
      audience,
      recipientCount: recipients.length,
      emailsSent: delivery.sent,
      emailsFailed: delivery.failed,
      emailConfigured: isEmailConfigured(),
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
    message: `Broadcast sent to ${delivery.sent} of ${recipients.length} recipients${delivery.failed ? ` (${delivery.failed} failed)` : ''}.`,
  }
}
