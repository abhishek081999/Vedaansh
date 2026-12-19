// ─────────────────────────────────────────────────────────────
//  src/lib/services/adminEmail.ts
//  The admin Email page (GET /api/admin/email): sends and failures
//  by kind from the EmailEvent log, announcement history from the
//  audit log, and unsubscribes from users.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import connectDB from '@/lib/db/mongodb'
import { EmailEvent } from '@/lib/db/models/EmailEvent'
import { AdminAuditLog } from '@/lib/db/models/AdminAuditLog'
import { User } from '@/lib/db/models/User'
import { isEmailConfigured } from '@/lib/email'
import {
  EMAIL_KINDS,
  EMAIL_RANGES,
  type BroadcastEntry,
  type EmailFailure,
  type EmailKind,
  type EmailReport,
} from '@/lib/admin/emailEvents'

const FAILURE_LIST = 50
const BROADCAST_LIST = 20

export const EmailQuerySchema = z.object({
  days: z.coerce.number().int().refine((n) => (EMAIL_RANGES as readonly number[]).includes(n), {
    message: `days must be one of ${EMAIL_RANGES.join(', ')}`,
  }).default(30),
})

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const str = (v: unknown) => (typeof v === 'string' ? v : '')

export async function getEmailReport(query: z.output<typeof EmailQuerySchema>): Promise<EmailReport> {
  const since = new Date(Date.now() - query.days * 86_400_000)
  await connectDB()

  const [kindRows, first, failureDocs, broadcastDocs, total, reachable, inRange, undated] = await Promise.all([
    EmailEvent.aggregate<{ _id: EmailKind; sent: number; failed: number }>([
      { $match: { createdAt: { $gte: since } } },
      { $group: {
        _id: '$kind',
        sent: { $sum: { $cond: ['$ok', '$count', 0] } },
        failed: { $sum: { $cond: ['$ok', 0, '$count'] } },
      } },
    ]),
    EmailEvent.findOne().sort({ createdAt: 1 }).select('createdAt').lean() as Promise<{ createdAt: Date } | null>,
    EmailEvent.find({ ok: false, createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(FAILURE_LIST).lean(),
    AdminAuditLog.find({ action: { $in: ['broadcast.create', 'broadcast.test'] } })
      .sort({ createdAt: -1 }).limit(BROADCAST_LIST).lean(),
    User.countDocuments({ announcementsOptOut: true }),
    User.countDocuments({ email: { $type: 'string', $ne: '' } }),
    User.countDocuments({ announcementsOptOut: true, announcementsOptOutAt: { $gte: since } }),
    User.countDocuments({ announcementsOptOut: true, announcementsOptOutAt: { $exists: false } }),
  ])

  const found = new Map(kindRows.map((r) => [r._id, r]))
  const byKind = EMAIL_KINDS.map((kind) => ({ kind, sent: found.get(kind)?.sent ?? 0, failed: found.get(kind)?.failed ?? 0 }))
  const totals = byKind.reduce((t, k) => ({ sent: t.sent + k.sent, failed: t.failed + k.failed }), { sent: 0, failed: 0 })

  const failures: EmailFailure[] = (failureDocs as Array<Record<string, unknown>>).map((d) => ({
    _id: String(d._id),
    kind: d.kind as EmailKind,
    to: str(d.to) || null,
    count: num(d.count) || 1,
    error: str(d.error) || 'Unknown error',
    createdAt: new Date(d.createdAt as Date).toISOString(),
  }))

  const broadcasts: BroadcastEntry[] = (broadcastDocs as Array<Record<string, unknown>>).map((d) => {
    const m = (d.metadata ?? {}) as Record<string, unknown>
    return {
      _id: String(d._id),
      createdAt: new Date(d.createdAt as Date).toISOString(),
      adminEmail: str(d.adminEmail),
      test: d.action === 'broadcast.test',
      subject: str(m.subject),
      audience: str(m.audience) || str(d.targetId),
      recipientCount: num(m.recipientCount),
      sent: num(m.emailsSent),
      failed: num(m.emailsFailed),
      error: str(m.error) || (m.emailConfigured === false ? 'Email was not set up, so nothing was sent' : null),
    }
  })

  return {
    days: query.days,
    emailConfigured: isEmailConfigured(),
    loggingSince: first ? new Date(first.createdAt).toISOString() : null,
    byKind,
    totals,
    failures,
    broadcasts,
    unsubscribes: { total, reachable, inRange, undated },
  }
}
