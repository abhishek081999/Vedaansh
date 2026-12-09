'use client'

import { Link, useRouter } from '@/i18n/navigation'
import React, { use, useState } from 'react'
import { AdminMessage } from '@/features/admin/AdminMessage'
import { adminErrorMessage, useAdminQuery } from '@/features/admin/queries'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { apiFetch, ApiError } from '@/lib/query/api'
import { cn } from '@/lib/ui/cn'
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
