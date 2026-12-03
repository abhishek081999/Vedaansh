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
import { BulkImport } from '@/components/ui/BulkImport'
import { SavedMilanLibrary } from '@/components/ui/SavedMilanLibrary'
import { SavedNumerologyLibrary } from '@/components/ui/SavedNumerologyLibrary'
import { useAppLayout } from '@/components/providers/LayoutProvider'
import { useChart } from '@/components/providers/ChartProvider'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { formatTagLabel } from '@/lib/chart/tags'
import { ApiError } from '@/lib/query/api'
import { ChartCard } from '@/features/charts/ChartCard'
import { chartKeys, isFiltered, useDefaultChartQuery, useSavedChartsQuery } from '@/features/charts/queries'
import type { ChartListFilters, SavedChart } from '@/features/charts/types'

export function SavedChartsPage() {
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
  const [library,          setLibrary]          = useState<'charts' | 'milan' | 'numerology'>('charts')

  // Deep link from other pages, e.g. /my/charts?library=numerology
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('library')
    if (requested === 'milan' || requested === 'numerology') setLibrary(requested)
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
      const res = await fetch('/api/chart/bulk-export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chartIds: selectedIds })
      })
      
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        alert(json.error || t('alerts.bulkExportFailed'))
        return
      }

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
      const res = await fetch('/api/chart/export-xlsx')
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        alert(json.error || t('alerts.exportFailed'))
        return
      }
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
      const res = await fetch('/api/chart/template')
      if (!res.ok) throw new Error(t('alerts.templateFailed'))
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
      const res = await fetch('/api/chart/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: saved.name,
          birthDate: saved.birthDate,
          birthTime: saved.birthTime,
          birthPlace: saved.birthPlace,
          latitude: saved.latitude,
          longitude: saved.longitude,
          timezone: saved.timezone,
          gender: saved.gender || 'male',
          settings: saved.settings,
        }),
      })
      const json = await res.json()
      if (!json.success) return

      setChart(json.data)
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
    <main style={{ maxWidth: 1000, width: '100%', margin: '0 auto', padding: '2rem 1.5rem' }}>
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{
          fontFamily: 'var(--font-display)', fontSize: 'clamp(1.5rem, 4vw, 2rem)',
          fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.3rem',
        }}>
          {t('title')}
        </h1>
        {library === 'charts' && pag && (
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {pag.total === 1 ? t('countOne', { count: pag.total }) : t('countMany', { count: pag.total })}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '0.45rem', marginBottom: '1.25rem' }}>
        {([
          ['charts', t('tabs.charts')],
          ['milan', t('tabs.milan')],
          ['numerology', t('tabs.numerology')],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setLibrary(id)}
            style={{
              padding: '0.45rem 0.9rem',
              borderRadius: 999,
              border: `1px solid ${library === id ? 'var(--text-gold)' : 'var(--border)'}`,
              background: library === id ? 'var(--surface-3)' : 'transparent',
              color: library === id ? 'var(--text-gold)' : 'var(--text-muted)',
              fontWeight: library === id ? 700 : 500,
              fontSize: '0.78rem',
              cursor: 'pointer',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {library === 'milan' ? <SavedMilanLibrary /> : library === 'numerology' ? <SavedNumerologyLibrary /> : (
      <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
        {/* Primary Toolbar */}
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '300px', position: 'relative' }}>
            <input
              className="input"
              placeholder={t('searchPlaceholder')}
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
              style={{ width: '100%', paddingLeft: '2.75rem', height: '46px', borderRadius: 'var(--r-lg)', background: 'var(--surface-1)' }}
            />
            <div style={{ position: 'absolute', left: '1.1rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5, fontSize: '1.2rem' }}>
              {isSearching ? <div className="spin-loader" style={{ width: 18, height: 18, borderWidth: 2 }} /> : ''}
            </div>
          </div>

          <button 
            onClick={() => setShowFilters(!showFilters)}
            className="btn btn-ghost"
            style={{
              height: '46px', padding: '0 1.25rem', borderRadius: 'var(--r-lg)', 
              background: showFilters ? 'var(--gold-faint)' : 'var(--surface-2)',
              border: `1px solid ${showFilters ? 'var(--gold-soft)' : 'var(--border-soft)'}`,
              color: showFilters ? 'var(--gold)' : 'var(--text-primary)', 
              fontWeight: 600, fontSize: '0.72rem', letterSpacing: 0
            }}
          >
            {showFilters ? t('filters.close') : t('filters.open')}
          </button>
        </div>

        {allTags.length > 0 && (
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600 }}>{t('filters.hashtags')}</span>
            <button
              type="button"
              onClick={() => setFilterTag('')}
              className="badge"
              style={{
                fontSize: '0.62rem', cursor: 'pointer',
                background: !filterTag ? 'var(--gold-faint)' : 'var(--surface-2)',
                color: !filterTag ? 'var(--gold)' : 'var(--text-muted)',
                border: `1px solid ${!filterTag ? 'var(--gold-soft)' : 'var(--border-soft)'}`,
              }}
            >
              {t('filters.all')}
            </button>
            {allTags.map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterTag(filterTag === t ? '' : t)}
                className="badge"
                style={{
                  fontSize: '0.62rem', cursor: 'pointer',
                  background: filterTag === t ? 'var(--gold-faint)' : 'rgba(201,168,76,0.06)',
                  color: filterTag === t ? 'var(--gold)' : 'var(--text-secondary)',
                  border: `1px solid ${filterTag === t ? 'var(--gold-soft)' : 'rgba(201,168,76,0.12)'}`,
                }}
              >
                {formatTagLabel(t)}
              </button>
            ))}
          </div>
        )}

        {/* Action Buttons Row */}
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {(pag?.total ?? 0) > 0 && (
            <button
              onClick={handleExportAll}
              disabled={exporting}
              className="btn btn-ghost btn-sm"
              style={{ height: '36px', fontSize: '0.7rem', color: 'var(--text-secondary)' }}
            >
              {t('actions.exportXlsx')}
            </button>
          )}
          <button
            id="download-template-btn"
            onClick={handleDownloadTemplate}
            disabled={tmplDownloading}
            className="btn btn-ghost btn-sm"
            style={{ height: '36px', fontSize: '0.7rem', color: 'var(--gold-soft)' }}
          >
            {t('actions.template')}
          </button>
          <BulkImport onImportComplete={() => queryClient.invalidateQueries({ queryKey: chartKeys.lists() })} />
          <div style={{ flex: 1 }} />
          <Link href="/?new=true" className="btn btn-primary" style={{ height: '40px', padding: '0 1.5rem', display: 'flex', alignItems: 'center', fontSize: '0.75rem', fontWeight: 600, borderRadius: 'var(--r-md)' }}>
            {t('actions.newChart')}
          </Link>
        </div>
      </div>

      {showFilters && (
        <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginBottom: '1.5rem', animation: 'fadeIn 0.3s ease-out' }}>
          <div style={{ 
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', padding: '1.5rem',
            background: 'var(--surface-2)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border-soft)',
            boxShadow: 'var(--shadow-md)', width: '95%', maxWidth: '850px'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--text-gold)', textTransform: 'none', letterSpacing: 0 }}>{t('filters.gender')}</label>
              <select 
                value={filterGender} 
                onChange={e => setFilterGender(e.target.value)}
                className="input"
                style={{ fontSize: '0.8rem', padding: '0.5rem', borderRadius: 'var(--r-md)', height: '40px' }}
              >
                <option value="all">{t('filters.allGenders')}</option>
                <option value="male">{t('filters.male')}</option>
                <option value="female">{t('filters.female')}</option>
                <option value="other">{t('filters.other')}</option>
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--text-gold)', textTransform: 'none', letterSpacing: 0 }}>{t('filters.dateFrom')}</label>
              <input 
                type="date" 
                value={filterStartDate}
                onChange={e => setFilterStartDate(e.target.value)}
                className="input"
                style={{ fontSize: '0.8rem', padding: '0.5rem', borderRadius: 'var(--r-md)', height: '40px' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.62rem', fontWeight: 600, color: 'var(--text-gold)', textTransform: 'none', letterSpacing: 0 }}>{t('filters.dateTo')}</label>
              <input 
                type="date" 
                value={filterEndDate}
                onChange={e => setFilterEndDate(e.target.value)}
                className="input"
                style={{ fontSize: '0.8rem', padding: '0.5rem', borderRadius: 'var(--r-md)', height: '40px' }}
              />
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
          <div className="spin-loader" style={{
            width: 32, height: 32, margin: '0 auto 1rem',
            border: '3px solid var(--border)', borderTopColor: 'var(--gold)',
          }} />
          <div style={{ fontFamily: 'var(--font-display)', fontStyle: 'normal' }}>{t('loading')}</div>
        </div>
      )}

      {error && (
        <div style={{
          padding: '1rem', borderRadius: 'var(--r-md)',
          background: 'rgba(224,123,142,0.08)', border: '1px solid rgba(224,123,142,0.25)',
          color: 'var(--rose)', fontFamily: 'var(--font-display)', marginBottom: '1rem',
        }}>
          {listQuery.error instanceof ApiError && listQuery.error.status === 401
            ? t.rich('authRequired', { link: (chunks) => <Link href="/" style={{ color: 'var(--gold)' }}>{chunks}</Link> })
            : error}
        </div>
      )}

      {!loading && !error && charts.length === 0 && (
        <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
            <Image src="/veda-icon.png" alt="Vedaansh" width={64} height={64} style={{ objectFit: 'contain', opacity: 0.8 }} />
          </div>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
            {(search || filterGender !== 'all' || filterStartDate || filterEndDate) ? t('emptyFilters') : t('emptyNone')}
          </p>
          <Link href="/?new=true" className="btn btn-primary" style={{ marginTop: '1.5rem' }}>
            {t('calculate')}
          </Link>
        </div>
      )}

      {!loading && charts.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '0.85rem' }}>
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
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            {selectedIds.length === 1 ? t('selectedOne', { count: selectedIds.length }) : t('selectedMany', { count: selectedIds.length })}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={handleBulkZipExport}
              disabled={bulkExporting}
              className="btn btn-primary btn-sm"
              style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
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

      <style jsx>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translate(-50%, 20px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>

      {library === 'charts' && pag && pag.pages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '2rem', flexWrap: 'wrap' }}>
          {Array.from({ length: pag.pages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              onClick={() => setPage(p)}
              style={{
                padding: '0.35rem 0.75rem',
                background: p === page ? 'rgba(201,168,76,0.15)' : 'var(--surface-2)',
                border: `1px solid ${p === page ? 'var(--border-bright)' : 'var(--border)'}`,
                borderRadius: 'var(--r-md)',
                fontFamily: 'var(--font-mono)', fontSize: '0.82rem',
                color: p === page ? 'var(--text-gold)' : 'var(--text-secondary)',
                cursor: 'pointer', fontWeight: p === page ? 700 : 400,
              }}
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