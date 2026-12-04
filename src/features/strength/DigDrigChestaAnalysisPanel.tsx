// ─────────────────────────────────────────────────────────────
//  src/features/strength/DigDrigChestaAnalysisPanel.tsx
//  Dig / Drig / Cheshta (+ Naisargika) interpretive panel
// ─────────────────────────────────────────────────────────────
'use client'

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { DashaNode, GrahaData, GrahaId, Rashi, ShadbalaResult } from '@/types/astrology'
import { GRAHA_NAMES } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI } from '@/i18n/jyotish'
import {
  analyzeDigDrigChesta,
  DIG_CLASSICAL_MIN_VIRUPAS,
  CHESTA_CLASSICAL_MIN_VIRUPAS,
  DIG_SOFT_STRONG,
  softBandColor,
  predictionToneColor,
  drigPolarityColor,
} from '@/lib/engine/digDrigChestaAnalysis'
import { PanelShell } from '@/components/ui/patterns/PanelShell'
import { BalaBreakdownViz } from '@/features/strength/BalaBreakdownViz'
import { DivergingBarList, VizCard } from '@/components/ui/viz'
import { cn } from '@/lib/ui/cn'
import css from './BalaAnalysisPanel.module.css'

type Tab = 'overview' | 'dig' | 'drig' | 'chesta' | 'naisargika'

/** Engine colour strings (softBandColor, predictionToneColor, drigPolarityColor) as tone classes. */
const TONE_CLASS: Record<string, string> = {
  'var(--teal)': css.teal,
  'var(--text-gold)': css.gold,
  'var(--text-muted)': css.muted,
  'var(--rose)': css.rose,
  'var(--amber)': css.amber,
}
const tone = (color: string): string | undefined => TONE_CLASS[color]

function Pill({ children, tone }: { children: React.ReactNode; tone?: string }) {
  return <span className={cn(css.pill, css.pillInherit, tone)}>{children}</span>
}

export function DigDrigChestaAnalysisPanel({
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
    () => analyzeDigDrigChesta(shadbala, { dashaNodes, grahas, ascRashi, lang }),
    [shadbala, dashaNodes, grahas, ascRashi, lang],
  )
  const [tab, setTab] = useState<Tab>('overview')
  const [active, setActive] = useState<GrahaId>('Su')

  if (!analysis) {
    return (
      <PanelShell
        title={t('dig.compactTitle')}
        empty={{ title: t('dig.unavailableTitle'), description: t('recalc') }}
      >
        {null}
      </PanelShell>
    )
  }

  if (compact) {
    const top = analysis.predictions.find((p) => p.topic === 'dig') ?? analysis.predictions[0]
    return (
      <div className={css.compact}>
        <div className={css.compactHead}>
          <div className="label-caps">{t('dig.compactTitle')}</div>
          <Pill>
            {t('dig.compactMeans', {
              dig: analysis.dig.meanVirupas.toFixed(0),
              drig: analysis.drig.meanVirupas.toFixed(0),
              chesta: analysis.chesta.meanVirupas.toFixed(0),
            })}
          </Pill>
        </div>
        {top && (
          <div className={css.compactTop}>
            <span className={cn(css.topTitle, tone(predictionToneColor(top.tone)))}>{top.title}: </span>
            <span className={css.secondary}>{top.text}</span>
          </div>
        )}
      </div>
    )
  }

  const digRow = analysis.dig.rows.find((r) => r.id === active)!
  const drigRow = analysis.drig.rows.find((r) => r.id === active)!
  const chestaRow = analysis.chesta.rows.find((r) => r.id === active)!

  return (
    <PanelShell title={t('dig.title')} padding="sm">
      <div className={css.root}>
        <div className={cn(css.hero, css.heroDig)}>
          <div className="label-caps">{t('dig.introLabel')}</div>
          <div className={css.introText}>
            {t('dig.intro')}
          </div>
          <div className={css.introPills}>
            <Pill tone={css.gold}>{t('dig.means', { dig: analysis.dig.meanVirupas.toFixed(0), strong: String(DIG_SOFT_STRONG) })}</Pill>
            <Pill>{t('dig.drigMean', { n: analysis.drig.meanVirupas.toFixed(1) })}</Pill>
            <Pill>{t('dig.chestaMean', { n: analysis.chesta.meanVirupas.toFixed(0) })}</Pill>
            <Pill>{t('dig.classicalPair', { dig: String(DIG_CLASSICAL_MIN_VIRUPAS), chesta: String(CHESTA_CLASSICAL_MIN_VIRUPAS) })}</Pill>
          </div>
        </div>

        <div className={css.tabs}>
          {([
            'overview',
            'dig',
            'drig',
            'chesta',
            'naisargika',
          ] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(css.tab, tab === id && css.tabOn)}
            >
              {t(`dig.tab.${id}`)}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <>
            <div className={cn(css.stats, css.statsWide)}>
              <Stat label={t('dig.strongestDig')} value={nameOf(analysis.dig.strongestId)} sub={t('vShort', { n: analysis.dig.rows.find((r) => r.id === analysis.dig.strongestId)?.virupas.toFixed(0) ?? '0' })} tone={css.teal} />
              <Stat label={t('dig.weakestDig')} value={nameOf(analysis.dig.weakestId)} sub={t('vShort', { n: analysis.dig.rows.find((r) => r.id === analysis.dig.weakestId)?.virupas.toFixed(0) ?? '0' })} tone={css.rose} />
              <Stat label={t('dig.mostPos')} value={nameOf(analysis.drig.mostPositiveId)} sub={analysis.drig.rows.find((r) => r.id === analysis.drig.mostPositiveId)?.virupas.toFixed(1) ?? ''} tone={css.teal} />
              <Stat label={t('dig.mostNeg')} value={nameOf(analysis.drig.mostNegativeId)} sub={analysis.drig.rows.find((r) => r.id === analysis.drig.mostNegativeId)?.virupas.toFixed(1) ?? ''} tone={css.rose} />
              <Stat label={t('dig.topChesta')} value={nameOf(analysis.chesta.strongestId)} sub={t('vShort', { n: analysis.chesta.rows.find((r) => r.id === analysis.chesta.strongestId)?.virupas.toFixed(0) ?? '0' })} tone={css.gold} />
            </div>

            <div className={css.modality}>
              <strong className={css.goldText}>{t('dig.modality')} </strong>
              {analysis.modality.note}
              {analysis.modality.relationshipNote ? ` ${analysis.modality.relationshipNote}` : ''}
            </div>

            {analysis.predictions.length > 0 && (
              <div>
                <div className={cn('label-caps', css.capsGap)}>{t('predictions')}</div>
                <div className={css.predictions}>
                  {analysis.predictions.map((p) => (
                    <div
                      key={p.id}
                      className={cn(css.prediction, tone(predictionToneColor(p.tone)))}
                    >
                      <div className={css.predHeadPlain}>
                        <div className={css.predTitle}>{p.title}</div>
                        <Pill tone={tone(predictionToneColor(p.tone))}>{t(`tone.${p.tone}`)}</Pill>
                      </div>
                      {(p.basedOn || p.virupas != null) && (
                        <div className={css.basedOn}>
                          {p.basedOn ?? ''}
                          {p.basedOn && p.virupas != null ? ' · ' : ''}
                          {p.virupas != null ? t('vShort', { n: Number(p.virupas).toFixed(0) }) : ''}
                        </div>
                      )}
                      <div className={css.predText}>{p.text}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {(tab === 'dig' || tab === 'drig' || tab === 'chesta') && (
          <>
            <PlanetPicker active={active} onPick={setActive} />
            <div className={css.digBox}>
              {tab === 'dig' && (
                <Detail
                  title={t('dig.detailDig', { name: nameOf(digRow.id) })}
                  band={digRow.softBand}
                  virupas={digRow.virupas}
                  classicalOk={digRow.meetsClassicalMin}
                  classicalLabel={`≥${DIG_CLASSICAL_MIN_VIRUPAS}`}
                  note={digRow.note}
                  remedy={digRow.remedy}
                />
              )}
              {tab === 'drig' && (
                <div className={css.digDetail}>
                  <div className={css.detailHead}>
                    <span className={css.bold}>{t('dig.detailDrig', { name: nameOf(drigRow.id) })}</span>
                    <Pill tone={tone(drigPolarityColor(drigRow.polarity))}>{t(`dig.polarity.${drigRow.polarity}`)}</Pill>
                  </div>
                  <div className={css.metrics}>
                    {t('dig.net', { n: drigRow.virupas.toFixed(2) })}
                    {drigRow.benefic != null ? ` · ${t('dig.helpful', { n: drigRow.benefic.toFixed(1) })}` : ''}
                    {drigRow.malefic != null ? ` · ${t('dig.difficult', { n: drigRow.malefic.toFixed(1) })}` : ''}
                  </div>
                  <div className={css.digNote}>{drigRow.note}</div>
                  <div className={css.digRemedy}>
                    <span className={css.remedyLabel}>{t('remedy')} </span>
                    <span className={css.secondary}>{drigRow.remedy}</span>
                  </div>
                </div>
              )}
              {tab === 'chesta' && (
                <Detail
                  title={t('dig.detailChesta', { name: nameOf(chestaRow.id) })}
                  band={chestaRow.softBand}
                  virupas={chestaRow.virupas}
                  classicalOk={chestaRow.meetsClassicalMin}
                  classicalLabel={`≥${CHESTA_CLASSICAL_MIN_VIRUPAS}`}
                  note={`${chestaRow.effortTheme}. ${chestaRow.note}`}
                  remedy={chestaRow.remedy}
                />
              )}
            </div>
            {tab === 'drig' ? (
              <VizCard title={t('dig.vizDrig')} caption={t('dig.caption')}>
                <DivergingBarList rows={analysis.drig.rows.map((r) => ({ key: r.id, label: nameOf(r.id), value: r.virupas }))} unit={t('unit')} />
              </VizCard>
            ) : (
              <BalaBreakdownViz
                title={tab === 'dig' ? t('dig.vizDig') : t('dig.vizChesta')}
                rows={(tab === 'dig' ? analysis.dig.rows : analysis.chesta.rows).map((r) => ({ ...r, name: nameOf(r.id) }))}
                classicalMin={tab === 'dig' ? DIG_CLASSICAL_MIN_VIRUPAS : CHESTA_CLASSICAL_MIN_VIRUPAS}
                activeId={active}
              />
            )}
            <ScoreTable
              rows={
                tab === 'dig'
                  ? analysis.dig.rows.map((r) => ({ id: r.id, name: nameOf(r.id), v: r.virupas, tag: t(`dig.band.${r.softBand}`), tone: tone(softBandColor(r.softBand)) }))
                  : tab === 'drig'
                    ? analysis.drig.rows.map((r) => ({ id: r.id, name: nameOf(r.id), v: r.virupas, tag: t(`dig.polarity.${r.polarity}`), tone: tone(drigPolarityColor(r.polarity)) }))
                    : analysis.chesta.rows.map((r) => ({ id: r.id, name: nameOf(r.id), v: r.virupas, tag: t(`dig.band.${r.softBand}`), tone: tone(softBandColor(r.softBand)) }))
              }
            />
          </>
        )}

        {tab === 'naisargika' && (
          <div>
            <div className={css.naisNote}>
              {analysis.naisargika.note}
            </div>
            <div className={css.naisViz}>
              <BalaBreakdownViz title={t('dig.vizNais')} rows={analysis.naisargika.rows.map((r) => ({ ...r, name: nameOf(r.id) }))} />
            </div>
            <table className={css.table}>
              <thead>
                <tr className={css.headRow}>
                  <th className={cn(css.th, css.thLeft)}>{t('rank')}</th>
                  <th className={cn(css.th, css.thLeft)}>{t('planet')}</th>
                  <th className={css.th}>{t('virupas')}</th>
                </tr>
              </thead>
              <tbody>
                {analysis.naisargika.rows.map((r) => (
                  <tr key={r.id} className={css.row}>
                    <td className={cn(css.td, css.bold)}>#{r.rank}</td>
                    <td className={css.td}>{nameOf(r.id)}</td>
                    <td className={cn(css.td, css.right, css.mono)}>{r.virupas.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className={css.footnote}>
          {t('dig.footnote', {
            dig: String(DIG_CLASSICAL_MIN_VIRUPAS),
            chesta: String(CHESTA_CLASSICAL_MIN_VIRUPAS),
            strong: String(DIG_SOFT_STRONG),
          })}
        </div>
      </div>
    </PanelShell>
  )
}

function Stat({
  label,
  value,
  sub,
  tone,
}: {
  label: string
  value: string
  sub: string
  tone: string
}) {
  return (
    <div className={css.stat}>
      <div className={css.statLabel}>{label}</div>
      <div className={cn(css.statValue, css.tc, tone)}>{value}</div>
      <div className={cn(css.statMeta, css.mono)}>{sub}</div>
    </div>
  )
}

function PlanetPicker({ active, onPick }: { active: GrahaId; onPick: (id: GrahaId) => void }) {
  const { hi } = useLang()
  const ids: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
  return (
    <div className={css.planets}>
      {ids.map((id) => {
        const on = active === id
        return (
          <button
            key={id}
            type="button"
            onClick={() => onPick(id)}
            className={cn(css.digPlanet, on && css.digPlanetOn)}
          >
            {hi ? GRAHA_HI[id] : id}
          </button>
        )
      })}
    </div>
  )
}

function Detail({
  title,
  band,
  virupas,
  classicalOk,
  classicalLabel,
  note,
  remedy,
}: {
  title: string
  band: 'strong' | 'baseline' | 'weak'
  virupas: number
  classicalOk: boolean
  classicalLabel: string
  note: string
  remedy: string
}) {
  const t = useTranslations('chartTools.shadbala.analysis')
  return (
    <div className={css.digDetail}>
      <div className={css.detailHead}>
        <span className={css.bold}>{title}</span>
        <Pill tone={tone(softBandColor(band))}>{t(`dig.band.${band}`)}</Pill>
        {classicalOk ? <Pill tone={css.teal}>{classicalLabel}</Pill> : <Pill tone={css.rose}>{t('belowFloor')}</Pill>}
      </div>
      <div className={css.metrics}>
        {t('dig.metrics', { v: virupas.toFixed(1), r: (virupas / 60).toFixed(3) })}
      </div>
      <div className={css.digNote}>{note}</div>
      <div className={css.digRemedy}>
        <span className={css.remedyLabel}>{t('remedy')} </span>
        <span className={css.secondary}>{remedy}</span>
      </div>
    </div>
  )
}

function ScoreTable({
  rows,
}: {
  rows: Array<{ id: string; name: string; v: number; tag: string; tone?: string }>
}) {
  const t = useTranslations('chartTools.shadbala.analysis')
  return (
    <div className={css.scroll}>
      <table className={css.table}>
        <thead>
          <tr className={css.headRow}>
            <th className={cn(css.th, css.thLeft)}>{t('planet')}</th>
            <th className={css.th}>{t('virupas')}</th>
            <th className={css.th}>{t('read')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={css.row}>
              <td className={cn(css.td, css.bold)}>{r.name}</td>
              <td className={cn(css.td, css.right, css.mono)}>{r.v.toFixed(1)}</td>
              <td className={cn(css.td, css.right, css.bold, css.tc, r.tone)}>{r.tag}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
