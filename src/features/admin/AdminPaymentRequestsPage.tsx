'use client'

import { apiFetch } from '@/lib/query/api'
import { Link } from '@/i18n/navigation'
import React, { useState } from 'react'
import { AdminMessage } from '@/features/admin/AdminMessage'
import { adminErrorMessage, useAdminQuery } from '@/features/admin/queries'
import { usePublicPricingQuery } from '@/lib/query/pricing'
import { AdminPagination } from '@/features/admin/AdminPagination'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'

type Plan = 'gold' | 'platinum'
type Interval = 'monthly' | 'yearly'
type Currency = 'INR' | 'USD'

type PaymentRequestRow = {
  _id: string
  userId: string
  email: string
  name: string
  plan: Plan
  interval: Interval
  currency: Currency
  country: string
  method: string
  reason: string
  message: string
  failureNote: string
  status: 'pending' | 'invoiced' | 'paid' | 'rejected'
  adminNote: string
  paidAmount: number | null
  paidCurrency: Currency | null
  transactionId: string
  resolvedBy: string
  resolvedAt: string | null
  createdAt: string
}

type PriceTable = {
  prices: Record<Plan, { monthly: number; yearly: number }>
  usdPrices: Record<Plan, { monthly: number; yearly: number }>
}

const METHOD_LABELS: Record<string, string> = {
  paypal: 'PayPal', wise: 'Wise', upi: 'UPI', bank: 'Bank transfer', other: 'Other',
}
const REASON_LABELS: Record<string, string> = {
  checkout_failed: 'Checkout failed', international: 'International', other: 'Other',
}
const STATUS_COLORS: Record<PaymentRequestRow['status'], string> = {
  pending: 'var(--gold)', invoiced: 'var(--accent)', paid: 'var(--teal)', rejected: 'var(--rose)',
}

export default function AdminPaymentRequestsPage() {
  const [actionError, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [status, setStatus] = useState('open')
  const [page, setPage] = useState(1)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [payingId, setPayingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [createBusy, setCreateBusy] = useState(false)

  const params = new URLSearchParams({ page: String(page) })
  if (status) params.set('status', status)
  const query = useAdminQuery<{ requests: PaymentRequestRow[]; openCount: number; pagination: any }>(
    ['payment-requests', page, status],
    `/api/admin/payment-requests?${params}`,
  )
  const data = query.data ?? null
  const loading = query.isFetching
  const [dismissedError, setDismissedError] = useState<unknown>(null)
  const error = actionError ?? (query.error !== dismissedError ? adminErrorMessage(query.error, 'Network error') : null)
  const load = async () => { setError(null); await query.refetch() }

  const pricing = usePublicPricingQuery<{ prices: any; usdPrices: any }>().data
  const prices: PriceTable | null = pricing ? { prices: pricing.prices, usdPrices: pricing.usdPrices } : null

  async function patch(id: string, body: Record<string, unknown>, done: string) {
    setBusyId(id)
    setError(null)
    setNotice(null)
    try {
      await apiFetch(`/api/admin/payment-requests/${id}`, { method: 'PATCH', json: body })
      setNotice(done)
      setPayingId(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setBusyId(null)
    }
  }

  async function createRequest(body: CreateBody) {
    setCreateBusy(true)
    setError(null)
    setNotice(null)
    try {
      const res = await apiFetch<{ request: PaymentRequestRow }>('/api/admin/payment-requests', { method: 'POST', json: body })
      setCreating(false)
      setNotice(`Request created for ${res.request.email}. Record the payment below to activate the plan.`)
      setPayingId(res.request._id)
      if (status !== 'open' || page !== 1) {
        setStatus('open')
        setPage(1)
      } else {
        await load()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the request')
    } finally {
      setCreateBusy(false)
    }
  }

  function markInvoiced(r: PaymentRequestRow) {
    const note = window.prompt('Note (optional), e.g. "PayPal invoice sent 5 Nov":', '')
    if (note === null) return
    void patch(r._id, { action: 'invoiced', adminNote: note }, `Marked ${r.email} as invoiced.`)
  }

  function reject(r: PaymentRequestRow) {
    const note = window.prompt(`Close ${r.email}'s request without activating? Reason (optional):`, '')
    if (note === null) return
    void patch(r._id, { action: 'rejected', adminNote: note }, `Closed ${r.email}'s request.`)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: 'var(--text-2xl)', margin: 0 }}>Payment Requests</h1>
        <p style={{ color: 'var(--text-muted)', margin: '0.35rem 0 0', fontSize: 'var(--text-ui)', lineHeight: 1.6 }}>
          Users who asked the team to set up a plan by hand: failed checkouts and international payments.
          Send them a PayPal invoice, Wise or UPI details, then <strong>Mark paid</strong> to activate the plan.
          {data ? ` ${data.openCount} open.` : ''}
        </p>
      </div>

      <AdminMessage message={error} type="error" onDismiss={() => { setError(null); setDismissedError(query.error) }} />
      <AdminMessage message={notice} type="success" onDismiss={() => setNotice(null)} />

      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1) }} style={inputStyle}>
          <option value="open">Open (pending + invoiced)</option>
          <option value="pending">Pending</option>
          <option value="invoiced">Invoiced</option>
          <option value="paid">Paid</option>
          <option value="rejected">Rejected</option>
          <option value="">All</option>
        </select>
        <button className="btn btn-secondary" onClick={() => void load()}>Refresh</button>
        {!creating && (
          <button className="btn btn-primary" onClick={() => setCreating(true)}>Add request for a user</button>
        )}
      </div>

      {creating && (
        <CreateRequestForm
          busy={createBusy}
          onCancel={() => setCreating(false)}
          onSubmit={body => void createRequest(body)}
        />
      )}

      {loading && !data ? (
        <div style={{ padding: '3rem 0', textAlign: 'center' }}>
          <VedaanshLoader message="Loading requests…" />
        </div>
      ) : !data?.requests.length ? (
        <div style={{ ...boxStyle, color: 'var(--text-muted)', textAlign: 'center' }}>No requests here.</div>
      ) : (
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          {data.requests.map(r => {
            const open = r.status === 'pending' || r.status === 'invoiced'
            return (
              <div key={r._id} style={boxStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{r.name || 'Unnamed user'}</div>
                    <a href={`mailto:${r.email}`} style={{ fontSize: 'var(--text-sm)', color: 'var(--gold)', wordBreak: 'break-all' }}>{r.email}</a>
                    {' · '}
                    <Link href={`/admin/users/${r.userId}`} style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>View user</Link>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      fontSize: 'var(--text-2xs)', fontWeight: 600, textTransform: 'none', letterSpacing: 0,
                      color: STATUS_COLORS[r.status], border: `1px solid ${STATUS_COLORS[r.status]}`,
                      borderRadius: 99, padding: '0.15rem 0.6rem',
                    }}>
                      {r.status}
                    </span>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 4 }}>
                      {new Date(r.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.5rem', marginTop: '0.85rem', fontSize: 'var(--text-sm)' }}>
                  <Field label="Plan" value={`${cap(r.plan)} · ${r.interval}`} />
                  <Field label="Currency" value={r.currency} />
                  <Field label="Method" value={METHOD_LABELS[r.method] ?? r.method} />
                  <Field label="Country" value={r.country || '—'} />
                  <Field label="Reason" value={REASON_LABELS[r.reason] ?? r.reason} />
                  {prices && <Field label="List price" value={listPrice(prices, r.currency, r.plan, r.interval)} />}
                </div>
                {r.failureNote && <Note label="Checkout error" text={r.failureNote} />}
                {r.message && <Note label="Message" text={r.message} />}
                {r.adminNote && <Note label="Admin note" text={r.adminNote} />}
                {r.status === 'paid' && (
                  <Note
                    label="Paid"
                    text={`${r.paidCurrency} ${((r.paidAmount ?? 0) / 100).toFixed(2)} · txn ${r.transactionId} · by ${r.resolvedBy}${r.resolvedAt ? ` on ${new Date(r.resolvedAt).toLocaleDateString()}` : ''}`}
                  />
                )}

                {open && payingId !== r._id && (
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.9rem' }}>
                    <button className="btn btn-primary btn-sm" disabled={busyId === r._id} onClick={() => setPayingId(r._id)}>
                      Mark paid…
                    </button>
                    {r.status === 'pending' && (
                      <button className="btn btn-secondary btn-sm" disabled={busyId === r._id} onClick={() => markInvoiced(r)}>
                        Mark invoiced
                      </button>
                    )}
                    <button className="btn btn-secondary btn-sm" disabled={busyId === r._id} onClick={() => reject(r)}>
                      Reject
                    </button>
                  </div>
                )}

                {open && payingId === r._id && (
                  <MarkPaidForm
                    request={r}
                    prices={prices}
                    busy={busyId === r._id}
                    onCancel={() => setPayingId(null)}
                    onSubmit={body => void patch(r._id, { action: 'paid', ...body }, `Activated ${cap(body.plan)} for ${r.email}.`)}
                  />
                )}
              </div>
            )
          })}
        </div>
      )}

      {data?.pagination && (
        <AdminPagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          onPageChange={setPage}
        />
      )}
    </div>
  )
}

type CreateBody = {
  user: string
  plan: Plan
  interval: Interval
  currency: Currency
  method: string
  failureNote: string
  adminNote: string
}

function CreateRequestForm({ busy, onCancel, onSubmit }: {
  busy: boolean
  onCancel: () => void
  onSubmit: (body: CreateBody) => void
}) {
  const [user, setUser] = useState('')
  const [plan, setPlan] = useState<Plan>('platinum')
  const [interval, setBillingInterval] = useState<Interval>('yearly')
  const [currency, setCurrency] = useState<Currency>('USD')
  const [method, setMethod] = useState('paypal')
  const [failureNote, setFailureNote] = useState('')
  const [adminNote, setAdminNote] = useState('')

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!user.trim()) return
    onSubmit({ user: user.trim(), plan, interval, currency, method, failureNote: failureNote.trim(), adminNote: adminNote.trim() })
  }

  return (
    <form onSubmit={submit} style={{ ...boxStyle, display: 'grid', gap: '0.6rem' }}>
      <div style={{ fontWeight: 600 }}>Add a request for a user</div>
      <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        For someone who paid outside checkout, e.g. a PayPal payment that Razorpay marked failed.
        The user gets no email. Mark it paid next to activate the plan.
      </div>
      <Labeled label="User email or id">
        <input value={user} onChange={e => setUser(e.target.value)} maxLength={254} style={inputStyle} autoFocus />
      </Labeled>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem' }}>
        <Labeled label="Plan">
          <select value={plan} onChange={e => setPlan(e.target.value as Plan)} style={inputStyle}>
            <option value="gold">Gold</option>
            <option value="platinum">Platinum</option>
          </select>
        </Labeled>
        <Labeled label="Interval">
          <select value={interval} onChange={e => setBillingInterval(e.target.value as Interval)} style={inputStyle}>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </Labeled>
        <Labeled label="Currency">
          <select value={currency} onChange={e => setCurrency(e.target.value as Currency)} style={inputStyle}>
            <option value="USD">USD</option>
            <option value="INR">INR</option>
          </select>
        </Labeled>
        <Labeled label="Method">
          <select value={method} onChange={e => setMethod(e.target.value)} style={inputStyle}>
            {Object.entries(METHOD_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Labeled>
      </div>
      <Labeled label="Checkout error (optional), e.g. Razorpay payment id">
        <input value={failureNote} onChange={e => setFailureNote(e.target.value)} maxLength={500} style={inputStyle} />
      </Labeled>
      <Labeled label="Note (optional)">
        <input value={adminNote} onChange={e => setAdminNote(e.target.value)} maxLength={500} style={inputStyle} />
      </Labeled>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={!user.trim() || busy}>
          {busy ? 'Creating…' : 'Create request'}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  )
}

function MarkPaidForm({ request, prices, busy, onCancel, onSubmit }: {
  request: PaymentRequestRow
  prices: PriceTable | null
  busy: boolean
  onCancel: () => void
  onSubmit: (body: { plan: Plan; interval: Interval; currency: Currency; amount: number; transactionId: string; adminNote: string }) => void
}) {
  const [plan, setPlan] = useState<Plan>(request.plan)
  const [interval, setBillingInterval] = useState<Interval>(request.interval)
  const [currency, setCurrency] = useState<Currency>(request.currency)
  const [amount, setAmount] = useState(() => (prices ? String(listAmount(prices, request.currency, request.plan, request.interval)) : ''))
  const [transactionId, setTransactionId] = useState('')
  const [adminNote, setAdminNote] = useState('')

  const valid = Number(amount) > 0 && transactionId.trim().length > 0

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!valid) return
    if (!window.confirm(`Activate ${cap(plan)} (${interval}) for ${request.email} after receiving ${currency} ${amount}?`)) return
    onSubmit({ plan, interval, currency, amount: Number(amount), transactionId: transactionId.trim(), adminNote: adminNote.trim() })
  }

  return (
    <form onSubmit={submit} style={{ marginTop: '0.9rem', borderTop: '1px solid var(--border-soft)', paddingTop: '0.9rem', display: 'grid', gap: '0.6rem' }}>
      <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        Record the payment you received. The plan starts now, or after their current period if they are renewing the same plan.
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem' }}>
        <Labeled label="Plan">
          <select value={plan} onChange={e => setPlan(e.target.value as Plan)} style={inputStyle}>
            <option value="gold">Gold</option>
            <option value="platinum">Platinum</option>
          </select>
        </Labeled>
        <Labeled label="Interval">
          <select value={interval} onChange={e => setBillingInterval(e.target.value as Interval)} style={inputStyle}>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </Labeled>
        <Labeled label="Currency received">
          <select value={currency} onChange={e => setCurrency(e.target.value as Currency)} style={inputStyle}>
            <option value="USD">USD</option>
            <option value="INR">INR</option>
          </select>
        </Labeled>
        <Labeled label={`Amount (${currency})`}>
          <input type="number" step="0.01" min="0" value={amount} onChange={e => setAmount(e.target.value)} style={inputStyle} />
        </Labeled>
      </div>
      {prices && (
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
          List price: {listPrice(prices, currency, plan, interval)}
        </div>
      )}
      <Labeled label="Transaction / invoice ID (PayPal, Wise, UPI ref)">
        <input value={transactionId} onChange={e => setTransactionId(e.target.value)} maxLength={120} style={inputStyle} />
      </Labeled>
      <Labeled label="Note (optional)">
        <input value={adminNote} onChange={e => setAdminNote(e.target.value)} maxLength={500} style={inputStyle} />
      </Labeled>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={!valid || busy}>
          {busy ? 'Activating…' : 'Activate plan'}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  )
}

function listAmount(prices: PriceTable, currency: Currency, plan: Plan, interval: Interval): number {
  const table = currency === 'USD' ? prices.usdPrices : prices.prices
  return table?.[plan]?.[interval] ?? 0
}

function listPrice(prices: PriceTable, currency: Currency, plan: Plan, interval: Interval): string {
  const amount = listAmount(prices, currency, plan, interval)
  return amount ? `${currency === 'USD' ? '$' : '₹'}${amount}/${interval === 'monthly' ? 'mo' : 'yr'}` : '—'
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }}>{label}</div>
      <div style={{ fontWeight: 600 }}>{value}</div>
    </div>
  )
}

function Note({ label, text }: { label: string; text: string }) {
  return (
    <div style={{ marginTop: '0.6rem', fontSize: 'var(--text-sm)', background: 'var(--surface-2)', borderRadius: 8, padding: '0.5rem 0.7rem', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
      <span style={{ color: 'var(--text-muted)' }}>{label}: </span>{text}
    </div>
  )
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'grid', gap: '0.25rem' }}>
      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{label}</span>
      {children}
    </label>
  )
}

const boxStyle: React.CSSProperties = {
  background: 'var(--surface-1)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--r-lg)',
  padding: '1.1rem',
}

const inputStyle: React.CSSProperties = {
  background: 'var(--surface-1)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  padding: '0.55rem 0.7rem',
  color: 'var(--text-primary)',
  width: '100%',
}
