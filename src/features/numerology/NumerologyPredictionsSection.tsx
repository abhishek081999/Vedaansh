'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/numerology/NumerologyPredictionsSection.tsx
//  Life-area predictions, maturity / pinnacles / challenges,
//  number yogas, annual + monthly forecast
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import type { NumerologyReport } from '@/lib/engine/numerology/calc'
import { HarmonyPill, KeyValue, NumberOrb, SectionCard, gridColumns } from './shared'
import { DashaNumberBridgePanel } from './DashaNumberBridge'
import { cn } from '@/lib/ui/cn'
import css from './NumerologyPredictionsSection.module.css'

const TONE = {
  favourable: css.favourable,
  mixed: css.mixed,
  caution: css.caution,
} as const

const YOGA = {
  raj: css.raj,
  dhana: css.dhana,
  mixed: css.yogaMixed,
  dosha: css.dosha,
} as const

type SubTab = 'life' | 'year' | 'structure' | 'dasha'

export function NumerologyPredictionsSection({
  report,
  chart = null,
}: {
  report: NumerologyReport
  chart?: ChartOutput | null
}) {
  const t = useTranslations('numerology.predictions')
  const tone = useTranslations('numerology.tone')
  const months = useTranslations('numerology.months')
  const { predictions: p } = report
  const [sub, setSub] = useState<SubTab>('life')
  const presentYogas = p.yogas.filter(y => y.present)
  const activePinnacle = p.pinnacles.find(x => x.active)
  const activePhase = p.lifePhases.find(x => x.active)
  const monthName = (m: number) => months(String(m) as '1')

  return (
    <div className={css.root}>
      <div style={gridColumns(160)}>
        <MiniStat label={t('age')} value={String(p.ageNow)} />
        <MiniStat label={t('maturityNo')} value={String(p.maturity.value)} hint={t('activates', { age: p.maturity.activatesAroundAge })} />
        <MiniStat label={t('activePinnacle')} value={activePinnacle ? String(activePinnacle.value) : '—'} hint={activePinnacle?.theme} />
        <MiniStat label={t('lifePhase')} value={activePhase ? activePhase.rulingLabel.split(' ')[0]! : '—'} hint={activePhase?.label} />
      </div>

      <div className="tab-bar" role="tablist" aria-label={t('aria')}>
        {([
          { id: 'life' as const, label: t('life') },
          { id: 'year' as const, label: t('year') },
          { id: 'structure' as const, label: t('structure') },
          { id: 'dasha' as const, label: t('dasha') },
        ]).map(tab => (
          <button key={tab.id} type="button" role="tab" aria-selected={sub === tab.id} className={`tab-btn${sub === tab.id ? ' active' : ''}`} onClick={() => setSub(tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>

      {sub === 'life' && (
        <>
          <SectionCard title={t('maturityTitle')} subtitle={t('maturitySub', { m: report.moolank.value, b: report.bhagyank.value, compound: p.maturity.compound, value: p.maturity.value })}>
            <div className={css.maturity}>
              <NumberOrb value={p.maturity.value} size={56} />
              <p className={css.lead}>{p.maturity.meaning}</p>
            </div>
          </SectionCard>

          <SectionCard title={t('areasTitle')} subtitle={t('areasSub')}>
            <div style={gridColumns(280)}>
              {p.lifeAreas.map(a => (
                <div key={a.id} className={cn(css.area, TONE[a.tone])}>
                  <div className={css.areaHead}>
                    <strong className={css.areaLabel}>{a.label}</strong>
                    <span className={cn(css.toneTag, TONE[a.tone])}>{tone(a.tone)}</span>
                  </div>
                  <div className={css.summary}>{a.summary}</div>
                  <p className={css.detail}>{a.detail}</p>
                  <div className={css.timing}>{a.timing}</div>
                </div>
              ))}
            </div>
          </SectionCard>

          {activePhase && (
            <SectionCard title={t('phaseTitle')} accent="var(--gold)">
              <p className={cn(css.lead, css.leadSmall)}>
                <strong className={css.goldText}>{activePhase.label}</strong> — {t('ruled', { label: activePhase.rulingLabel })} {activePhase.description}
              </p>
            </SectionCard>
          )}
        </>
      )}

      {sub === 'year' && (
        <>
          <SectionCard title={t('yearTitle', { n: p.annual.personalYear, theme: p.annual.theme })} accent="var(--gold)" subtitle={t('yearSub', { year: report.cycles.cycleYear })}>
            <p className={css.lead}>{p.annual.overview}</p>
            <div className={css.months}>
              {p.annual.favourableMonths.length > 0 && (
                <span className={css.teal}>{t('favourable', { months: p.annual.favourableMonths.map(monthName).join(', ') })}</span>
              )}
              {p.annual.criticalMonths.length > 0 && (
                <span className={css.rose}>{t('caution', { months: p.annual.criticalMonths.map(monthName).join(', ') })}</span>
              )}
            </div>
          </SectionCard>

          <SectionCard title={t('outlookTitle')}>
            <div style={gridColumns(240)}>
              {p.annual.areas.map(a => (
                <div key={a.area} className={cn(css.outlook, TONE[a.outlook])}>
                  <div className={cn(css.itemTitle, css.outlookTitle)}>{a.label}</div>
                  <div className={css.itemText}>{a.text}</div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title={t('monthTitle')} subtitle={t('monthSub')}>
            <div className={css.scroll}>
              <table className={css.table}>
                <thead>
                  <tr className={css.headRow}>
                    {[t('month'), t('persMonth'), t('theme'), t('harmony'), t('guidance')].map(h => (
                      <th key={h} className={css.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {p.monthly.map(m => (
                    <tr key={m.month} className={css.tr}>
                      <td className={cn(css.td, css.tdStrong)}>{m.monthName}</td>
                      <td className={cn(css.td, css.tdGold)}>{m.personalMonth}</td>
                      <td className={cn(css.td, css.tdSecondary)}>{m.theme}</td>
                      <td className={css.td}><HarmonyPill harmony={m.harmony} /></td>
                      <td className={cn(css.td, css.tdMuted)}>{m.guidance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </>
      )}

      {sub === 'structure' && (
        <>
          <SectionCard title={t('pinnaclesTitle')} subtitle={t('pinnaclesSub')}>
            <div style={gridColumns(220)}>
              {p.pinnacles.map(pin => (
                <div key={pin.index} className={cn(css.pinnacle, pin.active && css.current)}>
                  <div className={css.pinHead}>
                    <NumberOrb value={pin.value} size={40} muted={!pin.active} />
                    <div>
                      <div className={css.pinTitle}>{t('pinnacle', { index: pin.index, now: pin.active ? t('now') : '' })}</div>
                      <div className={css.pinAges}>
                        {t('ages', { from: pin.fromAge, to: pin.toAge != null ? `–${pin.toAge}` : '+' })}
                      </div>
                    </div>
                  </div>
                  <div className={css.pinTheme}>{pin.theme}</div>
                  <div className={css.pinGuide}>{pin.guidance}</div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title={t('challengesTitle')} subtitle={t('challengesSub')}>
            {p.challenges.map(c => (
              <div key={c.id} className={css.challenge}>
                <NumberOrb value={c.value} size={36} />
                <div>
                  <div className={css.itemTitle}>{c.label}</div>
                  <div className={css.itemText}>{c.lesson}</div>
                </div>
              </div>
            ))}
          </SectionCard>

          <SectionCard title={t('yogasTitle')} subtitle={t('yogasSub')}>
            {presentYogas.length === 0 ? (
              <p className={css.none}>{t('noYogas')}</p>
            ) : (
              <div className={css.yogas}>
                {presentYogas.map(y => (
                  <div key={y.id} className={cn(css.yoga, YOGA[y.quality])}>
                    <div className={cn(css.yogaName, YOGA[y.quality])}>{y.name}</div>
                    <div className={css.itemText}>{y.meaning}</div>
                  </div>
                ))}
              </div>
            )}
            <details className={css.all}>
              <summary className={css.allSummary}>{t('showAll', { n: p.yogas.length })}</summary>
              <ul className={css.allList}>
                {p.yogas.map(y => (
                  <li key={y.id} className={cn(y.present ? css.present : css.absent)}>
                    {y.present ? '●' : '○'} {y.name}
                  </li>
                ))}
              </ul>
            </details>
          </SectionCard>

          <SectionCard title={t('phasesTitle')}>
            <div style={gridColumns(240)}>
              {p.lifePhases.map(ph => (
                <div key={ph.id} className={cn(css.phase, ph.active && css.current)}>
                  <KeyValue
                    label={ph.active ? t('phaseCurrent', { label: ph.label }) : ph.label}
                    value={t('phaseValue', { ruling: ph.rulingLabel, from: ph.ageFrom, to: ph.ageTo != null ? `–${ph.ageTo}` : '+' })}
                  />
                  <p className={css.phaseText}>{ph.description}</p>
                </div>
              ))}
            </div>
          </SectionCard>
        </>
      )}

      {sub === 'dasha' && <DashaNumberBridgePanel report={report} chart={chart} />}
    </div>
  )
}

function MiniStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className={css.stat}>
      <div className={css.statLabel}>{label}</div>
      <div className={css.statValue}>{value}</div>
      {hint && <div className={css.statHint}>{hint}</div>}
    </div>
  )
}
