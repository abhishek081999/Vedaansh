'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/clients/ClientFinance.tsx
//  Finance tab of a client card: running period, the six money bands,
//  wealth yogas, the next strong period and window, and the planet to
//  strengthen (one click adds it to the client's remedies). Server
//  reading (/api/readings/finance) for the client's birth details.
// ─────────────────────────────────────────────────────────────

import React, { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { grahaName } from '@/i18n/jyotish'
import { useReadingFor, type ReadingBirth } from '@/hooks/useReading'
import { cn } from '@/lib/ui/cn'
import type { Band } from '@/lib/engine/finance/types'
import type { FinanceReading } from '@/lib/readings/finance'
import { GRAHA_NAMES, type GrahaId } from '@/types/astrology'
import type { Client } from '@/features/clients/types'
import css from './ClientCard.module.css'

const BAND_CLASS: Record<Band, string> = {
  strong: css.bandStrong,
  supportive: css.bandSupportive,
  mixed: css.bandMixed,
  weak: css.bandWeak,
}

export function ClientFinance({
  client,
  onAddRemedy,
  busy,
}: {
  client: Client
  onAddRemedy: (title: string) => void
  busy: boolean
}) {
  const t = useTranslations('clients.finance')
  const { lang, tag } = useLang()
  const birth = useMemo<ReadingBirth>(() => ({
    name: client.name,
    birthDate: client.birthDate,
    birthTime: client.birthTime,
    birthPlace: client.birthPlace || '—',
    latitude: client.latitude,
    longitude: client.longitude,
    timezone: client.timezone,
  }), [client.name, client.birthDate, client.birthTime, client.birthPlace, client.latitude, client.longitude, client.timezone])
  const { data, error, loading } = useReadingFor<FinanceReading>('finance', birth)

  const g = (id: GrahaId) => grahaName(id, lang, GRAHA_NAMES[id] ?? id)
  const day = (iso: string) => new Date(iso).toLocaleDateString(tag, { year: 'numeric', month: 'short', day: 'numeric' })
  const month = (ym: string) => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString(tag, { year: 'numeric', month: 'short' })

  if (error) return <div className={css.pane}><p className={css.muted}>{t('error')}</p></div>
  if (!data) return <div className={css.pane}><p className={css.muted}>{loading ? t('loading') : t('error')}</p></div>

  const yogas = data.yogas.filter(y => y.nature === 'wealth' && y.status !== 'cancelled')
  const peak = data.timeline?.nextPeak
  const win = data.windows?.windows.find(w => w.kind === 'peak')
  const top = data.remedies?.planets.find(p => p.need !== 'low')
  const practice = top ? [...top.teaching.spiritual, ...top.teaching.donation, ...top.teaching.behavioral][0] : undefined

  return (
    <div className={css.pane}>
      {data.current ? (
        <p className={css.finLine}>
          {t('running', { md: g(data.current.md), ad: g(data.current.ad), end: day(data.current.end) })}{' '}
          <span className={cn('badge', BAND_CLASS[data.current.band])}>{t(`band.${data.current.band}`)}</span>
        </p>
      ) : null}
      <div className={css.finGrid}>
        {data.snapshot.map(s => (
          <div key={s.id} className={css.finCell} title={s.headline}>
            <span>{s.label}</span>
            <span className={cn('badge', BAND_CLASS[s.band])}>{t(`band.${s.band}`)}</span>
          </div>
        ))}
      </div>
      <p className={css.finLine}><strong>{t('yogas')}:</strong> {yogas.length ? yogas.map(y => y.name).join(', ') : t('none')}</p>
      {peak ? <p className={css.finLine}><strong>{t('nextPeak')}:</strong> {g(peak.md)}–{g(peak.ad)}, {day(peak.start)} – {day(peak.end)}</p> : null}
      {win ? <p className={css.finLine}><strong>{t('window')}:</strong> {month(win.start)}{win.end !== win.start ? ` – ${month(win.end)}` : ''}</p> : null}
      {top ? (
        <div className={css.finRemedy}>
          <span><strong>{t('strengthen')}:</strong> {g(top.planet)}{practice ? ` — ${practice}` : ''}</span>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            disabled={busy}
            onClick={() => onAddRemedy(practice ? t('remedyTitle', { planet: g(top.planet), practice }) : t('remedyTitleShort', { planet: g(top.planet) }))}
          >
            {t('addRemedy')}
          </button>
        </div>
      ) : null}
      {!data.full ? <p className={css.muted}>{t('teaser')}</p> : null}
    </div>
  )
}
