'use client'

import { Link, usePathname } from '@/i18n/navigation'
import { useSearchParams } from 'next/navigation'
import React, { useState, useEffect, useMemo } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { createPortal } from 'react-dom'
import { useSession } from 'next-auth/react'
import { useTranslations } from 'next-intl'
import { apiErrorMessage, apiFetch, ApiError } from '@/lib/query/api'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { chartKeys, useRecentChartsQuery } from '@/features/charts/queries'
import { useClientsQuery } from '@/features/clients/queries'
import { cn } from '@/lib/ui/cn'
import css from './SavedChartSelector.module.css'

interface SavedChart {
  _id:        string
  name:       string
  birthDate:  string
  birthTime:  string
  birthPlace: string
  latitude:   number
  longitude:  number
  timezone:   string
  isClient?:  boolean
}

interface SavedChartSelectorProps {
  onSelect: (chart: SavedChart) => void
  onClose: () => void
}

const EMPTY_CHARTS: SavedChart[] = []

export function SavedChartSelector({ onSelect, onClose }: SavedChartSelectorProps) {
  const t = useTranslations('library.selector')
  const tf = useTranslations('library.filters')
  const { data: session, status } = useSession()
  // After sign-in, come back to the page that opened the picker (workspace or Compare).
  const pathname = usePathname()
  const query = useSearchParams().toString()
  const loginHref = `/login?callbackUrl=${encodeURIComponent(query ? `${pathname}?${query}` : pathname)}`
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'charts' | 'clients'>('charts')
  const [showFilters, setShowFilters] = useState(false)
  const [filterGender, setFilterGender] = useState('all')
  const [filterStartDate, setFilterStartDate] = useState('')
  const [filterEndDate, setFilterEndDate] = useState('')
  const [mounted, setMounted] = useState(false)

  const userPlan = session?.user?.plan ?? 'free'
  const isAuthed = status === 'authenticated'

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  // Recent charts and (Platinum) clients; a search or filter swaps the chart list for /api/chart/search.
  const recentQuery = useRecentChartsQuery<SavedChart>(isAuthed, 100)
  const clientsQuery = useClientsQuery(isAuthed && userPlan === 'platinum')
  const clients = useMemo<SavedChart[]>(
    () => (clientsQuery.data ?? []).map(c => ({ ...c, isClient: true })),
    [clientsQuery.data],
  )
  const searchParamsString = useMemo(() => {
    if (!(search.length >= 2 || filterGender !== 'all' || filterStartDate || filterEndDate)) return null
    const params = new URLSearchParams()
    const q = search.trim()
    if (q) params.set('q', q)
    if (filterGender !== 'all') params.set('gender', filterGender)
    if (filterStartDate) params.set('startDate', filterStartDate)
    if (filterEndDate) params.set('endDate', filterEndDate)
    return params.toString()
  }, [search, filterGender, filterStartDate, filterEndDate])
  const settledSearch = useDebouncedValue(searchParamsString, 500)
  const searching = searchParamsString !== null
  const searchQuery = useQuery({
    queryKey: [...chartKeys.all, 'search', settledSearch] as const,
    queryFn: async () => (await apiFetch<{ charts: SavedChart[] }>(`/api/chart/search?${settledSearch}`)).charts,
    enabled: isAuthed && searching && settledSearch === searchParamsString,
    placeholderData: keepPreviousData,
  })
  const listQuery = searching ? searchQuery : recentQuery
  const charts = (isAuthed ? listQuery.data : undefined) ?? EMPTY_CHARTS
  const loading = isAuthed && (searching ? settledSearch !== searchParamsString || searchQuery.isFetching : recentQuery.isPending)
  const listError = isAuthed ? listQuery.error : null
  const error = !listError
    ? null
    : listError instanceof ApiError && listError.status === 401
      ? t('signInToLoad')
      : apiErrorMessage(listError, searching ? t('searchFailed') : t('loadFailed'))

  // With no saved charts but some clients, open on the clients tab.
  const [tabChosen, setTabChosen] = useState(false)
  if (!tabChosen && !recentQuery.isPending && clientsQuery.data) {
    setTabChosen(true)
    if (clients.length > 0 && (recentQuery.data?.length ?? 0) === 0) setTab('clients')
  }

  const currentList = tab === 'charts' ? charts : clients
  const filtered = currentList

  if (!mounted || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="presentation"
      className={css.overlay}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="saved-chart-selector-title"
        className={css.dialog}
        onClick={e => e.stopPropagation()}
      >
        <div className={css.head}>
          <div>
            <h3 id="saved-chart-selector-title" className={css.title}>{t('title')}</h3>
            <p className={css.eyebrow}>{t('eyebrow')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className={css.close}
          >
            ×
          </button>
        </div>

        {userPlan === 'platinum' && isAuthed && (
          <div className={css.tabs}>
            <button
              type="button"
              onClick={() => setTab('charts')}
              className={cn(css.tab, tab === 'charts' && css.on)}
            >
              {t('myCharts', { count: charts.length })}
            </button>
            <button
              type="button"
              onClick={() => setTab('clients')}
              className={cn(css.tab, tab === 'clients' && css.on)}
            >
              {t('clients', { count: clients.length })}
            </button>
          </div>
        )}

        {isAuthed && (
          <div className={css.searchBlock}>
            <div className={css.searchRow}>
              <div className={css.searchWrap}>
                <input
                  className={cn('input', css.searchInput)}
                  placeholder={tab === 'charts' ? t('searchCharts') : t('searchClients')}
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  autoFocus
                />
                <span className={css.searchIcon}></span>
              </div>
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={cn(css.filterBtn, showFilters && css.on)}
              >
                {t('filters')}
              </button>
            </div>

            {showFilters && (
              <div className={cn('fade-up', css.filters)}>
                <div className={css.field}>
                  <label className={css.fieldLabel}>{tf('gender')}</label>
                  <select
                    value={filterGender}
                    onChange={e => setFilterGender(e.target.value)}
                    className={cn('input', css.genderSelect)}
                  >
                    <option value="all">{tf('allGenders')}</option>
                    <option value="male">{tf('male')}</option>
                    <option value="female">{tf('female')}</option>
                    <option value="other">{tf('other')}</option>
                  </select>
                </div>
                <div className={css.field}>
                  <label className={css.fieldLabel}>{t('dateRange')}</label>
                  <div className={css.dateRow}>
                    <input
                      type="date"
                      value={filterStartDate}
                      onChange={e => setFilterStartDate(e.target.value)}
                      className={cn('input', css.dateInput)}
                    />
                    <input
                      type="date"
                      value={filterEndDate}
                      onChange={e => setFilterEndDate(e.target.value)}
                      className={cn('input', css.dateInput)}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className={css.body}>
          {status === 'loading' || loading ? (
            <div className={css.loading}>
              <div className={cn('spin-loader', css.spinner)} />
              <p className={css.loadingText}>{t('fetching')}</p>
            </div>
          ) : !isAuthed ? (
            <div className={css.signIn}>
              <p className={css.signInBody}>
                {t('signInBody')}
              </p>
              <Link href={loginHref} className={cn('btn', 'btn-primary', css.signInLink)}>
                {t('signIn')}
              </Link>
            </div>
          ) : error ? (
            <div className={css.error}>
              <div>{error}</div>
              <button type="button" className={cn('btn', 'btn-secondary', 'btn-sm', css.retry)} onClick={() => void listQuery.refetch()}>
                {t('retry')}
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className={css.empty}>
              <p>
                {search.trim()
                  ? t('noMatch', { query: search })
                  : t.rich('empty', { link: (chunks) => <Link href="/?new=true" className={css.emptyLink}>{chunks}</Link> })}
              </p>
            </div>
          ) : (
            <div className={css.list}>
              {filtered.map(c => (
                <button
                  key={String(c._id)}
                  type="button"
                  onClick={() => onSelect(c)}
                  className={css.item}
                >
                  <div className={css.itemHead}>
                    <span className={css.itemName}>{c.name}</span>
                    {c.isClient && <span className={cn('badge', 'badge-gold', css.clientBadge)}>{t('clientBadge')}</span>}
                  </div>
                  <div className={css.itemMeta}>
                    <span>{c.birthDate || '—'}</span>
                    <span>{(c.birthTime || '').slice(0, 5) || '—'}</span>
                  </div>
                  <span className={css.itemPlace}>{c.birthPlace || '—'}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
