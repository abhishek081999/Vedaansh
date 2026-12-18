// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/TransitCalendarPanel.tsx
//  Personal monthly gochar calendar (Gold+)
// ─────────────────────────────────────────────────────────────

'use client'

import React, { useEffect, useState } from 'react'
import { apiErrorMessage } from '@/lib/query/api'
import { useTransitJsonQuery } from '@/lib/query/transit'
import { TransitTeaser, isTransitPreview } from './TransitTeaser'
import type { TransitPreview } from '@/lib/services/transitPreview'
import { useTranslations } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import type { TransitCalendarDay, TransitCalendarMonth } from '@/lib/engine/transitCalendar'

interface TransitCalendarPanelProps {
  chart: ChartOutput
}

function kindColor(kind: string): string {
  if (kind === 'sade_sati_peak' || kind === 'ashtama') return 'var(--rose)'
  if (kind === 'clear') return 'transparent'
  if (kind.startsWith('sade_sati') || kind === 'kantaka') return 'var(--amber)'
  return 'var(--border-soft)'
}

function DayCell({
  day,
  isToday,
  selected,
  onSelect,
}: {
  day: TransitCalendarDay | null
  isToday: boolean
  selected: boolean
  onSelect: () => void
}) {
  if (!day) {
    return <div style={{ minHeight: 64, background: 'transparent' }} />
  }
  const accent = kindColor(day.sadeSatiKind)
  const edge = selected ? 'var(--gold)' : 'var(--border-soft)'
  const leftEdge = accent === 'transparent' ? edge : accent
  return (
    <button
      type="button"
      onClick={onSelect}
      style={{
        minHeight: 64,
        textAlign: 'left',
        padding: '0.35rem 0.4rem',
        borderRadius: 8,
        borderTop: `1px solid ${edge}`,
        borderRight: `1px solid ${edge}`,
        borderBottom: `1px solid ${edge}`,
        borderLeft: `3px solid ${leftEdge}`,
        background: selected ? 'var(--gold-faint)' : isToday ? 'var(--surface-3)' : 'var(--surface-2)',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>{day.day}</span>
        {day.events.length > 0 && (
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--gold)' }} />
        )}
      </div>
      {day.sadeSatiKind !== 'clear' && (
        <span style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: accent }}>{day.sadeSatiLabel}</span>
      )}
      {day.events[0] && (
        <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {day.events[0].label}
        </span>
      )}
    </button>
  )
}

export function TransitCalendarPanel({ chart }: TransitCalendarPanelProps) {
  const t = useTranslations('transit.calendar')
  const { lang } = useLang()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [selectedIso, setSelectedIso] = useState<string | null>(null)
  const [isMobile, setIsMobile] = useState(false)

  const moonRashi = chart.grahas.find(g => g.id === 'Mo')?.rashi
  const ascRashi = chart.lagnas.ascRashi
  const weekdays = [
    t('weekdaySun'),
    t('weekdayMon'),
    t('weekdayTue'),
    t('weekdayWed'),
    t('weekdayThu'),
    t('weekdayFri'),
    t('weekdaySat'),
  ]

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINTS.lg)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const calQuery = useTransitJsonQuery<{ data: TransitCalendarMonth | TransitPreview }>(
    '/api/transit/calendar',
    moonRashi
      ? { ascRashi: String(ascRashi), moonRashi: String(moonRashi), year: String(year), month: String(month), lang }
      : null,
  )
  // Free gets a preview (the month summary) from the server.
  const preview = isTransitPreview(calQuery.data?.data) ? calQuery.data.data : null
  const cal = preview ? null : (calQuery.data?.data as TransitCalendarMonth | undefined) ?? null
  const loading = Boolean(moonRashi) && calQuery.isPending
  const error = !moonRashi ? t('needMoon') : calQuery.isError ? apiErrorMessage(calQuery.error, t('loadFailed')) : null
  // A new month clears the selected day.
  const [shownMonth, setShownMonth] = useState(`${year}-${month}`)
  if (shownMonth !== `${year}-${month}`) {
    setShownMonth(`${year}-${month}`)
    setSelectedIso(null)
  }

  const shiftMonth = (delta: number) => {
    let m = month + delta
    let y = year
    if (m < 1) { m = 12; y -= 1 }
    if (m > 12) { m = 1; y += 1 }
    setMonth(m)
    setYear(y)
  }

  const openPrint = () => {
    if (!moonRashi) return
    const qs = new URLSearchParams({
      ascRashi: String(ascRashi),
      moonRashi: String(moonRashi),
      year: String(year),
      month: String(month),
      format: 'html',
      name: chart.meta.name || t('nativeFallback'),
      lang,
    })
    window.open(`/api/transit/calendar?${qs}`, '_blank')
  }

  const todayIso = now.toISOString().slice(0, 10)
  const selected = cal?.days.find(d => d.dateIso === selectedIso) ?? null

  // Pad grid to week starts (Sunday)
  const firstDow = cal ? new Date(`${cal.year}-${String(cal.month).padStart(2, '0')}-01T12:00:00Z`).getUTCDay() : 0
  const cells: Array<TransitCalendarDay | null> = []
  if (cal) {
    for (let i = 0; i < firstDow; i += 1) cells.push(null)
    for (const d of cal.days) cells.push(d)
  }

  if (preview) return <TransitTeaser kind="calendar" preview={preview} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '0.85rem' : '1.15rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.75rem', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>
            {t('eyebrow')}
          </div>
          <h2 style={{ margin: '0.2rem 0 0', fontFamily: 'var(--font-display)', fontSize: isMobile ? 'var(--text-xl)' : 'var(--text-3xl)', color: 'var(--text-gold)' }}>
            {cal?.monthLabel ?? t('titleFallback')}
          </h2>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
          <button type="button" className="btn" onClick={() => shiftMonth(-1)} style={{ padding: '0.35rem 0.7rem', fontSize: 'var(--text-xs)' }}>←</button>
          <button type="button" className="btn" onClick={() => { setYear(now.getFullYear()); setMonth(now.getMonth() + 1) }} style={{ padding: '0.35rem 0.7rem', fontSize: 'var(--text-xs)' }}>{t('today')}</button>
          <button type="button" className="btn" onClick={() => shiftMonth(1)} style={{ padding: '0.35rem 0.7rem', fontSize: 'var(--text-xs)' }}>→</button>
          <button type="button" className="btn btn-primary" onClick={openPrint} style={{ padding: '0.35rem 0.75rem', fontSize: 'var(--text-xs)' }}>
            {t('printHtml')}
          </button>
        </div>
      </div>

      {loading && (
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-gold)', fontStyle: 'normal' }}>
          {t('loading')}
        </div>
      )}
      {error && <div className="card" style={{ padding: '1rem', color: 'var(--rose)' }}>{error}</div>}

      {!loading && cal && (
        <>
          <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>{cal.summary}</p>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
              gap: isMobile ? '0.3rem' : '0.4rem',
            }}
          >
            {weekdays.map(w => (
              <div key={w} style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--text-muted)', textAlign: 'center', padding: '0.2rem' }}>
                {w}
              </div>
            ))}
            {cells.map((day, i) => (
              <DayCell
                key={day?.dateIso ?? `pad-${i}`}
                day={day}
                isToday={day?.dateIso === todayIso}
                selected={day?.dateIso === selectedIso}
                onSelect={() => day && setSelectedIso(day.dateIso)}
              />
            ))}
          </div>

          {selected && (
            <div className="card" style={{ padding: '1rem' }}>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                {selected.dateIso} · {selected.sadeSatiLabel}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: '0.55rem' }}>
                {selected.majorSnippet}
              </div>
              {selected.events.length === 0 ? (
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>{t('noEvents')}</div>
              ) : (
                <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  {selected.events.map((e, idx) => (
                    <li key={`${e.planetId}-${e.type}-${idx}`}>{e.label}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            {t('legend')}
          </div>
        </>
      )}
    </div>
  )
}
