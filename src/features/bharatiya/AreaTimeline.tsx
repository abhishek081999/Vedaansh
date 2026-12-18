'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/bharatiya/AreaTimeline.tsx
//  Coming antardashas as columns (width by length), life areas as rows:
//  a filled cell means the period stirs that area — strong when both
//  dasha lords are tied to it, light when only the antardasha lord is.
// ─────────────────────────────────────────────────────────────

import React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import type { BjArea, BjAreaId, BjTimelineSlot } from '@/lib/engine/bharatiyaJyotish/rules/personal'
import css from './Bharatiya.module.css'

const ms = (iso: string) => new Date(iso).getTime()

export function AreaTimeline({ slots, areas, onPick }: { slots: BjTimelineSlot[]; areas: BjArea[]; onPick: (id: BjAreaId) => void }) {
  const t = useTranslations('bharatiya.personal')
  const locale = useLocale()
  const fmt = new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { month: 'short', year: 'numeric' })
  const now = Date.now()
  const span = (s: BjTimelineSlot) => Math.max(1, ms(s.end) - ms(s.start))

  // Mahadasha bands under the grid: consecutive slots with one lord.
  const bands: { md: string; start: string; end: string; weight: number }[] = []
  for (const s of slots) {
    const last = bands[bands.length - 1]
    if (last && last.md === s.md) {
      last.end = s.end
      last.weight += span(s)
    } else bands.push({ md: s.md, start: s.start, end: s.end, weight: span(s) })
  }

  return (
    <div className={css.timelineWrap}>
      <div className={css.timeline} role="table" aria-label={t('timelineTitle')}>
        {areas.map((a) => (
          <div key={a.id} className={css.tlRow} role="row">
            <button type="button" role="rowheader" className={css.tlLabel} onClick={() => onPick(a.id)}>{a.title}</button>
            <div className={css.tlCells}>
              {slots.map((s) => {
                const hit = s.areas.find((x) => x.id === a.id)
                const running = ms(s.start) <= now && now < ms(s.end)
                const label = `${s.md}–${s.ad} · ${fmt.format(new Date(s.start))} – ${fmt.format(new Date(s.end))}`
                return (
                  <span
                    key={s.start}
                    role="cell"
                    title={hit ? `${label} · ${t(hit.weight === 'both' ? 'tlBoth' : 'tlLight')}` : label}
                    aria-label={hit ? label : undefined}
                    className={`${css.tlCell} ${hit ? css[`tl_${hit.weight}`] : ''} ${running ? css.tlNow : ''}`}
                    style={{ flexGrow: span(s) }}
                  />
                )
              })}
            </div>
          </div>
        ))}
        <div className={css.tlRow} aria-hidden>
          <span className={css.tlLabel} />
          <div className={css.tlCells}>
            {bands.map((b) => (
              <span key={b.start} className={css.tlBand} style={{ flexGrow: b.weight }}>
                <strong>{b.md}</strong> {new Date(b.start).getFullYear()}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className={css.pNote}>
        <span className={`${css.tlKey} ${css.tl_both}`} /> {t('tlBoth')}
        <span className={`${css.tlKey} ${css.tl_ad}`} /> {t('tlLight')}
        <span className={`${css.tlKey} ${css.tlNow}`} /> {t('tlNowKey')}
      </p>
    </div>
  )
}
