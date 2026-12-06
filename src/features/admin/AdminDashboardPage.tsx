'use client'

import { apiFetch, ApiError } from '@/lib/query/api'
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
  const statsQuery = useAdminQuery<{ stats: any }>(['stats'], '/api/admin/stats')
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

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)

    return () => window.removeEventListener('resize', checkMobile)
  }, [])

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

  async function submitBroadcast() {
    setBusy('broadcast')
    setMessage(null)
    try {
      const json = await apiFetch<{ message?: string }>('/api/admin/broadcast', { method: 'POST', json: {
          subject: broadcastSubject,
          message: broadcastMessage,
          audience: broadcastAudience,
        } })
      setMessage(json.message ?? null)
      setBroadcastOpen(false)
      setBroadcastSubject('')
      setBroadcastMessage('')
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
  if (error && !stats) return <div className={css.failed}>Error: {error}</div>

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

      <div className={css.panels}>
        <div className={css.box}>
          <h3 className={css.h3}>Plan Distribution (effective)</h3>
          <div className={css.progressList}>
            <ProgressLine label="Free" value={stats.distribution.free ?? 0} total={stats.overview.totalUsers} tone="muted" />
            <ProgressLine label="Gold" value={stats.distribution.gold ?? 0} total={stats.overview.totalUsers} tone="gold" />
            <ProgressLine label="Platinum" value={stats.distribution.platinum ?? 0} total={stats.overview.totalUsers} tone="accent" />
          </div>
        </div>

        <div className={css.box}>
          <h3 className={css.h3}>System Health</h3>
          <div className={css.health}>
            <div className={css.spread}>
              <span>Memory Usage</span>
              <span className={css.strong}>{stats.system.memoryUsage.toFixed(1)} MB</span>
            </div>
            <div className={css.spread}>
              <span>Node Version</span>
              <span className={css.strong}>{stats.system.nodeVersion}</span>
            </div>
          </div>
        </div>
      </div>

      <div className={css.box}>
        <h3 className={css.h3}>Command Center</h3>
        <div className={css.commands}>
          <AdminAction icon={<TicketPercent size="1em" aria-hidden />} label="Promo & Coupons" sub="Billing offers" isMobile={isMobile} onClick={() => router.push('/admin/billing')} />
          <AdminAction icon={<Megaphone size="1em" aria-hidden />} label="Broadcast" sub="Email users" isMobile={isMobile} onClick={() => setBroadcastOpen(true)} disabled={busy === 'broadcast'} />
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
            placeholder="Message to all users"
            rows={4}
            className={cn(css.input, css.textarea)}
          />
          <small className={css.muted}>
            Sends via Resend when RESEND_API_KEY is set; always recorded in audit log.
          </small>
          <select value={broadcastAudience} onChange={e => setBroadcastAudience(e.target.value as 'all' | 'paid' | 'free')} className={css.input}>
            <option value="all">All users</option>
            <option value="paid">Paid users</option>
            <option value="free">Free users</option>
          </select>
          <div className={css.buttons}>
            <button className="btn btn-primary" disabled={busy === 'broadcast' || !broadcastSubject.trim() || !broadcastMessage.trim()} onClick={submitBroadcast}>
                {busy === 'broadcast' ? 'Sending…' : 'Send Broadcast'}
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
                {stats.recentActivities.users.map((u: any) => (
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
                {stats.recentActivities.charts.map((c: any) => (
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
