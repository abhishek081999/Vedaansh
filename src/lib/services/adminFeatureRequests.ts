import { z } from 'zod'
import connectDB from '@/lib/db/mongodb'
import { FeatureRequest, FEATURE_REQUEST_STATUSES } from '@/lib/db/models/FeatureRequest'
import { logAdminAction } from '@/lib/services/adminAudit'
import type { AdminSessionUser } from '@/lib/services/adminAuth'
import { RouteError } from '@/lib/api/errors'

export const FeatureRequestUpdateSchema = z.object({
  status: z.enum(FEATURE_REQUEST_STATUSES),
  adminNote: z.string().trim().max(500).default(''),
})

export async function updateFeatureRequest(admin: AdminSessionUser, id: string, body: z.output<typeof FeatureRequestUpdateSchema>) {
  await connectDB()
  const updated = await FeatureRequest.findByIdAndUpdate(id, { $set: body }, { returnDocument: 'after' }).lean()
  if (!updated) throw new RouteError(404, 'Not found')

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: `feature_request.${body.status}`,
    targetType: 'feature_request',
    targetId: id,
    metadata: { adminNote: body.adminNote },
  })
  return { request: updated }
}

export async function deleteFeatureRequest(admin: AdminSessionUser, id: string) {
  await connectDB()
  const deleted = await FeatureRequest.findByIdAndDelete(id).select('title').lean() as { title?: string } | null
  if (!deleted) throw new RouteError(404, 'Not found')

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: 'feature_request.delete',
    targetType: 'feature_request',
    targetId: id,
    metadata: { title: deleted.title ?? '' },
  })
}
