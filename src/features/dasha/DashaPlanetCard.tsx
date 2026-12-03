'use client'
// Dasha interpretation panel: one dasha lord's card (nature, phases, scripture).

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { ChevronDown, Lock, ShieldAlert, Sparkles, Star } from 'lucide-react'
import { type VimshottariInterpretation } from '@/lib/engine/dasha/vimshottariInterpretations'
import { type ScripturePassage } from '@/lib/engine/dasha/vimshottariScriptures'
import { cn } from '@/lib/ui/cn'
import styles from './DashaInterpretationPanel.module.css'
import { toneClass, natureTone, natureLabel } from './dashaInterpShared'
import type { Tone } from './dashaInterpShared'
import { Disc, Pill, Upsell, ScriptureBlock, PHASES } from './DashaInterpBits'

export function PlanetCard({
  data,
  levelLabel,
  facts,
  antarHint,
  durationLabel,
  scriptures = [],
  isAntar = false,
  progress,
  defaultExpanded = true,
  canExpandDetails,
  scriptureLevel,
}: {
  data: VimshottariInterpretation
  levelLabel: string
  /** Level name for the scripture heading (e.g. "Mahadasha") */
  scriptureLevel?: string
  facts: { label: string; tone: Tone }[]
  antarHint?: string | null
  /** Override years display (e.g. antardasha months) */
  durationLabel?: string | null
  scriptures?: ScripturePassage[]
  isAntar?: boolean
  /** Elapsed fraction of this period (0–1), drives the phase marker */
  progress: number
  defaultExpanded?: boolean
  canExpandDetails: boolean
}) {
  const t = useTranslations('dashaPanel.vim')
  const [expanded, setExpanded] = useState(defaultExpanded)
  const tone = natureTone(data.nature)
  const durationText = durationLabel
    ?? t(data.years === 1 ? 'card.year' : 'card.years', { n: data.years })
  const phaseIndex = progress < 1 / 3 ? 0 : progress < 2 / 3 ? 1 : 2

  return (
    <article className={cn(styles.card, toneClass(tone))}>
      <button
        type="button"
        className={styles.cardHead}
        onClick={() => setExpanded(v => !v)}
        aria-expanded={expanded}
      >
        <Disc lord={data.lord} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className={styles.eyebrow}>{levelLabel}</div>
          <div className={styles.cardTitleRow}>
            <h3 className={styles.cardTitle}>{data.title}</h3>
            <Pill tone={tone}>{natureLabel(data.nature, t)}</Pill>
          </div>
          <div className={styles.cardSub}>
            <b>{durationText}</b> · {data.keyTheme}
          </div>
          {facts.length > 0 && (
            <div className={styles.facts}>
              {facts.map(f => (
                <span key={f.label} className={cn(styles.fact, toneClass(f.tone))}>
                  {f.label}
                </span>
              ))}
            </div>
          )}
          {!expanded && <p className={styles.cardPreview}>{data.primaryPositive}</p>}
        </div>
        <span className={styles.chev}>
          {!canExpandDetails && <Lock size={12} aria-hidden />}
          {expanded ? t('card.less') : t('card.more')}
          <ChevronDown size={14} aria-hidden className={cn(styles.chevIcon, expanded && styles.chevOpen)} />
        </span>
      </button>

      {expanded && (
        canExpandDetails ? (
          <div className={styles.cardBody}>
            {data.psychologicalState && (
              <p className={styles.mood}>{data.psychologicalState}</p>
            )}

            <div className={styles.duo}>
              <div className={cn(styles.box, styles.toneSupportive)}>
                <div className={styles.boxTitle}><Sparkles size={12} aria-hidden /> {t('card.supportive')}</div>
                <p className={styles.boxText}>
                  <b>{isAntar ? t('card.thisPeriod') : t('card.primary')}</b>{data.primaryPositive}
                </p>
                {data.secondaryBenefits && (
                  <p className={styles.boxText}><b>{t('card.also')}</b>{data.secondaryBenefits}</p>
                )}
              </div>
              <div className={cn(styles.box, styles.toneCaution)}>
                <div className={styles.boxTitle}><ShieldAlert size={12} aria-hidden /> {t('card.risks')}</div>
                {data.negativeEffects
                  ? <p className={styles.boxText}>{data.negativeEffects}</p>
                  : <p className={styles.boxText}>{t('card.fewNegatives')}</p>}
                {data.healthCaution && (
                  <p className={styles.boxText}><b>{t('card.health')}</b>{data.healthCaution}</p>
                )}
              </div>
            </div>

            <div>
              <div className={styles.eyebrow} style={{ marginBottom: '0.45rem' }}>{t('phases.title')}</div>
              <div className={styles.phases}>
                {PHASES.map((p, i) => (
                  <div
                    key={p.key}
                    className={cn(styles.phase, i === phaseIndex && styles.phaseNow, i < phaseIndex && styles.phasePast)}
                  >
                    <div className={styles.phaseHead}>
                      <span className={styles.phaseName}>{t(`phases.${p.label}`)}</span>
                      {i === phaseIndex && <Pill tone="mixed">{t('phases.here')}</Pill>}
                    </div>
                    <p className={styles.phaseText}>{data[p.key]}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.events}>
              <Star size={14} aria-hidden style={{ color: 'var(--text-gold)', flex: '0 0 auto', marginTop: 3 }} />
              <div>
                <b>{t('card.lifeEvents')}</b>{data.lifeEvents}
                {antarHint && !isAntar && (
                  <div style={{ marginTop: 4 }}><b>{t('card.currentAntar')}</b>{antarHint}</div>
                )}
                {isAntar && (
                  <div className={styles.note} style={{ marginTop: 4 }}>
                    {t('card.subOnly')}
                  </div>
                )}
              </div>
            </div>

            <ScriptureBlock passages={scriptures} level={scriptureLevel ?? levelLabel} />
          </div>
        ) : (
          <div className={styles.cardBody}>
            <Upsell text={t('upsell.card')} />
          </div>
        )
      )}
    </article>
  )
}
