import connectDB from '@/lib/db/mongodb'
import { AdminAuditLog } from '@/lib/db/models/AdminAuditLog'
import { paginationMeta } from '@/lib/admin/pagination'
import { buildAuditFilter, type AuditQuery, type AuditReport } from '@/lib/admin/auditLog'

export async function logAdminAction(params: {
  adminId: string
  adminEmail?: string | null
  action: string
  targetType?: string | null
  targetId?: string | null
  metadata?: Record<string, unknown>
}): Promise<void> {
  try {
    await connectDB()
    await AdminAuditLog.create({
      adminId: params.adminId,
      adminEmail: params.adminEmail || 'unknown',
      action: params.action,
      targetType: params.targetType ?? null,
      targetId: params.targetId ?? null,
      metadata: params.metadata ?? {},
    })
  } catch (err) {
    console.error('[admin/audit] Failed to log action:', err)
  }
}

// ── Reading the log (GET /api/admin/audit) ─────────────────────

export async function listAuditLogs(query: AuditQuery): Promise<AuditReport> {
  const filter = buildAuditFilter(query)
  const skip = (query.page - 1) * query.limit

  await connectDB()
  const [logs, total, actions, admins, targetTypes] = await Promise.all([
    AdminAuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).lean(),
    AdminAuditLog.countDocuments(filter),
    AdminAuditLog.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$action', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    AdminAuditLog.aggregate<{ _id: unknown; email: string; count: number }>([
      { $sort: { createdAt: -1 } },
      { $group: { _id: '$adminId', email: { $first: '$adminEmail' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    AdminAuditLog.aggregate<{ _id: string | null; count: number }>([
      { $group: { _id: '$targetType', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ])

  return {
    logs: logs.map((l) => ({
      _id: String(l._id),
      adminId: String(l.adminId),
      adminEmail: l.adminEmail,
      action: l.action,
      targetType: l.targetType ?? null,
      targetId: l.targetId ?? null,
      metadata: (l.metadata ?? {}) as Record<string, unknown>,
      createdAt: new Date(l.createdAt).toISOString(),
    })),
    pagination: paginationMeta(query.page, query.limit, total),
    facets: {
      actions: actions.map((a) => ({ action: a._id, count: a.count })),
      admins: admins.map((a) => ({ adminId: String(a._id), email: a.email, count: a.count })),
      targetTypes: targetTypes.filter((t) => t._id).map((t) => ({ targetType: t._id as string, count: t.count })),
    },
  }
}
