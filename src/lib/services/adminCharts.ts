import connectDB from '@/lib/db/mongodb'
import { Chart, ChartCache } from '@/lib/db/models/Chart'
import { parsePaginationParams, paginationMeta } from '@/lib/admin/pagination'
import { buildChartSearchFilter } from '@/lib/services/adminChartSearch'
import { User } from '@/lib/db/models/User'
import { logAdminAction } from '@/lib/services/adminAudit'
import type { AdminSessionUser } from '@/lib/services/adminAuth'
import { RouteError } from '@/lib/api/errors'

export async function listCharts(searchParams: URLSearchParams) {
  const { page, limit, search, skip } = parsePaginationParams(searchParams)

  await connectDB()
  const filter = await buildChartSearchFilter(search)

  const [charts, total] = await Promise.all([
    Chart.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Chart.countDocuments(filter),
  ])

  return {
    charts,
    pagination: paginationMeta(page, limit, total),
  }
}

export async function deleteChart(admin: AdminSessionUser, id: string) {
  await connectDB()
  const chart = await Chart.findById(id).select('cachedDataId userId name').lean() as {
    cachedDataId?: string | null
    userId?: unknown
    name?: string
  } | null
  if (!chart) {
    throw new RouteError(404, 'Chart not found')
  }

  await Promise.all([
    Chart.deleteOne({ _id: id }),
    chart.cachedDataId
      ? ChartCache.deleteOne({ _id: chart.cachedDataId })
      : Promise.resolve(),
    User.updateMany(
      { defaultChartId: id },
      { $set: { defaultChartId: null } },
    ),
  ])

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: 'chart.delete',
    targetType: 'chart',
    targetId: id,
    metadata: { name: chart.name, userId: String(chart.userId) },
  })
}
