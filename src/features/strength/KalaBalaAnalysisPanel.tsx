// ─────────────────────────────────────────────────────────────
//  src/features/strength/KalaBalaAnalysisPanel.tsx
//  Kaal Bala (temporal / time-luck strength) interpretive panel
// ─────────────────────────────────────────────────────────────
'use client'

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { DashaNode, GrahaData, GrahaId, Rashi, ShadbalaResult } from '@/types/astrology'
import { GRAHA_NAMES } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI } from '@/i18n/jyotish'
import {
  analyzeKalaBala,
  KALA_CLASSICAL_MIN_VIRUPAS,
  KALA_SOFT_BASELINE,
  KALA_SOFT_STABLE,
  kalaPredictionToneColor,
  kalaSoftBandColor,
  type KalaPlanetAnalysis,
} from '@/lib/engine/kalaBalaAnalysis'
import { PanelShell } from '@/components/ui/patterns/PanelShell'
import { BalaBreakdownViz } from '@/features/strength/BalaBreakdownViz'
import { cn } from '@/lib/ui/cn'
import css from './BalaAnalysisPanel.module.css'

const ORDER: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']

/** Tone class for a colour the engine picks (kalaSoftBandColor, kalaPredictionToneColor). */
const TONE_CLASS: Record<string, string> = {
  'var(--teal)': css.teal,
  'var(--text-gold)': css.gold,
  'var(--text-muted)': css.muted,
  'var(--rose)': css.rose,
  'var(--amber)': css.amber,
}
const tone = (color: string): string | undefined => TONE_CLASS[color]

function profileTone(profile: string): string {
  if (profile === 'stable') return css.teal
  if (profile === 'weak') return css.rose
  return css.gold
}

function Pill({ children, tone }: { children: React.ReactNode; tone?: string }) {
  return <span className={cn(css.pill, tone)}>{children}</span>
}

function PlanetDetail({ row, name }: { row: KalaPlanetAnalysis; name: string }) {
  const t = useTranslations('chartTools.shadbala.analysis')
  const parts = [
    ['natha', row.breakdown?.natha],
    ['paksha', row.breakdown?.paksha],
    ['tribhaga', row.breakdown?.tribhaga],
    ['vaara', row.breakdown?.vaara],
    ['hora', row.breakdown?.hora],
    ['maasa', row.breakdown?.maasa],
    ['varsha', row.breakdown?.varsha],
    ['ayana', row.breakdown?.ayana],
  ] as const
  return (
    <div className={css.detail}>
      <div className={css.detailHead}>
        <span className={css.detailName}>{name}</span>
        <Pill tone={tone(kalaSoftBandColor(row.softBand))}>{t(`kala.band.${row.softBand}`)}</Pill>
        {row.meetsClassicalMin ? (
          <Pill tone={css.teal}>{t('kala.classicalOk', { n: String(KALA_CLASSICAL_MIN_VIRUPAS) })}</Pill>
        ) : (
          <Pill tone={css.rose}>{t('kala.belowN', { n: String(KALA_CLASSICAL_MIN_VIRUPAS) })}</Pill>
        )}
      </div>
      <div className={css.metrics}>
        {t('kala.metrics', {
          v: row.virupas.toFixed(1),
          r: row.rupas.toFixed(3),
          pct: (row.classicalRatio * 100).toFixed(0),
          min: String(KALA_CLASSICAL_MIN_VIRUPAS),
        })}
      </div>
      {row.themes.length > 0 && (
        <div className={css.themes}>{t('kala.themes', { list: row.themes.join(' · ') })}</div>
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
        <div className={css.parts}>
          {parts.map(([key, val]) => (
            <div key={key} className={css.part}>
              <div className={css.partLabel}>{t(`kala.part.${key}`)}</div>
              <div className={css.partValue}>{(val ?? 0).toFixed(1)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function KalaBalaAnalysisPanel({
  shadbala,
  dashaNodes,
  grahas,
  ascRashi,
  compact = false,
}: {
  shadbala: ShadbalaResult
  dashaNodes?: DashaNode[]
  grahas?: GrahaData[]
  ascRashi?: Rashi
  compact?: boolean
}) {
  const t = useTranslations('chartTools.shadbala.analysis')
  const { lang, hi } = useLang()
  const nameOf = (id: string) => (hi && id in GRAHA_HI ? GRAHA_HI[id as GrahaId] : (GRAHA_NAMES[id as GrahaId] ?? id))
  const analysis = useMemo(
    () => analyzeKalaBala(shadbala, { dashaNodes, grahas, ascRashi, lang }),
    [shadbala, dashaNodes, grahas, ascRashi, lang],
  )
  const [active, setActive] = useState<GrahaId>('Su')

  if (!analysis) {
    return (
      <PanelShell
        title={t('kala.title')}
        empty={{ title: t('kala.unavailableTitle'), description: t('recalc') }}
      >
        {null}
      </PanelShell>
    )
  }

  const activeRow = analysis.rows.find((r) => r.id === active) ?? analysis.rows[0]

  if (compact) {
    const top =
      analysis.predictions.find((p) => p.topic === 'job_vs_business') ??
      analysis.predictions.find((p) => p.topic === 'career') ??
      analysis.predictions[0]
    return (
      <div className={css.compact}>
        <div className={css.compactHead}>
          <div className="label-caps">{t('kala.profileLabel')}</div>
          <div className={css.compactPills}>
            <Pill tone={profileTone(analysis.profile)}>{t(`kala.profile.${analysis.profile}`)}</Pill>
            <Pill>{t(`kala.career.${analysis.careerPath}`)}</Pill>
          </div>
        </div>
        <div className={css.compactSummary}>{analysis.summary}</div>
        {top && (
          <div className={css.compactTop}>
            <span className={cn(css.topTitle, tone(kalaPredictionToneColor(top.tone)))}>{top.title}: </span>
            <span className={css.secondary}>{top.text}</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <PanelShell title={t('kala.title')} padding="sm">
      <div className={css.root}>
        <div className={css.hero}>
          <div className={css.heroHead}>
            <div>
              <div className="label-caps">{t('kala.timeLuck')}</div>
              <div className={cn(css.heroLine, profileTone(analysis.profile))}>
                {t('meanLine', { profile: t(`kala.profile.${analysis.profile}`), n: analysis.meanVirupas.toFixed(0) })}
              </div>
            </div>
            <div className={css.heroPills}>
              <Pill tone={css.gold}>{t(`kala.career.${analysis.careerPath}`)}</Pill>
              <Pill>{t('kala.softGe', { n: String(KALA_SOFT_STABLE) })}</Pill>
              <Pill>{t('kala.baselineN', { n: String(KALA_SOFT_BASELINE) })}</Pill>
              <Pill>{t('kala.classicalN', { n: String(KALA_CLASSICAL_MIN_VIRUPAS) })}</Pill>
            </div>
          </div>
          <div className={css.profileNote}>{analysis.profileNote}</div>
          <div className={css.goldenRule}>
            {analysis.goldenRule}
          </div>
        </div>

        <div className={css.stats}>
          <div className={css.stat}>
            <div className={css.statLabel}>{t('kala.strongest')}</div>
            <div className={cn(css.statValue, css.teal, css.tc)}>{nameOf(analysis.strongestId)}</div>
            <div className={cn(css.statMeta, css.mono)}>
              {t('vShort', { n: analysis.rows.find((r) => r.id === analysis.strongestId)?.virupas.toFixed(0) ?? '0' })}
            </div>
          </div>
          <div className={css.stat}>
            <div className={css.statLabel}>{t('kala.weakest')}</div>
            <div className={cn(css.statValue, css.rose, css.tc)}>{nameOf(analysis.weakestId)}</div>
            <div className={cn(css.statMeta, css.mono)}>
              {t('vShort', { n: analysis.rows.find((r) => r.id === analysis.weakestId)?.virupas.toFixed(0) ?? '0' })}
            </div>
          </div>
          <div className={css.stat}>
            <div className={css.statLabel}>{t('kala.spread')}</div>
            <div className={css.statValue}>{analysis.spreadVirupas.toFixed(0)}</div>
            <div className={css.statMeta}>{t('weakN', { n: String(analysis.dipCount) })}</div>
          </div>
        </div>

        {analysis.predictions.length > 0 && (
          <div>
            <div className={cn('label-caps', css.capsGap)}>{t('predictions')}</div>
            <div className={css.predictions}>
              {analysis.predictions.map((p) => (
                <div key={p.id} className={cn(css.prediction, tone(kalaPredictionToneColor(p.tone)))}>
                  <div className={css.predHead}>
                    <div className={css.predTitle}>{p.title}</div>
                    <Pill tone={tone(kalaPredictionToneColor(p.tone))}>{t(`tone.${p.tone}`)}</Pill>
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

        {(analysis.dasha.previous || analysis.dasha.current || analysis.dasha.next) && (
          <div className={css.cues}>
            {([analysis.dasha.previous, analysis.dasha.current, analysis.dasha.next] as const)
              .filter(Boolean)
              .map((cue) => (
                <div key={cue!.role} className={css.cue}>
                  <div className={css.cueHead}>
                    <div className="label-caps">
                      {cue!.role === 'previous' ? t('prevMd') : cue!.role === 'current' ? t('currentMd') : t('nextMd')}
                    </div>
                    <Pill tone={tone(kalaSoftBandColor(cue!.softBand))}>{t(`kala.band.${cue!.softBand}`)}</Pill>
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

        {analysis.drains.some((d) => d.active) && (
          <div className={css.drains}>
            <div className={cn('label-caps', css.capsGapTight)}>
              {t('kala.drain', { planet: nameOf(analysis.dasha.current?.scoredId ?? analysis.dasha.next?.scoredId ?? analysis.weakestId) })}
            </div>
            <div className={css.drainList}>
              {analysis.drains
                .filter((d) => d.active)
                .map((d) => (
                  <div key={d.varga} className={css.drain}>
                    <strong>{d.label}:</strong> {d.detail}
                  </div>
                ))}
            </div>
          </div>
        )}

        <div>
          <div className={cn('label-caps', css.capsGap)}>{t('kala.perPlanet')}</div>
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
                  <div className={cn(css.planetV, tone(kalaSoftBandColor(row.softBand)))}>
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
          title={t('kala.vizTitle')}
          rows={analysis.rows.map((r) => ({ ...r, name: nameOf(r.id) }))}
          classicalMin={KALA_CLASSICAL_MIN_VIRUPAS}
          activeId={activeRow?.id}
          breakdown={activeRow?.breakdown}
          breakdownLabels={{
            natha: t('kala.part.natha'),
            paksha: t('kala.part.paksha'),
            tribhaga: t('kala.part.tribhaga'),
            vaara: t('kala.part.vaara'),
            hora: t('kala.part.hora'),
            maasa: t('kala.part.maasa'),
            varsha: t('kala.part.varsha'),
            ayana: t('kala.part.ayana'),
          }}
        />

        <div className={css.scroll}>
          <table className={css.table}>
            <thead>
              <tr className={css.headRow}>
                <th className={cn(css.th, css.thLeft)}>{t('planet')}</th>
                <th className={css.th}>{t('virupas')}</th>
                <th className={css.th}>{t('soft')}</th>
                <th className={css.th}>{t('kala.vsN', { n: String(KALA_CLASSICAL_MIN_VIRUPAS) })}</th>
              </tr>
            </thead>
            <tbody>
              {analysis.rows.map((r) => (
                <tr key={r.id} className={css.row}>
                  <td className={cn(css.td, css.bold)}>{nameOf(r.id)}</td>
                  <td className={cn(css.td, css.right, css.mono)}>{r.virupas.toFixed(1)}</td>
                  <td className={cn(css.td, css.right, css.bold, css.tc, tone(kalaSoftBandColor(r.softBand)))}>
                    {t(`kala.band.${r.softBand}`)}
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
          {t('kala.footnote', { min: String(KALA_CLASSICAL_MIN_VIRUPAS) })}
        </div>
      </div>
    </PanelShell>
  )
}
