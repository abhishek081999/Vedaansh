'use client'
// Dasha interpretation panel: timeline, life areas, gochar, delivery chain and remedies blocks.

import React from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { AlertTriangle, ArrowRight, ChevronRight, Layers, Lock } from 'lucide-react'
import { type DispositorChain, type LifeAreaActivation, type VimshottariPeriodAnalysis } from '@/lib/engine/dasha/vimshottariAnalysis'
import { type DashaGocharOverlay } from '@/lib/engine/dasha/vimshottariGochar'
import { formatShortDate, type UpcomingDashaItem, type VimshottariUpcomingTimeline } from '@/lib/engine/dasha/vimshottariTimeline'
import { type DashaLordRemedy, type RemedyNeed } from '@/lib/engine/planetaryRemedies'
import { remedyKeyRule } from '@/lib/engine/dasha/dashaRemedyText'
import { cn } from '@/lib/ui/cn'
import styles from './DashaInterpretationPanel.module.css'
import { LEVEL_KEYS, LIFE_AREA_ICON, toneClass, planetName } from './dashaInterpShared'
import type { Tone } from './dashaInterpShared'
import { Disc, Pill } from './DashaInterpBits'

// ── Tab content ──────────────────────────────────────────────

export function TimelineBlock({ timeline }: { timeline: VimshottariUpcomingTimeline }) {
  const t = useTranslations('dashaPanel.vim')
  const items = [...timeline.upcomingAntars, ...(timeline.nextMaha ? [timeline.nextMaha] : [])]
  return (
    <div className={styles.section}>
      <p className={styles.sectionLead}>{timeline.headline}</p>
      {items.length > 0 ? (
        <ol className={styles.rail}>
          {items.map((item, i) => (
            <TimelineRow key={`${item.kind}-${item.lord}-${item.startIso}-${i}`} item={item} />
          ))}
        </ol>
      ) : (
        <div className={styles.note}>{t('timeline.none')}</div>
      )}
    </div>
  )
}

export function TimelineRow({ item }: { item: UpcomingDashaItem }) {
  const t = useTranslations('dashaPanel.vim')
  const { lang } = useLang()
  const tone: Tone = item.tone === 'caution' ? 'caution' : item.tone === 'supportive' ? 'supportive' : 'mixed'
  const isMaha = item.kind === 'maha'
  return (
    <li className={styles.railItem}>
      <Disc lord={item.lord} size="sm" />
      <div className={cn(styles.railBody, isMaha && styles.railMaha)}>
        <div className={styles.railTop}>
          <span className={styles.railLabel}>{item.label}</span>
          <Pill tone={tone}>{item.toneLabel}</Pill>
          {isMaha && <Pill tone="neutral">{t('timeline.nextMaha')}</Pill>}
        </div>
        <div className={styles.railDates}>
          {formatShortDate(item.startIso, lang)} → {formatShortDate(item.endIso, lang)}
        </div>
        {item.hint && <p className={styles.railHint}>{item.hint}</p>}
      </div>
    </li>
  )
}

export const STRENGTH_LEVEL: Record<LifeAreaActivation['strength'], number> = { high: 3, medium: 2, low: 1, quiet: 0 }

export function strengthTone(strength: LifeAreaActivation['strength']): Tone {
  if (strength === 'high') return 'supportive'
  if (strength === 'medium') return 'mixed'
  return 'neutral'
}

export function LifeAreaGrid({ areas, headline }: { areas: LifeAreaActivation[]; headline: string }) {
  const t = useTranslations('dashaPanel.vim')
  const sorted = [...areas].sort((a, b) => STRENGTH_LEVEL[b.strength] - STRENGTH_LEVEL[a.strength])
  return (
    <div className={styles.section}>
      <p className={styles.sectionLead}>{headline}</p>
      <div className={styles.areas}>
        {sorted.map(a => {
          const Icon = LIFE_AREA_ICON[a.id] ?? Layers
          const level = STRENGTH_LEVEL[a.strength]
          return (
            <div key={a.id} className={cn(styles.area, toneClass(strengthTone(a.strength)), a.strength === 'quiet' && styles.areaQuiet)}>
              <div className={styles.areaHead}>
                <span className={styles.areaName}>
                  <Icon size={14} aria-hidden className={styles.areaIcon} />
                  {a.label}
                </span>
                <Pill tone={strengthTone(a.strength)}>{t(`strength.${a.strength}`)}</Pill>
              </div>
              <div className={styles.meter} aria-hidden>
                {[1, 2, 3].map(n => (
                  <span key={n} className={cn(styles.meterSeg, n <= level && styles.meterOn)} />
                ))}
              </div>
              <p className={styles.areaNote}>{a.note}</p>
              {a.houses.length > 0 && (
                <span className={styles.areaHouses}>{t('areas.houses', { list: a.houses.map(n => t('facts.house', { n })).join(' · ') })}</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function GocharBlock({ overlay }: { overlay: DashaGocharOverlay | null }) {
  const t = useTranslations('dashaPanel.vim')
  const { lang } = useLang()
  if (!overlay) {
    return (
      <div className={styles.section}>
        <p className={styles.sectionLead}>{t('gochar.loading')}</p>
      </div>
    )
  }
  return (
    <div className={styles.section}>
      <p className={styles.sectionLead}>
        {overlay.summary} <em>{t('gochar.asOf', { date: lang === 'hi' ? formatShortDate(overlay.asOfLabel, lang) : overlay.asOfLabel })}</em>
      </p>
      {overlay.hits.length > 0 && (
        <ul className={styles.hits}>
          {overlay.hits.map(h => (
            <li key={h.id} className={cn(styles.hit, toneClass(h.tone))}>
              <Disc lord={h.transitLord} size="sm" />
              <div style={{ minWidth: 0 }}>
                <div className={styles.hitLabel}>{h.label}</div>
                <p className={styles.hitDetail}>{h.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function ChainRow({ title, chain }: { title: string; chain: DispositorChain }) {
  const t = useTranslations('dashaPanel.vim')
  const { lang } = useLang()
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <div className={styles.eyebrow}>{title}</div>
      {chain.links.length > 0 && (
        <div className={styles.links}>
          {chain.links.map((l, i) => (
            <React.Fragment key={`${l.lord}-${l.role}-${i}`}>
              {i > 0 && <ArrowRight size={14} aria-hidden className={styles.linkArrow} />}
              <span className={styles.link} title={l.label}>
                <Disc lord={l.lord} size="sm" />
                <span className={styles.linkText}>
                  <span className={styles.linkName}>{planetName(l.lord, lang)}</span>
                  <span className={styles.linkRole}>{t(`delivery.${l.role}`)}</span>
                </span>
              </span>
            </React.Fragment>
          ))}
        </div>
      )}
      <p className={styles.sectionLead}>{chain.summary}</p>
    </div>
  )
}

export function DeliveryBlock({ analysis }: { analysis: VimshottariPeriodAnalysis }) {
  const t = useTranslations('dashaPanel.vim')
  return (
    <div className={styles.section}>
      <p className={styles.sectionLead}>
        {t('delivery.lead')}
      </p>
      <ChainRow title={t('delivery.mahaChain')} chain={analysis.dispositorChains.mahadasha} />
      {analysis.dispositorChains.antardasha && (
        <>
          <hr className={styles.divider} />
          <ChainRow title={t('delivery.antarChain')} chain={analysis.dispositorChains.antardasha} />
        </>
      )}
    </div>
  )
}

export const NEED_TONE: Record<RemedyNeed, Tone> = {
  high: 'caution',
  moderate: 'mixed',
  low: 'supportive',
}

export const REMEDY_LEVEL_KEY: Record<string, (typeof LEVEL_KEYS)[number]> = {
  Mahadasha: 'maha', Antardasha: 'antar', Pratyantardasha: 'pratya',
}

export function RemedyList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div className={styles.box}>
      <span className={styles.boxTitle}>{title}</span>
      <ul className={styles.bullets} style={{ marginTop: 0 }}>
        {items.map(i => (
          <li key={i} className={styles.bullet} style={{ fontSize: 'var(--text-xs)' }}>
            <ChevronRight size={13} aria-hidden className={styles.bulletIcon} />
            <span>{i}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function RemediesBlock({ remedies, canExpandDetails }: {
  remedies: DashaLordRemedy[]
  canExpandDetails: boolean
}) {
  const tr = useTranslations('dashaPanel.vim')
  const { lang, hi } = useLang()
  return (
    <div className={styles.section}>
      <p className={styles.sectionLead}>
        {tr('remedies.lead', { rule: remedyKeyRule(lang) })}
      </p>
      {remedies.map(({ levels, assessment: a }) => {
        const t = a.teaching
        const need = { tone: NEED_TONE[a.need], label: tr(`remedies.${a.need}`) }
        const deities = [...t.deities, `${a.nakshatraDeity} (${a.nakshatraName})`]
        return (
          <div key={a.grahaId} className={cn(styles.card, toneClass(need.tone))}>
            <div className={styles.cardHead} style={{ cursor: 'default' }}>
              <Disc lord={a.grahaId} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <span className={styles.eyebrow}>{levels.map(l => tr(`levels.${REMEDY_LEVEL_KEY[l]}`)).join(' · ')}</span>
                <div className={styles.cardTitleRow}>
                  <h3 className={styles.cardTitle}>{hi && t.sanskrit === t.name ? t.name : `${t.name} · ${t.sanskrit}`}</h3>
                  <Pill tone={need.tone}>{need.label}</Pill>
                </div>
                <div className={styles.cardSub}>
                  {a.reasons.length > 0 ? a.reasons.join(' · ') : tr('remedies.noAffliction')}
                </div>
                <div className={styles.cardSub}>
                  <b>{tr('remedies.deities')}</b> {deities.join(' · ')}
                </div>
              </div>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.duo}>
                <RemedyList title={tr('remedies.indications')} items={t.indications} />
                <RemedyList title={tr('remedies.behavioral')} items={t.behavioral} />
              </div>
              {canExpandDetails ? (
                <>
                  <div className={styles.duo}>
                    <RemedyList title={tr('remedies.spiritual')} items={t.spiritual} />
                    <RemedyList title={tr('remedies.daan')} items={[...t.donation, ...t.seva]} />
                  </div>
                  {t.notes.map(n => (
                    <div key={n} className={cn(styles.callout, styles.toneCaution)}>
                      <AlertTriangle size={15} aria-hidden className={styles.calloutIcon} />
                      <span>{n}</span>
                    </div>
                  ))}
                  {t.duration && <div className={styles.note}>{tr('remedies.duration', { d: t.duration })}</div>}
                </>
              ) : (
                <div className={styles.note}>
                  <Lock size={11} aria-hidden /> {tr('remedies.locked')}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
