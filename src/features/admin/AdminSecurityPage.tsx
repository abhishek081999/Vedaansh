'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/admin/AdminSecurityPage.tsx
//  Security events: wrong passwords, lockouts, rate limits, blocked
//  requests, bad webhook or cron calls. Counts per hour, the IPs
//  behind most of them and the latest events with their details.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { AdminMessage } from '@/features/admin/AdminMessage'
import { adminErrorMessage, useAdminQuery } from '@/features/admin/queries'
import {
  SECURITY_EVENT_INFO,
  SECURITY_EVENT_NAMES,
  SECURITY_GROUPS,
  SECURITY_RANGES,
  type SecurityEventName,
  type SecurityGroup,
  type SecurityRangeHours,
  type SecurityReport,
} from '@/lib/admin/securityEvents'
import { cn } from '@/lib/ui/cn'
import css from './AdminReport.module.css'

const GROUP_COLORS: Record<SecurityGroup, string> = {
  signin: 'var(--rose)',
  abuse: 'var(--gold)',
  integrations: 'var(--accent)',
  load: 'var(--teal)',
  payments: 'var(--text-muted)',
}

export default function AdminSecurityPage() {
  const [hours, setHours] = useState<SecurityRangeHours>(24)
  const [event, setEvent] = useState<SecurityEventName | ''>('')
  const params = new URLSearchParams({ hours: String(hours) })
  if (event) params.set('event', event)
  const query = useAdminQuery<SecurityReport>(['security', hours, event], `/api/admin/security?${params}`)
  const data = query.data
  const [dismissedError, setDismissedError] = useState<unknown>(null)
  const error = query.error !== dismissedError ? adminErrorMessage(query.error, 'Failed to load security events') : null

  if (query.isFetching && !data) {
    return <div className={css.loading}><VedaanshLoader message="Reading the security log…" /></div>
  }
  if (!data) return <div className={css.failed}>{error || 'No security data'}</div>

  const rangeLabel = SECURITY_RANGES.find((r) => r.hours === data.hours)?.label ?? `${data.hours} hours`
  const groupTotal = (g: SecurityGroup) =>
    SECURITY_EVENT_NAMES.filter((e) => SECURITY_EVENT_INFO[e].group === g).reduce((a, e) => a + (data.totals[e] ?? 0), 0)

  return (
    <div className={css.page}>
      <AdminMessage message={error} type="error" onDismiss={() => setDismissedError(query.error)} />

      <div className={css.header}>
        <div>
          <h1 className={css.h1}>Security</h1>
          <p className={css.sub}>Wrong passwords, lockouts, rate limits and refused requests. Kept for 8 days.</p>
        </div>
        <div className={css.range} role="group" aria-label="Range">
          {SECURITY_RANGES.map((r) => (
            <button
              key={r.hours}
              type="button"
              className={cn(css.rangeBtn, r.hours === hours && css.rangeActive)}
              aria-pressed={r.hours === hours}
              onClick={() => setHours(r.hours)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {!data.stored && (
        <div className={css.banner}>
          {data.redisError ? (
            <>
              Redis refused the request: <span className={css.ids}>{data.redisError}</span>. Until that is fixed,
              security events are only in the server log, and rate limits and sign-in lockouts fall back to per-server memory.
            </>
          ) : (
            <>
              Redis is not set up, so security events are only written to the server log. Set UPSTASH_REDIS_REST_URL
              and UPSTASH_REDIS_REST_TOKEN to keep them here.
            </>
          )}
        </div>
      )}

      <div className={css.stats}>
        {SECURITY_GROUPS.map((g) => {
          const names = SECURITY_EVENT_NAMES.filter((e) => SECURITY_EVENT_INFO[e].group === g.id)
          const total = groupTotal(g.id)
          return (
            <div key={g.id} className={css.stat}>
              <div className={css.statLabel}>
                <span className={css.swatch} style={{ background: GROUP_COLORS[g.id], display: 'inline-block', marginRight: 6 }} aria-hidden />
                {g.label}
              </div>
              <div className={css.statValue}>{total.toLocaleString()}</div>
              <div className={css.statHint}>
                {names.filter((e) => data.totals[e]).map((e) => `${SECURITY_EVENT_INFO[e].label} ${data.totals[e]}`).join(' · ')
                  || `None in ${rangeLabel}`}
              </div>
            </div>
          )
        })}
      </div>

      <section className={css.box}>
        <h2 className={css.h2}>Per hour</h2>
        <HourBars series={data.series} />
      </section>

      <section className={css.box}>
        <h2 className={css.h2}>By event</h2>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead>
              <tr>
                <th>Event</th>
                <th>What it means</th>
                <th className={css.num}>{rangeLabel}</th>
                <th>Last seen</th>
              </tr>
            </thead>
            <tbody>
              {SECURITY_EVENT_NAMES.map((e) => (
                <tr key={e}>
                  <td>
                    <button type="button" className={cn(css.chip, e === event && css.chipActive)} aria-pressed={e === event}
                      onClick={() => setEvent(e === event ? '' : e)}>
                      {SECURITY_EVENT_INFO[e].label}
                    </button>
                  </td>
                  <td className={css.small}>
                    {SECURITY_EVENT_INFO[e].hint}
                    {SECURITY_EVENT_INFO[e].group === 'payments' && <> <Link href="/admin/payments" className={css.userLink}>Payments</Link></>}
                  </td>
                  <td className={cn(css.num, (data.totals[e] ?? 0) > 0 && SECURITY_EVENT_INFO[e].group === 'signin' && css.warn)}>
                    {(data.totals[e] ?? 0).toLocaleString()}
                  </td>
                  <td className={css.small}>{data.lastSeen[e] ? fmtDateTime(data.lastSeen[e]!) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={css.box}>
        <h2 className={css.h2}>IPs behind the most events</h2>
        {data.topIps.length === 0 ? (
          <p className={css.empty}>None in {rangeLabel}.</p>
        ) : (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>IP address</th>
                  <th className={css.num}>Events</th>
                </tr>
              </thead>
              <tbody>
                {data.topIps.map((r) => (
                  <tr key={r.ip}>
                    <td className={css.ids}>{r.ip}</td>
                    <td className={css.num}>{r.count.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className={css.note}>
          Counted per UTC day, so the 24-hour view can include part of yesterday. To block an address, add a rule in Cloudflare.
        </p>
      </section>

      <section className={css.box}>
        <h2 className={css.h2}>
          Latest events{event && <>: {SECURITY_EVENT_INFO[event].label}</>}
        </h2>
        {event && (
          <div className={css.chips}>
            <button type="button" className={css.chip} onClick={() => setEvent('')}>Show all events</button>
          </div>
        )}
        {data.recent.length === 0 ? (
          <p className={css.empty}>None in {rangeLabel}.</p>
        ) : (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Event</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((r, i) => (
                  <tr key={`${r.at}-${r.event}-${i}`}>
                    <td className={css.small}>{fmtDateTime(r.at)}</td>
                    <td>
                      <span className={cn(css.tag, SECURITY_EVENT_INFO[r.event]?.group === 'signin' && css.tagProblem)}>
                        {SECURITY_EVENT_INFO[r.event]?.label ?? r.event}
                      </span>
                    </td>
                    <td className={css.ids}>{details(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className={css.note}>The last 100 of each event are kept.</p>
      </section>
    </div>
  )
}

/** Stacked bars per hour, one colour per group. */
function HourBars({ series }: { series: SecurityReport['series'] }) {
  const W = 760
  const H = 180
  const padL = 34
  const padR = 6
  const padT = 10
  const padB = 24
  const groupsIn = (counts: SecurityReport['series'][number]['counts']) =>
    SECURITY_GROUPS.map((g) => ({
      group: g,
      n: SECURITY_EVENT_NAMES.filter((e) => SECURITY_EVENT_INFO[e].group === g.id).reduce((a, e) => a + (counts[e] ?? 0), 0),
    }))
  const totals = series.map((s) => groupsIn(s.counts).reduce((a, g) => a + g.n, 0))
  const top = niceMax(Math.max(2, ...totals))
  const slot = (W - padL - padR) / Math.max(1, series.length)
  const barW = Math.max(1, slot - Math.min(4, slot * 0.25))
  const y = (v: number) => padT + (1 - v / top) * (H - padT - padB)
  const labelEvery = Math.ceil(series.length / 8)
  const empty = totals.every((t) => t === 0)

  return (
    <div>
      <div className={css.legend}>
        {SECURITY_GROUPS.map((g) => (
          <span key={g.id} className={css.legendItem}>
            <span className={css.swatch} style={{ background: GROUP_COLORS[g.id] }} aria-hidden />
            {g.label}
          </span>
        ))}
      </div>
      <div className={css.chartWrap}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className={css.chart} role="img" aria-label="Security events per hour">
          {[0, 0.5, 1].map((p) => (
            <g key={p}>
              <line x1={padL} x2={W - padR} y1={y(top * p)} y2={y(top * p)} stroke="var(--border-soft)" />
              <text x={padL - 6} y={y(top * p)} textAnchor="end" dominantBaseline="middle" fontSize={10} fill="var(--text-muted)">
                {Math.round(top * p)}
              </text>
            </g>
          ))}
          {series.map((s, i) => {
            const x = padL + i * slot
            let base = 0
            const parts = groupsIn(s.counts)
            const label = parts.filter((g) => g.n).map((g) => `${g.group.label} ${g.n}`).join(', ') || 'none'
            return (
              <g key={s.at}>
                <title>{`${fmtHour(s.at)}: ${label}`}</title>
                {parts.map(({ group, n }) => {
                  if (!n) return null
                  const y0 = y(base)
                  base += n
                  const y1 = y(base)
                  return <rect key={group.id} x={x} y={y1} width={barW} height={Math.max(1, y0 - y1)} fill={GROUP_COLORS[group.id]} />
                })}
                {i % labelEvery === 0 && (
                  <text x={x + barW / 2} y={H - 6} textAnchor="middle" fontSize={10} fill="var(--text-muted)">
                    {fmtHour(s.at)}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
        {empty && <div className={css.emptyChart}>No security events in this range</div>}
      </div>
    </div>
  )
}

function details(r: SecurityReport['recent'][number]): string {
  return Object.entries(r)
    .filter(([k]) => k !== 'event' && k !== 'at')
    .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
    .join(' · ') || '—'
}

/** A round axis top at or above `n` (1, 1.5, 2, 3, 5 or 7.5 × 10^k). */
function niceMax(n: number): number {
  const p = 10 ** Math.floor(Math.log10(n))
  for (const m of [1, 1.5, 2, 3, 5, 7.5, 10]) if (m * p >= n) return m * p
  return 10 * p
}

function fmtHour(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric' })
}

function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', second: '2-digit' })
}
