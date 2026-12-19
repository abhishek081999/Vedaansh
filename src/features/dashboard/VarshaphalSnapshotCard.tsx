'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/VarshaphalSnapshotCard.tsx
//  Workspace card: the running solar-return year — Varsha Lagna,
//  Muntha (house, tone, lord) and the Tajika yogas of the year —
//  linking to the full Solar Return tab. Free, like that tab.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { apiFetch } from '@/lib/query/api'
import { cn } from '@/lib/ui/cn'
import { DashCard, DashEmpty } from './DashboardCardShell'
import { guessReturnYear, returnMoment, varshaphalSnapshot } from './varshaphalSnapshot'
import css from './VarshaphalSnapshotCard.module.css'

/** Solar-return chart for one year (same request as the Solar Return tab). Never changes, so cached for good. */
function useSolarReturn(chart: ChartOutput, year: number | null) {
  const sun = chart.grahas.find(g => g.id === 'Su')
  const m = chart.meta
  const body = sun && year
    ? {
        natalSunSidereal: sun.totalDegree,
        returnYear: year,
        latitude: m.latitude,
        longitude: m.longitude,
        timezone: m.timezone,
        birthPlace: m.birthPlace,
        settings: m.settings,
        natalName: m.name,
        birthDate: m.birthDate,
        natalAscRashi: chart.lagnas.ascRashi,
        gender: m.gender,
      }
    : null
  return useQuery({
    queryKey: ['varshaphal', body ? JSON.stringify(body) : 'idle'],
    queryFn: async () => (await apiFetch<{ chart: ChartOutput }>('/api/chart/varshaphal', { method: 'POST', json: body })).chart,
    enabled: Boolean(body),
    staleTime: Infinity,
  })
}

export function VarshaphalSnapshotCard({ chart, onOpen }: { chart: ChartOutput; onOpen: () => void }) {
  const t = useTranslations('chart.varshaphalSnapshot')
  const { hi, tag } = useLang()
  const [now] = useState(() => Date.now())
  const birthYear = Number(chart.meta.birthDate.slice(0, 4))
  const guess = guessReturnYear(chart.meta.birthDate, new Date(now))
  // A birth within the last year has no return yet: there is no running solar year.
  const firstYear = guess > birthYear ? guess : null

  const guessed = useSolarReturn(chart, firstYear)
  const stillAhead = guessed.data ? returnMoment(guessed.data) > now : false
  const prevYear = stillAhead && firstYear && firstYear - 1 > birthYear ? firstYear - 1 : null
  const previous = useSolarReturn(chart, prevYear)
  // No solar return has happened yet (first year of life).
  const noYear = !firstYear || (stillAhead && !prevYear)
  const sr = stillAhead ? previous.data : guessed.data
  const snap = sr ? varshaphalSnapshot(sr, chart.lagnas.ascRashi) : null
  const loading = guessed.isPending || (prevYear != null && previous.isPending)
  const failed = guessed.isError || previous.isError

  const graha = (id: GrahaId) => (hi ? GRAHA_HI[id] : GRAHA_NAMES[id])
  const sign = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const date = (ms: number) => new Date(ms).toLocaleDateString(tag, { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <DashCard
      title={t('title')}
      meta={snap ? t('meta', { age: snap.age + 1 }) : undefined}
      actionLabel={t('open')}
      onAction={onOpen}
    >
      {noYear ? (
        <DashEmpty>{t('firstYear')}</DashEmpty>
      ) : !snap ? (
        <DashEmpty>{loading && !failed ? t('loading') : t('error')}</DashEmpty>
      ) : (
        <>
          <p className={css.since}>{t('since', { date: date(snap.startedAt) })}</p>
          <dl className={css.list}>
            <div className={css.row}>
              <dt>{t('varshaLagna')}</dt>
              <dd>
                <span className={css.value}>{sign(snap.varshaLagna)}</span>
                <span className={css.sub}>{t('fromNatal', { n: snap.varshaLagnaFromNatal })}</span>
              </dd>
            </div>
            <div className={css.row}>
              <dt>{t('muntha')}</dt>
              <dd>
                <span className={css.value}>
                  {sign(snap.muntha)} · {t('house', { n: snap.munthaHouse })}
                </span>
                <span className={cn(css.tone, css[snap.munthaTone])}>{t(`munthaTone.${snap.munthaTone}`)}</span>
              </dd>
            </div>
            <div className={css.row}>
              <dt>{t('munthaLord')}</dt>
              <dd>
                <span className={css.value}>
                  <strong>{graha(snap.munthaLord)}</strong>
                  {snap.munthaLordHouse ? ` · ${t('house', { n: snap.munthaLordHouse })}` : ''}
                </span>
              </dd>
            </div>
            <div className={css.row}>
              <dt>{t('yogas')}</dt>
              <dd>
                <span className={css.value}>
                  <span className={css.good}>{t('supportive', { n: snap.supportive })}</span>
                  {' · '}
                  <span className={css.weak}>{t('adverse', { n: snap.adverse })}</span>
                </span>
                {snap.yearYoga ? (
                  <span className={cn(css.tone, snap.yearYoga === 'Ikkabala' ? css.good : css.weak)}>
                    {t(`yearYoga.${snap.yearYoga}`)}
                  </span>
                ) : null}
              </dd>
            </div>
          </dl>
        </>
      )}
    </DashCard>
  )
}
