'use client'

import { apiFetch, ApiError } from '@/lib/query/api'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useRouter } from '@/i18n/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { Activity, CreditCard, FileText, Megaphone, ScrollText, TicketPercent, Trash2, Users } from 'lucide-react'
import { cn } from '@/lib/ui/cn'
import css from './AdminDashboardPage.module.css'
import { AdminMessage } from '@/features/admin/AdminMessage'
import { adminErrorMessage, useAdminQuery } from '@/features/admin/queries'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'

export default function AdminPage() {
  const router = useRouter()
  const statsQuery = useAdminQuery<{ stats: AdminStats }>(['stats'], '/api/admin/stats')
  const stats = statsQuery.data?.stats ?? null
  const loading = statsQuery.isPending
  const [actionError, setError] = useState<string | null>(null)
  const [dismissedError, setDismissedError] = useState<unknown>(null)
  const error = actionError ?? (statsQuery.error !== dismissedError ? adminErrorMessage(statsQuery.error, 'Failed to fetch stats') : null)
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const [broadcastOpen, setBroadcastOpen] = useState(false)
  const [broadcastSubject, setBroadcastSubject] = useState('')
  const [broadcastMessage, setBroadcastMessage] = useState('')
  const [broadcastAudience, setBroadcastAudience] = useState<'all' | 'paid' | 'free'>('all')
  const countQuery = useAdminQuery<{ recipientCount: number; emailConfigured: boolean }>(
    ['broadcast-count', broadcastAudience],
    `/api/admin/broadcast?audience=${broadcastAudience}`,
    broadcastOpen,
  )
  const recipientCount = countQuery.isPlaceholderData ? undefined : countQuery.data?.recipientCount

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)

    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const queryClient = useQueryClient()
  async function runPlanExpiryJob() {
    if (!window.confirm('Run the plan-expiry job now? It emails paid users whose plan ends soon or just ended. Each reminder goes out only once, so users already reminded get nothing new.')) return
    setBusy('plan-expiry')
    setMessage(null)
    try {
      const json = await apiFetch<{ message?: string }>('/api/admin/jobs/plan-expiry', { method: 'POST', json: {} })
      setMessage(json.message ?? null)
    } catch (e) {
      setError(e instanceof ApiError ? e.message || 'The job failed' : 'Network error while running the job')
    } finally {
      setBusy(null)
      // The health row shows the new run.
      void queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] })
    }
  }

  async function runCleanup() {
    if (!window.confirm('Clear Redis cache for charts, panchang, atlas, and horoscope? This cannot be undone.')) return
    setBusy('cleanup')
    setMessage(null)
    try {
      const json = await apiFetch<{ message?: string }>('/api/admin/cleanup', { method: 'POST', json: { targets: ['all'] } })
      setMessage(json.message ?? null)
    } catch (e) {
      setError(e instanceof ApiError ? e.message || 'Cleanup failed' : 'Network error during cleanup')
    } finally {
      setBusy(null)
    }
  }

  async function submitBroadcast(test: boolean) {
    if (!test) {
      if (recipientCount === undefined) return
      const ok = window.confirm(
        `Send "${broadcastSubject.trim()}" to ${recipientCount} ${recipientCount === 1 ? 'person' : 'people'}? Emails cannot be recalled once sent.`,
      )
      if (!ok) return
    }
    setBusy(test ? 'broadcast-test' : 'broadcast')
    setError(null)
    setMessage(null)
    try {
      const json = await apiFetch<{ message?: string }>('/api/admin/broadcast', { method: 'POST', json: {
          subject: broadcastSubject,
          message: broadcastMessage,
          audience: broadcastAudience,
          test,
        } })
      setMessage(json.message ?? null)
      if (!test) {
        setBroadcastOpen(false)
        setBroadcastSubject('')
        setBroadcastMessage('')
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message || 'Broadcast failed' : 'Network error during broadcast')
    } finally {
      setBusy(null)
    }
  }

  if (loading) {
    return (
      <div className={css.loading}>
        <VedaanshLoader message="Loading system telemetry…" />
      </div>
    )
  }
  if (!stats) return <div className={css.failed}>Error: {error ?? 'Failed to fetch stats'}</div>

  return (
    <div className={cn(css.page, isMobile && css.mobile)}>
      <AdminMessage message={message} type="success" onDismiss={() => setMessage(null)} />
      <AdminMessage message={error} type="error" onDismiss={() => { setError(null); setDismissedError(statsQuery.error) }} />

      <div className={css.stats}>
        <StatCard label="Total Users" value={stats.overview.totalUsers} icon={<Users size="1em" aria-hidden />} color="var(--teal)" />
        <StatCard label="Total Charts" value={stats.overview.totalCharts} icon={<FileText size="1em" aria-hidden />} color="var(--gold)" />
        <StatCard label="Active Subs" value={stats.overview.activeSubscriptions} icon={<CreditCard size="1em" aria-hidden />} color="var(--accent)" />
        <StatCard label="Uptime" value={`${Math.floor(stats.system.uptime / 3600)}h`} icon={<Activity size="1em" aria-hidden />} color="var(--rose)" />
      </div>

      <WaitingForYou pending={stats.pending} />

      <div className={css.panels}>
        <div className={css.box}>
          <h3 className={css.h3}>Plan Distribution (effective)</h3>
          <div className={css.progressList}>
            <ProgressLine label="Free" value={stats.distribution.free ?? 0} total={stats.overview.totalUsers} tone="muted" />
            <ProgressLine label="Gold" value={stats.distribution.gold ?? 0} total={stats.overview.totalUsers} tone="gold" />
            <ProgressLine label="Platinum" value={stats.distribution.platinum ?? 0} total={stats.overview.totalUsers} tone="accent" />
          </div>
        </div>

        <SystemHealth health={stats.health} system={stats.system} onRunJob={runPlanExpiryJob} jobBusy={busy === 'plan-expiry'} />
      </div>

      <div className={css.box}>
        <h3 className={css.h3}>Command Center</h3>
        <div className={css.commands}>
          <AdminAction icon={<TicketPercent size="1em" aria-hidden />} label="Promo & Coupons" sub="Billing offers" isMobile={isMobile} onClick={() => router.push('/admin/billing')} />
          <AdminAction icon={<Megaphone size="1em" aria-hidden />} label="Broadcast" sub="Email users" isMobile={isMobile} onClick={() => setBroadcastOpen(true)} disabled={busy?.startsWith('broadcast')} />
          <AdminAction icon={<Trash2 size="1em" aria-hidden />} label="Cleanup" sub="Redis cache" isMobile={isMobile} onClick={runCleanup} disabled={busy === 'cleanup'} />
          <AdminAction icon={<ScrollText size="1em" aria-hidden />} label="Audit" sub="System events" isMobile={isMobile} onClick={() => router.push('/admin/audit')} />
        </div>
      </div>

      {broadcastOpen && (
        <div className={cn(css.box, css.broadcast)}>
          <h3 className={css.h3}>Broadcast Announcement</h3>
          <input
            value={broadcastSubject}
            onChange={e => setBroadcastSubject(e.target.value)}
            placeholder="Subject"
            className={css.input}
          />
          <textarea
            value={broadcastMessage}
            onChange={e => setBroadcastMessage(e.target.value)}
            placeholder="Message"
            rows={4}
            className={cn(css.input, css.textarea)}
          />
          <select value={broadcastAudience} onChange={e => setBroadcastAudience(e.target.value as 'all' | 'paid' | 'free')} className={css.input}>
            <option value="all">All users</option>
            <option value="paid">Paid users</option>
            <option value="free">Free users</option>
          </select>
          <small className={css.muted}>
            {recipientCount === undefined
              ? 'Counting recipients…'
              : `Reaches ${recipientCount} ${recipientCount === 1 ? 'person' : 'people'} (unsubscribed users are skipped).`}
            {countQuery.data && !countQuery.data.emailConfigured && ' RESEND_API_KEY is not set: the broadcast is only logged, not emailed.'}
            {' '}Every broadcast is recorded in the audit log.
          </small>
          {(broadcastSubject.trim() || broadcastMessage.trim()) && (
            <div className={css.preview} aria-label="Email preview">
              <div className={css.previewLabel}>Preview</div>
              <div className={css.previewSubject}>{broadcastSubject.trim() || '(no subject)'}</div>
              <div className={css.previewBody}>{broadcastMessage.trim()}</div>
              <div className={css.previewFoot}>You received this announcement from Vedaansh. Unsubscribe from announcements</div>
            </div>
          )}
          <div className={css.buttons}>
            <button
              className="btn btn-primary"
              disabled={!!busy || !broadcastSubject.trim() || !broadcastMessage.trim() || recipientCount === undefined || recipientCount === 0}
              onClick={() => void submitBroadcast(false)}
            >
              {busy === 'broadcast' ? 'Sending…' : 'Send broadcast'}
            </button>
            <button
              className="btn btn-secondary"
              disabled={!!busy || !broadcastSubject.trim() || !broadcastMessage.trim()}
              onClick={() => void submitBroadcast(true)}
            >
              {busy === 'broadcast-test' ? 'Sending test…' : 'Send test to me'}
            </button>
            <button className="btn btn-secondary" onClick={() => setBroadcastOpen(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className={css.recent}>
        <div className={css.box}>
          <div className={css.tableHead}>
            <h3 className={css.h3}>Recent Signups</h3>
            <Link href="/admin/users" className={css.viewAll}>View all</Link>
          </div>
          <div className={css.scroll}>
            <table className={css.table}>
              <tbody>
                {stats.recentActivities.users.map((u) => (
                  <tr key={u._id} className={css.row}>
                    <td className={cn(css.td, css.tdName)}>
                      <Link href={`/admin/users/${u._id}`} className={css.plainLink}>{u.name}</Link>
                    </td>
                    <td className={cn(css.td, css.tdMuted)}>{u.plan}</td>
                    <td className={cn(css.td, css.tdDate)}>{new Date(u.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className={css.box}>
          <div className={css.tableHead}>
            <h3 className={css.h3}>Recent Charts</h3>
            <Link href="/admin/charts" className={css.viewAll}>View all</Link>
          </div>
          <div className={css.scroll}>
            <table className={css.table}>
              <tbody>
                {stats.recentActivities.charts.map((c) => (
                  <tr key={c._id} className={css.row}>
                    <td className={cn(css.td, css.tdName)}>{c.name}</td>
                    <td className={cn(css.td, css.tdMuted)}>{c.birthPlace?.split(',')[0]}</td>
                    <td className={cn(css.td, css.tdDate)}>{new Date(c.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, icon, color }: { label: string; value: ReactNode; icon?: ReactNode; color: string }) {
  return (
    <div className={css.stat}>
      {icon && (
        <div className={css.statIcon} style={{ color }}>
          {icon}
        </div>
      )}
      <div>
        <div className={css.statLabel}>{label}</div>
        <div className={css.statValue}>{value}</div>
      </div>
    </div>
  )
}

const FILL_TONE = { muted: css.fillMuted, gold: css.fillGold, accent: css.fillAccent } as const

function ProgressLine({ label, value, total, tone }: { label: string; value: number; total: number; tone: keyof typeof FILL_TONE }) {
  const pct = total > 0 ? (value / total) * 100 : 0
  return (
    <div className={css.progress}>
      <div className={css.progressHead}>
        <span className={css.progressLabel}>{label}</span>
        <span className={css.progressCount}>{value} ({pct.toFixed(0)}%)</span>
      </div>
      <div className={css.track}>
        <div className={cn(css.fill, FILL_TONE[tone])} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function AdminAction({ icon, label, sub, isMobile, onClick, disabled }: {
  icon: ReactNode
  label: string
  sub: string
  isMobile: boolean
  onClick?: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(css.action, disabled && css.actionDisabled)}
    >
      {icon && <div className={css.actionIcon}>{icon}</div>}
      <div className={css.actionLabel}>{label}</div>
      {!isMobile && <div className={css.actionSub}>{sub}</div>}
    </button>
  )
}

/** Shape of GET /api/admin/stats (getStats in src/lib/services/adminStats.ts). */
type AdminStats = {
  overview: { totalUsers: number; totalCharts: number; activeSubscriptions: number }
  distribution: Record<'free' | 'gold' | 'platinum', number>
  recentActivities: {
    users: Array<{ _id: string; name: string; email?: string; plan: string; createdAt: string }>
    charts: Array<{ _id: string; name: string; birthPlace?: string; createdAt: string }>
  }
  pending: Pending
  health: Health
  system: { nodeVersion: string; memoryUsage: number; uptime: number }
}

type Pending = {
  paymentRequests: number
  invoicedPayments: number
  featureRequests: number
  expiringSoon: { days: number; count: number; users: Array<{ _id: string; name: string; plan: string; planExpiresAt: string }> }
}

function WaitingForYou({ pending }: { pending: Pending }) {
  const nothing = !pending.paymentRequests && !pending.invoicedPayments && !pending.featureRequests && !pending.expiringSoon.count
  return (
    <div className={css.box}>
      <h3 className={css.h3}>Waiting for you</h3>
      {nothing ? (
        <p className={cn(css.muted, css.waitEmpty)}>Nothing waiting. No open payment or feature requests, and no plans end in the next {pending.expiringSoon.days} days.</p>
      ) : (
        <div className={css.waitGrid}>
          <WaitItem href="/admin/payment-requests" count={pending.paymentRequests} label="Payment requests to invoice" />
          <WaitItem href="/admin/payment-requests" count={pending.invoicedPayments} label="Invoices awaiting payment" />
          <WaitItem href="/admin/feature-requests" count={pending.featureRequests} label="Open feature requests" />
          <WaitItem count={pending.expiringSoon.count} label={`Paid plans ending in ${pending.expiringSoon.days} days`} />
        </div>
      )}
      {pending.expiringSoon.users.length > 0 && (
        <table className={cn(css.table, css.waitTable)}>
          <tbody>
            {pending.expiringSoon.users.map(u => (
              <tr key={u._id} className={css.row}>
                <td className={cn(css.td, css.tdName)}>
                  <Link href={`/admin/users/${u._id}`} className={css.plainLink}>{u.name}</Link>
                </td>
                <td className={cn(css.td, css.tdMuted)}>{u.plan}</td>
                <td className={cn(css.td, css.tdDate)}>ends {new Date(u.planExpiresAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function WaitItem({ href, count, label }: { href?: string; count: number; label: string }) {
  const body = (
    <>
      <span className={css.waitCount}>{count}</span>
      <span className={css.waitLabel}>{label}</span>
    </>
  )
  const cls = cn(css.waitItem, count === 0 && css.waitZero)
  return href ? <Link href={href} className={cn(cls, css.waitLink)}>{body}</Link> : <div className={cls}>{body}</div>
}

type CheckState = 'ok' | 'down' | 'off' | 'busy' | 'partial'
type Health = {
  mongo: CheckState
  redis: CheckState
  redisError?: string
  chartQueue: CheckState
  email: CheckState
  razorpay: CheckState
  ephemeris: { state: CheckState; missing: string[] }
  planExpiryJob: {
    redisOff: boolean
    lastRun: { at: string; ok: boolean; tookMs: number; result?: { checked?: number; sent?: number; failed?: number }; error?: string } | null
  }
}

const STATE_TEXT: Record<CheckState, string> = { ok: 'Working', down: 'Down', off: 'Not set up', busy: 'Busy', partial: 'Partly set up' }
const STATE_TONE: Record<CheckState, string> = { ok: css.good, down: css.bad, off: css.warn, busy: css.warn, partial: css.warn }

function SystemHealth({ health, system, onRunJob, jobBusy }: {
  health: Health
  system: { memoryUsage: number; nodeVersion: string }
  onRunJob: () => void
  jobBusy: boolean
}) {
  const job = health.planExpiryJob
  const run = job.lastRun
  const stale = run ? Date.now() - new Date(run.at).getTime() > 36 * 3_600_000 : false
  const jobState: CheckState = job.redisOff ? 'off' : !run ? 'off' : !run.ok ? 'down' : stale ? 'busy' : 'ok'
  const jobText = job.redisOff
    ? 'Not tracked (needs Redis)'
    : !run
      ? 'No run recorded yet'
      : !run.ok
        ? `Failed ${new Date(run.at).toLocaleString()}`
        : `${stale ? 'Last ran' : 'Ran'} ${new Date(run.at).toLocaleString()} · ${run.result?.sent ?? 0} sent${run.result?.failed ? `, ${run.result.failed} failed` : ''}`

  return (
    <div className={css.box}>
      <h3 className={css.h3}>System Health</h3>
      <div className={css.health}>
        <HealthRow label="MongoDB" state={health.mongo} />
        <HealthRow
          label="Redis"
          state={health.redis}
          text={health.redisError ? (/max requests limit/i.test(health.redisError) ? 'Request quota used up' : 'Writes failing') : undefined}
          title={health.redisError}
        />
        <HealthRow label="Chart queue" state={health.chartQueue} />
        {/* Keys only: these two are not called, so "Set up" rather than "Working". */}
        <HealthRow label="Email (Resend)" state={health.email} text={health.email === 'ok' ? 'Set up' : undefined} />
        <HealthRow label="Payments (Razorpay)" state={health.razorpay} text={health.razorpay === 'ok' ? 'Set up' : undefined} />
        <HealthRow
          label="Ephemeris files"
          state={health.ephemeris.state}
          text={health.ephemeris.missing.length ? `Missing ${health.ephemeris.missing.join(', ')}` : undefined}
        />
        <HealthRow label="Plan-expiry emails" state={jobState} text={jobText} title={run?.error} />
        <div className={css.jobRow}>
          <button type="button" className={css.jobBtn} onClick={onRunJob} disabled={jobBusy}>
            {jobBusy ? 'Running…' : 'Run now'}
          </button>
        </div>
        <div className={cn(css.spread, css.healthMeta)}>
          <span>Memory {system.memoryUsage.toFixed(0)} MB · Node {system.nodeVersion}</span>
        </div>
      </div>
    </div>
  )
}

function HealthRow({ label, state, text, title }: { label: string; state: CheckState; text?: string; title?: string }) {
  return (
    <div className={css.spread}>
      <span>{label}</span>
      <span className={cn(css.state, STATE_TONE[state])} title={title}>
        <span className={css.dot} aria-hidden />
        {text ?? STATE_TEXT[state]}
      </span>
    </div>
  )
}
