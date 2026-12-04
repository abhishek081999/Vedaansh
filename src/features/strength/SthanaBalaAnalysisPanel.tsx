// ─────────────────────────────────────────────────────────────
//  src/features/strength/SthanaBalaAnalysisPanel.tsx
//  Sthana Bala (positional / space strength) interpretive panel
// ─────────────────────────────────────────────────────────────
'use client'

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { DashaNode, GrahaData, GrahaId, ShadbalaResult } from '@/types/astrology'
import { GRAHA_NAMES } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI } from '@/i18n/jyotish'
import {
  analyzeSthanaBala,
  STHANA_CLASSICAL_MIN_VIRUPAS,
  STHANA_SATURN_USABLE,
  STHANA_SOFT_ABOVE_AVG,
  STHANA_SOFT_BASELINE,
  sthanaSoftBandColor,
  type SthanaPlanetAnalysis,
} from '@/lib/engine/sthanaBalaAnalysis'
import { PanelShell } from '@/components/ui/patterns/PanelShell'
import { BalaBreakdownViz } from '@/features/strength/BalaBreakdownViz'
import { cn } from '@/lib/ui/cn'
import css from './BalaAnalysisPanel.module.css'

const ORDER: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']

/** Tone class for a colour sthanaSoftBandColor picks. */
const TONE_CLASS: Record<string, string> = {
  'var(--teal)': css.teal,
  'var(--text-gold)': css.gold,
  'var(--text-muted)': css.muted,
  'var(--rose)': css.rose,
  'var(--amber)': css.amber,
}
const bandTone = (color: string): string | undefined => TONE_CLASS[color]

function profileTone(profile: string): string {
  if (profile === 'above_average') return css.teal
  if (profile === 'struggling') return css.rose
  return css.gold
}

function predictionTone(tone: string): string {
  if (tone === 'favorable') return css.teal
  if (tone === 'supportive') return css.gold
  if (tone === 'caution') return css.rose
  return css.amber
}

function Pill({ children, tone }: { children: React.ReactNode; tone?: string }) {
  return <span className={cn(css.pill, tone)}>{children}</span>
}

function PlanetDetail({ row, name }: { row: SthanaPlanetAnalysis; name: string }) {
  const t = useTranslations('chartTools.shadbala.analysis')
  const parts = [
    ['uccha', row.breakdown?.uccha],
    ['saptavargaja', row.breakdown?.saptavargaja],
    ['ojhayugma', row.breakdown?.ojhayugma],
    ['kendradi', row.breakdown?.kendradi],
    ['drekkana', row.breakdown?.drekkana],
  ] as const
  return (
    <div className={css.detail}>
      <div className={css.detailHead}>
        <span className={css.detailName}>{name}</span>
        <Pill tone={bandTone(sthanaSoftBandColor(row.softBand))}>{t(`sthana.band.${row.softBand}`)}</Pill>
        {row.meetsClassicalMin ? (
          <Pill tone={css.teal}>{t('sthana.classicalOk', { n: String(STHANA_CLASSICAL_MIN_VIRUPAS) })}</Pill>
        ) : (
          <Pill tone={css.rose}>{t('sthana.belowN', { n: String(STHANA_CLASSICAL_MIN_VIRUPAS) })}</Pill>
        )}
        {row.id === 'Sa' && row.virupas >= STHANA_SATURN_USABLE && row.virupas < STHANA_SOFT_ABOVE_AVG ? (
          <Pill tone={css.amber}>{t('sthana.saturnUsable', { n: String(STHANA_SATURN_USABLE) })}</Pill>
        ) : null}
      </div>
      <div className={css.metrics}>
        {t('sthana.metrics', {
          v: row.virupas.toFixed(1),
          r: row.rupas.toFixed(3),
          pct: (row.classicalRatio * 100).toFixed(0),
          min: String(STHANA_CLASSICAL_MIN_VIRUPAS),
        })}
      </div>
      {row.spaceThemes.length > 0 && (
        <div className={css.themes}>
          {t('sthana.spaceThemes', { list: row.spaceThemes.join(' · ') })}
        </div>
      )}
      {row.bodyCue && (
        <div className={css.bodyCue}>
          {row.bodyCue}
        </div>
      )}
      <div className={css.remedy}>
        <span className={css.remedyLabel}>{t('remedyFocus')} </span>
        {row.remedy}
      </div>
      {row.breakdown && (
        <div className={cn(css.parts, css.partsWide)}>
          {parts.map(([key, val]) => (
            <div key={key} className={css.part}>
              <div className={css.partLabel}>{t(`sthana.part.${key}`)}</div>
              <div className={css.partValue}>{(val ?? 0).toFixed(1)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function SthanaBalaAnalysisPanel({
  shadbala,
  dashaNodes,
  grahas,
  compact = false,
}: {
  shadbala: ShadbalaResult
  dashaNodes?: DashaNode[]
  grahas?: GrahaData[]
  compact?: boolean
}) {
  const t = useTranslations('chartTools.shadbala.analysis')
  const { lang, hi } = useLang()
  const nameOf = (id: string) => (hi && id in GRAHA_HI ? GRAHA_HI[id as GrahaId] : (GRAHA_NAMES[id as GrahaId] ?? id))
  const analysis = useMemo(
    () => analyzeSthanaBala(shadbala, { dashaNodes, grahas, lang }),
    [shadbala, dashaNodes, grahas, lang],
  )
  const [active, setActive] = useState<GrahaId>('Su')

  if (!analysis) {
    return (
      <PanelShell
        title={t('sthana.title')}
        empty={{ title: t('sthana.unavailableTitle'), description: t('recalc') }}
      >
        {null}
      </PanelShell>
    )
  }

  const activeRow = analysis.rows.find((r) => r.id === active) ?? analysis.rows[0]

  if (compact) {
    const topPred = analysis.predictions.find((p) => p.topic === 'career') ?? analysis.predictions[0]
    return (
      <div className={css.compact}>
        <div className={css.compactHead}>
          <div className="label-caps">{t('sthana.profileLabel')}</div>
          <Pill tone={profileTone(analysis.profile)}>{t(`sthana.profile.${analysis.profile}`)}</Pill>
        </div>
        <div className={css.compactSummary}>{analysis.summary}</div>
        {topPred && (
          <div className={cn(css.compactTop, css.tc, predictionTone(topPred.tone))}>
            <span className={css.bold}>{topPred.title}: </span>
            <span className={css.secondary}>{topPred.text}</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <PanelShell title={t('sthana.title')} padding="sm">
      <div className={css.root}>
        <div className={cn(css.hero, css.heroSthana)}>
          <div className={css.heroHead}>
            <div>
              <div className="label-caps">{t('sthana.lifetime')}</div>
              <div className={cn(css.heroLine, profileTone(analysis.profile))}>
                {t('meanLine', { profile: t(`sthana.profile.${analysis.profile}`), n: analysis.meanVirupas.toFixed(0) })}
              </div>
            </div>
            <div className={css.heroPills}>
              <Pill>{t('sthana.softGe', { n: String(STHANA_SOFT_ABOVE_AVG) })}</Pill>
              <Pill>{t('sthana.baselineN', { n: String(STHANA_SOFT_BASELINE) })}</Pill>
              <Pill>{t('sthana.classicalN', { n: String(STHANA_CLASSICAL_MIN_VIRUPAS) })}</Pill>
            </div>
          </div>
          <div className={css.profileNote}>{analysis.profileNote}</div>
          <div className={css.heroSummary}>{analysis.summary}</div>
        </div>

        <div className={cn(css.stats, css.statsWide)}>
          <div className={css.stat}>
            <div className={css.statLabel}>{t('sthana.strongest')}</div>
            <div className={cn(css.statValue, css.teal, css.tc)}>{nameOf(analysis.strongestId)}</div>
            <div className={cn(css.statMeta, css.mono)}>
              {t('vShort', { n: analysis.rows.find((r) => r.id === analysis.strongestId)?.virupas.toFixed(0) ?? '0' })}
            </div>
          </div>
          <div className={css.stat}>
            <div className={css.statLabel}>{t('sthana.weakest')}</div>
            <div className={cn(css.statValue, css.rose, css.tc)}>{nameOf(analysis.weakestId)}</div>
            <div className={cn(css.statMeta, css.mono)}>
              {t('vShort', { n: analysis.rows.find((r) => r.id === analysis.weakestId)?.virupas.toFixed(0) ?? '0' })}
            </div>
          </div>
          <div className={css.stat}>
            <div className={css.statLabel}>{t('sthana.range')}</div>
            <div className={css.statValue}>
              {analysis.minVirupas.toFixed(0)}–{analysis.maxVirupas.toFixed(0)}
            </div>
            <div className={css.statMeta}>{t('weakN', { n: String(analysis.dipCount) })}</div>
          </div>
        </div>

        {analysis.predictions.length > 0 && (
          <div>
            <div className={cn('label-caps', css.capsGap)}>{t('predictions')}</div>
            <div className={css.predictions}>
              {analysis.predictions.map((p) => (
                <div key={p.id} className={cn(css.prediction, predictionTone(p.tone))}>
                  <div className={css.predHead}>
                    <div className={css.predTitle}>{p.title}</div>
                    <Pill tone={predictionTone(p.tone)}>{t(`tone.${p.tone}`)}</Pill>
                  </div>
                  {(p.basedOn || p.virupas != null) && (
                    <div className={css.basedOn}>
                      {p.basedOn ?? ''}
                      {p.basedOn && p.virupas != null ? ' · ' : ''}
                      {p.virupas != null ? t('vShort', { n: p.virupas.toFixed(0) }) : ''}
                    </div>
                  )}
                  <div className={css.predText}>
                    {p.text}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(analysis.dasha.current || analysis.dasha.next) && (
          <div className={cn(css.cues, css.cuesWide)}>
            {[analysis.dasha.current, analysis.dasha.next].filter(Boolean).map((cue) => (
              <div key={cue!.role} className={css.cue}>
                <div className={css.cueHead}>
                  <div className="label-caps">{cue!.role === 'current' ? t('currentMd') : t('nextMd')}</div>
                  <Pill tone={bandTone(sthanaSoftBandColor(cue!.softBand))}>{t(`sthana.band.${cue!.softBand}`)}</Pill>
                </div>
                <div className={css.cueLord}>
                  {nameOf(cue!.lord)}
                  {cue!.viaDispositor && cue!.scoredId ? (
                    <span className={css.via}> → {nameOf(cue!.scoredId)}</span>
                  ) : null}
                </div>
                {cue!.virupas != null && (
                  <div className={css.cueV}>
                    {t('virupasN', { n: cue!.virupas.toFixed(0) })}
                  </div>
                )}
                <div className={css.cueNote}>
                  {cue!.note}
                </div>
              </div>
            ))}
          </div>
        )}

        <div>
          <div className={cn('label-caps', css.capsGap)}>{t('sthana.perPlanet')}</div>
          <div className={css.planets}>
            {ORDER.map((id) => {
              const row = analysis.rows.find((r) => r.id === id)!
              const on = active === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActive(id)}
                  className={cn(css.planet, on && css.planetOn)}
                >
                  <div className={css.planetId}>{hi ? GRAHA_HI[id] : id}</div>
                  <div className={cn(css.planetV, bandTone(sthanaSoftBandColor(row.softBand)))}>
                    {row.virupas.toFixed(0)}
                  </div>
                </button>
              )
            })}
          </div>
          <div className={css.detailBox}>
            {activeRow ? <PlanetDetail row={activeRow} name={nameOf(activeRow.id)} /> : null}
          </div>
        </div>

        <BalaBreakdownViz
          title={t('sthana.vizTitle')}
          rows={analysis.rows.map((r) => ({ ...r, name: nameOf(r.id) }))}
          classicalMin={STHANA_CLASSICAL_MIN_VIRUPAS}
          activeId={activeRow?.id}
          breakdown={activeRow?.breakdown}
          breakdownLabels={{
            uccha: t('sthana.part.uccha'),
            saptavargaja: t('sthana.part.saptavargaja'),
            ojhayugma: t('sthana.part.ojhayugma'),
            kendradi: t('sthana.part.kendradi'),
            drekkana: t('sthana.part.drekkana'),
          }}
        />

        <div className={css.scroll}>
          <table className={css.table}>
            <thead>
              <tr className={css.headRow}>
                <th className={cn(css.th, css.thLeft)}>{t('planet')}</th>
                <th className={css.th}>{t('virupas')}</th>
                <th className={css.th}>{t('soft')}</th>
                <th className={css.th}>{t('sthana.vsN', { n: String(STHANA_CLASSICAL_MIN_VIRUPAS) })}</th>
              </tr>
            </thead>
            <tbody>
              {analysis.rows.map((r) => (
                <tr key={r.id} className={css.row}>
                  <td className={cn(css.td, css.bold)}>{nameOf(r.id)}</td>
                  <td className={cn(css.td, css.right, css.mono)}>{r.virupas.toFixed(1)}</td>
                  <td className={cn(css.td, css.right, css.bold, css.tc, bandTone(sthanaSoftBandColor(r.softBand)))}>
                    {t(`sthana.band.${r.softBand}`)}
                  </td>
                  <td className={cn(css.td, css.right, css.mono, css.tc, r.meetsClassicalMin ? css.teal : css.rose)}>
                    {(r.classicalRatio * 100).toFixed(0)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={css.footnote}>
          {t('sthana.footnote', { min: String(STHANA_CLASSICAL_MIN_VIRUPAS) })}
        </div>
      </div>
    </PanelShell>
  )
}
