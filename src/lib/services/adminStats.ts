import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { Chart } from '@/lib/db/models/Chart'
import { Subscription } from '@/lib/db/models/Subscription'
import { getEffectivePlan } from '@/lib/subscription/entitlements'
import { PaymentRequest } from '@/lib/db/models/PaymentRequest'
import { FeatureRequest } from '@/lib/db/models/FeatureRequest'
import { getAdminHealth } from '@/lib/services/adminHealth'

const EXPIRING_WINDOW_DAYS = 7

export async function getStats() {
  await connectDB()
  const now = new Date()
  const expiringFilter = {
    plan: { $in: ['gold', 'platinum'] },
    planExpiresAt: { $gt: now, $lte: new Date(now.getTime() + EXPIRING_WINDOW_DAYS * 86_400_000) },
  }

  const [
    totalUsers,
    totalCharts,
    activeSubscriptions,
    usersForDistribution,
    recentUsers,
    recentCharts,
    pendingPayments,
    invoicedPayments,
    openFeatureRequests,
    expiringCount,
    expiringUsers,
    health,
  ] = await Promise.all([
    User.countDocuments(),
    Chart.countDocuments(),
    Subscription.countDocuments({ status: 'active' }),
    User.find().select('plan planExpiresAt').lean(),
    User.find().sort({ createdAt: -1 }).limit(5).select('name email plan planExpiresAt createdAt').lean(),
    Chart.find().sort({ createdAt: -1 }).limit(5).select('name birthPlace createdAt').lean(),
    PaymentRequest.countDocuments({ status: 'pending' }),
    PaymentRequest.countDocuments({ status: 'invoiced' }),
    FeatureRequest.countDocuments({ status: 'open' }),
    User.countDocuments(expiringFilter),
    User.find(expiringFilter).sort({ planExpiresAt: 1 }).limit(5).select('name email plan planExpiresAt').lean(),
    getAdminHealth(),
  ])

  const distribution = { free: 0, gold: 0, platinum: 0 }
  for (const u of usersForDistribution) {
    const effective = getEffectivePlan(u.plan, u.planExpiresAt)
    distribution[effective]++
  }

  const stats = {
    overview: {
      totalUsers,
      totalCharts,
      activeSubscriptions,
    },
    distribution,
    recentActivities: {
      users: recentUsers.map(u => ({
        ...u,
        plan: getEffectivePlan(u.plan, u.planExpiresAt),
      })),
      charts: recentCharts,
    },
    pending: {
      paymentRequests: pendingPayments,
      invoicedPayments,
      featureRequests: openFeatureRequests,
      expiringSoon: { days: EXPIRING_WINDOW_DAYS, count: expiringCount, users: expiringUsers },
    },
    health,
    system: {
      nodeVersion: process.version,
      memoryUsage: process.memoryUsage().heapUsed / 1024 / 1024,
      uptime: process.uptime(),
    },
  }

  return { stats }
}
