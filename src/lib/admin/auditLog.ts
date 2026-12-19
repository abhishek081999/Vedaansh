// ─────────────────────────────────────────────────────────────
//  src/lib/admin/auditLog.ts
//  Filters for the admin audit log, turned into a Mongo filter, and
//  where each kind of target opens in admin. Pure: shared by the
//  service, the page and tests. Dates are India time.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const OBJECT_ID = /^[a-f0-9]{24}$/i

export const AuditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  action: z.string().trim().max(100).optional(),
  adminId: z.string().regex(OBJECT_ID).optional(),
  targetType: z.string().trim().max(40).optional(),
  /** A target id, or part of the email the entry is about. */
  target: z.string().trim().max(200).optional(),
  from: z.string().regex(DATE).optional(),
  to: z.string().regex(DATE).optional(),
})
export type AuditQuery = z.output<typeof AuditQuerySchema>

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Midnight at the start of `day` (YYYY-MM-DD), India time. */
export function istDayStart(day: string): Date {
  return new Date(`${day}T00:00:00.000+05:30`)
}

/** The Mongo filter for a query. `to` includes the whole day. */
export function buildAuditFilter(q: Pick<AuditQuery, 'action' | 'adminId' | 'targetType' | 'target' | 'from' | 'to'>) {
  const filter: Record<string, unknown> = {}
  if (q.action) {
    // "user.*" matches every user action; anything else is exact.
    filter.action = q.action.endsWith('.*')
      ? { $regex: `^${escapeRegex(q.action.slice(0, -1))}` }
      : q.action
  }
  if (q.adminId) filter.adminId = q.adminId
  if (q.targetType) filter.targetType = q.targetType
  if (q.target) {
    filter.$or = OBJECT_ID.test(q.target)
      ? [{ targetId: q.target }, { 'metadata.userId': q.target }]
      : [
          { targetId: q.target },
          { 'metadata.email': { $regex: escapeRegex(q.target), $options: 'i' } },
          // user.update keeps the edited fields, a changed email included, under `updates`.
          { 'metadata.updates.email': { $regex: escapeRegex(q.target), $options: 'i' } },
        ]
  }
  if (q.from || q.to) {
    const createdAt: Record<string, Date> = {}
    if (q.from) createdAt.$gte = istDayStart(q.from)
    if (q.to) createdAt.$lt = new Date(istDayStart(q.to).getTime() + 86_400_000)
    filter.createdAt = createdAt
  }
  return filter
}

/** Where a target opens in admin, if it has a page. Deleted users have none. */
export function auditTargetHref(entry: { action: string; targetType: string | null; targetId: string | null }): string | null {
  if (!entry.targetId && entry.targetType !== 'billing') return null
  switch (entry.targetType) {
    case 'user':
      return entry.action === 'user.delete' ? null : `/admin/users/${entry.targetId}`
    case 'payment_request': return '/admin/payment-requests'
    case 'feature_request': return '/admin/feature-requests'
    case 'social_post': return '/admin/social'
    case 'billing': return '/admin/billing'
    default: return null
  }
}

/**
 * Metadata as `[label, text]` lines: nested objects one level down become
 * `updates.plan`, deeper ones stay JSON. Empty values are left out.
 */
export function flattenAuditMetadata(metadata: Record<string, unknown>, skip: string[] = []): [string, string][] {
  const lines: [string, string][] = []
  const text = (v: unknown) => (typeof v === 'object' ? JSON.stringify(v) : String(v))
  for (const [k, v] of Object.entries(metadata)) {
    if (skip.includes(k) || v === null || v === undefined || v === '') continue
    if (typeof v === 'object' && !Array.isArray(v)) {
      for (const [k2, v2] of Object.entries(v as Record<string, unknown>)) {
        if (v2 === null || v2 === undefined || v2 === '') continue
        lines.push([`${k}.${k2}`, text(v2)])
      }
    } else {
      lines.push([k, text(v)])
    }
  }
  return lines
}

/** The email an entry is about, where the metadata has one. */
export function auditEmail(metadata: Record<string, unknown>): string | null {
  if (typeof metadata.email === 'string') return metadata.email
  const updates = metadata.updates as Record<string, unknown> | undefined
  return updates && typeof updates.email === 'string' ? updates.email : null
}

export type AuditEntry = {
  _id: string
  adminId: string
  adminEmail: string
  action: string
  targetType: string | null
  targetId: string | null
  metadata: Record<string, unknown>
  createdAt: string
}

/** Shape of GET /api/admin/audit. */
export type AuditReport = {
  logs: AuditEntry[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
  /** What the filter menus offer: everything in the log, with counts. */
  facets: {
    actions: { action: string; count: number }[]
    admins: { adminId: string; email: string; count: number }[]
    targetTypes: { targetType: string; count: number }[]
  }
}
