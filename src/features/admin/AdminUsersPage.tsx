'use client'

import { apiFetch, ApiError } from '@/lib/query/api'
import { useRouter } from '@/i18n/navigation'
import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { AdminMessage } from '@/features/admin/AdminMessage'
import { adminErrorMessage, useAdminQuery } from '@/features/admin/queries'
import { AdminPagination } from '@/features/admin/AdminPagination'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { cn } from '@/lib/ui/cn'
import type { AppRole } from '@/lib/security/roles'
import css from './AdminUsersPage.module.css'

type UserRow = {
  _id: string
  name: string
  email: string
  role: AppRole
  plan: 'free' | 'gold' | 'platinum'
  effectivePlan: 'free' | 'gold' | 'platinum'
  planExpiresAt?: string | null
  emailVerified?: string | null
  chartCount?: number
  hasActiveSubscription?: boolean
  suspendedAt?: string | null
  createdAt: string
}

type Summary = {
  total: number
  admins: number
  byEffectivePlan: { free: number; gold: number; platinum: number }
}

const EMPTY_USERS: UserRow[] = []

export default function AdminUsersPage() {
  const router = useRouter()
  // ?search= lets other admin pages link to a filtered list (e.g. a failed email's address).
  const initialSearch = useSearchParams().get('search') ?? ''
  const [search, setSearch] = useState(initialSearch)
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch)
  const [page, setPage] = useState(1)
  const [roleFilter, setRoleFilter] = useState('')
  const [planFilter, setPlanFilter] = useState('')
  const [sort, setSort] = useState('createdAt')
  const [message, setMessage] = useState<string | null>(null)
  const [actionError, setError] = useState<string | null>(null)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [search])

  const params = new URLSearchParams({ page: String(page), limit: '50', sort })
  if (debouncedSearch) params.set('search', debouncedSearch)
  if (roleFilter) params.set('role', roleFilter)
  if (planFilter) params.set('effectivePlan', planFilter)
  const query = useAdminQuery<{ users: UserRow[]; summary: Summary | null; pagination: { page: number; totalPages: number; total: number } }>(
    ['users', page, debouncedSearch, roleFilter, planFilter, sort],
    `/api/admin/users?${params}`,
  )
  const users = query.data?.users ?? EMPTY_USERS
  const summary = query.data?.summary ?? null
  const pagination = query.data?.pagination ?? { page: 1, totalPages: 1, total: 0 }
  const loading = query.isFetching
  const [dismissedError, setDismissedError] = useState<unknown>(null)
  const error = actionError ?? (query.error !== dismissedError ? adminErrorMessage(query.error, 'Failed to load users') : null)
  const loadUsers = query.refetch

  const patchUser = async (userId: string, updates: Record<string, unknown>) => {
    setMessage(null)
    setError(null)
    try {
      await apiFetch('/api/admin/users', { method: 'PATCH', json: { userId, updates } })
    } catch (e) {
      setError(e instanceof ApiError ? e.message || 'Update failed' : 'Update failed')
      return false
    }
    await loadUsers()
    setMessage('User updated.')
    return true
  }

  const toggleAdmin = async (user: UserRow) => {
    const nextRole = user.role === 'admin' ? 'user' : 'admin'
    const label = nextRole === 'admin' ? 'grant admin privileges to' : 'revoke admin privileges from'
    if (!window.confirm(`Are you sure you want to ${label} ${user.name}?`)) return
    await patchUser(user._id, { role: nextRole })
  }

  const togglePower = async (user: UserRow) => {
    const nextRole = user.role === 'power' ? 'user' : 'power'
    const label = nextRole === 'power' ? 'make' : 'remove power user from'
    if (!window.confirm(`Are you sure you want to ${label} ${user.name}${nextRole === 'power' ? ' a power user' : ''}?`)) return
    await patchUser(user._id, { role: nextRole })
  }

  const changePlan = async (user: UserRow, plan: UserRow['plan']) => {
    if (plan === user.plan) {
      const expiry = user.planExpiresAt ? new Date(user.planExpiresAt) : null
      const expired = plan !== 'free' && (!expiry || expiry < new Date())
      if (!expired) return
    }
    const updates: Record<string, unknown> = { plan }
    if (plan === 'free') {
      updates.planExpiresAt = null
    } else {
      const expiry = user.planExpiresAt ? new Date(user.planExpiresAt) : null
      const needsNewExpiry = !expiry || expiry < new Date() || plan !== user.plan
      if (needsNewExpiry) {
        const newExpiry = new Date()
        newExpiry.setMonth(newExpiry.getMonth() + 1)
        updates.planExpiresAt = newExpiry.toISOString()
      }
    }
    if (!window.confirm(`Change ${user.name}'s plan to ${plan}?`)) return
    await patchUser(user._id, updates)
  }

  function exportCsv() {
    const rows = ['name,email,role,stored_plan,effective_plan,plan_expires,charts,verified,joined']
    for (const u of users) {
      rows.push([
        escapeCsv(u.name),
        escapeCsv(u.email),
        u.role,
        u.plan,
        u.effectivePlan,
        u.planExpiresAt ? new Date(u.planExpiresAt).toISOString().slice(0, 10) : '',
        String(u.chartCount ?? 0),
        u.emailVerified ? 'yes' : 'no',
        new Date(u.createdAt).toISOString().slice(0, 10),
      ].join(','))
    }
    downloadCsv(rows.join('\n'), `users-page-${page}-${new Date().toISOString().slice(0, 10)}.csv`)
  }

  return (
    <div className={cn(css.page, isMobile && css.mobile)}>
      <AdminMessage message={message} type="success" onDismiss={() => setMessage(null)} />
      <AdminMessage message={error} type="error" onDismiss={() => { setError(null); setDismissedError(query.error) }} />

      <div className={css.head}>
        <div>
          <h1 className={css.title}>User Management</h1>
          <p className={css.lede}>
            Search, filter, and manage {pagination.total} accounts on this view.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={exportCsv} disabled={users.length === 0}>
          Export page CSV
        </button>
      </div>

      {summary && (
        <div className={css.stats}>
          <StatChip label="Total" value={summary.total} />
          <StatChip label="Admins" value={summary.admins} tone="rose" />
          <StatChip label="Free" value={summary.byEffectivePlan.free} />
          <StatChip label="Gold" value={summary.byEffectivePlan.gold} tone="gold" />
          <StatChip label="Platinum" value={summary.byEffectivePlan.platinum} tone="accent" />
        </div>
      )}

      <div className={css.filters}>
        <input
          type="text"
          placeholder="Search name or email…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className={cn(css.field, css.search)}
        />
        <select value={roleFilter} onChange={e => { setRoleFilter(e.target.value); setPage(1) }} className={css.field}>
          <option value="">All roles</option>
          <option value="user">Users</option>
          <option value="power">Power users</option>
          <option value="admin">Admins</option>
        </select>
        <select value={planFilter} onChange={e => { setPlanFilter(e.target.value); setPage(1) }} className={css.field}>
          <option value="">All plans (effective)</option>
          <option value="free">Free</option>
          <option value="gold">Gold</option>
          <option value="platinum">Platinum</option>
        </select>
        <select value={sort} onChange={e => setSort(e.target.value)} className={css.field}>
          <option value="createdAt">Newest first</option>
          <option value="name">Name A–Z</option>
          <option value="plan">Plan</option>
          <option value="chartCount">Most charts</option>
        </select>
      </div>

      <div className={css.tableWrap}>
        {loading && users.length === 0 ? (
          <div className={css.loading}>
            <VedaanshLoader message="Loading users…" />
          </div>
        ) : (
          <div className={css.scroll}>
            <table className={css.table}>
              <thead>
                <tr className={css.headRow}>
                  {['User', 'Plan', 'Expires', 'Charts', 'Role', 'Joined', 'Actions'].map(label => (
                    <th key={label} className={css.th}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr
                    key={u._id}
                    className={css.row}
                    onClick={() => router.push(`/admin/users/${u._id}`)}
                  >
                    <td className={css.td}>
                      <div className={css.userLine}>
                        <div className={css.name}>{u.name}</div>
                        {u.emailVerified && <span title="Email verified" className={css.verified}>✓</span>}
                        {u.hasActiveSubscription && <span title="Active Razorpay sub" className={css.sub}>SUB</span>}
                        {u.suspendedAt && <span title="Cannot sign in" className={css.suspended}>Suspended</span>}
                      </div>
                      <div className={css.email}>{u.email}</div>
                    </td>
                    <td className={css.td} onClick={e => e.stopPropagation()}>
                      <PlanBadge plan={u.effectivePlan} stored={u.plan} />
                      <select
                        value={u.plan}
                        onChange={e => void changePlan(u, e.target.value as UserRow['plan'])}
                        className={cn(css.field, css.planSelect)}
                      >
                        <option value="free">free</option>
                        <option value="gold">gold</option>
                        <option value="platinum">platinum</option>
                      </select>
                    </td>
                    <td className={cn(css.td, css.muted)}>
                      {u.planExpiresAt ? new Date(u.planExpiresAt).toLocaleDateString() : '—'}
                    </td>
                    <td className={cn(css.td, css.charts)}>{u.chartCount ?? 0}</td>
                    <td className={css.td}>
                      <RoleBadge role={u.role} />
                    </td>
                    <td className={cn(css.td, css.joined)}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className={css.td} onClick={e => e.stopPropagation()}>
                      <div className={css.actions}>
                        <button type="button" className={cn('btn', 'btn-secondary', css.actionBtn)} onClick={() => void toggleAdmin(u)}>
                          {u.role === 'admin' ? 'Revoke' : 'Admin'}
                        </button>
                        {u.role !== 'admin' && (
                          <button type="button" className={cn('btn', 'btn-secondary', css.actionBtn)} onClick={() => void togglePower(u)}>
                            {u.role === 'power' ? 'Unpower' : 'Power'}
                          </button>
                        )}
                        <button type="button" className={cn('btn', 'btn-secondary', css.actionBtn)} onClick={() => router.push(`/admin/users/${u._id}`)}>
                          Open
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && users.length === 0 && (
                  <tr><td colSpan={7} className={css.empty}>No users match your filters</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AdminPagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} onPageChange={setPage} isMobile={isMobile} />
    </div>
  )
}

function StatChip({ label, value, tone }: { label: string; value: number; tone?: 'rose' | 'gold' | 'accent' }) {
  return (
    <div className={css.chip}>
      <div className={css.chipLabel}>{label}</div>
      <div className={cn(css.chipValue, tone === 'rose' && css.vRose, tone === 'gold' && css.vGold, tone === 'accent' && css.vAccent)}>{value}</div>
    </div>
  )
}

function PlanBadge({ plan, stored }: { plan: string; stored: string }) {
  const planClass = plan === 'free' || plan === 'gold' || plan === 'platinum' ? css[`plan-${plan}`] : undefined
  return (
    <span className={cn(css.planBadge, planClass)}>
      {plan}{stored !== plan ? ` (${stored})` : ''}
    </span>
  )
}

function RoleBadge({ role }: { role: string }) {
  return (
    <span className={cn(css.roleBadge, role === 'admin' && css['role-admin'], role === 'power' && css['role-power'])}>
      {role}
    </span>
  )
}

function escapeCsv(value: string) {
  return `"${String(value).replace(/"/g, '""')}"`
}

function downloadCsv(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
