'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/milan/MilanDeepAnalysisPanel.tsx
//  Stage 2–3 Kundali Milan: psychology, D1/D9, Venus–Mars, houses
// ─────────────────────────────────────────────────────────────

import React, { useMemo } from 'react'
import { useLang } from '@/i18n/useLang'
import { useTranslations } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import type { AshtakootResult } from '@/lib/engine/ashtakoot'
import { analyzeMilanDeep } from '@/lib/engine/milanDeepAnalysis'
import { MilanDashaTimeline, MilanGunaRing } from '@/features/milan/MilanVisuals'
import { cn } from '@/lib/ui/cn'
import styles from './MilanDeepAnalysisPanel.module.css'

const TONE: Record<string, string> = {
  supportive: 'var(--teal)',
  caution: 'var(--rose)',
  mixed: 'var(--text-gold)',
}

interface Props {
  chartA: ChartOutput
  chartB: ChartOutput
  ashtakoot: AshtakootResult
}

export function MilanDeepAnalysisPanel({ chartA, chartB, ashtakoot }: Props) {
  const { lang } = useLang()
  const t = useTranslations('relationshipMarriage.compareMil.deep')
  const deep = useMemo(() => analyzeMilanDeep(chartA, chartB, lang), [chartA, chartB, lang])

  const kootas = [
    { key: 'Varna', s: ashtakoot.varna },
    { key: 'Vashya', s: ashtakoot.vashya },
    { key: 'Tara', s: ashtakoot.tara },
    { key: 'Yoni', s: ashtakoot.yoni },
    { key: 'Maitri', s: ashtakoot.maitri },
    { key: 'Gana', s: ashtakoot.gana },
    { key: 'Bhakoot', s: ashtakoot.bhakoot },
    { key: 'Nadi', s: ashtakoot.nadi },
  ] as const

  const finding = (f: { id: string; tone: string; title: string; detail: string }) => (
    <div key={f.id} className={styles.finding} style={{ borderLeftColor: TONE[f.tone] }}>
      <strong style={{ color: TONE[f.tone] }}>{f.title}:</strong> {f.detail}
    </div>
  )

  return (
    <div className={styles.root}>
      {/* Eligibility + disclaimer */}
      <div
        className={cn('card', styles.padWide)}
        style={{
          borderLeft: `4px solid ${
            ashtakoot.eligibility.band === 'ideal' ? 'var(--teal)' :
            ashtakoot.eligibility.band === 'above_ideal' ? 'var(--text-gold)' : 'var(--rose)'
          }`,
        }}
      >
        <div className={cn('label-caps', styles.caps62, styles.capsSpaced)}>
          {t('stage1Caps')}
        </div>
        <div className={styles.eligibility}>
          {ashtakoot.eligibility.label}
          <span className={styles.score}>
            {' '}· {ashtakoot.total}/36
          </span>
        </div>
        <p className={styles.lead}>
          {ashtakoot.eligibility.detail}
        </p>
        <p className={styles.disclaimer}>
          {ashtakoot.disclaimer}
        </p>
      </div>

      <MilanGunaRing ashtakoot={ashtakoot} />

      {/* Three layers */}
      <div className={styles.grid220}>
        {([
          [t('psychology'), ashtakoot.layers.psychology],
          [t('energy'), ashtakoot.layers.energy],
          [t('sharedPath'), ashtakoot.layers.karma],
        ] as const).map(([t, d]) => (
          <div key={t} className={cn('card', styles.pad1)}>
            <div className={cn('label-caps', styles.caps60, styles.capsGold)}>{t}</div>
            <p className={styles.layerText}>{d}</p>
          </div>
        ))}
      </div>

      {/* Per-koota insight */}
      <div className={cn('card', styles.flush)}>
        <div className={styles.kootaHead}>
          <h3 className={cn('label-caps', styles.h3Caps)}>{t('kootaTitle')}</h3>
        </div>
        <div className={styles.kootaList}>
          {kootas.map(({ key, s }, i) => (
            <div
              key={key}
              className={cn(styles.koota, i % 2 !== 0 && styles.kootaAlt, i === kootas.length - 1 && styles.kootaLast)}
            >
              <div className={styles.kootaTop}>
                <div>
                  <span className={styles.bold}>{key}</span>
                  <span className={styles.kootaMeaning}>{s.meaning}</span>
                </div>
                <div className={cn(styles.kootaPoints, s.points === 0 && styles.kootaZero)}>
                  {s.points}/{s.max}
                </div>
              </div>
              <p className={styles.kootaInsight}>{s.insight}</p>
              {s.notes && s.notes.length > 0 && (
                <ul className={styles.notes}>
                  {s.notes.map(n => <li key={n}>{n}</li>)}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Stage 2–3 overall */}
      <div className={cn('card', styles.padWide)}>
        <div className={cn('label-caps', styles.caps62, styles.capsGold)}>{t('beyond')}</div>
        <h3 className={styles.stageLabel}>{deep.overall.stageLabel}</h3>
        <p className={styles.summary}>{deep.overall.summary}</p>
        <div className={styles.chips}>
          <span className={styles.chemistry}>
            {t('chemistry', { score: deep.stage3.chemistryScore, label: deep.stage3.chemistryLabel })}
          </span>
        </div>
      </div>

      <MilanDashaTimeline chartA={chartA} chartB={chartB} dashaPair={deep.dashaPair} />

      {/* Stage 3 Venus–Mars */}
      <div className={cn('card', styles.pad125)}>
        <h3 className={cn('label-caps', styles.h3Caps, styles.h3Mb1)}>{t('stage3Title')}</h3>
        <div className={cn(styles.grid240, styles.grid240Tight)}>
          {deep.stage3.venusMars.map((l, i) => (
            <div
              key={`${l.from}-${l.to}-${i}`}
              className={styles.link}
              style={{ border: `1px solid ${TONE[l.tone]}33`, background: `${TONE[l.tone]}08` }}
            >
              <div className={styles.linkPair}>{l.from} → {l.to}</div>
              <div className={styles.linkLabel} style={{ color: TONE[l.tone] }}>{l.label}</div>
            </div>
          ))}
        </div>
        <p className={styles.marsNote}>
          {deep.stage3.marsNakTara.detail}
        </p>
        <div className={styles.findings}>
          {deep.stage3.findings.map(finding)}
        </div>
      </div>

      {/* Stage 2 houses + rotation */}
      <div className={cn('card', styles.pad125)}>
        <h3 className={cn('label-caps', styles.h3Caps, styles.h3Mb75)}>{t('stage2Title')}</h3>
        <p className={styles.para}>{deep.stage2.d1Summary}</p>
        {deep.stage2.d9Summary && (
          <p className={styles.para}>{deep.stage2.d9Summary}</p>
        )}
        <div className={styles.scrollX}>
          <table className={styles.table}>
            <thead>
              <tr className={styles.headRow}>
                <th className={cn(styles.cell, styles.cMuted)}>{t('house')}</th>
                <th className={cn(styles.cell, styles.cGold)}>{chartA.meta.name}</th>
                <th className={cn(styles.cell, styles.cAccent)}>{chartB.meta.name}</th>
                <th className={cn(styles.cell, styles.cMuted)}>{t('match')}</th>
              </tr>
            </thead>
            <tbody>
              {deep.stage2.houseAfflictions.map(h => (
                <tr key={h.house} className={styles.rowLine}>
                  <td className={styles.cell}>
                    <div className={styles.bold}>House {h.house}</div>
                    <div className={styles.houseName}>{h.name}</div>
                  </td>
                  <td className={cn(styles.cell, h.personAAfflicted ? styles.cRose : styles.cTeal)}>
                    {h.personAAfflicted ? t('strained') : t('clear')}
                  </td>
                  <td className={cn(styles.cell, h.personBAfflicted ? styles.cRose : styles.cTeal)}>
                    {h.personBAfflicted ? t('strained') : t('clear')}
                  </td>
                  <td className={cn(styles.cell, h.matched ? styles.cTeal : styles.cGold)}>
                    {h.matched ? t('aligned') : t('uneven')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={cn(styles.findings, styles.findingsTight)}>
          {deep.stage2.findings.map(finding)}
        </div>
      </div>

      {/* 7th rotation */}
      <div className={styles.grid280}>
        {deep.stage2.seventhRotation.map(r => (
          <div key={r.person} className={cn('card', styles.pad11)}>
            <div className={cn('label-caps', styles.caps60)}>{t('partnerView', { person: r.person })}</div>
            <div className={styles.lagnaView}>{t('lagnaFromView', { sign: r.newLagnaName })}</div>
            <ul className={styles.viewNotes}>
              {r.notes.map(n => <li key={n}>{n}</li>)}
            </ul>
          </div>
        ))}
      </div>

      {/* Partner longevity and wellbeing yogas (Vaidhavya / Vidhur) */}
      <div className={cn('card', styles.pad125)} style={{ borderLeft: `4px solid ${TONE[deep.longevityYogas.tone]}` }}>
        <h3 className={cn('label-caps', styles.h3Caps, styles.h3Mb50)}>
          {t('vaidhavyaTitle')}
          {deep.longevityYogas.cancelled && (
            <span className={styles.similar}>{t('similarStrength')}</span>
          )}
        </h3>
        <p className={styles.yogaLead}>
          {t('vaidhavyaLead')}
        </p>
        <p className={styles.yogaSummary}>
          {deep.longevityYogas.summary}
        </p>
        <div className={styles.grid240}>
          {[deep.longevityYogas.personA, deep.longevityYogas.personB].map(y => (
            <div key={`${y.person}-${y.role}`} className={styles.personBox}>
              <div className={styles.roleLabel}>
                {y.role === 'vaidhavya' ? t('vaidhavyaBride') : t('vidhurGroom')}
              </div>
              <div className={styles.personName}>{y.person}</div>
              <div className={styles.cue}>
                {t('cueStrength')} <strong className={y.band === 'high' ? styles.cRose : y.band === 'none' ? styles.cTeal : styles.cGold}>{y.intensity}/10</strong>
                <span className={styles.cMuted}> · {y.band}</span>
              </div>
              <div className={styles.small72}>
                {y.longevityNote}
              </div>
              <ul className={styles.factors}>
                {y.factors.slice(0, 4).map(f => <li key={f}>{f}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Dasha pair */}
      <div className={cn('card', styles.pad125)}>
        <h3 className={cn('label-caps', styles.h3Caps, styles.h3Mb50)}>{t('dashaTitle')}</h3>
        <p className={styles.dashaSummary}>{deep.dashaPair.summary}</p>
        {(deep.dashaPair.currentA || deep.dashaPair.currentB) && (
          <div className={styles.mahaRow}>
            {deep.dashaPair.currentA && (
              <span className={styles.mahaA}>
                {t('mahaUntil', { name: chartA.meta.name, lord: deep.dashaPair.currentA.lord, end: deep.dashaPair.currentA.end })}
              </span>
            )}
            {deep.dashaPair.currentB && (
              <span className={styles.mahaB}>
                {t('mahaUntil', { name: chartB.meta.name, lord: deep.dashaPair.currentB.lord, end: deep.dashaPair.currentB.end })}
              </span>
            )}
          </div>
        )}
        {deep.dashaPair.windows.length > 0 ? (
          <div className={styles.windows}>
            {deep.dashaPair.windows.map((w, i) => (
              <div key={`${w.overlapStart}-${i}`} className={styles.window} style={{ borderLeftColor: TONE[w.tone] }}>
                <div className={styles.windowHead}>
                  {w.personALord} × {w.personBLord}
                  <span className={styles.windowDates}> · {w.overlapStart} → {w.overlapEnd}</span>
                </div>
                <div className={styles.windowRel} style={{ color: TONE[w.tone] }}>{w.relation}</div>
                <div className={styles.windowNote}>{w.note}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className={styles.none}>{t('noDashaOverlap')}</p>
        )}
      </div>

      {/* Varnamala */}
      <div className={cn('card', styles.pad125)} style={{ borderLeft: `4px solid ${TONE[deep.varnamala.tone]}` }}>
        <h3 className={cn('label-caps', styles.h3Caps, styles.h3Mb50)}>{t('varnamalaTitle')}</h3>
        <p className={styles.varnaSummary}>{deep.varnamala.summary}</p>
        <div className={styles.grid200}>
          {[deep.varnamala.personA, deep.varnamala.personB].map(p => (
            <div key={p.person} className={cn(styles.personBox, styles.personBoxTight)}>
              <div className={styles.bold}>{p.person}</div>
              <div className={styles.syllable}>
                {t('syllable')} <strong className={styles.cGold}>{p.janmaSyllable}</strong>
                {p.group && <> · {p.group.animalSa} ({p.group.animal})</>}
              </div>
              {p.group && (
                <div className={styles.letters}>
                  {t('letters')}: {p.group.letters}
                  {p.enemyGroup && <> · {t('opposingGroup')}: {p.enemyGroup.animalSa}</>}
                </div>
              )}
            </div>
          ))}
        </div>
        <p className={styles.varnaFoot}>
          {t('varnamalaFoot')}
        </p>
      </div>

      {/* Priorities */}
      <div className={styles.priorities}>
        <div className={styles.prioritiesTitle}>{t('prioritiesTitle')}</div>
        <ol className={styles.prioritiesList}>
          {deep.overall.priorities.map(p => <li key={p}>{p}</li>)}
        </ol>
      </div>
    </div>
  )
}
