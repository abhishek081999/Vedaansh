'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/EclipseImpactPanel.tsx
//  Upcoming eclipses read against the natal chart: house from Lagna
//  and Moon, natal points touched, janma nakshatra / rashi, local
//  visibility and sutak. Free. Eclipse list from /api/transit/eclipses;
//  the natal reading runs here (pure eclipseImpact engine).
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, Rashi } from '@/types/astrology'
import { RASHI_NAMES } from '@/types/astrology'
import { RASHI_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { eclipseImpact, type EclipseForImpact, type EclipseImpactLevel } from '@/lib/engine/eclipseImpact'
import { LocationPicker, getSavedLocation, type LocationValue } from '@/components/ui/LocationPicker'
import { useTransitJsonQuery } from '@/lib/query/transit'

interface EclipseRow extends EclipseForImpact {
  start: string
  end: string
  nakshatra: string
  local: { visible: boolean; start?: string; max?: string; end?: string; sutakStart?: string }
}

const LEVEL_STYLE: Record<EclipseImpactLevel, { color: string; bg: string }> = {
  high: { color: 'var(--rose)', bg: 'rgba(244,114,128,0.12)' },
  moderate: { color: 'var(--amber)', bg: 'rgba(245,158,66,0.12)' },
  low: { color: 'var(--teal)', bg: 'rgba(45,212,191,0.1)' },
}

export function EclipseImpactPanel({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('transit.eclipses')
  const { lang, hi } = useLang()
  const [location, setLocation] = useState<LocationValue>(getSavedLocation)

  const eclipseQuery = useTransitJsonQuery<{ data: { eclipses: EclipseRow[] } }>(
    '/api/transit/eclipses',
    { lat: String(location.lat), lng: String(location.lng), years: '2' },
  )
  const rows = eclipseQuery.data?.data.eclipses ?? null
  const error = eclipseQuery.isError
    ? (eclipseQuery.error instanceof Error ? eclipseQuery.error.message : t('loadFailed'))
    : null

  const readings = useMemo(
    () => (rows ?? []).map((e) => ({ e, impact: eclipseImpact(e, chart, lang) })),
    [rows, chart, lang],
  )

  const tag = hi ? 'hi-IN' : 'en-IN'
  const fmt = (iso: string, withTime = true) =>
    new Intl.DateTimeFormat(tag, {
      timeZone: location.tz,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    }).format(new Date(iso))
  const signName = (s: Rashi) => (hi ? RASHI_HI[s] : RASHI_NAMES[s])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '0.75rem' }}>
        <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-muted)', lineHeight: 1.5, maxWidth: 560 }}>
          {t('intro')}
        </p>
        <LocationPicker
          value={location}
          onChange={setLocation}
          label={t('visibilityFor')}
          birthLocation={{ lat: chart.meta.latitude, lng: chart.meta.longitude, tz: chart.meta.timezone, name: chart.meta.birthPlace }}
        />
      </div>

      {error && <div style={{ color: 'var(--rose)', fontSize: 'var(--text-ui)' }}>{error}</div>}
      {!rows && !error && <div style={{ color: 'var(--text-muted)', fontSize: 'var(--text-ui)' }}>{t('loading')}</div>}
      {rows && rows.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: 'var(--text-ui)' }}>{t('none')}</div>}

      {readings.map(({ e, impact }) => {
        const lv = LEVEL_STYLE[impact.level]
        return (
          <article
            key={e.max}
            style={{ border: '1px solid var(--border-soft)', borderRadius: 10, padding: '1rem 1.1rem', background: 'var(--surface-2)' }}
          >
            <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem', alignItems: 'baseline' }}>
              <div>
                <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}>
                  {t(`kind.${e.kind}`)} · {t(`type.${e.type}`)}
                </h3>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  {fmt(e.local.max ?? e.max)} · {signName(e.sign)} {Math.floor(e.longitude % 30)}°
                </div>
              </div>
              <span style={{ fontSize: 'var(--text-2xs)', fontWeight: 600, padding: '0.2rem 0.55rem', borderRadius: 999, color: lv.color, background: lv.bg }}>
                {t(`level.${impact.level}`)}
              </span>
            </header>

            <ul style={{ margin: '0.75rem 0 0', paddingLeft: '1.1rem', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {impact.lines.map((line) => <li key={line}>{line}</li>)}
            </ul>

            {e.local.visible && e.local.start && e.local.end && (
              <div style={{ marginTop: '0.6rem', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                {t('localTimes', { start: fmt(e.local.start), end: fmt(e.local.end) })}
                {e.local.sutakStart ? ` · ${t('sutakFrom', { time: fmt(e.local.sutakStart) })}` : ''}
              </div>
            )}
          </article>
        )
      })}

      <p style={{ margin: 0, fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }}>{t('note')}</p>
    </div>
  )
}
