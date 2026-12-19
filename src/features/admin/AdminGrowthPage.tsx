'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/admin/AdminGrowthPage.tsx
//  Growth trends: weekly signups, first payments and lapsed paid
//  plans, with each total compared to the weeks before.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { AdminMessage } from '@/features/admin/AdminMessage'
import { adminErrorMessage, useAdminQuery } from '@/features/admin/queries'
import {
  GROWTH_RANGES,
  rate,
  type GrowthRange,
  type GrowthReport,
  type GrowthTotal,
  type GrowthWeek,
} from '@/lib/admin/growth'
import { cn } from '@/lib/ui/cn'
import css from './AdminReport.module.css'

const COLORS = {
  signups: 'var(--gold)',
  firstPayments: 'var(--teal)',
  lapsed: 'var(--rose)',
}

export default function AdminGrowthPage() {
  const [weeks, setWeeks] = useState<GrowthRange>(12)
  const query = useAdminQuery<GrowthReport>(['growth', weeks], `/api/admin/growth?weeks=${weeks}`)
  const data = query.data
  const [dismissedError, setDismissedError] = useState<unknown>(null)
  const error = query.error !== dismissedError ? adminErrorMessage(query.error, 'Failed to load growth trends') : null

  if (query.isFetching && !data) {
    return <div className={css.loading}><VedaanshLoader message="Counting the weeks…" /></div>
  }
  if (!data) return <div className={css.failed}>{error || 'No growth data'}</div>

  const prevLabel = `vs the ${data.weeks} weeks before`

  return (
    <div className={css.page}>
      <AdminMessage message={error} type="error" onDismiss={() => setDismissedError(query.error)} />

      <div className={css.header}>
        <div>
          <h1 className={css.h1}>Growth</h1>
          <p className={css.sub}>Weeks start on Monday, India time. The current week is still running.</p>
        </div>
        <div className={css.range} role="group" aria-label="Range">
          {GROWTH_RANGES.map((r) => (
            <button
              key={r}
              type="button"
              className={cn(css.rangeBtn, r === weeks && css.rangeActive)}
              aria-pressed={r === weeks}
              onClick={() => setWeeks(r)}
            >
              {r} weeks
            </button>
          ))}
        </div>
      </div>

      <div className={css.stats}>
        <Stat label="Signups" total={data.totals.signups} hint={prevLabel} />
        <Stat label="First payments" total={data.totals.firstPayments} hint={prevLabel} />
        <Stat label="Paid plans lapsed" total={data.totals.lapsed} hint={prevLabel} upIsBad />
        <div className={css.stat}>
          <div className={css.statLabel}>Signups who paid</div>
          <div className={css.statValue}>{fmtPct(data.totals.conversion.value)}</div>
          <div className={css.statHint}>{fmtPct(data.totals.conversion.prev)} for the {data.weeks} weeks before</div>
        </div>
        <div className={css.stat}>
          <div className={css.statLabel}>Paid users now</div>
          <div className={css.statValue}>{data.paidNow.toLocaleString()}</div>
          <div className={css.statHint}>Gold and Platinum, not expired</div>
        </div>
      </div>

      <section className={css.box}>
        <h2 className={css.h2}>Signups per week</h2>
        <WeeklyBars weeks={data.series} series={[{ key: 'signups', label: 'Signups', color: COLORS.signups }]} />
      </section>

      <section className={css.box}>
        <h2 className={css.h2}>First payments and lapsed plans per week</h2>
        <WeeklyBars
          weeks={data.series}
          series={[
            { key: 'firstPayments', label: 'First payments', color: COLORS.firstPayments },
            { key: 'lapsed', label: 'Lapsed', color: COLORS.lapsed },
          ]}
        />
      </section>

      <section className={css.box}>
        <h2 className={css.h2}>Week by week</h2>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead>
              <tr>
                <th>Week of</th>
                <th className={css.num}>Signups</th>
                <th className={css.num}>First payments</th>
                <th className={css.num}>Lapsed</th>
                <th className={css.num}>Net paid</th>
                <th className={css.num}>Signups who paid</th>
              </tr>
            </thead>
            <tbody>
              {[...data.series].reverse().map((w) => {
                const net = w.firstPayments - w.lapsed
                const paidShare = rate(w.signupsPaid, w.signups)
                return (
                  <tr key={w.week}>
                    <td>
                      {fmtWeek(w.week)}
                      {w.partial && <span className={css.partial}>so far</span>}
                    </td>
                    <td className={css.num}>{w.signups}</td>
                    <td className={css.num}>{w.firstPayments}</td>
                    <td className={css.num}>{w.lapsed}</td>
                    <td className={cn(css.num, net > 0 && css.up, net < 0 && css.down)}>{net > 0 ? `+${net}` : net}</td>
                    <td className={css.num}>
                      {w.signupsPaid}
                      {paidShare != null && <span className={css.muted}> ({fmtPct(paidShare)})</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className={css.note}>
          First payment: a user&apos;s first Razorpay or invoice payment. Plans set by hand in admin are not counted.
          Lapsed: a Gold or Platinum plan that ran out that week and was not renewed.
        </p>
      </section>
    </div>
  )
}

function Stat({ label, total, hint, upIsBad = false }: { label: string; total: GrowthTotal; hint: string; upIsBad?: boolean }) {
  const { change } = total
  const good = change != null && change !== 0 && (change > 0) !== upIsBad
  const bad = change != null && change !== 0 && !good
  return (
    <div className={css.stat}>
      <div className={css.statLabel}>{label}</div>
      <div className={css.statValue}>{total.value.toLocaleString()}</div>
      <div className={css.statHint}>
        {change == null ? (
          <>{total.prev.toLocaleString()} {hint}</>
        ) : (
          <span className={cn(css.change, good && css.up, bad && css.down)}>
            {change > 0 ? <ArrowUpRight size={14} aria-hidden /> : change < 0 ? <ArrowDownRight size={14} aria-hidden /> : null}
            {change > 0 ? '+' : ''}{change}% <span className={css.muted}>{hint} ({total.prev.toLocaleString()})</span>
          </span>
        )}
      </div>
    </div>
  )
}

type BarSeries = { key: 'signups' | 'firstPayments' | 'lapsed'; label: string; color: string }

/** Grouped weekly bars. The running week is drawn lighter. */
function WeeklyBars({ weeks, series }: { weeks: GrowthWeek[]; series: BarSeries[] }) {
  const W = 760
  const H = 200
  const padL = 34
  const padR = 6
  const padT = 10
  const padB = 24
  const max = Math.max(2, ...weeks.flatMap((w) => series.map((s) => w[s.key])))
  const top = niceMax(max)
  const slot = (W - padL - padR) / weeks.length
  const gap = Math.min(6, slot * 0.25)
  const barW = Math.max(1.5, (slot - gap) / series.length)
  const y = (v: number) => padT + (1 - v / top) * (H - padT - padB)
  const labelEvery = Math.ceil(weeks.length / 8)
  const empty = weeks.every((w) => series.every((s) => w[s.key] === 0))

  return (
    <div>
      {series.length > 1 && (
        <div className={css.legend}>
          {series.map((s) => (
            <span key={s.key} className={css.legendItem}>
              <span className={css.swatch} style={{ background: s.color }} aria-hidden />
              {s.label}
            </span>
          ))}
        </div>
      )}
      <div className={css.chartWrap}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className={css.chart} role="img"
          aria-label={`${series.map((s) => s.label).join(' and ')} per week`}>
          {[0, 0.5, 1].map((p) => (
            <g key={p}>
              <line x1={padL} x2={W - padR} y1={y(top * p)} y2={y(top * p)} stroke="var(--border-soft)" />
              <text x={padL - 6} y={y(top * p)} textAnchor="end" dominantBaseline="middle" fontSize={10} fill="var(--text-muted)">
                {Math.round(top * p)}
              </text>
            </g>
          ))}
          {weeks.map((w, i) => {
            const x0 = padL + i * slot + gap / 2
            return (
              <g key={w.week} opacity={w.partial ? 0.5 : 1}>
                {series.map((s, j) => {
                  const v = w[s.key]
                  const h = Math.max(v > 0 ? 1.5 : 0, y(0) - y(v))
                  return (
                    <rect key={s.key} x={x0 + j * barW} y={y(0) - h} width={Math.max(1, barW - 1)} height={h} rx={1.5} fill={s.color}>
                      <title>{`${s.label}, week of ${fmtWeek(w.week)}${w.partial ? ' (so far)' : ''}: ${v}`}</title>
                    </rect>
                  )
                })}
                {i % labelEvery === 0 && (
                  <text x={x0 + (slot - gap) / 2} y={H - 6} textAnchor="middle" fontSize={10} fill="var(--text-muted)">
                    {fmtWeek(w.week)}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
        {empty && <div className={css.emptyChart}>Nothing in this range yet</div>}
      </div>
    </div>
  )
}

/** A round axis top at or above `n` (1, 1.5, 2, 3, 5 or 7.5 × 10^k), so half of it is round too. */
function niceMax(n: number): number {
  const p = 10 ** Math.floor(Math.log10(n))
  for (const m of [1, 1.5, 2, 3, 5, 7.5, 10]) if (m * p >= n) return m * p
  return 10 * p
}

function fmtWeek(key: string): string {
  return new Date(`${key}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
}

function fmtPct(v: number | null): string {
  return v == null ? '—' : `${v}%`
}
