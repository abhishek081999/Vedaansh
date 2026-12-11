'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/SavedPrashnaLibrary.tsx
//  My Charts → Prashna: server-saved charts tagged "prashna".
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { Link, useRouter } from '@/i18n/navigation'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { ApiError } from '@/lib/query/api'
import { ChartCard } from '@/features/charts/ChartCard'
import { useSavedChartsQuery } from '@/features/charts/queries'
import type { ChartListFilters, SavedChart } from '@/features/charts/types'
import { cn } from '@/lib/ui/cn'
import css from '@/features/charts/SavedChartsPage.module.css'

const PRASHNA_TAG = 'prashna'

export function prashnaOpenHref(c: SavedChart): string {
  const params = new URLSearchParams({
    name: c.name,
    birthDate: c.birthDate,
    birthTime: c.birthTime,
    birthPlace: c.birthPlace,
    lat: String(c.latitude),
    lng: String(c.longitude),
    tz: c.timezone,
    chartId: c._id,
    q: c.name.replace(/^Prashna:\s*/i, '').replace(/^प्रश्न:\s*/, ''),
  })
  return `/prashna?${params.toString()}`
}

export function SavedPrashnaLibrary() {
  const t = useTranslations('library.prashna')
  const tl = useTranslations('library')
  const router = useRouter()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [openingId, setOpeningId] = useState<string | null>(null)
  const typedKey = JSON.stringify({ q: search })
  const filterKey = useDebouncedValue(typedKey, 500)
  useEffect(() => { setPage(1) }, [filterKey])
  const { q } = JSON.parse(filterKey) as { q: string }
  const filters: ChartListFilters = { page, q, gender: 'all', tag: PRASHNA_TAG, startDate: '', endDate: '' }
  const listQuery = useSavedChartsQuery(filters, true)
  const charts = React.useMemo(() => listQuery.data?.charts ?? [], [listQuery.data])
  const pag = listQuery.data?.pagination ?? null
  const loading = listQuery.isPending
  const error = listQuery.error ? listQuery.error.message || tl('loadFailed') : null
  useEffect(() => {
    if (listQuery.error instanceof ApiError && listQuery.error.status === 401) {
      router.push('/login?callbackUrl=/my/charts?library=prashna')
    }
  }, [listQuery.error, router])

  async function handleLoad(saved: SavedChart) {
    setOpeningId(saved._id)
    try {
      router.push(prashnaOpenHref(saved))
    } finally {
      setOpeningId(null)
    }
  }

  return (
    <div>
      <div className={css.toolbar}>
        <div className={css.toolbarRow}>
          <div className={css.searchWrap}>
            <input
              className={cn('input', css.search)}
              placeholder={t('searchPlaceholder')}
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            />
          </div>
          <div className={css.spacer} />
          <Link href="/prashna" className={cn('btn btn-primary', css.newChart)}>
            {t('newPrashna')}
          </Link>
        </div>
      </div>

      {pag && (
        <div className={css.count} style={{ marginBottom: '1rem' }}>
          {pag.total === 1 ? t('countOne', { count: pag.total }) : t('countMany', { count: pag.total })}
        </div>
      )}

      {loading && (
        <div className={css.loading}>
          <div className={cn('spin-loader', css.loadingSpinner)} />
          <div className={css.loadingText}>{t('loading')}</div>
        </div>
      )}

      {error && <div className={css.error}>{error}</div>}

      {!loading && !error && charts.length === 0 && (
        <div className={css.empty}>
          <div className={css.emptyIconWrap}>
            <Image src="/veda-icon.png" alt="" width={64} height={64} className={css.emptyIcon} />
          </div>
          <p className={css.emptyText}>{search.trim() ? t('emptyFilters') : t('emptyNone')}</p>
          <Link href="/prashna" className={cn('btn btn-primary', css.emptyCta)}>
            {t('newPrashna')}
          </Link>
        </div>
      )}

      {!loading && charts.length > 0 && (
        <div className={css.grid}>
          {charts.map(chart => (
            <ChartCard
              key={chart._id}
              chart={chart}
              isSelected={false}
              isDefault={false}
              isOpening={openingId === chart._id}
              toggleSelection={() => { /* no bulk zip in prashna tab */ }}
              onLoad={handleLoad}
            />
          ))}
        </div>
      )}

      {pag && pag.pages > 1 && (
        <div className={css.pager}>
          {Array.from({ length: pag.pages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={cn(css.pageBtn, p === page && css.pageBtnOn)}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
