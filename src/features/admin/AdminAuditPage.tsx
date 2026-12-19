'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/admin/AdminAuditPage.tsx
//  Admin actions, filterable by action, admin, target and date,
//  with links to what each entry is about.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import { AdminMessage } from '@/features/admin/AdminMessage'
import { adminErrorMessage, useAdminQuery } from '@/features/admin/queries'
import { AdminPagination } from '@/features/admin/AdminPagination'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { auditEmail, auditTargetHref, flattenAuditMetadata, type AuditEntry, type AuditReport } from '@/lib/admin/auditLog'
import { cn } from '@/lib/ui/cn'
import css from './AdminReport.module.css'

type Filters = { action: string; adminId: string; targetType: string; target: string; from: string; to: string }
const NO_FILTERS: Filters = { action: '', adminId: '', targetType: '', target: '', from: '', to: '' }

const TARGET_LABELS: Record<string, string> = {
  user: 'User',
  payment_request: 'Payment request',
  feature_request: 'Feature request',
  social_post: 'Social post',
  chart: 'Chart',
  billing: 'Billing',
  system: 'System',
}

export default function AdminAuditPage() {
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [targetDraft, setTargetDraft] = useState('')
  const params = new URLSearchParams({ page: String(page), limit: '30' })
  for (const [k, v] of Object.entries(filters)) if (v) params.set(k, v)
  const query = useAdminQuery<AuditReport>(['audit', page, filters], `/api/admin/audit?${params}`)
  const data = query.data
  const [dismissedError, setDismissedError] = useState<unknown>(null)
  const error = query.error !== dismissedError ? adminErrorMessage(query.error, 'Failed to load audit logs') : null

  const set = (patch: Partial<Filters>) => { setFilters((f) => ({ ...f, ...patch })); setPage(1) }
  const active = Object.values(filters).some(Boolean)
  const actionGroups = groupActions(data?.facets.actions ?? [])

  return (
    <div className={css.page}>
      <div className={css.header}>
        <div>
          <h1 className={css.h1}>Audit Log</h1>
          <p className={css.sub}>Every admin action: users, billing, payments, charts, cache and broadcasts. Dates are India time.</p>
        </div>
      </div>

      <AdminMessage message={error} type="error" onDismiss={() => setDismissedError(query.error)} />

      <section className={css.box}>
        <div className={css.filters}>
          <label className={css.field}>
            <span className={css.fieldLabel}>Action</span>
            <select className={css.input} value={filters.action} onChange={(e) => set({ action: e.target.value })}>
              <option value="">All actions</option>
              {actionGroups.map((g) => (
                <optgroup key={g.prefix} label={g.prefix}>
                  {g.items.length > 1 && <option value={`${g.prefix}.*`}>All {g.prefix} ({g.total})</option>}
                  {g.items.map((a) => <option key={a.action} value={a.action}>{a.action} ({a.count})</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <label className={css.field}>
            <span className={css.fieldLabel}>Admin</span>
            <select className={css.input} value={filters.adminId} onChange={(e) => set({ adminId: e.target.value })}>
              <option value="">All admins</option>
              {(data?.facets.admins ?? []).map((a) => <option key={a.adminId} value={a.adminId}>{a.email} ({a.count})</option>)}
            </select>
          </label>
          <label className={css.field}>
            <span className={css.fieldLabel}>Target type</span>
            <select className={css.input} value={filters.targetType} onChange={(e) => set({ targetType: e.target.value })}>
              <option value="">All targets</option>
              {(data?.facets.targetTypes ?? []).map((t) => (
                <option key={t.targetType} value={t.targetType}>{TARGET_LABELS[t.targetType] ?? t.targetType} ({t.count})</option>
              ))}
            </select>
          </label>
          <form
            className={css.field}
            onSubmit={(e) => { e.preventDefault(); set({ target: targetDraft.trim() }) }}
          >
            <span className={css.fieldLabel}>Target or email</span>
            <input
              className={css.input}
              type="search"
              placeholder="User id or part of an email, then Enter"
              value={targetDraft}
              onChange={(e) => setTargetDraft(e.target.value)}
              onBlur={() => { if (targetDraft.trim() !== filters.target) set({ target: targetDraft.trim() }) }}
            />
          </form>
          <label className={css.field}>
            <span className={css.fieldLabel}>From</span>
            <input className={css.input} type="date" value={filters.from} max={filters.to || undefined}
              onChange={(e) => set({ from: e.target.value })} />
          </label>
          <label className={css.field}>
            <span className={css.fieldLabel}>To</span>
            <input className={css.input} type="date" value={filters.to} min={filters.from || undefined}
              onChange={(e) => set({ to: e.target.value })} />
          </label>
        </div>
        {active && (
          <div className={css.filterBar}>
            <span className={css.small}>
              {data && !query.isPlaceholderData
                ? `${data.pagination.total.toLocaleString()} matching ${data.pagination.total === 1 ? 'entry' : 'entries'}`
                : 'Filtering…'}
            </span>
            <button type="button" className={css.chip} onClick={() => { setFilters(NO_FILTERS); setTargetDraft(''); setPage(1) }}>
              Clear filters
            </button>
          </div>
        )}
      </section>

      <section className={css.box}>
        {query.isFetching && !data ? (
          <div className={css.loading}><VedaanshLoader message="Loading audit events…" /></div>
        ) : !data || data.logs.length === 0 ? (
          <p className={css.empty}>{active ? 'No entries match these filters.' : 'No audit events yet.'}</p>
        ) : (
          <ol className={cn(css.entries, query.isPlaceholderData && css.stale)} aria-busy={query.isPlaceholderData}>
            {data.logs.map((log) => (
              <li key={log._id} className={css.entry}>
                <div className={css.entryHead}>
                  <button type="button" className={cn(css.tag, css.tagBtn)} title="Show only this action" onClick={() => set({ action: log.action })}>
                    {log.action}
                  </button>
                  <TargetCell log={log} onFilter={(target) => { setTargetDraft(target); set({ target }) }} />
                  <div className={css.entryWhen}>
                    <span>{fmtDateTime(log.createdAt)}</span>
                    <button type="button" className={cn(css.linkBtn, css.small)} title="Show only this admin" onClick={() => set({ adminId: log.adminId })}>
                      by {log.adminEmail}
                    </button>
                  </div>
                </div>
                <Details metadata={log.metadata} />
              </li>
            ))}
          </ol>
        )}
        {data && data.pagination.totalPages > 1 && (
          <AdminPagination page={data.pagination.page} totalPages={data.pagination.totalPages} total={data.pagination.total} onPageChange={setPage} />
        )}
      </section>
    </div>
  )
}

function TargetCell({ log, onFilter }: { log: AuditEntry; onFilter: (target: string) => void }) {
  const href = auditTargetHref(log)
  const label = TARGET_LABELS[log.targetType ?? ''] ?? log.targetType ?? '—'
  const email = auditEmail(log.metadata)
  return (
    <div>
      {href ? <Link href={href} className={css.userLink}>{email ?? label}</Link> : <span>{email ?? label}</span>}
      {log.targetId && (
        <div>
          <button type="button" className={cn(css.linkBtn, css.ids, css.nowrap)} title="Show every entry about this target" onClick={() => onFilter(log.targetId!)}>
            {email ? `${label} · ` : ''}{log.targetId}
          </button>
        </div>
      )}
    </div>
  )
}

/** Metadata as labelled lines; long or nested values are shortened. */
function Details({ metadata }: { metadata: Record<string, unknown> }) {
  const entries = flattenAuditMetadata(metadata, ['email'])
  if (!entries.length) return <span className={css.muted}>—</span>
  return (
    <dl className={css.details}>
      {entries.map(([k, text]) => {
        return (
          <div key={k} className={css.detailRow}>
            <dt>{k}</dt>
            <dd title={text.length > 160 ? text : undefined}>{text.length > 160 ? `${text.slice(0, 160)}…` : text}</dd>
          </div>
        )
      })}
    </dl>
  )
}

/** "user.suspend", "user.delete" → one "user" group. */
function groupActions(actions: { action: string; count: number }[]) {
  const groups = new Map<string, { prefix: string; total: number; items: { action: string; count: number }[] }>()
  for (const a of actions) {
    const prefix = a.action.split('.')[0]
    const g = groups.get(prefix) ?? { prefix, total: 0, items: [] }
    g.items.push(a)
    g.total += a.count
    groups.set(prefix, g)
  }
  return [...groups.values()]
}

function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}
