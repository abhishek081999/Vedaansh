'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/charts/ChartCard.tsx
//  One saved chart: open, share link, default, tags, notes, PDF, delete.
//  Edits go through the hooks in src/features/charts/queries.ts.
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { useLang } from '@/i18n/useLang'
import { ChartNotes } from '@/features/charts/ChartNotes'
import { ChartTagsInput } from '@/features/charts/ChartTagsInput'
import { formatTagLabel } from '@/lib/chart/tags'
import { ApiError, apiFetchResponse } from '@/lib/query/api'
import { interactiveTransition } from '@/lib/ui/transitions'
import { useDeleteChart, useSetDefaultChart, useTogglePublic, useUpdateChartTags } from '@/features/charts/queries'
import type { SavedChart } from '@/features/charts/types'

function fmtDate(iso: string, tag: string): string {
  const d = new Date(iso + 'T12:00:00Z')
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(tag, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

function fmtSaved(iso: string, tag: string, justNow: string): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return justNow
  const rtf = new Intl.RelativeTimeFormat(tag, { numeric: 'always', style: 'short' })
  if (mins < 60) return rtf.format(-mins, 'minute')
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return rtf.format(-hrs, 'hour')
  const days = Math.floor(hrs / 24)
  if (days < 30) return rtf.format(-days, 'day')
  return fmtDate(iso.slice(0, 10), tag)
}

export function ChartCard({
  chart, isSelected, isDefault, isOpening, toggleSelection, onLoad,
}: {
  chart: SavedChart
  isSelected:    boolean
  isDefault:     boolean
  isOpening:     boolean
  toggleSelection: (id: string) => void
  onLoad:        (c: SavedChart) => void
}) {
  const router = useRouter()
  const t = useTranslations('library')
  const { tag } = useLang()
  const [confirmDel, setConfirmDel] = useState(false)
  const togglePublic = useTogglePublic()
  const deleteChart = useDeleteChart()
  const setDefault = useSetDefaultChart()
  const updateTags = useUpdateChartTags()
  const deleting = deleteChart.isPending
  const toggling = togglePublic.isPending
  const savingTags = updateTags.isPending
  const [showNotes,  setShowNotes]  = useState(false)
  const [showTags,   setShowTags]   = useState(false)
  const [exporting,  setExporting]  = useState(false)

  async function handleExportPdf() {
    setExporting(true)
    try {
      const exportRes = await apiFetchResponse('/api/chart/export', { method: 'POST', json: {
          meta: {
            name:       chart.name,
            birthDate:  chart.birthDate,
            birthTime:  chart.birthTime,
            birthPlace: chart.birthPlace,
            latitude:   chart.latitude,
            longitude:  chart.longitude,
            timezone:   chart.timezone,
            gender:     chart.gender,
            settings:   chart.settings,
          },
        } })
const html = await exportRes.text()
      const blob = new Blob([html], { type: 'text/html' })
      const url  = URL.createObjectURL(blob)
      const tab  = window.open(url, '_blank')
      if (!tab) {
        const a = document.createElement('a')
        a.href = url
        a.download = `${chart.name.replace(/[^a-z0-9]/gi,'_')}-jyotish.html`
        a.click()
      }
      setTimeout(() => URL.revokeObjectURL(url), 8000)
    } catch (e: unknown) {
      if (e instanceof ApiError && e.body?.upgradeRequired) {
        router.push('/pricing?highlight=gold')
        return
      }
      alert(e instanceof Error ? e.message : t('alerts.exportFailedRetry'))
    } finally {
      setExporting(false)
    }
  }

  async function handleTogglePublic() {
    try {
      const { isPublic, slug } = await togglePublic.mutateAsync(chart._id)
      // Copy share link to clipboard if now public
      if (isPublic && slug) navigator.clipboard.writeText(`${window.location.origin}/chart/${slug}`).catch(() => {})
    } catch {
      /* the button simply stays as it was */
    }
  }

  async function handleDelete() {
    if (!confirmDel) { setConfirmDel(true); return }
    await deleteChart.mutateAsync(chart._id).catch(() => {})
  }

  function handleSetDefault() {
    setDefault.mutate(chart._id, { onError: e => console.error('Failed to set default', e) })
  }

  async function handleTagsChange(nextTags: string[]) {
    try {
      await updateTags.mutateAsync({ id: chart._id, tags: nextTags })
    } catch (e) {
      alert(e instanceof ApiError ? e.message || t('alerts.tagsFailed') : t('alerts.tagsFailedRetry'))
    }
  }

  return (
    <div style={{
      background: isDefault ? 'rgba(201,168,76,0.06)' : 'var(--surface-1)',
      border: isDefault ? '1px solid rgba(201,168,76,0.45)' : '1px solid var(--border)',
      borderRadius: 'var(--r-lg)',
      padding: '1.1rem 1.25rem',
      display: 'flex', flexDirection: 'column', gap: '0.5rem',
      transition: 'border-color 0.15s, box-shadow 0.15s, background 0.15s',
      cursor: 'default',
      boxShadow: isDefault ? '0 0 0 1px rgba(201,168,76,0.12)' : 'none',
    }}
    onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => {
      e.currentTarget.style.borderColor = isDefault ? 'rgba(201,168,76,0.65)' : 'var(--border-bright)'
      e.currentTarget.style.boxShadow = 'var(--shadow-card)'
    }}
    onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => {
      e.currentTarget.style.borderColor = isDefault ? 'rgba(201,168,76,0.45)' : 'var(--border)'
      e.currentTarget.style.boxShadow = isDefault ? '0 0 0 1px rgba(201,168,76,0.12)' : 'none'
    }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <input 
          type="checkbox"
          checked={isSelected}
          onChange={() => toggleSelection(chart._id)}
          onClick={(e) => e.stopPropagation()}
          style={{ 
            width: 16, height: 16, 
            accentColor: 'var(--gold)',
            cursor: 'pointer' 
          }}
        />
        <span style={{
          fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)',
          fontWeight: 600, color: 'var(--text-primary)', flex: 1,
        }}>
          {chart.name}
        </span>
        <button
          onClick={(e) => { e.stopPropagation(); handleSetDefault() }}
          title={isDefault ? t('card.defaultTitle') : t('card.setDefaultTitle')}
          style={{
            background: 'none', border: 'none', cursor: 'pointer', fontSize: 'var(--text-lg)',
            color: isDefault ? 'var(--gold)' : 'var(--text-muted)',
            opacity: isDefault ? 1 : 0.3,
            transition: interactiveTransition('0.2s'),
            padding: '2px',
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = '1'}
          onMouseLeave={e => !isDefault && (e.currentTarget.style.opacity = '0.3')}
        >
          {isDefault ? '★' : '☆'}
        </button>
        {chart.isPersonal && (
          <span className="badge badge-gold" style={{ fontSize: 'var(--text-2xs)' }}>{t('card.personal')}</span>
        )}
        {chart.isPublic && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span className="badge badge-accent" style={{ fontSize: 'var(--text-2xs)' }}>{t('card.public')}</span>
            <span style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {chart.views ?? 0}
            </span>
          </div>
        )}
      </div>

      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)',
        color: 'var(--text-secondary)', display: 'flex', gap: '0.75rem', flexWrap: 'wrap',
      }}>
        <span>{fmtDate(chart.birthDate, tag)}</span>
        <span>{chart.birthTime.slice(0, 5)}</span>
      </div>
      <div style={{
        fontSize: 'var(--text-sm)', color: 'var(--text-muted)',
        fontFamily: 'var(--font-display)', fontStyle: 'normal',
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
      }}>
        {chart.birthPlace}
      </div>

      <div style={{
        fontSize: 'var(--text-2xs)', color: 'var(--text-muted)',
        fontFamily: 'var(--font-mono)', marginTop: 2,
      }}>
        {t('card.savedAgo', { when: fmtSaved(chart.createdAt, tag, t('justNow')) })}
      </div>

      <div style={{
        display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center',
        marginTop: '0.25rem', minHeight: 22,
      }}>
        {(chart.tags?.length ?? 0) > 0 ? (
          chart.tags!.map(t => (
            <span key={t} className="badge" style={{
              fontSize: 'var(--text-2xs)', padding: '0.1rem 0.45rem',
              background: 'rgba(201,168,76,0.06)', color: 'var(--gold)',
              border: '1px solid rgba(201,168,76,0.12)',
            }}>
              {formatTagLabel(t)}
            </span>
          ))
        ) : (
          <span style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', fontStyle: 'normal' }}>
            {t('card.noTags')}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
        <button
          onClick={() => onLoad(chart)}
          disabled={isOpening}
          className="btn btn-primary btn-sm"
          style={{ flex: 1, minWidth: 100, justifyContent: 'center', fontSize: 'var(--text-sm)', opacity: isOpening ? 0.7 : 1 }}
        >
          {isOpening ? t('card.opening') : t('card.open')}
        </button>

        {/* Export PDF */}
        <button
          onClick={handleExportPdf}
          disabled={exporting}
          title={t('card.exportPdfTitle')}
          style={{
            padding: '0.3rem 0.65rem',
            background: 'rgba(139,92,246,0.08)',
            border: '1px solid rgba(139,92,246,0.25)',
            borderRadius: 'var(--r-md)',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-accent, #8b5cf6)',
            cursor: exporting ? 'wait' : 'pointer',
            display: 'flex', alignItems: 'center', gap: '0.3rem',
            transition: interactiveTransition('0.15s'),
            opacity: exporting ? 0.6 : 1,
          }}
        >
          {exporting ? '' : '⬇'} {t('card.pdf')}
        </button>

        {/* Make Public / Share toggle */}
        <button
          onClick={handleTogglePublic}
          disabled={toggling}
          title={chart.isPublic ? t('card.makePrivateTitle') : t('card.makePublicTitle')}
          style={{
            padding: '0.3rem 0.65rem',
            background: chart.isPublic ? 'rgba(78,205,196,0.10)' : 'var(--surface-2)',
            border: `1px solid ${chart.isPublic ? 'rgba(78,205,196,0.35)' : 'var(--border)'}`,
            borderRadius: 'var(--r-md)',
            fontSize: 'var(--text-xs)',
            color: chart.isPublic ? 'var(--teal)' : 'var(--text-muted)',
            cursor: toggling ? 'default' : 'pointer',
            display: 'flex', alignItems: 'center', gap: '0.3rem',
            transition: interactiveTransition('0.15s'),
          }}
        >
          {toggling ? '…' : chart.isPublic ? t('card.publicBtn') : t('card.shareBtn')}
        </button>

        {/* Copy link if public */}
        {chart.isPublic && chart.slug && (
          <Link
            href={`/chart/${chart.slug}`}
            target="_blank"
            title={t('card.openPublicTitle')}
            style={{
              padding: '0.3rem 0.65rem',
              background: 'rgba(78,205,196,0.06)',
              border: '1px solid rgba(78,205,196,0.20)',
              borderRadius: 'var(--r-md)',
              fontSize: 'var(--text-xs)',
              color: 'var(--teal)',
              textDecoration: 'none',
              display: 'flex', alignItems: 'center',
            }}
          >
            ↗
          </Link>
        )}

        <button
          onClick={handleDelete}
          disabled={deleting}
          title={t('card.deleteTitle')}
          aria-label={t('card.deleteTitle')}
          style={{
            padding: '0.3rem 0.65rem',
            background: confirmDel ? 'rgba(224,123,142,0.15)' : 'var(--surface-2)',
            border: `1px solid ${confirmDel ? 'rgba(224,123,142,0.40)' : 'var(--border)'}`,
            borderRadius: 'var(--r-md)',
            fontSize: 'var(--text-xs)',
            color: confirmDel ? 'var(--rose)' : 'var(--text-muted)',
            cursor: 'pointer',
            transition: interactiveTransition('0.15s'),
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          }}
          onBlur={() => setConfirmDel(false)}
        >
          {deleting ? '…' : confirmDel ? t('card.confirm') : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 6h18" />
              <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
            </svg>
          )}
        </button>

        {/* Tags toggle */}
        <button
          onClick={() => setShowTags(n => !n)}
          title={t('card.tagsTitle')}
          style={{
            padding: '0.3rem 0.65rem',
            background: showTags ? 'rgba(201,168,76,0.12)' : 'var(--surface-2)',
            border: `1px solid ${showTags ? 'rgba(201,168,76,0.35)' : 'var(--border)'}`,
            borderRadius: 'var(--r-md)',
            fontSize: 'var(--text-xs)',
            color: showTags ? 'var(--gold)' : 'var(--text-muted)',
            cursor: 'pointer',
            transition: interactiveTransition('0.15s'),
            fontWeight: 600,
          }}
        >
          {savingTags ? '…' : t('card.tagsBtn')}
        </button>

        {/* Notes toggle */}
        <button
          onClick={() => setShowNotes(n => !n)}
          title={t('card.notesTitle')}
          style={{
            padding: '0.3rem 0.65rem',
            background: showNotes ? 'rgba(139,124,246,0.12)' : 'var(--surface-2)',
            border: `1px solid ${showNotes ? 'rgba(139,124,246,0.35)' : 'var(--border)'}`,
            borderRadius: 'var(--r-md)',
            fontSize: 'var(--text-xs)',
            color: showNotes ? 'var(--accent)' : 'var(--text-muted)',
            cursor: 'pointer',
            transition: interactiveTransition('0.15s'),
          }}
        >
          ✏
        </button>
      </div>

      {/* Tags panel */}
      {showTags && (
        <div style={{
          marginTop: '0.5rem',
          borderTop: '1px solid var(--border-soft)',
          paddingTop: '0.75rem',
        }}>
          <ChartTagsInput
            tags={chart.tags ?? []}
            onChange={handleTagsChange}
            compact
          />
        </div>
      )}

      {/* Notes panel */}
      {showNotes && (
        <div style={{
          marginTop: '0.5rem',
          borderTop: '1px solid var(--border-soft)',
          paddingTop: '0.75rem',
        }}>
          <ChartNotes chartId={chart._id} />
        </div>
      )}
    </div>
  )
}

