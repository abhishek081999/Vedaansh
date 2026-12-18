'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/BspAheadCard.tsx
//  Dashboard card: the Bhrigu Saral Paddhati years in the next
//  five years, with confidence, the leading event and its months.
// ─────────────────────────────────────────────────────────────
import React, { useMemo, useState } from 'react'
import type { ChartOutput } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { bspUiText } from '@/lib/engine/nadi/bsp'
import { buildBspPredictionFromChart, type BspConfidenceLevel } from '@/lib/engine/nadi/bspPredict'
import { useLifetimeSlowSpans } from '@/lib/query/transit'
import { DashCard, DashEmpty, DashNote, DashRow, type CardTone } from '@/features/dashboard/DashboardCardShell'

const LEVEL_TONE: Record<BspConfidenceLevel, CardTone> = { high: 'good', medium: 'watch', low: 'neutral' }

const TEXT = {
  en: { title: 'BSP years ahead', meta: 'next 5 years', none: 'No BSP year falls in the next five years.', open: 'Open', note: 'Bhrigu Saral Paddhati with dasha, transit and ashtakavarga checks.' },
  hi: { title: 'आगे के BSP वर्ष', meta: 'अगले 5 वर्ष', none: 'अगले पाँच वर्षों में कोई BSP वर्ष नहीं।', open: 'खोलें', note: 'भृगु सरल पद्धति, दशा, गोचर और अष्टकवर्ग की जाँच के साथ।' },
}

export function BspAheadCard({ chart, onOpen }: { chart: ChartOutput; onOpen?: () => void }) {
  const { lang } = useLang()
  const ui = bspUiText(lang)
  const tx = TEXT[lang === 'hi' ? 'hi' : 'en']
  const [now] = useState(() => new Date())
  const birthYear = Number(chart.meta.birthDate.slice(0, 4)) || null
  const transit = useLifetimeSlowSpans(birthYear)
  const report = useMemo(
    () => buildBspPredictionFromChart(chart, { now, lang, transits: transit.spans ?? undefined }),
    [chart, now, lang, transit.spans],
  )
  const ahead = report.years.filter((y) => y.year >= report.currentYear && y.year <= report.currentYear + 5)

  return (
    <DashCard title={tx.title} meta={tx.meta} actionLabel={onOpen ? tx.open : undefined} onAction={onOpen}>
      {ahead.length === 0 ? (
        <DashEmpty>{tx.none}</DashEmpty>
      ) : (
        ahead.map((y) => {
          const top = y.events[0]
          const when = y.timing.window?.label
          return (
            <DashRow
              key={y.year}
              dot
              tone={LEVEL_TONE[y.confidence.level]}
              label={`${ui.year} ${y.year}${y.status === 'current' ? ` · ${ui.current}` : ''}`}
              value={
                <span>
                  {top ? `${top.label} ${top.pct}%` : ui.noEvents}
                  {when ? <span style={{ display: 'block', fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }}>{when}</span> : null}
                </span>
              }
            />
          )
        })
      )}
      <DashNote>{tx.note}</DashNote>
    </DashCard>
  )
}
