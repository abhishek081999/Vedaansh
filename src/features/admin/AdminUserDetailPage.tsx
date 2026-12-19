'use client'

import { Link, useRouter } from '@/i18n/navigation'
import React, { use, useState } from 'react'
import { AdminMessage } from '@/features/admin/AdminMessage'
import { adminErrorMessage, useAdminQuery } from '@/features/admin/queries'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { apiFetch, ApiError } from '@/lib/query/api'
import { cn } from '@/lib/ui/cn'
import { PAYMENT_EVENT_INFO, formatMinor, type PaymentEventRow } from '@/lib/admin/paymentEvents'
import { APP_ROLES, type AppRole } from '@/lib/security/roles'
import css from './AdminUserDetailPage.module.css'

type ChartRow = {
  _id: string
  name: string
  birthDate: string
  birthTime: string
  birthPlace: string
  latitude: number
  longitude: number
  timezone: string
  slug?: string | null
  createdAt: string
}

export default function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [actionError, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'user' as AppRole,
    plan: 'free' as 'free' | 'gold' | 'platinum',
    planExpiresAt: '',
    brandName: '',
    brandLogo: '',
  })

  const query = useAdminQuery<any>(['user', id], `/api/admin/users/${id}`)
  const data = query.data ?? null
  const loading = query.isPending
  const [dismissedError, setDismissedError] = useState<unknown>(null)
  const error = actionError ?? (query.error !== dismissedError ? adminErrorMessage(query.error, 'Failed to load user') : null)
  const load = query.refetch
  // Each loaded record resets the form to what is saved.
  const [formFor, setFormFor] = useState<unknown>(null)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [suspendReason, setSuspendReason] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState('')
  if (data && data !== formFor) {
    setFormFor(data)
    setForm({
      name: data.user.name || '',
      email: data.user.email || '',
      role: data.user.role,
      plan: data.user.plan,
      planExpiresAt: data.user.planExpiresAt
        ? new Date(data.user.planExpiresAt).toISOString().slice(0, 16)
        : '',
      brandName: data.user.brandName || '',
      brandLogo: data.user.brandLogo || '',
    })
  }

  async function save(updates?: Partial<typeof form>) {
    const payload = { ...form, ...updates }
    setSaving(true)
    setMessage(null)
    setError(null)
    try {
      await apiFetch('/api/admin/users', {
        method: 'PATCH',
        json: {
          userId: id,
          updates: {
            name: payload.name,
            email: payload.email,
            role: payload.role,
            plan: payload.plan,
            planExpiresAt: payload.planExpiresAt ? new Date(payload.planExpiresAt).toISOString() : null,
            brandName: payload.brandName.trim() || null,
            brandLogo: payload.brandLogo.trim() || null,
          },
        },
      })
      setMessage('User saved.')
      await load()
    } catch (e) {
      setError(e instanceof ApiError ? e.message || 'Save failed' : 'Network error')
    } finally {
      setSaving(false)
    }
  }

  async function runAction(body: { action: string; [key: string]: unknown }, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return
    setBusyAction(body.action)
    setMessage(null)
    setError(null)
    try {
      const res = await apiFetch<{ message?: string; deleted?: boolean }>(`/api/admin/users/${id}/actions`, { method: 'POST', json: body })
      if (res.deleted) {
        router.push('/admin/users')
        return
      }
      setMessage(res.message ?? 'Done.')
      if (body.action === 'suspend') setSuspendReason('')
      await load()
    } catch (e) {
      setError(e instanceof ApiError ? e.message || 'Action failed' : 'Network error')
    } finally {
      setBusyAction(null)
    }
  }

  function applyPlanPreset(plan: 'free' | 'gold' | 'platinum', months: number | null) {
    const next = { ...form, plan }
    if (plan === 'free' || months === null) {
      next.planExpiresAt = ''
    } else {
      const expiry = new Date()
      expiry.setMonth(expiry.getMonth() + months)
      next.planExpiresAt = expiry.toISOString().slice(0, 16)
    }
    setForm(next)
  }

  function openChart(chart: ChartRow) {
    const q = new URLSearchParams({
      name: chart.name,
      birthDate: chart.birthDate,
      birthTime: chart.birthTime,
      birthPlace: chart.birthPlace,
      lat: chart.latitude.toString(),
      lng: chart.longitude.toString(),
      tz: chart.timezone,
    })
    router.push(`/?${q.toString()}`)
  }

  if (loading) {
    return (
      <div className={css.loading}>
        <VedaanshLoader message="Loading user profile…" />
      </div>
    )
  }
  if (!data) return <div className={css.missing}>{error || 'User not found'}</div>

  const user = data.user
  const chartLimitLabel = user.chartLimit == null ? 'Unlimited' : String(user.chartLimit)

  return (
    <div className={css.page}>
      <Link href="/admin/users" className={css.back}>← Users</Link>

      <AdminMessage message={message} type="success" onDismiss={() => setMessage(null)} />
      <AdminMessage message={error} type="error" onDismiss={() => { setError(null); setDismissedError(query.error) }} />

      <div className={cn(css.box, css.header)}>
        <div>
          <h1 className={css.name}>{user.name}</h1>
          <p className={css.email}>{user.email}</p>
        </div>
        <div className={css.actions}>
          <button type="button" className="btn btn-secondary" onClick={() => router.push(`/admin/charts?search=${encodeURIComponent(user.email)}`)}>
            View charts
          </button>
        </div>
      </div>

      {user.suspendedAt && (
        <div className={css.suspended} role="status">
          <strong>Suspended</strong> on {new Date(user.suspendedAt).toLocaleString()}
          {user.suspendedReason ? <> · {user.suspendedReason}</> : null}. This user cannot sign in.
        </div>
      )}

      <div className={css.cards}>
        <InfoCard label="Effective plan" value={user.effectivePlan} highlight />
        <InfoCard label="Stored plan" value={user.plan} />
        <InfoCard label="Charts" value={`${data.chartCount} / ${chartLimitLabel}`} />
        <InfoCard label="Devices" value={String(user.deviceCount ?? 0)} />
        <InfoCard label="Auth" value={user.authMethod} />
        <InfoCard label="Verified" value={user.emailVerified ? 'Yes' : 'No'} />
      </div>

      <div className={cn(css.box, css.section)}>
        <h2 className={css.h2}>Quick plan actions</h2>
        <div className={css.actions}>
          <button type="button" className="btn btn-secondary" onClick={() => applyPlanPreset('gold', 1)}>Gold 1 mo</button>
          <button type="button" className="btn btn-secondary" onClick={() => applyPlanPreset('gold', 12)}>Gold 1 yr</button>
          <button type="button" className="btn btn-secondary" onClick={() => applyPlanPreset('platinum', 1)}>Platinum 1 mo</button>
          <button type="button" className="btn btn-secondary" onClick={() => applyPlanPreset('platinum', 12)}>Platinum 1 yr</button>
          <button type="button" className="btn btn-danger" onClick={() => applyPlanPreset('free', null)}>Revoke to free</button>
        </div>
        <small className={css.hint}>Presets update the form below — click Save to apply.</small>
      </div>

      <div className={cn(css.box, css.section)}>
        <h2 className={css.h2}>Edit account</h2>
        <Field label="Name" value={form.name} onChange={v => setForm({ ...form, name: v })} />
        <Field label="Email" value={form.email} onChange={v => setForm({ ...form, email: v })} />
        <div className={css.pair}>
          <SelectField label="Role" value={form.role} options={[...APP_ROLES]} onChange={v => setForm({ ...form, role: v as AppRole })} />
          <SelectField label="Plan" value={form.plan} options={['free', 'gold', 'platinum']} onChange={v => setForm({ ...form, plan: v as typeof form.plan })} />
        </div>
        <Field label="Plan expires at" type="datetime-local" value={form.planExpiresAt} onChange={v => setForm({ ...form, planExpiresAt: v })} />
        <Field label="Brand name (Platinum)" value={form.brandName} onChange={v => setForm({ ...form, brandName: v })} />
        <Field label="Brand logo URL" value={form.brandLogo} onChange={v => setForm({ ...form, brandLogo: v })} />
        <button type="button" className={cn('btn btn-primary', css.save)} disabled={saving} onClick={() => void save()}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>

      <div className={cn(css.box, css.section)}>
        <h2 className={css.h2}>Account actions</h2>
        <div className={css.actions}>
          {!user.emailVerified && (
            <button type="button" className="btn btn-secondary" disabled={!!busyAction} onClick={() => void runAction({ action: 'resendVerification' }, `Send a new verification email to ${user.email}?`)}>
              {busyAction === 'resendVerification' ? 'Sending…' : 'Resend verification email'}
            </button>
          )}
          {user.authMethod === 'email' && (
            <button type="button" className="btn btn-secondary" disabled={!!busyAction} onClick={() => void runAction({ action: 'sendPasswordReset' }, `Send a password reset link to ${user.email}?`)}>
              {busyAction === 'sendPasswordReset' ? 'Sending…' : 'Send password reset'}
            </button>
          )}
        </div>

        <h3 className={css.h3}>Devices ({user.devices?.length ?? 0})</h3>
        {user.devices?.length ? (
          <>
            <ul className={css.devices}>
              {user.devices.map((d: { userAgent: string; lastSeen: string | null }, i: number) => (
                <li key={i} className={css.device}>
                  <span className={css.deviceAgent} title={d.userAgent}>{d.userAgent || 'Unknown browser'}</span>
                  <span className={css.tdMuted}>{d.lastSeen ? `last used ${new Date(d.lastSeen).toLocaleString()}` : ''}</span>
                </li>
              ))}
            </ul>
            <button type="button" className={cn('btn btn-secondary', css.save)} disabled={!!busyAction} onClick={() => void runAction({ action: 'clearDevices' }, 'Remove all devices from this account? The user can add them again by signing in.')}>
              {busyAction === 'clearDevices' ? 'Clearing…' : 'Clear all devices'}
            </button>
          </>
        ) : (
          <p className={css.empty}>No devices registered.</p>
        )}

        <h3 className={css.h3}>Suspension</h3>
        {user.suspendedAt ? (
          <button type="button" className={cn('btn btn-secondary', css.save)} disabled={!!busyAction} onClick={() => void runAction({ action: 'unsuspend' }, 'Lift the suspension? The user can sign in again.')}>
            {busyAction === 'unsuspend' ? 'Lifting…' : 'Lift suspension'}
          </button>
        ) : user.role === 'admin' ? (
          <p className={css.empty}>Admins cannot be suspended. Change the role to user first.</p>
        ) : (
          <div className={css.inline}>
            <input value={suspendReason} onChange={e => setSuspendReason(e.target.value)} placeholder="Reason (kept in the audit log)" maxLength={300} className={css.input} aria-label="Suspension reason" />
            <button type="button" className="btn btn-danger" disabled={!!busyAction || !suspendReason.trim()} onClick={() => void runAction({ action: 'suspend', reason: suspendReason.trim() }, `Suspend ${user.email}? They are signed out within a minute and cannot sign in until you lift it.`)}>
              {busyAction === 'suspend' ? 'Suspending…' : 'Suspend'}
            </button>
          </div>
        )}
      </div>

      {user.role !== 'admin' && (
        <div className={cn(css.box, css.section, css.danger)}>
          <h2 className={css.h2}>Delete account</h2>
          <p className={css.hint}>
            Deletes this user and everything they saved: charts, matches, clients, readings, subscriptions and payment requests. This cannot be undone.
            Type <strong>{user.email}</strong> to confirm.
          </p>
          <div className={css.inline}>
            <input value={deleteConfirm} onChange={e => setDeleteConfirm(e.target.value)} placeholder="Type the email shown above" className={css.input} aria-label="Type the user's email to confirm" autoComplete="off" />
            <button
              type="button"
              className="btn btn-danger"
              disabled={!!busyAction || deleteConfirm.trim().toLowerCase() !== String(user.email).toLowerCase()}
              onClick={() => void runAction({ action: 'delete', confirmEmail: deleteConfirm.trim() })}
            >
              {busyAction === 'delete' ? 'Deleting…' : 'Delete permanently'}
            </button>
          </div>
        </div>
      )}

      {data.activeSubscription && (
        <div className={css.box}>
          <h2 className={cn(css.h2, css.h2Sm)}>Active subscription</h2>
          <p className={css.subLine}>
            {data.activeSubscription.plan} ({data.activeSubscription.interval}) · {data.activeSubscription.status} · ends {new Date(data.activeSubscription.currentPeriodEnd).toLocaleDateString()}
          </p>
        </div>
      )}

      <div className={css.box}>
        <h2 className={cn(css.h2, css.h2Md)}>Recent charts</h2>
        {data.recentCharts?.length ? (
          <div className={css.scroll}>
            <table className={css.table}>
              <thead>
                <tr className={css.headRow}>
                  {['Name', 'Birth', 'Place', 'Created', ''].map(h => (
                    <th key={h} className={css.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.recentCharts.map((c: ChartRow) => (
                  <tr key={c._id} className={css.row}>
                    <td className={cn(css.td, css.tdName)}>{c.name}</td>
                    <td className={css.td}>{c.birthDate}</td>
                    <td className={cn(css.td, css.tdMuted)}>{c.birthPlace?.split(',')[0]}</td>
                    <td className={cn(css.td, css.tdMuted)}>{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td className={css.td}>
                      <button type="button" className={cn('btn btn-secondary', css.open)} onClick={() => openChart(c)}>Open</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={css.empty}>No charts saved yet.</p>
        )}
      </div>

      <div className={css.box}>
        <h2 className={cn(css.h2, css.h2Md)}>Subscription history</h2>
        {data.subscriptions.length === 0 ? (
          <p className={css.empty}>No subscriptions.</p>
        ) : (
          <table className={css.table}>
            <thead>
              <tr className={css.headRow}>
                {['Plan', 'Status', 'Amount', 'Period end'].map(h => (
                  <th key={h} className={css.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.subscriptions.map((s: any) => (
                <tr key={s._id} className={css.row}>
                  <td className={css.td}>{s.plan} ({s.interval})</td>
                  <td className={css.td}><StatusPill status={s.status} /></td>
                  <td className={css.td}>{s.currency} {(s.amount / 100).toFixed(2)}</td>
                  <td className={css.td}>{new Date(s.currentPeriodEnd).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className={css.box}>
        <h2 className={cn(css.h2, css.h2Md)}>Payment activity</h2>
        {(data.paymentEvents ?? []).length === 0 ? (
          <p className={css.empty}>No checkouts, failed payments or refunds logged.</p>
        ) : (
          <table className={css.table}>
            <thead>
              <tr className={css.headRow}>
                {['When', 'What', 'Plan', 'Amount', 'Details'].map(h => (
                  <th key={h} className={css.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(data.paymentEvents as PaymentEventRow[]).map(e => (
                <tr key={e._id} className={css.row}>
                  <td className={css.td}>{new Date(e.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</td>
                  <td className={cn(css.td, e.severity === 'problem' && css.eventProblem)} title={PAYMENT_EVENT_INFO[e.kind].hint}>
                    {PAYMENT_EVENT_INFO[e.kind].label}
                  </td>
                  <td className={css.td}>{e.plan ? `${e.plan}${e.interval ? ` (${e.interval})` : ''}` : '—'}</td>
                  <td className={css.td}>{formatMinor(e.amount, e.currency)}</td>
                  <td className={cn(css.td, css.eventDetail)}>{[e.message, e.paymentId ?? e.orderId].filter(Boolean).join(' · ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function InfoCard({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={css.info}>
      <div className={css.infoLabel}>{label}</div>
      <div className={cn(css.infoValue, highlight && css.highlight)}>{value}</div>
    </div>
  )
}

function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label className={css.field}>
      <span className={css.label}>{label}</span>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} className={css.input} />
    </label>
  )
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <label className={css.field}>
      <span className={css.label}>{label}</span>
      <select value={value} onChange={e => onChange(e.target.value)} className={css.input}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  )
}

function StatusPill({ status }: { status: string }) {
  const active = status === 'active'
  return (
    <span className={cn(css.pill, active && css.pillActive)}>
      {status}
    </span>
  )
}
