'use client'

import React, { useMemo } from 'react'
import { useLang } from '@/i18n/useLang'
import { useTranslations } from 'next-intl'
import { ChartOutput } from '@/types/astrology'
import { calculateManglik, calculatePapeSamya, type ManglikAnalysis } from '@/lib/engine/doshas'
import { getManglikTeaching } from '@/lib/engine/manglikTeaching'
import { analyzeDashaPair } from '@/lib/engine/milanExtras'
import { cn } from '@/lib/ui/cn'
import css from './CompatibilityDoshaPanel.module.css'

function manglikTone(status: string, intensity: string): 'rose' | 'amber' | 'teal' {
  if (status === 'present') return intensity === 'High' ? 'rose' : 'amber'
  if (status === 'cancelled') return 'amber'
  return 'teal'
}

/** Manglik, Pape-Samya, and current/next dasha overlap for a pair. */
export function CompatibilityDoshaPanel({ chartA, chartB }: { chartA: ChartOutput; chartB?: ChartOutput }) {
  const { lang } = useLang()
  const t = useTranslations('relationshipMarriage.compareMil.dosha')
  const m1 = useMemo(() => calculateManglik(chartA.grahas, [], chartA.lagnas.ascRashi), [chartA])
  const p1 = useMemo(() => calculatePapeSamya(chartA.grahas, chartA.lagnas.ascRashi), [chartA])
  
  const m2 = useMemo(() => chartB ? calculateManglik(chartB.grahas, [], chartB.lagnas.ascRashi) : null, [chartB])
  const p2 = useMemo(() => chartB ? calculatePapeSamya(chartB.grahas, chartB.lagnas.ascRashi) : null, [chartB])
  const dashaPair = useMemo(
    () => (chartB ? analyzeDashaPair(chartA, chartB, new Date(), lang) : null),
    [chartA, chartB, lang],
  )

  const nameA = chartA.meta.name
  const nameB = chartB?.meta.name ?? t('partnerFallback')

  return (
    <div className={css.root}>
      
      {/* Manglik Section */}
      <div className={css.grid}>
        <ManglikCard name={nameA} analysis={m1} grahas={chartA.grahas} ascRashi={chartA.lagnas.ascRashi} lang={lang} t={t} />
        {chartB && m2 && (
          <ManglikCard name={nameB} analysis={m2} grahas={chartB.grahas} ascRashi={chartB.lagnas.ascRashi} lang={lang} t={t} />
        )}
      </div>

      {/* Pape Samya Balance */}
      {chartB && p1 && p2 && (
        <PapeSamyaComparison p1={p1} p2={p2} nameA={nameA} nameB={nameB} t={t} />
      )}

      {dashaPair && (
        <div className={cn('card', css.dasha)}>
          <h3 className={cn('label-caps', css.dashaTitle)}>{t('dashaTitle')}</h3>
          <p className={css.dashaSummary}>
            {dashaPair.summary}
          </p>
          <div className={css.findings}>
            {dashaPair.findings.slice(0, 6).map((f, i) => (
              <div
                key={`${f.title}-${i}`}
                className={cn(
                  css.finding,
                  f.tone === 'supportive' ? css['tone-supportive']
                    : f.tone === 'caution' ? css['tone-caution']
                      : css['tone-neutral'],
                )}
              >
                <strong>{f.title}</strong>
                <div className={css.findingDetail}>{f.detail}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={css.footer}>
        {t('footer')}
      </div>
    </div>
  )
}

function ManglikCard({
  name,
  analysis,
  grahas,
  ascRashi,
  lang,
  t,
}: {
  name: string
  analysis: ManglikAnalysis
  grahas: ChartOutput['grahas']
  ascRashi: ChartOutput['lagnas']['ascRashi']
  lang: 'en' | 'hi'
  t: (key: string) => string
}) {
  const teaching = getManglikTeaching(analysis, grahas, ascRashi, lang)
  const intensity = analysis.intensity
  const intensityLabel =
    intensity === 'High' ? t('intensityHigh')
      : intensity === 'Low' ? t('intensityLow')
        : t('intensityNone')

  const tone = manglikTone(teaching.status, intensity)
  const borderTone = teaching.status === 'not_present' ? 'border' : tone

  const title =
    teaching.status === 'present'
      ? t('kujaTitle')
      : teaching.status === 'cancelled'
        ? t('cancelledTitle')
        : t('nonManglik')

  return (
    <div className={cn('card', css.manglik, css[`tone-${borderTone}` as 'tone-rose' | 'tone-amber' | 'tone-border'])}>
      <div className={css.manglikHead}>
        <div>
          <div className={cn('label-caps', css.nameCaps)}>{name}</div>
          <h3 className={cn(css.title, teaching.status === 'present' ? css.titlePresent : css.titleClear)}>
            {title}
          </h3>
        </div>
        <div className={cn(css.badge, css[`tone-${tone}` as 'tone-rose' | 'tone-amber' | 'tone-teal'])}>
          {teaching.headline.toUpperCase()}
          {teaching.status === 'present' && intensity !== 'None' ? ` · ${intensityLabel}` : ''}
        </div>
      </div>

      <div className={css.body}>
        <div className={css.detail}>
          {teaching.statusDetail}
        </div>
        {teaching.houseNote ? (
          <div className={css.houseNote}>
            {teaching.houseNote}
          </div>
        ) : null}
        {teaching.cancellationNotes.length > 0 ? (
          <div className={css.chips}>
            {teaching.cancellationNotes.map((c) => (
              <span key={c} className={css.chip}>
                {c}
              </span>
            ))}
          </div>
        ) : null}
        {teaching.perspectives ? (
          <div className={css.muted}>
            <strong className={css.scope}>{t('scope')}:</strong> {teaching.perspectives.scopeLabel}
          </div>
        ) : null}
        <div className={css.muted}>
          {teaching.controlNote}
        </div>
        <div className={css.muted}>
          {teaching.overview}
        </div>
      </div>
    </div>
  )
}

function PapeSamyaComparison({
  p1, p2, nameA, nameB, t,
}: { p1: any; p2: any; nameA: string; nameB: string; t: (key: string, values?: Record<string, string>) => string }) {
  const w1 = p1.totalWeight
  const w2 = p2.totalWeight
  const max = Math.max(w1, w2, 4)
  const diff = Math.abs(w1 - w2)
  const isBalanced = diff <= 1.25

  return (
    <div className={cn('card', css.pape)}>
      <div className={cn('label-caps', css.papeTitle)}>{t('papeTitle')}</div>
      
      <div className={css.papeBody}>
        
        {/* Row Chart A */}
        <div className={css.papeRow}>
          <div className={css.papeNameA}>{nameA}</div>
          <div className={css.papeTrack}>
            <div className={css.papeFill} style={{ width: `${(w1/max)*100}%` }} />
          </div>
          <div className={css.papeVal}>{w1.toFixed(2)}</div>
        </div>

        {/* Row Chart B */}
        <div className={css.papeRow}>
          <div className={css.papeNameB}>{nameB}</div>
          <div className={css.papeTrack}>
            <div className={css.papeFill} style={{ width: `${(w2/max)*100}%` }} />
          </div>
          <div className={css.papeVal}>{w2.toFixed(2)}</div>
        </div>

        <div className={cn(css.papeVerdict, isBalanced ? css.balanced : css.uneven)}>
          {isBalanced ? (
            <span><strong>{t('balanced')}</strong>: {t('balancedDetail')}</span>
          ) : (
            <span><strong>{t('uneven')}</strong>: {t('unevenDetail', { diff: diff.toFixed(2) })}</span>
          )}
        </div>
      </div>
    </div>
  )
}
