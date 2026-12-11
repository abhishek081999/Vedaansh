'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/charts/SavedChartsPage.tsx
//  Saved chart library (/my/charts): charts, Milan matches and
//  numerology. Click a chart to load it into the calculator.
//  Data: src/features/charts/queries.ts
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { Link, useRouter } from '@/i18n/navigation'
import { BulkImport } from '@/features/charts/BulkImport'
import { SavedMilanLibrary } from '@/features/milan/SavedMilanLibrary'
import { SavedNumerologyLibrary } from '@/features/numerology/SavedNumerologyLibrary'
import { SavedPrashnaLibrary } from '@/features/prashna/SavedPrashnaLibrary'
import { useAppLayout } from '@/components/providers/LayoutProvider'
import { useChart } from '@/components/providers/ChartProvider'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { formatTagLabel } from '@/lib/chart/tags'
import { ApiError, apiFetchResponse } from '@/lib/query/api'
import { useFetchCalculatedChart } from '@/features/charts/calculateQuery'
import { ChartCard } from '@/features/charts/ChartCard'
import { chartKeys, isFiltered, useDefaultChartQuery, useSavedChartsQuery } from '@/features/charts/queries'
import type { ChartListFilters, SavedChart } from '@/features/charts/types'
import { cn } from '@/lib/ui/cn'
import css from './SavedChartsPage.module.css'

export function SavedChartsPage() {
  const fetchChart = useFetchCalculatedChart()

  const router  = useRouter()
  const queryClient = useQueryClient()
  const t = useTranslations('library')
  const { data: session, status } = useSession()
  const { setActiveTab } = useAppLayout()
  const { setChart } = useChart()

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login?callbackUrl=/my/charts')
    }
  }, [status, router])

  const [page,        setPage]        = useState(1)
  const [search,      setSearch]      = useState('')
  const [exporting,        setExporting]        = useState(false)
  const [bulkExporting,    setBulkExporting]    = useState(false)
  const [tmplDownloading,  setTmplDownloading]  = useState(false)
  const [selectedIds,      setSelectedIds]      = useState<string[]>([])
  const [showFilters,      setShowFilters]      = useState(false)
  const [filterGender,     setFilterGender]     = useState('all')
  const [filterStartDate,  setFilterStartDate]  = useState('')
  const [filterEndDate,    setFilterEndDate]    = useState('')
  const [filterTag,        setFilterTag]        = useState('')
  const [openingId,        setOpeningId]        = useState<string | null>(null)
  const [library,          setLibrary]          = useState<'charts' | 'milan' | 'numerology' | 'prashna'>('charts')

  // Deep link from other pages, e.g. /my/charts?library=numerology
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('library')
    if (requested === 'milan' || requested === 'numerology' || requested === 'prashna') setLibrary(requested)
  }, [])

  const userPlan = session?.user?.plan ?? 'free'

  async function handleBulkZipExport() {
    if (userPlan !== 'platinum') {
      router.push('/pricing?highlight=platinum')
      return
    }
    if (selectedIds.length === 0) return
    
    setBulkExporting(true)
    try {
      const res = await apiFetchResponse('/api/chart/bulk-export', { method: 'POST', json: { chartIds: selectedIds } })
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Vedaansh_Charts_Export_${new Date().toISOString().slice(0, 10)}.zip`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 5000)
      setSelectedIds([])
    } catch {
      alert(t('alerts.zipFailed'))
    } finally {
      setBulkExporting(false)
    }
  }

  function toggleSelection(id: string) {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  async function handleExportAll() {
    setExporting(true)
    try {
      const res = await apiFetchResponse('/api/chart/export-xlsx')
      const blob     = await res.blob()
      const url      = URL.createObjectURL(blob)
      const filename = res.headers.get('Content-Disposition')
        ?.match(/filename="(.+)"/)?.[1] ?? 'vedaansh-charts.xlsx'
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 6000)
    } catch {
      alert(t('alerts.exportChartsFailed'))
    } finally {
      setExporting(false)
    }
  }

  async function handleDownloadTemplate() {
    setTmplDownloading(true)
    try {
      const res = await apiFetchResponse('/api/chart/template')
      const blob = await res.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = 'vedaansh-charts-template.xlsx'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 5000)
    } catch {
      alert(t('alerts.templateDownloadFailed'))
    } finally {
      setTmplDownloading(false)
    }
  }

  // Typing waits 500 ms before searching; any filter change goes back to page 1.
  const typedKey = JSON.stringify({ q: search, gender: filterGender, startDate: filterStartDate, endDate: filterEndDate, tag: filterTag })
  const filterKey = useDebouncedValue(typedKey, 500)
  useEffect(() => { setPage(1) }, [filterKey])
  const filters: ChartListFilters = { page, ...(JSON.parse(filterKey) as Omit<ChartListFilters, 'page'>) }
  const signedIn = status === 'authenticated'
  const listQuery = useSavedChartsQuery(filters, signedIn)
  const defaultQuery = useDefaultChartQuery(signedIn)
  const charts = React.useMemo(() => listQuery.data?.charts ?? [], [listQuery.data])
  const pag = listQuery.data?.pagination ?? null
  const defaultChartId = defaultQuery.data ?? null
  const loading = status === 'loading' || listQuery.isPending
  const isSearching = typedKey !== filterKey || (listQuery.isFetching && isFiltered(filters))
  const error = listQuery.error ? listQuery.error.message || t('loadFailed') : null

  useEffect(() => {
    if (listQuery.error instanceof ApiError && listQuery.error.status === 401) router.push('/login?callbackUrl=/my/charts')
  }, [listQuery.error, router])

  const allTags = React.useMemo(() => {
    const set = new Set<string>()
    for (const c of charts) {
      for (const t of c.tags ?? []) set.add(t)
    }
    return [...set].sort()
  }, [charts])

  async function handleLoad(saved: SavedChart) {
    // Calculate once here so home does not re-run BirthForm autoSubmit (double loader).
    setOpeningId(saved._id)
    setActiveTab('dashboard')
    try {
      const data = await fetchChart({
          name: saved.name,
          birthDate: saved.birthDate,
          birthTime: saved.birthTime,
          birthPlace: saved.birthPlace,
          latitude: saved.latitude,
          longitude: saved.longitude,
          timezone: saved.timezone,
          gender: saved.gender || 'male',
          settings: saved.settings,
        })

      setChart(data)
      const params = new URLSearchParams({
        name:       saved.name,
        birthDate:  saved.birthDate,
        birthTime:  saved.birthTime,
        birthPlace: saved.birthPlace,
        lat:        saved.latitude.toString(),
        lng:        saved.longitude.toString(),
        tz:         saved.timezone,
        chartId:    saved._id,
      })
      router.push(`/?${params.toString()}`)
    } catch (e) {
      console.error('Open chart failed', e)
    } finally {
      setOpeningId(null)
    }
  }

  return (
    <main className={css.page}>
      <div className={css.header}>
        <h1 className={css.title}>
          {t('title')}
        </h1>
        {library === 'charts' && pag && (
          <div className={css.count}>
            {pag.total === 1 ? t('countOne', { count: pag.total }) : t('countMany', { count: pag.total })}
          </div>
        )}
      </div>

      <div className={css.libTabs}>
        {([
          ['charts', t('tabs.charts')],
          ['prashna', t('tabs.prashna')],
          ['milan', t('tabs.milan')],
          ['numerology', t('tabs.numerology')],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setLibrary(id)}
            className={cn(css.libTab, library === id && css.libTabActive)}
          >
            {label}
          </button>
        ))}
      </div>

      {library === 'milan' ? <SavedMilanLibrary /> : library === 'numerology' ? <SavedNumerologyLibrary /> : library === 'prashna' ? <SavedPrashnaLibrary /> : (
      <>
      <div className={css.toolbar}>
        {/* Primary Toolbar */}
        <div className={css.toolbarRow}>
          <div className={css.searchWrap}>
            <input
              className={cn('input', css.search)}
              placeholder={t('searchPlaceholder')}
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            />
            <div className={css.searchIcon}>
              {isSearching ? <div className={cn('spin-loader', css.searchSpinner)} /> : ''}
            </div>
          </div>

          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={cn('btn btn-ghost', css.filterToggle, showFilters && css.filterToggleOn)}
          >
            {showFilters ? t('filters.close') : t('filters.open')}
          </button>
        </div>

        {allTags.length > 0 && (
          <div className={css.tags}>
            <span className={css.tagsLabel}>{t('filters.hashtags')}</span>
            <button
              type="button"
              onClick={() => setFilterTag('')}
              className={cn('badge', css.tag, filterTag ? css.tagAllOff : css.tagOn)}
            >
              {t('filters.all')}
            </button>
            {allTags.map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterTag(filterTag === t ? '' : t)}
                className={cn('badge', css.tag, filterTag === t && css.tagOn)}
              >
                {formatTagLabel(t)}
              </button>
            ))}
          </div>
        )}

        {/* Action Buttons Row */}
        <div className={css.actions}>
          {(pag?.total ?? 0) > 0 && (
            <button
              onClick={handleExportAll}
              disabled={exporting}
              className={cn('btn btn-ghost btn-sm', css.actionBtn)}
            >
              {t('actions.exportXlsx')}
            </button>
          )}
          <button
            id="download-template-btn"
            onClick={handleDownloadTemplate}
            disabled={tmplDownloading}
            className={cn('btn btn-ghost btn-sm', css.actionBtn, css.templateBtn)}
          >
            {t('actions.template')}
          </button>
          <BulkImport onImportComplete={() => queryClient.invalidateQueries({ queryKey: chartKeys.lists() })} />
          <div className={css.spacer} />
          <Link href="/?new=true" className={cn('btn btn-primary', css.newChart)}>
            {t('actions.newChart')}
          </Link>
        </div>
      </div>

      {showFilters && (
        // Global fadeIn keyframe stays inline: a CSS module would rename it.
        <div className={css.filtersWrap} style={{ animation: 'fadeIn 0.3s ease-out' }}>
          <div className={css.filters}>
            <div className={css.field}>
              <label className={css.fieldLabel}>{t('filters.gender')}</label>
              <select 
                value={filterGender} 
                onChange={e => setFilterGender(e.target.value)}
                className={cn('input', css.fieldInput)}
              >
                <option value="all">{t('filters.allGenders')}</option>
                <option value="male">{t('filters.male')}</option>
                <option value="female">{t('filters.female')}</option>
                <option value="other">{t('filters.other')}</option>
              </select>
            </div>
            <div className={css.field}>
              <label className={css.fieldLabel}>{t('filters.dateFrom')}</label>
              <input 
                type="date" 
                value={filterStartDate}
                onChange={e => setFilterStartDate(e.target.value)}
                className={cn('input', css.fieldInput)}
              />
            </div>
            <div className={css.field}>
              <label className={css.fieldLabel}>{t('filters.dateTo')}</label>
              <input 
                type="date" 
                value={filterEndDate}
                onChange={e => setFilterEndDate(e.target.value)}
                className={cn('input', css.fieldInput)}
              />
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className={css.loading}>
          <div className={cn('spin-loader', css.loadingSpinner)} />
          <div className={css.loadingText}>{t('loading')}</div>
        </div>
      )}

      {error && (
        <div className={css.error}>
          {listQuery.error instanceof ApiError && listQuery.error.status === 401
            ? t.rich('authRequired', { link: (chunks) => <Link href="/" className={css.goldLink}>{chunks}</Link> })
            : error}
        </div>
      )}

      {!loading && !error && charts.length === 0 && (
        <div className={css.empty}>
          <div className={css.emptyIconWrap}>
            <Image src="/veda-icon.png" alt="Vedaansh" width={64} height={64} className={css.emptyIcon} />
          </div>
          <p className={css.emptyText}>
            {(search || filterGender !== 'all' || filterStartDate || filterEndDate) ? t('emptyFilters') : t('emptyNone')}
          </p>
          <Link href="/?new=true" className={cn('btn btn-primary', css.emptyCta)}>
            {t('calculate')}
          </Link>
        </div>
      )}

      {!loading && charts.length > 0 && (
        <div className={css.grid}>
          {charts.map((chart) => (
            <ChartCard 
              key={chart._id} 
              chart={chart} 
              isSelected={selectedIds.includes(chart._id)}
              isDefault={defaultChartId === chart._id}
              isOpening={openingId === chart._id}
              toggleSelection={toggleSelection}
              onLoad={handleLoad} 
            />
          ))}
        </div>
      )}

      {/* Floating Action Bar for Bulk Selection */}
      {selectedIds.length > 0 && (
        <div className="charts-floating-actions">
          <div className={css.selCount}>
            {selectedIds.length === 1 ? t('selectedOne', { count: selectedIds.length }) : t('selectedMany', { count: selectedIds.length })}
          </div>
          <div className={css.selActions}>
            <button
              onClick={handleBulkZipExport}
              disabled={bulkExporting}
              className={cn('btn btn-primary btn-sm', css.zipBtn)}
            >
              {bulkExporting ? t('zipping') : t('downloadZip')}
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="btn btn-ghost btn-sm"
            >
              {t('cancel')}
            </button>
          </div>
        </div>
      )}

      {library === 'charts' && pag && pag.pages > 1 && (
        <div className={css.pager}>
          {Array.from({ length: pag.pages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={cn(css.pageBtn, p === page && css.pageBtnOn)}
            >
              {p}
            </button>
          ))}
        </div>
      )}
      </>
      )}
    </main>
  )
}