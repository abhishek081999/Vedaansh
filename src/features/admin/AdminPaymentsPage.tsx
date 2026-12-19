'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/admin/AdminPaymentsPage.tsx
//  Payments: checkouts against payments, problems from the payment
//  event log, checkouts left unpaid, and refunds or lost disputes.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { AdminMessage } from '@/features/admin/AdminMessage'
import { AdminPagination } from '@/features/admin/AdminPagination'
import { adminErrorMessage, useAdminQuery } from '@/features/admin/queries'
import {
  PAYMENT_EVENT_INFO,
  PAYMENT_PROBLEM_KINDS,
  PAYMENT_RANGES,
  formatMinor,
  type PaymentEventKind,
  type PaymentRange,
  type PaymentsReport,
} from '@/lib/admin/paymentEvents'
import { cn } from '@/lib/ui/cn'
import css from './AdminReport.module.css'

export default function AdminPaymentsPage() {
  const [days, setDays] = useState<PaymentRange>(30)
  const [kind, setKind] = useState<PaymentEventKind | ''>('')
  const [page, setPage] = useState(1)
  const params = new URLSearchParams({ days: String(days), page: String(page) })
  if (kind) params.set('kind', kind)
  const query = useAdminQuery<PaymentsReport>(['payments', days, kind, page], `/api/admin/payments?${params}`)
  const data = query.data
  const [dismissedError, setDismissedError] = useState<unknown>(null)
  const error = query.error !== dismissedError ? adminErrorMessage(query.error, 'Failed to load payments') : null

  if (query.isFetching && !data) {
    return <div className={css.loading}><VedaanshLoader message="Checking payments…" /></div>
  }
  if (!data) return <div className={css.failed}>{error || 'No payment data'}</div>

  const { summary } = data
  const rangeStart = Date.now() - data.days * 86_400_000
  const logStartsInRange = data.loggingSince == null || Date.parse(data.loggingSince) > rangeStart

  return (
    <div className={css.page}>
      <AdminMessage message={error} type="error" onDismiss={() => setDismissedError(query.error)} />

      <div className={css.header}>
        <div>
          <h1 className={css.h1}>Payments</h1>
          <p className={css.sub}>What went wrong, who started paying and stopped, and what was refunded.</p>
        </div>
        <div className={css.range} role="group" aria-label="Range">
          {PAYMENT_RANGES.map((r) => (
            <button
              key={r}
              type="button"
              className={cn(css.rangeBtn, r === days && css.rangeActive)}
              aria-pressed={r === days}
              onClick={() => { setDays(r); setPage(1) }}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      {logStartsInRange && (
        <div className={css.banner}>
          {data.loggingSince
            ? <>The payment log started on {fmtDate(data.loggingSince)}. Checkouts, failed attempts and problems are counted from then. Payments and refunds come from subscriptions and are complete.</>
            : <>The payment log is empty so far. Checkouts, failed attempts and problems will show up here as they happen. Payments and refunds come from subscriptions and are complete.</>}
        </div>
      )}

      <div className={css.stats}>
        <div className={css.stat}>
          <div className={css.statLabel}>Checkouts started</div>
          <div className={css.statValue}>{summary.checkoutsStarted.toLocaleString()}</div>
          <div className={css.statHint}>
            {summary.checkoutsPaid} paid{summary.checkoutRate != null && <> ({summary.checkoutRate}%)</>}
          </div>
        </div>
        <div className={css.stat}>
          <div className={css.statLabel}>Payments received</div>
          <div className={css.statValue}>{summary.payments.reduce((a, p) => a + p.count, 0).toLocaleString()}</div>
          <div className={css.statHint}>
            {summary.payments.length
              ? summary.payments.map((p) => formatMinor(p.amount, p.currency)).join(' + ')
              : 'None in this range'}
          </div>
        </div>
        <div className={css.stat}>
          <div className={css.statLabel}>Failed attempts</div>
          <div className={cn(css.statValue, summary.failed > 0 && css.warn)}>{summary.failed.toLocaleString()}</div>
          <div className={css.statHint}>Card declined, UPI timeout and so on</div>
        </div>
        <div className={css.stat}>
          <div className={css.statLabel}>Refunds and disputes</div>
          <div className={css.statValue}>{summary.refunds.toLocaleString()}</div>
          <div className={css.statHint}>Plans taken back where the payment set them</div>
        </div>
        <div className={css.stat}>
          <div className={css.statLabel}>Problems to check</div>
          <div className={cn(css.statValue, summary.problems > 0 && css.warn)}>{summary.problems.toLocaleString()}</div>
          <div className={css.statHint}>Listed below</div>
        </div>
      </div>

      <section className={css.box}>
        <h2 className={css.h2}>Problems</h2>
        <div className={css.chips} role="group" aria-label="Filter problems">
          <button type="button" className={cn(css.chip, !kind && css.chipActive)} aria-pressed={!kind}
            onClick={() => { setKind(''); setPage(1) }}>
            All ({summary.problems})
          </button>
          {PAYMENT_PROBLEM_KINDS.filter((k) => summary.problemsByKind[k] || k === kind).map((k) => (
            <button key={k} type="button" className={cn(css.chip, k === kind && css.chipActive)} aria-pressed={k === kind}
              title={PAYMENT_EVENT_INFO[k].hint}
              onClick={() => { setKind(k); setPage(1) }}>
              {PAYMENT_EVENT_INFO[k].label} ({summary.problemsByKind[k] ?? 0})
            </button>
          ))}
        </div>
        {data.problems.rows.length === 0 ? (
          <p className={css.empty}>No problems in the last {data.days} days.</p>
        ) : (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>When</th>
                  <th>What</th>
                  <th>User</th>
                  <th className={css.num}>Amount</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {data.problems.rows.map((e) => (
                  <tr key={e._id}>
                    <td className={css.small}>{fmtDateTime(e.createdAt)}</td>
                    <td>
                      <span className={cn(css.tag, css.tagProblem)} title={PAYMENT_EVENT_INFO[e.kind].hint}>
                        {PAYMENT_EVENT_INFO[e.kind].label}
                      </span>
                    </td>
                    <td><UserCell user={e.user} /></td>
                    <td className={css.num}>{formatMinor(e.amount, e.currency)}</td>
                    <td>
                      {e.message && <div>{e.message}</div>}
                      <div className={css.ids}>{[e.plan && `${e.plan} ${e.interval ?? ''}`.trim(), e.orderId, e.paymentId].filter(Boolean).join(' · ')}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data.problems.pagination.totalPages > 1 && (
          <AdminPagination
            page={data.problems.pagination.page}
            totalPages={data.problems.pagination.totalPages}
            total={data.problems.pagination.total}
            onPageChange={setPage}
          />
        )}
        <p className={css.note}>
          Failed attempts only arrive if the payment.failed event is ticked for this webhook in the Razorpay dashboard.
        </p>
      </section>

      <section className={css.box}>
        <h2 className={css.h2}>Started a checkout, did not pay</h2>
        {data.abandoned.length === 0 ? (
          <p className={css.empty}>Nobody in the last {data.days} days.</p>
        ) : (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Plan</th>
                  <th className={css.num}>Amount</th>
                  <th className={css.num}>Tries</th>
                  <th>Last tried</th>
                </tr>
              </thead>
              <tbody>
                {data.abandoned.map((a, i) => (
                  <tr key={a.user?._id ?? i}>
                    <td><UserCell user={a.user} /></td>
                    <td>{a.plan} {a.interval && <span className={css.muted}>{a.interval}</span>}</td>
                    <td className={css.num}>{formatMinor(a.amount, a.currency)}</td>
                    <td className={css.num}>{a.checkouts}</td>
                    <td className={css.small}>{fmtDateTime(a.lastAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className={css.note}>A checkout counts here an hour after it started, if the user has paid nothing since.</p>
      </section>

      <section className={css.box}>
        <h2 className={css.h2}>Refunds and lost disputes</h2>
        {data.refunds.length === 0 ? (
          <p className={css.empty}>None in the last {data.days} days.</p>
        ) : (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Type</th>
                  <th>Plan</th>
                  <th className={css.num}>Amount</th>
                  <th>Paid</th>
                  <th>Refunded</th>
                </tr>
              </thead>
              <tbody>
                {data.refunds.map((r) => (
                  <tr key={r._id}>
                    <td><UserCell user={r.user} /></td>
                    <td>
                      <span className={cn(css.tag, r.kind === 'dispute_lost' && css.tagProblem)}>
                        {r.kind === 'dispute_lost' ? 'Dispute lost' : 'Refund'}
                      </span>
                    </td>
                    <td>{r.plan} <span className={css.muted}>{r.interval}</span></td>
                    <td className={css.num}>{formatMinor(r.amount, r.currency)}</td>
                    <td className={css.small}>{fmtDate(r.paidAt)}</td>
                    <td className={css.small}>{r.refundedAt ? fmtDate(r.refundedAt) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function UserCell({ user }: { user: { _id: string; name?: string; email?: string } | null }) {
  if (!user) return <span className={css.muted}>—</span>
  return (
    <div>
      <Link href={`/admin/users/${user._id}`} className={css.userLink}>{user.name || 'Unnamed'}</Link>
      {user.email && <div className={css.small}>{user.email}</div>}
    </div>
  )
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}
