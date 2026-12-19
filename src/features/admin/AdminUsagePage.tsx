'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/admin/AdminUsagePage.tsx
//  Feature usage: who uses each saved feature on each plan, how
//  much was added lately, tracker outcomes, and users close to
//  their save limit (people to offer an upgrade).
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { AdminMessage } from '@/features/admin/AdminMessage'
import { adminErrorMessage, useAdminQuery } from '@/features/admin/queries'
import { rate } from '@/lib/admin/growth'
import {
  NEAR_LIMIT_SHARE,
  USAGE_FEATURES,
  USAGE_PLANS,
  USAGE_RANGES,
  type FeatureUsage,
  type UsageRange,
  type UsageReport,
} from '@/lib/admin/featureUsage'
import type { UserPlan } from '@/types/astrology'
import { cn } from '@/lib/ui/cn'
import css from './AdminReport.module.css'

const PLAN_LABEL: Record<UserPlan, string> = { free: 'Free', gold: 'Gold', platinum: 'Platinum' }
const FEATURE = Object.fromEntries(USAGE_FEATURES.map((f) => [f.key, f])) as Record<FeatureUsage['key'], (typeof USAGE_FEATURES)[number]>

export default function AdminUsagePage() {
  const [days, setDays] = useState<UsageRange>(30)
  const query = useAdminQuery<UsageReport>(['usage', days], `/api/admin/usage?days=${days}`)
  const data = query.data
  const [dismissedError, setDismissedError] = useState<unknown>(null)
  const error = query.error !== dismissedError ? adminErrorMessage(query.error, 'Failed to load feature usage') : null

  if (query.isFetching && !data) {
    return <div className={css.loading}><VedaanshLoader message="Counting what people use…" /></div>
  }
  if (!data) return <div className={css.failed}>{error || 'No usage data'}</div>

  const trackers = data.features.filter((f) => f.statuses && Object.keys(f.statuses).length > 0)

  return (
    <div className={css.page}>
      <AdminMessage message={error} type="error" onDismiss={() => setDismissedError(query.error)} />

      <div className={css.header}>
        <div>
          <h1 className={css.h1}>Usage</h1>
          <p className={css.sub}>Which saved features people use, by the plan they are on now.</p>
        </div>
        <div className={css.range} role="group" aria-label="Range">
          {USAGE_RANGES.map((r) => (
            <button key={r} type="button" className={cn(css.rangeBtn, r === days && css.rangeActive)} aria-pressed={r === days}
              onClick={() => setDays(r)}>
              {r} days
            </button>
          ))}
        </div>
      </div>

      <section className={css.box}>
        <h2 className={css.h2}>Who uses what</h2>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead>
              <tr>
                <th>Feature</th>
                {USAGE_PLANS.map((p) => (
                  <th key={p} className={css.num}>
                    {PLAN_LABEL[p]}
                    <div className={css.muted}>{data.planUsers[p].toLocaleString()} users</div>
                  </th>
                ))}
                <th className={css.num}>Saved in all</th>
                <th className={css.num}>Added, {data.days} days</th>
                <th className={css.num}>Users adding, {data.days} days</th>
              </tr>
            </thead>
            <tbody>
              {data.features.map((f) => (
                <tr key={f.key}>
                  <td>
                    <div className={css.userLink}>{FEATURE[f.key].label}</div>
                    <div className={css.small}>{FEATURE[f.key].plans}</div>
                  </td>
                  {USAGE_PLANS.map((p) => {
                    const share = rate(f.byPlan[p].users, data.planUsers[p])
                    return (
                      <td key={p} className={css.num}>
                        <div>{f.byPlan[p].users.toLocaleString()}</div>
                        <div className={css.small}>{share == null ? '—' : `${share}%`}</div>
                        <ShareBar share={share} />
                      </td>
                    )
                  })}
                  <td className={css.num}>
                    {f.total.records.toLocaleString()}
                    {f.anonymous ? <div className={css.small}>+ {f.anonymous.toLocaleString()} without an account</div> : null}
                  </td>
                  <td className={css.num}>{f.total.newRecords.toLocaleString()}</td>
                  <td className={css.num}>{f.total.activeUsers.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.note}>
          Each plan column shows the users on that plan who have saved at least one, and what share of all that plan&apos;s users
          they are. Plans are what users are on now, so someone who used the Client CRM on Platinum and has since lapsed counts under
          Free. Paid readings are built on request and not saved, so they are not counted here.
        </p>
      </section>

      {trackers.length > 0 && (
        <section className={css.box}>
          <h2 className={css.h2}>Tracker outcomes</h2>
          <div className={css.stats}>
            {trackers.map((f) => {
              const s = f.statuses!
              const total = Object.values(s).reduce((a, n) => a + n, 0)
              return (
                <div key={f.key} className={css.stat}>
                  <div className={css.statLabel}>{FEATURE[f.key].label}</div>
                  <div className={css.statValue}>{total.toLocaleString()}</div>
                  <div className={css.statHint}>
                    {['active', 'completed', 'abandoned'].map((k) => `${s[k] ?? 0} ${k}`).join(' · ')}
                    {rate(s.completed ?? 0, (s.completed ?? 0) + (s.abandoned ?? 0)) != null && (
                      <> · {rate(s.completed ?? 0, (s.completed ?? 0) + (s.abandoned ?? 0))}% of finished ones completed</>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className={css.box}>
        <h2 className={css.h2}>Close to their save limit</h2>
        {data.nearLimit.length === 0 ? (
          <p className={css.empty}>Nobody is near a limit.</p>
        ) : (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Plan</th>
                  <th className={css.num}>Charts</th>
                  <th className={css.num}>Matches</th>
                </tr>
              </thead>
              <tbody>
                {data.nearLimit.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <Link href={`/admin/users/${u._id}`} className={css.userLink}>{u.name || 'Unnamed'}</Link>
                      {u.email && <div className={css.small}>{u.email}</div>}
                    </td>
                    <td>{PLAN_LABEL[u.plan]}</td>
                    <td className={cn(css.num, u.charts >= u.limit && css.warn)}>{u.charts} / {u.limit}</td>
                    <td className={cn(css.num, u.milan >= u.limit && css.warn)}>{u.milan} / {u.limit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className={css.note}>
          Users with {Math.round(NEAR_LIMIT_SHARE * 100)}% or more of their plan&apos;s chart or match limit saved, fullest first (up to 30).
          Red means they are at the limit and cannot save more.
        </p>
      </section>
    </div>
  )
}

function ShareBar({ share }: { share: number | null }) {
  return (
    <div className={css.shareTrack} aria-hidden>
      <div className={css.shareFill} style={{ width: `${Math.min(100, share ?? 0)}%` }} />
    </div>
  )
}
