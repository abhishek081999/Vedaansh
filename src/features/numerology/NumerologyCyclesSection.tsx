'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/numerology/NumerologyCyclesSection.tsx
//  Personal year / month / day, 9-year forecast, lucky dates,
//  yearly .ics calendar export
// ─────────────────────────────────────────────────────────────

import React from 'react'
import { useTranslations } from 'next-intl'
import type { NumerologyCoreReport } from '@/lib/engine/numerology/calc'
import { getNumberProfile, personalYearTheme, type CoreNumber } from '@/lib/engine/numerology/data'
import { reduceToCore } from '@/lib/engine/numerology/core'
import { HarmonyPill, NumberOrb, SectionCard, gridColumns, useNumerologyLang } from './shared'
import { YearCalendarExport, type CalendarLocation } from './YearCalendarExport'
import { SegmentRing, TimelineBand, type BandSegment } from '@/components/ui/viz'
import { cn } from '@/lib/ui/cn'
import css from './NumerologyCyclesSection.module.css'

const LIFE_SPAN = 90

export function NumerologyCyclesSection({ report, canExport, location }: {
  report: NumerologyCoreReport
  canExport: boolean
  location: CalendarLocation | null
}) {
  const t = useTranslations('numerology.cycles')
  const lang = useNumerologyLang()
  const { cycles, upcomingYears, luckyDates, moolank, timeline, date } = report
  const birthDate = `${String(date.year).padStart(4, '0')}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`
  const activePinnacle = timeline.pinnacles.find(x => x.active)
  const activePhase = timeline.lifePhases.find(x => x.active)
  const themeOf = (n: CoreNumber) => personalYearTheme(n, lang).theme
  const items = [
    { id: 'year', label: t('personalYear'), value: cycles.personalYear, detail: t('fromBirthday', { theme: cycles.yearTheme.theme, year: cycles.cycleYear }) },
    { id: 'month', label: t('personalMonth'), value: cycles.personalMonth, detail: themeOf(cycles.personalMonth) },
    { id: 'day', label: t('personalDay'), value: cycles.personalDay, detail: themeOf(cycles.personalDay) },
    { id: 'universal', label: t('universalDay'), value: cycles.universalDay, detail: t('ruled', { planet: getNumberProfile(cycles.universalDay, lang).planet }) },
  ]

  return (
    <div className={css.root}>
      <div style={gridColumns(200)}>
        {items.map(i => (
          <div key={i.id} className={css.cycleCard}>
            <NumberOrb value={i.value} size={50} />
            <div className={css.min0}>
              <div className={css.cycleLabel}>{i.label}</div>
              <div className={css.cycleDetail}>{i.detail}</div>
            </div>
          </div>
        ))}
      </div>

      {(activePhase || activePinnacle) && (
        <SectionCard title={t('where')} subtitle={t('age', { age: timeline.ageNow })}>
          <TimelineBand
            segments={[
              ...timeline.lifePhases.map((ph): BandSegment => ({
                key: `ph-${ph.id}`,
                start: ph.ageFrom,
                end: ph.ageTo ?? LIFE_SPAN,
                lane: 0,
                color: ph.id === 'transition' ? 'var(--accent)' : 'var(--gold)',
                label: `${ph.label.split(' ')[0]} ${ph.ruling}`,
                emphasis: ph.active,
                title: `${ph.label} · ${ph.rulingLabel} · ${t('ages', { from: ph.ageFrom, to: ph.ageTo != null ? `–${ph.ageTo}` : '+' })}`,
              })),
              ...timeline.pinnacles.map((pn): BandSegment => ({
                key: `pn-${pn.index}`,
                start: pn.fromAge,
                end: pn.toAge ?? LIFE_SPAN,
                lane: 1,
                color: pn.index % 2 ? 'var(--teal)' : 'var(--accent)',
                label: `P${pn.index} · ${pn.value}`,
                emphasis: pn.active,
                title: t('pinnacleTitle', {
                  index: pn.index,
                  value: pn.value,
                  theme: pn.theme,
                  from: pn.fromAge,
                  to: pn.toAge ?? '+',
                }),
              })),
            ]}
            laneLabels={[t('phaseLane'), t('pinnacleLane')]}
            from={0}
            to={LIFE_SPAN}
            now={timeline.ageNow}
            ticks={9}
            laneHeight={22}
            tickFormat={v => `${Math.round(v)}`}
            ariaLabel={t('bandAria')}
          />
          <div style={gridColumns(260)}>
            {activePhase && (
              <p className={css.phaseCopy}>
                <strong className={css.goldStrong}>{activePhase.label}</strong> — {activePhase.rulingLabel}. {activePhase.description}
              </p>
            )}
            {activePinnacle && (
              <p className={css.phaseCopy}>
                <strong className={css.goldStrong}>{t('pinnacleNow', { index: activePinnacle.index, value: activePinnacle.value })}</strong> — {activePinnacle.theme}. {activePinnacle.guidance}
                {' '}{t('ages', { from: activePinnacle.fromAge, to: activePinnacle.toAge != null ? `–${activePinnacle.toAge}` : '+' })}.
              </p>
            )}
          </div>
        </SectionCard>
      )}

      <SectionCard title={t('yearTitle', { n: cycles.personalYear, theme: cycles.yearTheme.theme })} accent="var(--gold)">
        <p className={css.yearGuidance}>{cycles.yearTheme.guidance}</p>
        <div className={css.harmonyRow}>
          <span className={css.universalLine}>
            {t('universalLine', { day: cycles.universalDay, m: moolank.value })}
          </span>
          <HarmonyPill harmony={cycles.dayHarmony} />
        </div>
      </SectionCard>

      <SectionCard title={t('forecastTitle')} subtitle={t('forecastSub')}>
        <div className={css.ringWrap}>
          <SegmentRing
            segments={Array.from({ length: 9 }, (_, i) => ({
              label: String(i + 1),
              value: i + 1 <= cycles.personalYear ? 1 : 0,
              max: 1,
              color: i + 1 === cycles.personalYear ? 'var(--gold)' : 'var(--accent)',
              active: i + 1 === cycles.personalYear,
              title: t('ringTitle', { n: i + 1, theme: personalYearTheme((i + 1) as CoreNumber, lang).theme }),
            }))}
            size={190}
            thickness={20}
            centerValue={cycles.personalYear}
            centerLabel={t('center', { n: cycles.personalYear })}
            ariaLabel={t('ringAria', { n: cycles.personalYear })}
          />
        </div>
        <div className={css.tableScroll}>
          <table className={css.table}>
            <thead>
              <tr className={css.headRow}>
                {[t('year'), t('ageCol'), t('pyCol'), t('theme'), t('harmony')].map(h => (
                  <th key={h} className={css.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {upcomingYears.map(y => (
                <tr key={y.year} className={css.row}>
                  <td className={cn(css.td, css.tdYear)}>{y.year}</td>
                  <td className={cn(css.td, css.tdAge)}>{y.age}</td>
                  <td className={cn(css.td, css.tdPy)}>{y.personalYear}</td>
                  <td className={cn(css.td, css.tdTheme)}>{y.theme}</td>
                  <td className={css.td}><HarmonyPill harmony={y.harmony} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard title={t('luckyTitle')} subtitle={t('luckySub')}>
        <div className={css.luckyGrid}>
          {Array.from({ length: 31 }, (_, i) => i + 1).map(d => {
            const tone = luckyDates.best.includes(d) ? 'best' : luckyDates.good.includes(d) ? 'good' : luckyDates.avoid.includes(d) ? 'avoid' : 'neutral'
            return (
              <div key={d} title={t(tone)} className={cn(css.day, css[`t-${tone}`])}>
                {d}
              </div>
            )
          })}
        </div>
        <div className={css.legend}>
          <span className={css.legBest}>■ {t('best')}</span>
          <span className={css.legGood}>■ {t('good')}</span>
          <span className={css.legNeutral}>■ {t('neutral')}</span>
          <span className={css.legAvoid}>■ {t('avoid')}</span>
        </div>
      </SectionCard>

      <SectionCard title={t('powerTitle')} subtitle={t('powerSub')}>
        <div className={css.powerWrap}>
          {timeline.powerDays.map(pd => {
            const power = reduceToCore(pd.day) === moolank.value
            return (
              <span
                key={`${pd.day}-${pd.reason}`}
                title={pd.reason}
                className={cn(css.chip, power && css.power)}
              >
                <strong className={css.goldStrong}>{pd.day}</strong>
                {' · '}{power ? t('power') : t('destiny')}
              </span>
            )
          })}
        </div>
      </SectionCard>

      <YearCalendarExport
        birthDate={birthDate}
        name={report.name?.words.map(w => w.word).join(' ') ?? ''}
        entitled={canExport}
        location={location}
      />
    </div>
  )
}
