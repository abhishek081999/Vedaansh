'use client'
// Part of the Ashtakavarga insights panel. Reads what it needs from useAshtakavargaInsights().
import { Home, Layers, Scale, Sparkles } from 'lucide-react'
import { FOCUS_PRESETS, bandColor, bandTint, SectionHead, Callout } from './ashtakavargaInsightsShared'
import type { AshtakavargaInsightsState } from './useAshtakavargaInsights'
import type { AshtakavargaInsightsView } from './ashtakavargaInsightsView'
import { cn } from '@/lib/ui/cn'
import css from './AshtakavargaBhavaTab.module.css'

/** Bhava-bhavam sub-tab for the focused house. */
export function AshtakavargaBhavaTab({ s }: { s: AshtakavargaInsightsState; r: AshtakavargaInsightsView; insights: NonNullable<AshtakavargaInsightsState['insights']> }) {
  const { t, subTab, focusHouse, setFocusHouse, bb } = s
  return (
    <>
      {subTab === 'bhava' ? (
        <div className={css.root}>
          <div className={cn('card', css.card)}>
            <SectionHead
              title={t('insights.bhavaTitle')}
              subtitle={t('insights.bhavaSub')}
              icon={<Scale size={16} />}
            />

            <div className={css.presetRow}>
              {FOCUS_PRESETS.map((p) => {
                const on = focusHouse === p.house
                return (
                  <button
                    key={p.house}
                    type="button"
                    onClick={() => setFocusHouse(p.house)}
                    className={cn(css.presetBtn, on && css.on)}
                  >
                    {t('insights.house', { n: p.house })} · {t(`insights.focus.${p.house}`)}
                  </button>
                )
              })}
            </div>

            <div className={css.houseGrid}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => {
                const on = focusHouse === h
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setFocusHouse(h)}
                    className={cn(css.houseBtn, on && css.on)}
                  >
                    {h}
                  </button>
                )
              })}
            </div>

            <Callout tone="warn">{bb?.caution ?? t('insights.fallbackCaution')}</Callout>
          </div>

          {bb ? (
            <>
              {/* Body hero */}
              <div className={cn('card', css.bodyHero)}>
                <div className={css.bodyLine}>
                  {t('insights.bodyLine', { topic: bb.topicShort, house: bb.body.originalHouse })}
                </div>
                <div className={css.bodyRow}>
                  <div>
                    <div className={css.topic}>{bb.topic}</div>
                    <div className={css.bodyLabel}>
                      {bb.body.label}
                    </div>
                  </div>
                  <div className={css.bodyScore}>
                    <div className={css.bindus} style={{ color: bandColor(bb.body.band) }}>
                      {bb.body.bindus}
                    </div>
                    <div className={css.bandLabel} style={{ color: bandColor(bb.body.band) }}>
                      {bb.body.band}
                    </div>
                  </div>
                </div>
                <p className={css.reading}>
                  {bb.body.reading}
                </p>
              </div>

              {/* Guided summary */}
              <div className={cn('card', css.card)}>
                <SectionHead title={t('insights.guidedTitle')} subtitle={t('insights.guidedSub')} icon={<Sparkles size={16} />} />
                <div className={css.summaryCol}>
                  {bb.summary.map((line, i) => (
                    <div
                      key={i}
                      className={css.summaryLine}
                    >
                      {line}
                    </div>
                  ))}
                </div>
              </div>

              {/* Key life houses */}
              <div className={cn('card', css.card)}>
                <SectionHead
                  title={t('insights.keyTitle')}
                  subtitle={t('insights.keySub')}
                  icon={<Layers size={16} />}
                />
                <div className={css.keyGrid}>
                  {bb.keyHouses.map((row) => (
                    <div
                      key={row.relativeHouse}
                      className={cn(css.keyCard, row.role === 'body' && css.roleBody)}
                      style={row.role === 'body' ? undefined : { background: bandTint(row.band) }}
                    >
                      <div className={css.keyHead}>
                        <span className={css.roleCaps}>
                          {row.roleLabel}
                        </span>
                        <span className={css.keyBindus} style={{ color: bandColor(row.band) }}>
                          {row.bindus}
                        </span>
                      </div>
                      <div className={css.relLine}>
                        {t('insights.rel', { n: row.relativeHouse })}
                        <span className={css.mutedDot}> · {t('insights.natal', { n: row.originalHouse })}</span>
                      </div>
                      <div className={css.keyLabel}>{row.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Full life map */}
              <div className={cn('card', css.card)}>
                <SectionHead
                  title={t('insights.lifeOf', { topic: bb.topicShort })}
                  subtitle={t('insights.allSub')}
                  icon={<Home size={16} />}
                />
                <div className={css.lifeGrid}>
                  {bb.houses.map((row) => {
                    const isBody = row.relativeHouse === 1
                    return (
                      <div
                        key={row.relativeHouse}
                        className={cn(css.lifeCard, isBody && css.isBody)}
                      >
                        <div className={css.lifeHead}>
                          <span className={css.lifeRel}>
                            {t('insights.rel', { n: row.relativeHouse })}
                            <span className={css.mutedDot}> · {t('insights.natal', { n: row.originalHouse })}</span>
                          </span>
                          <span className={css.lifeBindus} style={{ color: bandColor(row.band) }}>
                            {row.bindus}
                          </span>
                        </div>
                        <div className={cn(css.lifeRole, isBody && css.isBody)}>
                          {row.roleLabel}
                        </div>
                        <div className={css.lifeLabel}>
                          {row.label}
                        </div>
                        <div className={css.lifeReading}>{row.reading}</div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
