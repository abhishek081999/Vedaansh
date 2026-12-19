'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/admin/AdminEmailPage.tsx
//  Email: sends and failures by kind, the latest failures with the
//  error, announcement history, and unsubscribes.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { AdminMessage } from '@/features/admin/AdminMessage'
import { adminErrorMessage, useAdminQuery } from '@/features/admin/queries'
import { rate } from '@/lib/admin/growth'
import { EMAIL_KIND_LABEL, EMAIL_RANGES, type EmailRange, type EmailReport } from '@/lib/admin/emailEvents'
import { cn } from '@/lib/ui/cn'
import css from './AdminReport.module.css'

const AUDIENCE_LABEL: Record<string, string> = { all: 'Everyone', paid: 'Paid users', free: 'Free users', self: 'Test to self' }

export default function AdminEmailPage() {
  const [days, setDays] = useState<EmailRange>(30)
  const query = useAdminQuery<EmailReport>(['email', days], `/api/admin/email?days=${days}`)
  const data = query.data
  const [dismissedError, setDismissedError] = useState<unknown>(null)
  const error = query.error !== dismissedError ? adminErrorMessage(query.error, 'Failed to load the email report') : null

  if (query.isFetching && !data) {
    return <div className={css.loading}><VedaanshLoader message="Loading email activity…" /></div>
  }
  if (!data) return <div className={css.failed}>{error || 'No email data'}</div>

  const { totals, unsubscribes: u } = data
  const failRate = rate(totals.failed, totals.sent + totals.failed)
  const kinds = data.byKind.filter((k) => k.sent + k.failed > 0)

  return (
    <div className={css.page}>
      <AdminMessage message={error} type="error" onDismiss={() => setDismissedError(query.error)} />

      <div className={css.header}>
        <div>
          <h1 className={css.h1}>Email</h1>
          <p className={css.sub}>
            What the app sent through Resend, what failed and why, announcements, and unsubscribes.
            {data.loggingSince && <> Sends are logged from {fmtDate(data.loggingSince)} and kept for 90 days.</>}
          </p>
        </div>
        <div className={css.range} role="group" aria-label="Range">
          {EMAIL_RANGES.map((r) => (
            <button key={r} type="button" className={cn(css.rangeBtn, r === days && css.rangeActive)} aria-pressed={r === days}
              onClick={() => setDays(r)}>
              {r} days
            </button>
          ))}
        </div>
      </div>

      {!data.emailConfigured && (
        <div className={css.banner}>
          RESEND_API_KEY is not set on this server, so no email goes out: verification, password resets and announcements are all skipped.
        </div>
      )}

      <div className={css.stats}>
        <Stat label={`Sent, ${data.days} days`} value={totals.sent.toLocaleString()} hint="Accepted by Resend" />
        <Stat label="Failed" value={totals.failed.toLocaleString()} warn={totals.failed > 0}
          hint={failRate == null ? 'Nothing sent yet' : `${failRate}% of attempts`} />
        <Stat label="Unsubscribed from announcements" value={u.total.toLocaleString()}
          hint={`${rate(u.total, u.reachable) ?? 0}% of ${u.reachable.toLocaleString()} users · account emails still go`} />
        <Stat label={`Unsubscribed, ${data.days} days`} value={u.inRange.toLocaleString()}
          hint={u.undated ? `${u.undated} earlier ones have no date` : 'Dated from the unsubscribe link'} />
      </div>

      <section className={css.box}>
        <h2 className={css.h2}>By kind</h2>
        {kinds.length === 0 ? (
          <p className={css.empty}>
            {data.loggingSince ? `No email in the last ${data.days} days.` : 'No sends logged yet. They show here from the next email the app sends.'}
          </p>
        ) : (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr><th>Email</th><th className={css.num}>Sent</th><th className={css.num}>Failed</th></tr>
              </thead>
              <tbody>
                {kinds.map((k) => (
                  <tr key={k.kind}>
                    <td>{EMAIL_KIND_LABEL[k.kind]}</td>
                    <td className={css.num}>{k.sent.toLocaleString()}</td>
                    <td className={cn(css.num, k.failed > 0 && css.warn)}>{k.failed.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={css.box}>
        <h2 className={css.h2}>Latest failures</h2>
        {data.failures.length === 0 ? (
          <p className={css.empty}>No failed sends in the last {data.days} days.</p>
        ) : (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr><th>When</th><th>Email</th><th>To</th><th>Error</th></tr>
              </thead>
              <tbody>
                {data.failures.map((f) => (
                  <tr key={f._id}>
                    <td className={cn(css.small, css.nowrap)}>{fmtDateTime(f.createdAt)}</td>
                    <td><span className={cn(css.tag, css.tagProblem)}>{EMAIL_KIND_LABEL[f.kind]}</span></td>
                    <td>
                      {f.to
                        ? <Link href={`/admin/users?search=${encodeURIComponent(f.to)}`} className={css.userLink}>{f.to}</Link>
                        : <span className={css.muted}>{f.count > 1 ? `A batch of ${f.count}` : '—'}</span>}
                    </td>
                    <td className={css.small}>{f.error}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={css.box}>
        <h2 className={css.h2}>Announcements</h2>
        {data.broadcasts.length === 0 ? (
          <p className={css.empty}>No announcements sent yet.</p>
        ) : (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Subject</th>
                  <th>To</th>
                  <th className={css.num}>Sent</th>
                  <th className={css.num}>Failed</th>
                </tr>
              </thead>
              <tbody>
                {data.broadcasts.map((b) => (
                  <tr key={b._id}>
                    <td className={cn(css.small, css.nowrap)}>
                      {fmtDateTime(b.createdAt)}
                      <div className={css.muted}>{b.adminEmail}</div>
                    </td>
                    <td>
                      {b.subject || <span className={css.muted}>No subject</span>}
                      {b.error && <div className={cn(css.small, css.warn)}>{b.error}</div>}
                    </td>
                    <td>
                      {b.test ? <span className={css.tag}>Test</span> : (AUDIENCE_LABEL[b.audience] ?? b.audience)}
                      <div className={css.small}>{b.recipientCount.toLocaleString()} recipients</div>
                    </td>
                    <td className={css.num}>{b.sent.toLocaleString()}</td>
                    <td className={cn(css.num, b.failed > 0 && css.warn)}>{b.failed.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className={css.note}>
          The last 20, from the audit log. Send a new one from the Dashboard. Unsubscribed users are left out of every announcement.
        </p>
      </section>
    </div>
  )
}

function Stat({ label, value, hint, warn }: { label: string; value: string; hint: string; warn?: boolean }) {
  return (
    <div className={css.stat}>
      <div className={css.statLabel}>{label}</div>
      <div className={cn(css.statValue, warn && css.warn)}>{value}</div>
      <div className={css.statHint}>{hint}</div>
    </div>
  )
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}
