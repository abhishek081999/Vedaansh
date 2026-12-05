'use client'

import React, { useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useTranslations } from 'next-intl'
import { ChevronUp } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { apiFetch, ApiError } from '@/lib/query/api'
import { cn } from '@/lib/ui/cn'
import css from './FeatureRequestsPage.module.css'

const CATEGORIES = ['chart', 'dasha', 'transit', 'matching', 'muhurta', 'panchang', 'remedies', 'numerology', 'other'] as const
const STATUSES = ['open', 'planned', 'in_progress', 'shipped'] as const

type Category = typeof CATEGORIES[number]
type Status = typeof STATUSES[number] | 'declined'

type Row = {
  _id: string
  title: string
  description: string
  category: Category
  status: Status
  adminNote: string
  authorName: string
  voteCount: number
  hasVoted: boolean
  isMine: boolean
  createdAt: string
}

export default function FeatureRequestsPage() {
  const t = useTranslations('featureRequests')
  const { status: authStatus } = useSession()
  const signedIn = authStatus === 'authenticated'

  const [sort, setSort] = useState<'top' | 'new'>('top')
  const [filter, setFilter] = useState<string>('')
  const [page, setPage] = useState(1)

  const queryClient = useQueryClient()
  // Signing in changes each row's hasVoted / isMine, so the session status is part of the key.
  const listKey = ['feature-requests', sort, filter, page, authStatus] as const
  const listQuery = useQuery({
    queryKey: listKey,
    queryFn: () => {
      const params = new URLSearchParams({ sort, page: String(page) })
      if (filter) params.set('status', filter)
      return apiFetch<{ requests: Row[]; totalPages: number }>(`/api/feature-requests?${params}`)
    },
    // Wait for the session: it decides hasVoted / isMine.
    enabled: authStatus !== 'loading',
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
  const rows = listQuery.data?.requests ?? null
  const totalPages = listQuery.data?.totalPages ?? 1
  const loadError = listQuery.isError
  const load = () => queryClient.invalidateQueries({ queryKey: ['feature-requests'] })
  const setRows = (change: (rs: Row[]) => Row[]) =>
    queryClient.setQueryData<{ requests: Row[]; totalPages: number }>(listKey, d => d && { ...d, requests: change(d.requests) })

  async function toggleVote(row: Row) {
    if (!signedIn) return
    const add = !row.hasVoted
    // Optimistic: flip now, reconcile with the server count.
    setRows(rs => rs.map(r => r._id === row._id ? { ...r, hasVoted: add, voteCount: r.voteCount + (add ? 1 : -1) } : r))
    try {
      const json = await apiFetch<{ voteCount: number }>(`/api/feature-requests/${row._id}/vote`, { method: add ? 'POST' : 'DELETE' })
      setRows(rs => rs.map(r => r._id === row._id ? { ...r, hasVoted: add, voteCount: json.voteCount } : r))
    } catch {
      setRows(rs => rs.map(r => r._id === row._id ? row : r))
    }
  }

  return (
    <div className={cn('fade-up', css.root)}>
      <header className={css.header}>
        <span className={cn('badge-accent', css.badge)}>{t('header.badge')}</span>
        <h1 className={css.title}>
          {t('header.title')}
        </h1>
        <p className={css.subtitle}>{t('header.subtitle')}</p>
      </header>

      {signedIn ? (
        <RequestForm onCreated={() => { setSort('new'); setFilter(''); setPage(1); void load() }} />
      ) : authStatus === 'unauthenticated' ? (
        <section className={cn('card', css.signInCard)}>
          <p className={css.signInBody}>{t('signIn.body')}</p>
          <Link href="/login?callbackUrl=/feature-requests" className={cn('btn', 'btn-primary', css.signInCta)}>
            {t('signIn.cta')}
          </Link>
        </section>
      ) : null}

      <div className={css.toolbar}>
        <h2 className={css.listTitle}>{t('list.title')}</h2>
        <select aria-label={t('list.sortLabel')} value={sort} onChange={e => { setSort(e.target.value as 'top' | 'new'); setPage(1) }} className={css.select}>
          <option value="top">{t('list.sortTop')}</option>
          <option value="new">{t('list.sortNew')}</option>
        </select>
        <select aria-label={t('list.filterLabel')} value={filter} onChange={e => { setFilter(e.target.value); setPage(1) }} className={css.select}>
          <option value="">{t('list.filterAll')}</option>
          {STATUSES.map(s => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
        </select>
      </div>

      {loadError ? (
        <div className={cn('card', css.stateCard)}>
          {t('list.error')}{' '}
          <button className="btn btn-secondary btn-sm" onClick={() => void load()}>{t('list.retry')}</button>
        </div>
      ) : rows === null ? (
        <div className={cn('card', css.stateCard)}>{t('list.loading')}</div>
      ) : rows.length === 0 ? (
        <div className={cn('card', css.stateCard)}>{t('list.empty')}</div>
      ) : (
        <ul className={css.list}>
          {rows.map(r => (
            <li key={r._id} className={cn('card', css.row)}>
              <button
                type="button"
                onClick={() => void toggleVote(r)}
                disabled={!signedIn}
                aria-pressed={r.hasVoted}
                aria-label={r.hasVoted ? t('vote.remove') : t('vote.add')}
                title={signedIn ? undefined : t('vote.signIn')}
                className={cn(css.vote, signedIn && css.signedIn, r.hasVoted && css.on)}
              >
                <ChevronUp size={18} aria-hidden />
                <span className={css.voteCount}>{r.voteCount}</span>
              </button>
              <div className={css.rowBody}>
                <div className={css.rowHead}>
                  <strong className={css.rowTitle}>{r.title}</strong>
                  <span className={cn(css.status, css[`s-${r.status}` as keyof typeof css])}>
                    {t(`status.${r.status}`)}
                  </span>
                </div>
                {r.description && (
                  <p className={css.desc}>
                    {r.description}
                  </p>
                )}
                {r.adminNote && (
                  <div className={css.adminNote}>
                    <span className={css.adminLabel}>{t('list.teamReply')}: </span>{r.adminNote}
                  </div>
                )}
                <div className={css.meta}>
                  {t(`categories.${r.category}`)}
                  {' · '}
                  {r.isMine ? t('list.byYou') : t('list.by', { name: r.authorName || t('list.anonymous') })}
                  {' · '}
                  {new Date(r.createdAt).toLocaleDateString()}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <div className={css.pager}>
          <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>{t('list.prev')}</button>
          <span className={css.pageLabel}>{t('list.page', { page, total: totalPages })}</span>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>{t('list.next')}</button>
        </div>
      )}
    </div>
  )
}

function RequestForm({ onCreated }: { onCreated: () => void }) {
  const t = useTranslations('featureRequests')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<Category>('chart')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)

  const valid = title.trim().length >= 5

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!valid || busy) return
    setBusy(true)
    setMessage(null)
    try {
      await apiFetch('/api/feature-requests', {
        method: 'POST',
        json: { title: title.trim(), description: description.trim(), category },
      })
      setTitle('')
      setDescription('')
      setMessage({ type: 'ok', text: t('form.success') })
      onCreated()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof ApiError && err.status === 429 ? t('form.rateLimited') : t('form.error'),
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className={cn('card', css.form)} onSubmit={submit}>
      <h2 className={css.formTitle}>{t('form.title')}</h2>
      <label className={css.label}>
        <span className={css.labelText}>{t('form.titleLabel')}</span>
        <input value={title} onChange={e => setTitle(e.target.value)} maxLength={120} required minLength={5} placeholder={t('form.titlePlaceholder')} className={css.input} />
      </label>
      <label className={css.label}>
        <span className={css.labelText}>{t('form.categoryLabel')}</span>
        <select value={category} onChange={e => setCategory(e.target.value as Category)} className={css.input}>
          {CATEGORIES.map(c => <option key={c} value={c}>{t(`categories.${c}`)}</option>)}
        </select>
      </label>
      <label className={css.label}>
        <span className={css.labelText}>{t('form.descriptionLabel')}</span>
        <textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={2000} rows={4} placeholder={t('form.descriptionPlaceholder')} className={css.textarea} />
      </label>
      {message && (
        <p role="status" className={cn(css.message, message.type === 'ok' ? css.ok : css.error)}>{message.text}</p>
      )}
      <div>
        <button type="submit" className="btn btn-primary" disabled={!valid || busy}>
          {busy ? t('form.submitting') : t('form.submit')}
        </button>
      </div>
    </form>
  )
}
