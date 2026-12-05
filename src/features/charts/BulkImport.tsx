'use client'
import { ApiError, apiFetch, apiFetchResponse } from '@/lib/query/api'
// ─────────────────────────────────────────────────────────────
//  src/features/charts/BulkImport.tsx
//  XLSX bulk-import button + modal for the My Charts page
// ─────────────────────────────────────────────────────────────

import { useTranslations } from 'next-intl'
import React, { useRef, useState, useCallback } from 'react'
import { Check, SkipForward, X } from 'lucide-react'
import { cn } from '@/lib/ui/cn'
import css from './BulkImport.module.css'

/** Spreadsheet header tokens the importer matches. Keep these English. */
const IMPORT_COLUMNS = ['Name', 'Birth Date', 'Birth Time', 'Birth Place', 'Latitude', 'Longitude', 'Timezone']

interface RowResult {
  row:     number
  name:    string
  status:  'success' | 'skipped' | 'error'
  message: string
  chartId?: string
}

interface ImportResult {
  imported: number
  total:    number
  results:  RowResult[]
}

interface Props {
  onImportComplete: () => void  // refresh parent chart list
}

export function BulkImport({ onImportComplete }: Props) {
  const t = useTranslations('library.import')
  const inputRef = useRef<HTMLInputElement>(null)

  const [open,         setOpen]         = useState(false)
  const [dragging,     setDragging]     = useState(false)
  const [file,         setFile]         = useState<File | null>(null)
  const [loading,      setLoading]      = useState(false)
  const [result,       setResult]       = useState<ImportResult | null>(null)
  const [error,        setError]        = useState<string | null>(null)
  const [downloading,  setDownloading]  = useState(false)


  async function handleDownloadTemplate() {
    setDownloading(true)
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
      // silent fail — browser will show native error
    } finally {
      setDownloading(false)
    }
  }

  // ── File selection ───────────────────────────────────────
  function pickFile(f: File) {
    setFile(f)
    setResult(null)
    setError(null)
  }

  function onFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) pickFile(f)
    e.target.value = ''    // reset so user can re-pick same file
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files?.[0]
    if (f) pickFile(f)
  }, [])

  // ── Upload ───────────────────────────────────────────────
  async function handleUpload() {
    if (!file) return
    setLoading(true)
    setError(null)
    setResult(null)

    const form = new FormData()
    form.append('file', file)

    try {
      const json = await apiFetch<ImportResult>('/api/chart/bulk-import', { method: 'POST', body: form })
      setResult(json)
      if (json.imported > 0) onImportComplete()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('network'))
    } finally {
      setLoading(false)
    }
  }

  function handleClose() {
    setOpen(false)
    setFile(null)
    setResult(null)
    setError(null)
  }

  const successCount = result?.results.filter(r => r.status === 'success').length ?? 0
  const errorCount   = result?.results.filter(r => r.status === 'error').length   ?? 0
  const skippedCount = result?.results.filter(r => r.status === 'skipped').length ?? 0

  // ── Render ───────────────────────────────────────────────
  return (
    <>
      {/* Trigger button */}
      <button
        id="bulk-import-btn"
        onClick={() => setOpen(true)}
        className={cn('btn btn-ghost', css.trigger)}
        title={t('titleAttr')}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        {t('button')}
      </button>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className={css.fileInput}
        onChange={onFileInput}
      />

      {/* Modal overlay */}
      {open && (
        <div

          className={css.overlay}
          onClick={(e) => { if (e.target === e.currentTarget) handleClose() }}
        >
          <div className={cn('fade-up', css.modal)}>
            {/* Header */}
            <div className={css.header}>
              <div>
                <h2 className={css.title}>
                  {t('heading')}
                </h2>
                <p className={css.subtitle}>
                  {t.rich('subtitle', { strong: (chunks) => <strong>{chunks}</strong> })}
                </p>
              </div>
              <button
                onClick={handleClose}
                className={css.closeBtn}
              >
                ✕
              </button>
            </div>

            {/* Required columns + template download */}
            <div className={css.requiredBox}>
              <div className={css.requiredHead}>
                <div className={css.requiredLabel}>{t('required')}</div>
                <button
                  id="download-template-btn"
                  onClick={handleDownloadTemplate}
                  disabled={downloading}
                  title={t('downloadTitle')}
                  className={cn(css.templateBtn, downloading && css.busy)}
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7 10 12 15 17 10"/>
                    <line x1="12" y1="15" x2="12" y2="3"/>
                  </svg>
                  {downloading ? t('downloading') : t('download')}
                </button>
              </div>
              <div className={css.colChips}>
                {IMPORT_COLUMNS.map(c => (
                  <span key={c} className={css.colChip}>
                    {c}
                  </span>
                ))}
              </div>
              <div className={css.optional}>
                {t('optional')} <span className={css.mono}>isPublic</span>, <span className={css.mono}>isPersonal</span>
              </div>
            </div>

            {/* Drop zone */}
            {!result && (
              <div
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={cn(css.drop, dragging && css.dragging, file && css.hasFile)}
              >
                {file ? (
                  <>
                    <div className={cn(css.dropTitle, css.fileOn)}>
                      {file.name}
                    </div>
                    <div className={css.dropHint}>
                      {t('fileReady', { size: (file.size / 1024).toFixed(1) })}
                    </div>
                  </>
                ) : (
                  <>
                    <div className={css.dropTitle}>
                      {dragging ? t('drop') : t('drag')}
                    </div>
                    <div className={css.dropHint}>
                      {t('supports')}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Error */}
            {error && (
              <div className={css.errorBox}>
                {error}
              </div>
            )}

            {/* Results */}
            {result && (
              <div className={css.results}>
                {/* Summary bar */}
                <div className={css.summary}>
                  <Pill color="teal"  icon="" label={t('imported', { count: successCount })} />
                  {errorCount   > 0 && <Pill color="rose"  icon="" label={t('errors', { count: errorCount })} />}
                  {skippedCount > 0 && <Pill color="amber" icon="" label={t('skipped', { count: skippedCount })} />}
                  <span className={css.rowsTotal}>
                    {t('rowsTotal', { count: result.total })}
                  </span>
                </div>

                {/* Row-level detail */}
                <div className={css.rowList}>
                  {result.results.map((r) => (
                    <div key={r.row} className={cn(css.row, r.status === 'success' && css.ok, r.status === 'error' && css.err)}>
                      <span className={css.rowIcon}>
                        {r.status === 'success' ? <Check size={16} strokeWidth={1.5} color="var(--teal)" aria-hidden /> : r.status === 'error' ? <X size={16} strokeWidth={1.5} color="var(--rose)" aria-hidden /> : <SkipForward size={16} strokeWidth={1.5} color="var(--text-muted)" aria-hidden />}
                      </span>
                      <div className={css.rowBody}>
                        <div className={css.rowName}>
                          {t('row', { row: r.row, name: r.name })}
                        </div>
                        <div className={css.rowMsg}>
                          {r.message}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Import another */}
                <button
                  onClick={() => { setResult(null); setFile(null); setError(null) }}
                  className={cn('btn btn-ghost', css.another)}
                >
                  {t('another')}
                </button>
              </div>
            )}

            {/* Actions */}
            {!result && (
              <div className={css.actions}>
                <button onClick={handleClose} className={cn('btn btn-ghost', css.cancel)}>
                  {t('cancel')}
                </button>
                <button
                  id="bulk-import-upload-btn"
                  onClick={handleUpload}
                  disabled={!file || loading}
                  className={cn('btn btn-primary', css.upload)}
                >
                  {loading ? (
                    <span className={css.loading}>
                      <span style={{
                        width: 14, height: 14,
                        border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff',
                        borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block',
                      }} />
                      {t('importing')}
                    </span>
                  ) : t('importCharts')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}

// small coloured badge
function Pill({ color, icon, label }: { color: 'teal' | 'rose' | 'amber'; icon: string; label: string }) {
  return (
    <span className={cn(css.pill, css[color])}>
      {icon}{label}
    </span>
  )
}
