'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/numerology/NumerologyGridSection.tsx
//  Lo Shu / Vedic grid, planes (yogas), missing & repeated
//  numbers with remedies, Pythagorean arrows and Kua directions
// ─────────────────────────────────────────────────────────────

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { NumerologyCoreReport, GridSource } from '@/lib/engine/numerology/calc'
import { getNumberProfile, type CoreNumber } from '@/lib/engine/numerology/data'
import { getPythagoreanArrows, type ArrowHit } from '@/lib/engine/numerology/arrows'
import type { EngineLang } from '@/lib/engine/lang'
import { KeyValue, SectionCard, gridColumns, useNumerologyLang } from './shared'
import { cn } from '@/lib/ui/cn'
import css from './NumerologyGridSection.module.css'

export function NumerologyGridSection({ report }: { report: NumerologyCoreReport }) {
  const t = useTranslations('numerology.grid')
  const tp = useTranslations('numerology.plane')
  const tg = useTranslations('numerology.group')
  const lang = useNumerologyLang()
  const [layout, setLayout] = useState<'vedic' | 'loshu'>('vedic')
  const { grid, kua } = report
  const cells = layout === 'vedic' ? grid.layout.vedic : grid.layout.loshu
  const arrows = useMemo(() => getPythagoreanArrows(report.date, lang), [report.date, lang])

  return (
    <div className={css.root}>
      <div style={gridColumns(300)}>
        <SectionCard
          title={layout === 'vedic' ? t('vedic') : t('loshu')}
          subtitle={kua ? t('builtKua') : t('built')}
        >
          <div className="tab-bar" role="tablist" aria-label={t('layoutAria')}>
            {(['vedic', 'loshu'] as const).map(l => (
              <button
                key={l}
                type="button"
                role="tab"
                aria-selected={layout === l}
                className={`tab-btn${layout === l ? ' active' : ''}`}
                onClick={() => setLayout(l)}
              >
                {l === 'vedic' ? t('vedicTab') : t('loshuTab')}
              </button>
            ))}
          </div>

          <div
            role="grid"
            aria-label={t('gridAria')}
            className={css.grid3}
          >
            {cells.flat().map(n => <GridCell key={n} n={n} count={grid.counts[n]} sources={grid.sources[n]} lang={lang} />)}
          </div>
          <p className={css.note}>
            {layout === 'vedic' ? t('vedicNote') : t('loshuNote')}
          </p>
        </SectionCard>

        <SectionCard title={t('planesTitle')} subtitle={t('planesSub')}>
          <div className={css.stack}>
            {grid.planes.map(p => (
              <div key={p.id} className={css.row}>
                <span className={cn(css.badge, css.badgePlane, css[`s-${p.status}`])}>
                  {tp(p.status)}
                </span>
                <div className={css.min0}>
                  <div className={css.title}>
                    {p.name} <span className={css.muted}>({p.numbers.join('-')})</span>
                  </div>
                  {p.status !== 'partial' && (
                    <div className={css.bodyMuted}>
                      {p.status === 'complete' ? p.complete : p.empty}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <div style={gridColumns(300)}>
        <SectionCard title={t('missingTitle')} subtitle={t('missingSub')} accent="var(--rose)">
          {grid.missing.length === 0 ? (
            <p className={css.allPresent}>{t('allPresent')}</p>
          ) : grid.missing.map(m => (
            <div key={m.number} className={css.rowPlain}>
              <CellBadge n={m.number} />
              <div className={css.effectBlock}>
                <div className={css.effect}>{m.effect}</div>
                <div className={css.remedy}><strong className={css.remedyStrong}>{t('remedy')}</strong> {m.remedy}</div>
              </div>
            </div>
          ))}
        </SectionCard>

        <SectionCard title={t('repeatTitle')} subtitle={t('repeatSub')}>
          {grid.repeated.map(r => (
            <div key={r.number} className={css.rowPlain}>
              <CellBadge n={r.number} />
              <div className={css.repeatBody}>
                <strong className={css.repeatStrong}>{r.count}×</strong> {r.effect}
              </div>
            </div>
          ))}
        </SectionCard>
      </div>

      <SectionCard title={t('arrowsTitle')} subtitle={t('arrowsSub')}>
        <div className={css.arrowsWrap}>
          <div
            role="grid"
            aria-label={t('pythAria')}
            className={css.pythGrid}
          >
            {arrows.layout.flat().map(n => {
              const c = arrows.counts[n]
              return (
                <div
                  key={n}
                  role="gridcell"
                  aria-label={c ? t('cellTimes', { n, count: c }) : t('cellMissing', { n })}
                  className={cn(css.pythCell, c ? css.on : undefined, c > 2 ? css.many : undefined)}
                >
                  {c ? String(n).repeat(c) : n}
                </div>
              )
            })}
          </div>
          <div className={css.arrowsList}>
            {arrows.strengths.map(a => <ArrowRow key={a.name} arrow={a} tone="strength" />)}
            {arrows.weaknesses.map(a => <ArrowRow key={a.name} arrow={a} tone="weakness" />)}
            {arrows.strengths.length + arrows.weaknesses.length === 0 && (
              <p className={css.noArrows}>{t('noArrows')}</p>
            )}
          </div>
        </div>
      </SectionCard>

      {kua ? (
        <SectionCard title={t('kuaTitle', { value: kua.value, group: tg(kua.group) })} subtitle={t('kuaSub', { year: kua.solarYear })}>
          <div style={gridColumns(150)}>
            <KeyValue label={t('success')} value={kua.directions.success} />
            <KeyValue label={t('health')} value={kua.directions.health} />
            <KeyValue label={t('love')} value={kua.directions.love} />
            <KeyValue label={t('growth')} value={kua.directions.growth} />
          </div>
        </SectionCard>
      ) : (
        <p className={css.kuaHint}>
          {t('kuaHint')}
        </p>
      )}
    </div>
  )
}

function GridCell({ n, count, sources, lang }: { n: CoreNumber; count: number; sources: GridSource[]; lang: EngineLang }) {
  const t = useTranslations('numerology.grid')
  const ts = useTranslations('numerology.source')
  const present = count > 0
  const planet = getNumberProfile(n, lang).planet
  const extra = sources.filter(s => s !== 'dob').map(s => ts(s))
  const title = present
    ? t('cellPresent', { n, count, planet, extra: extra.length ? t('includes', { list: extra.join(', ') }) : '' })
    : t('cellAbsent', { n, planet })
  return (
    <div
      role="gridcell"
      title={title}
      aria-label={title}
      className={cn(css.cell, present && css.on)}
    >
      <span className={css.cellNum}>
        {present ? String(n).repeat(count) : n}
      </span>
      <span className={css.cellPlanet}>
        {planet}
      </span>
    </div>
  )
}

function ArrowRow({ arrow, tone }: { arrow: ArrowHit; tone: 'strength' | 'weakness' }) {
  const t = useTranslations('numerology.arrow')
  return (
    <div className={css.row}>
      <span className={cn(css.badge, css.badgeArrow, css[`t-${tone}`])}>
        {t(tone)}
      </span>
      <div className={css.min0}>
        <div className={css.title}>
          {arrow.name} <span className={css.muted}>({arrow.numbers.join('-')})</span>
        </div>
        <div className={css.bodyMuted}>{arrow.meaning}</div>
      </div>
    </div>
  )
}

function CellBadge({ n }: { n: CoreNumber }) {
  return (
    <span className={css.cellBadge}>
      {n}
    </span>
  )
}
