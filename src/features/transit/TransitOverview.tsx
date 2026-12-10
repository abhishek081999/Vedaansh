// ─────────────────────────────────────────────────────────────
//  src/features/transit/TransitOverview.tsx
//  First page of the Transit workspace: today's gochar on the natal chart
//  in one screen (themes, gochar table with Vedha / bindus / Tara,
//  natal-point contacts, running dasha) and the reading workflow, each
//  step linking to the tool that goes deeper.
// ─────────────────────────────────────────────────────────────

'use client'

import React, { useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/ui/cn'
import { useCalculateChart } from '@/features/charts/calculateQuery'
import { buildGocharOverview, type OverviewVerdict } from '@/lib/engine/gocharOverview'
import { grahaName, nakshatraName, rashiName } from '@/i18n/jyotish'
import type { AppLocale } from '@/i18n/config'
import {
  GRAHA_NAMES,
  NAKSHATRA_NAMES,
  RASHI_NAMES,
  type ChartOutput,
  type UserPlan,
  type GrahaId,
  type Rashi,
} from '@/types/astrology'
import { OverviewChartSection } from './OverviewChartSection'
import { OverviewDashaSection } from './OverviewDashaSection'
import css from './transit-overview.module.css'

const TONE: Record<OverviewVerdict, string> = {
  good: 'var(--teal)',
  mixed: 'var(--amber)',
  hard: 'var(--rose)',
}

const WORKFLOW: Array<{ id: string; href: string }> = [
  { id: 'dasha', href: '/transit/roadmap' },
  { id: 'slow', href: '/transit/sade-sati' },
  { id: 'double', href: '/transit/forecast' },
  { id: 'vedha', href: '#gochar-table' },
  { id: 'bindus', href: '/transit/forecast' },
  { id: 'points', href: '/transit/aspects' },
  { id: 'stars', href: '/transit/moon' },
  { id: 'fast', href: '/transit/calendar' },
]

function fmtDeg(d: number): string {
  const deg = Math.floor(d)
  const min = Math.floor((d - deg) * 60)
  return `${deg}°${String(min).padStart(2, '0')}'`
}

/** Wall-clock date and time of `now` in the birth place's zone (minute precision, so the cache key is stable). */
function localMoment(now: Date, timeZone: string): { date: string; time: string } {
  const fmt = (tz: string) => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', {
        timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(now).map(p => [p.type, p.value]),
    )
    return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}:00` }
  }
  try {
    return fmt(timeZone)
  } catch {
    return fmt('UTC')
  }
}

export function TransitOverview({ chart, userPlan = 'free' }: { chart: ChartOutput; userPlan?: UserPlan }) {
  const t = useTranslations('transit.overview')
  const locale = useLocale() as AppLocale
  const [now] = useState(() => new Date())
  const at = now.toISOString()

  // The sky now, cast for the birth place: D1 positions, D9 and upagrahas in one chart.
  const moment = localMoment(now, chart.meta.timezone)
  const { data: transitChart, isPending, isError } = useCalculateChart({
    name: 'Transit',
    birthDate: moment.date,
    birthTime: moment.time,
    birthPlace: chart.meta.birthPlace,
    latitude: chart.meta.latitude,
    longitude: chart.meta.longitude,
    timezone: chart.meta.timezone,
    settings: chart.meta.settings,
  })

  const ov = useMemo(
    () => (transitChart?.grahas?.length ? buildGocharOverview(chart, transitChart.grahas, now) : null),
    [chart, transitChart, now],
  )

  const graha = (id: GrahaId | string) =>
    id === 'Lagna' ? t('points.lagna')
      : id === 'BhriguBindu' ? t('points.bhriguBindu')
        : grahaName(id as GrahaId, locale, GRAHA_NAMES[id as GrahaId] ?? id)
  const rashi = (r: Rashi) => rashiName(r, locale, RASHI_NAMES[r])
  const dateFmt = (iso: string) =>
    new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso))

  if (isPending) {
    return (
      <div className={cn('card', css.state)}>
        <div className="spin-loader" />
        <span>{t('loading')}</span>
      </div>
    )
  }
  if (isError || !ov || !transitChart) {
    return <div className={cn('card', css.state)}>{t('loadFailed')}</div>
  }

  const saturnTone: OverviewVerdict =
    ov.saturn.phase === null ? 'good'
      : ov.saturn.phase === 'kantakaMinor' || ov.saturn.phase === 'sadeSatiSetting' ? 'mixed'
        : 'hard'
  const jupiterTone: OverviewVerdict = ov.jupiter.tone === 'helpful' ? 'good' : ov.jupiter.tone === 'weak' ? 'hard' : 'mixed'
  const nodeTone: OverviewVerdict = [3, 6, 11].includes(ov.nodes.rahuFromMoon) ? 'good' : 'mixed'

  return (
    <div className={css.wrap}>
      {/* ── Summary strip ─────────────────────────────── */}
      <section className={cn('card', css.summary)}>
        <div className={css.summaryMain}>
          <span className={css.kicker}>{t('asOf', { date: dateFmt(at) })}</span>
          <h2 className={css.headline}>{t('headline', { good: ov.counts.good, mixed: ov.counts.mixed, hard: ov.counts.hard })}</h2>
          <p className={css.note}>
            {t('basis', { moon: rashi(ov.moonRashi), lagna: rashi(ov.ascRashi), star: nakshatraName(ov.birthNakshatra, locale, NAKSHATRA_NAMES[ov.birthNakshatra]) })}
          </p>
          <div className={css.tally} aria-label={t('tallyLabel')}>
            {(['good', 'mixed', 'hard'] as const).map(v => (
              <span key={v} className={css.chip} style={{ '--tone': TONE[v] } as React.CSSProperties}>
                <b>{ov.counts[v]}</b> {t(`verdict.${v}`)}
              </span>
            ))}
          </div>
        </div>
        {ov.dasha && (
          <div className={css.dasha}>
            <span className={css.kicker}>{t('dasha.title')}</span>
            <strong className={css.dashaLords}>
              {graha(ov.dasha.md)}{ov.dasha.ad ? ` – ${graha(ov.dasha.ad)}` : ''}
            </strong>
            <span className={css.note}>
              {ov.dasha.adEnd ? t('dasha.adEnds', { date: dateFmt(ov.dasha.adEnd) }) : t('dasha.mdEnds', { date: dateFmt(ov.dasha.mdEnd) })}
            </span>
            {ov.dasha.mdHouse && <span className={css.note}>{t('dasha.mdHouse', { house: ov.dasha.mdHouse })}</span>}
            <p className={css.rule}>{t('dasha.rule')}</p>
          </div>
        )}
      </section>

      {/* ── Major themes ──────────────────────────────── */}
      <section aria-labelledby="ov-themes">
        <h3 id="ov-themes" className={css.sectionTitle}>{t('themes.title')}</h3>
        <div className={css.themes}>
          <ThemeCard
            tone={saturnTone}
            title={graha('Sa')}
            status={ov.saturn.phase ? t(`saturn.${ov.saturn.phase}`) : t('saturn.clear')}
            houses={t('houses', { moon: ov.saturn.houseFromMoon, lagna: ov.saturn.houseFromLagna })}
            href="/transit/sade-sati"
            cta={t('themes.openSadeSati')}
          />
          <ThemeCard
            tone={jupiterTone}
            title={graha('Ju')}
            status={t(`jupiter.${ov.jupiter.tone}`)}
            houses={t('houses', { moon: ov.jupiter.houseFromMoon, lagna: ov.jupiter.houseFromLagna })}
            href="/transit/forecast"
            cta={t('themes.openForecast')}
          />
          <ThemeCard
            tone={nodeTone}
            title={`${graha('Ra')} / ${graha('Ke')}`}
            status={t(nodeTone === 'good' ? 'nodes.good' : 'nodes.mixed')}
            houses={t('nodes.axis', { rahu: ov.nodes.rahuFromMoon, ketu: ov.nodes.ketuFromMoon })}
            href="/transit/aspects"
            cta={t('themes.openAspects')}
          />
        </div>
      </section>

      {/* ── Chart, planet details, upagrahas ──────────── */}
      <OverviewChartSection chart={chart} transit={transitChart} />

      {/* ── Dasha ─────────────────────────────────────── */}
      <OverviewDashaSection chart={chart} transit={transitChart} dasha={ov.dasha} userPlan={userPlan} />

      {/* ── Gochar table ──────────────────────────────── */}
      <section id="gochar-table" className="card" aria-labelledby="ov-table">
        <div className={css.tableHead}>
          <h3 id="ov-table" className={css.sectionTitle}>{t('table.title')}</h3>
          <p className={css.note}>{t('table.hint')}</p>
        </div>
        <div className={css.tableScroll}>
          <table className={css.table}>
            <thead>
              <tr>
                <th>{t('table.planet')}</th>
                <th>{t('table.position')}</th>
                <th>{t('table.fromMoon')}</th>
                <th>{t('table.fromLagna')}</th>
                <th>{t('table.gochar')}</th>
                <th title={t('table.bavHint')}>{t('table.bav')}</th>
                <th title={t('table.savHint')}>{t('table.sav')}</th>
                <th title={t('table.kakshyaHint')}>{t('table.kakshya')}</th>
                <th>{t('table.tara')}</th>
                <th>{t('table.verdict')}</th>
              </tr>
            </thead>
            <tbody>
              {ov.rows.map(r => (
                <tr key={r.id}>
                  <th scope="row">
                    {graha(r.id)}
                    {r.retro && r.id !== 'Ra' && r.id !== 'Ke' && <span className={css.flag} title={t('flags.retroHint')}>{t('flags.retro')}</span>}
                    {r.combust && <span className={css.flag} title={t('flags.combustHint')}>{t('flags.combust')}</span>}
                  </th>
                  <td className={css.mono}>
                    {rashi(r.rashi)} {fmtDeg(r.degreeInSign)}
                    <span className={css.sub}>{nakshatraName(r.nakshatraIndex, locale, NAKSHATRA_NAMES[r.nakshatraIndex])}</span>
                  </td>
                  <td className={css.num}>{r.houseFromMoon}</td>
                  <td className={css.num}>{r.houseFromLagna}</td>
                  <td>
                    {t(`status.${r.status}`)}
                    {r.vedhaBy && <span className={css.sub}>{t('status.vedhaBy', { planet: graha(r.vedhaBy) })}</span>}
                    {r.vipareetaBy && <span className={css.sub}>{t('status.vipareetaBy', { planet: graha(r.vipareetaBy) })}</span>}
                  </td>
                  <td className={css.num}>
                    {r.bav === undefined ? '—' : <span style={{ color: r.bav >= 4 ? 'var(--teal)' : 'var(--rose)' }}>{r.bav}</span>}
                  </td>
                  <td className={css.num}>
                    {r.sav === null ? '—' : <span style={{ color: r.sav >= 28 ? 'var(--teal)' : r.sav < 25 ? 'var(--rose)' : undefined }}>{r.sav}</span>}
                  </td>
                  <td>
                    {r.kakshyaLord
                      ? <>{r.kakshyaLord === 'As' ? t('points.lagna') : graha(r.kakshyaLord)} <span className={css.sub}>{r.kakshyaBindu ? t('table.kakshyaYes') : t('table.kakshyaNo')}</span></>
                      : '—'}
                  </td>
                  <td>
                    <span style={{ color: r.taraGood ? 'var(--teal)' : 'var(--rose)' }}>{t(`tara.${r.tara}`)}</span>
                    {r.specialStar && <span className={css.sub}>{t(`star.${r.specialStar}`)}</span>}
                  </td>
                  <td>
                    <span className={css.badge} style={{ '--tone': TONE[r.verdict] } as React.CSSProperties}>{t(`verdict.${r.verdict}`)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Sensitive points ──────────────────────────── */}
      <section className={cn('card', css.points)} aria-labelledby="ov-points">
        <h3 id="ov-points" className={css.sectionTitle}>{t('contacts.title')}</h3>
        {ov.contacts.length === 0 && ov.starWarnings.length === 0 ? (
          <p className={css.note}>{t('contacts.none')}</p>
        ) : (
          <ul className={css.list}>
            {ov.contacts.map(c => (
              <li key={`${c.transit}-${c.point}`}>
                {t('contacts.line', { transit: graha(c.transit), point: graha(c.point), orb: c.orb.toFixed(1) })}
              </li>
            ))}
            {ov.starWarnings.map(w => (
              <li key={`star-${w.planet}`}>{t('contacts.star', { planet: graha(w.planet), star: t(`star.${w.star}`) })}</li>
            ))}
          </ul>
        )}
        <Link href="/transit/aspects" className={css.cta}>{t('contacts.open')}</Link>
      </section>

      {/* ── Workflow → tools ──────────────────────────── */}
      <section aria-labelledby="ov-workflow">
        <h3 id="ov-workflow" className={css.sectionTitle}>{t('workflow.title')}</h3>
        <p className={css.note}>{t('workflow.hint')}</p>
        <ol className={css.workflow}>
          {WORKFLOW.map((step, i) => {
            const body = (
              <>
                <span className={css.stepNo}>{i + 1}</span>
                <span className={css.stepText}>
                  <strong>{t(`workflow.steps.${step.id}.title`)}</strong>
                  <span>{t(`workflow.steps.${step.id}.body`)}</span>
                </span>
              </>
            )
            return (
              <li key={step.id}>
                {step.href.startsWith('#')
                  ? <a href={step.href} className={css.step}>{body}</a>
                  : <Link href={step.href} className={css.step}>{body}</Link>}
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}

function ThemeCard(props: { tone: OverviewVerdict; title: string; status: string; houses: string; href: string; cta: string }) {
  return (
    <div className={cn('card', css.theme)} style={{ '--tone': TONE[props.tone] } as React.CSSProperties}>
      <span className={css.themeTitle}>{props.title}</span>
      <strong className={css.themeStatus}>{props.status}</strong>
      <span className={css.note}>{props.houses}</span>
      <Link href={props.href} className={css.cta}>{props.cta}</Link>
    </div>
  )
}
