import connectDB from '@/lib/db/mongodb'
import { Subscription } from '@/lib/db/models/Subscription'
import { parsePaginationParams, paginationMeta } from '@/lib/admin/pagination'

export async function getRevenue(searchParams: URLSearchParams) {
  const { page, limit, skip } = parsePaginationParams(searchParams)
  const status = searchParams.get('status')?.trim() || ''
  const plan = searchParams.get('plan')?.trim() || ''

  const filter: Record<string, unknown> = {}
  if (status) filter.status = status
  if (plan) filter.plan = plan

  await connectDB()

  const activeFilter = { ...filter, status: 'active' }
  const [subscriptions, total, activeSubscriptions] = await Promise.all([
    Subscription.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Subscription.countDocuments(filter),
    Subscription.find(activeFilter).select('amount interval currency').lean(),
  ])

  // INR and USD are totalled separately; records from before USD support are INR.
  type ActiveSub = (typeof activeSubscriptions)[number]
  const monthlyMajor = (subs: ActiveSub[]) => subs.reduce((acc, s) => {
    const monthlyAmount = s.interval === 'yearly' ? s.amount / 12 : s.amount
    return acc + monthlyAmount / 100
  }, 0)
  const totalMinor = (subs: ActiveSub[]) => subs.reduce((acc, s) => acc + s.amount, 0)

  const inrSubs = activeSubscriptions.filter(s => (s.currency ?? 'INR') === 'INR')
  const usdSubs = activeSubscriptions.filter(s => s.currency === 'USD')
  const mrrEstimate = monthlyMajor(inrSubs)
  const totalActiveAmount = totalMinor(inrSubs)

  return {
    revenue: {
      totalSubscriptions: total,
      activeSubscriptions: activeSubscriptions.length,
      mrrEstimate,
      activeSubscriptionValueInr: Math.round(totalActiveAmount / 100),
      usd: {
        activeSubscriptions: usdSubs.length,
        mrrEstimate: monthlyMajor(usdSubs),
        activeSubscriptionValue: totalMinor(usdSubs) / 100,
      },
      subscriptions,
      pagination: paginationMeta(page, limit, total),
    },
  }
}
