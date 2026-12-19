'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/ComingUpCard.tsx
//  Workspace card: what changes next for this chart — dasha
//  periods, Saturn / Jupiter / node sign changes, Saturn–Moon
//  phases and eclipses — soonest first, with a countdown.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, DashaNode, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import type { SadeSatiReport } from '@/lib/engine/sadeSati'
import type { EclipseForImpact } from '@/lib/engine/eclipseImpact'
import { useTransitJsonQuery } from '@/lib/query/transit'
import { getSavedLocation } from '@/components/ui/LocationPicker'
import { cn } from '@/lib/ui/cn'
import { DashCard, DashEmpty, DashNote } from './DashboardCardShell'
import {
  eclipseEvents,
  mergeComingUp,
  nextDashaChanges,
  nextIngresses,
  sadeSatiEdges,
  type ComingEvent,
  type SlowSpan,
} from './comingUp'
import css from './ComingUpCard.module.css'

const DAY_MS = 86_400_000
const HORIZON_MS = 2 * 365.25 * DAY_MS

/** Unique per row: two events of one kind can share a date (e.g. AD and PD change together). */
function eventKey(e: ComingEvent): string {
  switch (e.kind) {
    case 'dasha': return `dasha-${e.level}-${e.at}`
    case 'ingress': return `ingress-${e.planet}-${e.at}`
    case 'sade': return `sade-${e.edge}-${e.phase}-${e.at}`
    case 'eclipse': return `eclipse-${e.eclipseKind}-${e.at}`
  }
}

type Tone = 'gold' | 'teal' | 'amber' | 'rose' | 'muted'

export function ComingUpCard({
  chart,
  dashaNodes,
  onOpenDasha,
  onOpenPath,
}: {
  chart: ChartOutput
  dashaNodes: readonly DashaNode[]
  onOpenDasha: () => void
  onOpenPath: (path: string) => void
}) {
  const t = useTranslations('chart.comingUp')
  const { hi, tag, lang } = useLang()
  // Pinned once so the query keys and countdowns stay stable while the card is open.
  const [now] = useState(() => Date.now())
  const [today] = useState(() => new Date().toISOString().split('T')[0])
  const [location] = useState(getSavedLocation)

  const moonRashi = chart.grahas.find(g => g.id === 'Mo')?.rashi ?? null
  const ascRashi = chart.lagnas.ascRashi

  // Same params as the Transit snapshot and Eclipses panels, so the cache is shared.
  const sadeQuery = useTransitJsonQuery<{ data: SadeSatiReport }>(
    '/api/transit/sade-sati',
    moonRashi
      ? { moonRashi: String(moonRashi), ascRashi: String(ascRashi), asOf: today, lookbackYears: '1', lookAheadYears: '12', lang }
      : null,
  )
  const spansQuery = useTransitJsonQuery<{ data: SlowSpan[] }>('/api/transit/slow-spans', { start: today, years: '3' })
  const eclipseQuery = useTransitJsonQuery<{ data: { eclipses: EclipseForImpact[] } }>(
    '/api/transit/eclipses',
    { lat: String(location.lat), lng: String(location.lng), years: '2' },
  )

  const events = mergeComingUp(
    [
      nextDashaChanges(dashaNodes, now),
      nextIngresses(spansQuery.data?.data, today, ascRashi, moonRashi),
      sadeSatiEdges(sadeQuery.data?.data),
      eclipseEvents(eclipseQuery.data?.data.eclipses, chart, now).slice(0, 2),
    ],
    now,
    HORIZON_MS,
  )
  const loading = spansQuery.isPending || eclipseQuery.isPending || (Boolean(moonRashi) && sadeQuery.isPending)
  const partialError = spansQuery.isError || eclipseQuery.isError || sadeQuery.isError

  const graha = (id: string) => (hi ? GRAHA_HI[id as GrahaId] : GRAHA_NAMES[id as GrahaId]) ?? id
  const sign = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const date = (at: number) => new Date(at).toLocaleDateString(tag, { day: 'numeric', month: 'short', year: 'numeric' })
  const rtf = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' })
  const countdown = (at: number) => {
    const days = Math.round((at - now) / DAY_MS)
    if (days < 45) return rtf.format(days, 'day')
    const months = Math.round(days / 30.44)
    return months < 18 ? rtf.format(months, 'month') : rtf.format(Math.round(days / 365.25), 'year')
  }

  const describe = (e: ComingEvent): { tag: string; title: string; detail: string; tone: Tone; open: () => void } => {
    switch (e.kind) {
      case 'dasha':
        return {
          tag: t(`dashaLevel.${e.level}`),
          title: t('dashaChange', { from: graha(e.from), to: graha(e.to) }),
          detail: e.chain.map(graha).join(' – '),
          tone: e.level === 1 ? 'gold' : e.level === 2 ? 'amber' : 'muted',
          open: onOpenDasha,
        }
      case 'ingress':
        return {
          tag: t('tagTransit'),
          title: e.ketuRashi
            ? t('ingressNodes', { sign: sign(e.rashi), ketu: sign(e.ketuRashi) })
            : t('ingress', { planet: graha(e.planet), sign: sign(e.rashi) }),
          detail: e.houseMoon != null
            ? t('houses', { lagna: e.houseLagna, moon: e.houseMoon })
            : t('houseLagna', { lagna: e.houseLagna }),
          tone: 'teal',
          open: () => onOpenPath('/transit/roadmap'),
        }
      case 'sade':
        return {
          tag: t('tagSaturn'),
          title: t(e.edge === 'start' ? 'phaseStarts' : 'phaseEnds', { phase: t(`phase.${e.phase}`) }),
          detail: t(`phaseNote.${e.phase}`),
          tone: e.edge === 'end' ? 'teal' : e.phase === 'sade_sati_peak' || e.phase === 'ashtama' ? 'rose' : 'amber',
          open: () => onOpenPath('/transit/sade-sati'),
        }
      case 'eclipse':
        return {
          tag: t('tagEclipse'),
          title: t('eclipse', { kind: t(`eclipseKind.${e.eclipseKind}`), type: t(`eclipseType.${e.type}`) }),
          detail: `${t('houseLagna', { lagna: e.houseLagna })} · ${t(`impact.${e.level}`)}${e.visible ? '' : ` · ${t('notVisible')}`}`,
          tone: e.level === 'high' ? 'rose' : e.level === 'moderate' ? 'amber' : 'muted',
          open: () => onOpenPath('/transit/eclipses'),
        }
    }
  }

  return (
    <DashCard title={t('title')} meta={t('meta')}>
      {events.length === 0 ? (
        <DashEmpty>{loading ? t('loading') : t('empty')}</DashEmpty>
      ) : (
        <ol className={css.list}>
          {events.map(e => {
            const d = describe(e)
            return (
              <li key={eventKey(e)}>
                <button type="button" className={css.row} onClick={d.open}>
                  <span className={cn(css.dot, css[d.tone])} aria-hidden />
                  <span className={css.main}>
                    <span className={css.title}>
                      <span className={css.tag}>{d.tag}</span>
                      {d.title}
                    </span>
                    <span className={css.detail}>{d.detail}</span>
                  </span>
                  <span className={css.when}>
                    <span className={css.date}>{date(e.at)}</span>
                    <span className={css.countdown}>{countdown(e.at)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      )}
      {events.length > 0 && loading ? <DashNote>{t('loadingMore')}</DashNote> : null}
      {partialError ? <DashNote>{t('partialError')}</DashNote> : null}
    </DashCard>
  )
}
