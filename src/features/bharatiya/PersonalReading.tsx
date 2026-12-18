'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/bharatiya/PersonalReading.tsx
//  The chapter read for the chart's owner: a brief, life areas with the
//  result first and the reason under it, the running dasha, and what is
//  said about each planet. The server shapes it per plan.
// ─────────────────────────────────────────────────────────────

import React, { createContext, useContext, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import {
  Baby, BookOpen, Briefcase, Coins, Crosshair, Heart, HeartPulse, Home, Sparkles, User, type LucideIcon,
} from 'lucide-react'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import type { BjArea, BjAreaId, BjLine, BjPersonal, BjTone } from '@/lib/engine/bharatiyaJyotish/rules/personal'
import { AreaTimeline } from './AreaTimeline'
import css from './Bharatiya.module.css'

const AREA_ICON: Record<BjAreaId, LucideIcon> = {
  self: User, wealth: Coins, career: Briefcase, marriage: Heart, children: Baby,
  learning: BookOpen, family: Home, health: HeartPulse, fortune: Sparkles,
}

const TONES: BjTone[] = ['good', 'bad', 'mixed']

/** A line picked to show on the chart: its result and the houses and planets behind it. */
export interface BjChartFocus {
  id: string
  label: string
  houses: number[]
  planets: string[]
}

const FocusCtx = createContext<{ focusId: string | null; onFocus: (f: BjChartFocus | null) => void }>({ focusId: null, onFocus: () => {} })

function Line({ line, showTopic = true }: { line: BjLine; showTopic?: boolean }) {
  const t = useTranslations('bharatiya.personal')
  const { focusId, onFocus } = useContext(FocusCtx)
  const on = focusId === line.id
  return (
    <li className={`${css.pLine} ${css[`tone_${line.tone}`]} ${on ? css.pLineOn : ''}`}>
      <span className={css.pResult}>{line.result}</span>
      {line.because && <span className={css.pBecause}>{t('because', { reason: line.because })}</span>}
      <span className={css.pMeta}>
        {showTopic && <span className={css.pTopic}>{line.topic}</span>}
        {line.focus && (
          <button
            type="button"
            className={css.focusBtn}
            aria-pressed={on}
            onClick={() => onFocus(on ? null : { id: line.id, label: line.result, houses: line.focus!.houses, planets: line.focus!.planets })}
          >
            <Crosshair size={12} aria-hidden /> {on ? t('focusOff') : t('focusOn', { houses: line.focus.houses.join(', ') })}
          </button>
        )}
      </span>
    </li>
  )
}

const FIRST = 6

/** The first few lines, then a button for the rest. Keyed by the caller so it closes on a new pick. */
function Lines({ lines, showTopic = true }: { lines: BjLine[]; showTopic?: boolean }) {
  const t = useTranslations('bharatiya.personal')
  const [all, setAll] = useState(false)
  const shown = all ? lines : lines.slice(0, FIRST)
  return (
    <>
      <ul className={css.pLines}>{shown.map((l) => <Line key={l.id} line={l} showTopic={showTopic} />)}</ul>
      {lines.length > FIRST && (
        <button type="button" className={css.linkButton} onClick={() => setAll((v) => !v)}>
          {all ? t('showFewer') : t('showAll', { n: lines.length })}
        </button>
      )}
    </>
  )
}

/** Strength reasons and the coming periods for one life area. */
function AreaOutlook({ area }: { area: BjArea }) {
  const t = useTranslations('bharatiya.personal')
  const locale = useLocale()
  const fmt = new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { month: 'short', year: 'numeric' })
  const now = Date.now()
  return (
    <div className={css.outlook}>
      <div>
        <p className={css.sub2}>{t('strengthIs', { band: t(`band.${area.strength.band}`) })}</p>
        {area.strength.factors.length > 0 && (
          <ul className={css.factors}>{area.strength.factors.map((f) => <li key={f}>{f}</li>)}</ul>
        )}
      </div>
      <div>
        <p className={css.sub2}>{t('whenTitle')}</p>
        {area.windows.length === 0 ? <p className={css.pMuted}>{t('whenNone')}</p> : (
          <ul className={css.windows}>
            {area.windows.map((w) => {
              const running = new Date(w.start).getTime() <= now && now < new Date(w.end).getTime()
              return (
                <li key={w.start}>
                  <span className={css.winLords}>{t('winLords', { md: w.md, ad: w.ad })}</span>
                  <span className={css.winDates}>{fmt.format(new Date(w.start))} – {fmt.format(new Date(w.end))}</span>
                  {running && <span className={css.winNow}>{t('winNow')}</span>}
                </li>
              )
            })}
          </ul>
        )}
        {area.windows[0]?.weight === 'ad' && <p className={css.pNote}>{t('whenLight')}</p>}
      </div>
    </div>
  )
}

function Locked({ userPlan }: { userPlan: 'free' | 'gold' | 'platinum' }) {
  const t = useTranslations('bharatiya.panel')
  return (
    <PlanGate userPlan={userPlan} required="gold" featureName={t('goldFeature')}>
      <div className={css.teaser} aria-hidden>
        {[88, 72, 80].map((w) => <span key={w} className={css.teaserLine} style={{ width: `${w}%` }} />)}
      </div>
    </PlanGate>
  )
}

/**
 * Fill fields a reading cached before a deploy may lack, so an older
 * answer still renders (the next fetch brings the full shape).
 */
function withDefaults(p: BjPersonal): BjPersonal {
  return {
    ...p,
    timeline: p.timeline ?? [],
    dasha: p.dasha && { ...p.dasha, activates: p.dasha.activates ?? [] },
    areas: p.areas.map((a) => ({
      ...a,
      strength: a.strength ?? { band: 'moderate', score: 0, factors: [] },
      windows: a.windows ?? [],
      summary: a.summary ?? '',
      remedy: a.remedy ?? null,
      clashes: a.clashes ?? [],
    })),
    planets: p.planets.map((g) => ({ ...g, summary: g.summary ?? '', shadbala: g.shadbala ?? null })),
  }
}

export function PersonalReading({ personal: raw, full, userPlan, focusId = null, onFocus = () => {} }: {
  personal: BjPersonal; full: boolean; userPlan: 'free' | 'gold' | 'platinum'
  focusId?: string | null; onFocus?: (f: BjChartFocus | null) => void
}) {
  const t = useTranslations('bharatiya.personal')
  const personal = withDefaults(raw)
  const firstArea = personal.areas.find((a) => a.lines.length > 0)?.id ?? personal.areas[0]?.id
  const [areaId, setAreaId] = useState<BjAreaId | undefined>(undefined)
  const [planetId, setPlanetId] = useState<string | null>(null)
  const area = personal.areas.find((a) => a.id === (areaId ?? firstArea))
  const planet = personal.planets.find((p) => p.id === planetId) ?? null
  const areaLocked = !full && area !== undefined && area.lines.length === 0 && TONES.some((k) => area.counts[k] > 0)
  const d = personal.dasha

  return (
    <FocusCtx.Provider value={{ focusId, onFocus }}>
    <div className={css.personal}>
      {/* 1 · Brief */}
      <section className={css.pCard} aria-labelledby="bj-brief">
        <p className={css.pEyebrow} id="bj-brief">{t('briefTitle')}</p>
        <p className={css.pHeadline}>
          {t('headline', { lagna: personal.lagna, moon: personal.moon })}
          {d && <> · {d.ad ? t('runningPair', { md: d.md, ad: d.ad }) : t('runningOne', { md: d.md })}</>}
        </p>
        <div className={css.briefGrid}>
          {TONES.map((k) => (
            <div key={k} className={`${css.briefBox} ${css[`box_${k}`]}`}>
              <p className={css.briefLabel}>{t(`tone.${k}`)} · {personal.counts[k]}</p>
              {personal.brief[k].length > 0 ? (
                <ul className={css.briefList}>
                  {personal.brief[k].map((l) => <li key={l.id}>{l.result}</li>)}
                </ul>
              ) : (
                <p className={css.pMuted}>{t('noneTone')}</p>
              )}
            </div>
          ))}
        </div>
        <p className={css.pNote}>{t('gentle')}</p>
      </section>

      {/* 2 · Life areas */}
      <section aria-labelledby="bj-areas" className={css.pSection}>
        <p className={css.pEyebrow} id="bj-areas">{t('areasTitle')}</p>
        <div className={css.areaGrid} role="tablist" aria-label={t('areasTitle')}>
          {personal.areas.map((a) => {
            const Icon = AREA_ICON[a.id]
            const total = a.counts.good + a.counts.bad + a.counts.mixed
            return (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={area?.id === a.id}
                className={css.areaCard}
                onClick={() => setAreaId(a.id)}
              >
                <span className={css.areaName}>
                  <Icon size={16} aria-hidden /> {a.title}
                  <span className={`${css.band} ${css[`band_${a.strength.band}`]}`}>{t(`band.${a.strength.band}`)}</span>
                </span>
                <span className={css.areaCounts}>
                  {total === 0 ? t('nothingFound') : (
                    <>
                      <span className={css.cGood}>{t('countGood', { n: a.counts.good })}</span>
                      {' · '}
                      <span className={css.cBad}>{t('countBad', { n: a.counts.bad })}</span>
                      {a.counts.mixed > 0 && <>{' · '}{t('countMixed', { n: a.counts.mixed })}</>}
                    </>
                  )}
                </span>
              </button>
            )
          })}
        </div>
        {area && (
          <div className={css.pCard} role="tabpanel">
            <p className={css.pCardTitle}>{area.title}</p>
            {!areaLocked && area.summary && <p className={css.summary}>{area.summary}</p>}
            {!areaLocked && <AreaOutlook area={area} />}
            {areaLocked ? <Locked userPlan={userPlan} /> : area.lines.length === 0 ? (
              <p className={css.pMuted}>{t('areaEmpty')}</p>
            ) : (
              <Lines key={area.id} lines={[...area.lines].sort((a, b) => TONES.indexOf(a.tone) - TONES.indexOf(b.tone))} />
            )}
            {!areaLocked && area.clashes.length > 0 && (
              <div className={css.clash}>
                <p className={css.sub2}>{t('clashTitle')}</p>
                <ul className={css.clashList}>
                  {area.clashes.map((c) => (
                    <li key={c.topic}>
                      <span className={css.pTopic}>{c.topic}</span>
                      <span><span className={css.cGood}>{c.good}</span> · <span className={css.cBad}>{c.bad}</span></span>
                    </li>
                  ))}
                </ul>
                <p className={css.pNote}>{t(`clashLean.${area.clashes[0].lean}`)}</p>
              </div>
            )}
            {!areaLocked && area.remedy && (
              <div className={css.remedy}>
                <p className={css.sub2}>{t('remedyTitle', { planet: area.remedy.planet })}</p>
                <p className={css.pMuted}>{t('remedyWhy', { why: area.remedy.why })}</p>
                <ul className={css.factors}>{area.remedy.steps.map((r) => <li key={r}>{r}</li>)}</ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Timeline of the coming periods by area */}
      <section className={css.pCard} aria-labelledby="bj-timeline">
        <p className={css.pEyebrow} id="bj-timeline">{t('timelineTitle')}</p>
        {personal.timeline.length > 0 ? (
          <AreaTimeline slots={personal.timeline} areas={personal.areas} onPick={(id) => setAreaId(id)} />
        ) : !full ? <Locked userPlan={userPlan} /> : (
          <p className={css.pMuted}>{t('nowNone')}</p>
        )}
      </section>

      {/* 3 · Running now and 4 · planets */}
      <div className={css.pTwo}>
        <section className={css.pCard} aria-labelledby="bj-now">
          <p className={css.pEyebrow} id="bj-now">{t('nowTitle')}</p>
          {d ? (
            <>
              <p className={css.pCardTitle}>{d.ad ? t('runningPair', { md: d.md, ad: d.ad }) : t('runningOne', { md: d.md })}</p>
              {d.activates.length > 0 && (
                <p className={css.pMuted}>
                  {t('stirs')}{' '}
                  {d.activates.map((id, i) => (
                    <React.Fragment key={id}>
                      {i > 0 && ', '}
                      <button type="button" className={css.inlineLink} onClick={() => setAreaId(id)}>
                        {personal.areas.find((a) => a.id === id)?.title}
                      </button>
                    </React.Fragment>
                  ))}
                </p>
              )}
              {!full ? <Locked userPlan={userPlan} /> : (
                <>
                  {d.notes.map((n, i) => <p key={i} className={css.pMuted}>{n}</p>)}
                  {d.lines.length > 0 ? (
                    <Lines lines={d.lines} showTopic={false} />
                  ) : (
                    <p className={css.pMuted}>{t('nowEmpty')}</p>
                  )}
                </>
              )}
            </>
          ) : (
            <p className={css.pMuted}>{t('nowNone')}</p>
          )}
        </section>

        <section className={css.pCard} aria-labelledby="bj-planets">
          <p className={css.pEyebrow} id="bj-planets">{t('planetsTitle')}</p>
          <div className={css.chips}>
            {personal.planets.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={planetId === p.id}
                className={`${css.chip} ${css[`chip_${p.tone}`]}`}
                onClick={() => setPlanetId(planetId === p.id ? null : p.id)}
                title={p.dignityLabel}
              >
                {t('chip', { planet: p.name, sign: p.sign, house: p.house })}
              </button>
            ))}
          </div>
          {planet ? (
            <div className={css.planetDetail}>
              <p className={css.pCardTitle}>{t('planetHead', { planet: planet.name, sign: planet.sign, house: planet.house, dignity: planet.dignityLabel })}</p>
              {planet.summary ? <p className={css.summary}>{planet.summary}</p> : planet.shadbala && (
                <p className={css.pMuted}>{t('shadbala', { rupas: planet.shadbala.rupas.toFixed(2), required: planet.shadbala.required.toFixed(2) })}</p>
              )}
              {!full ? <Locked userPlan={userPlan} /> : (
                <Lines key={planet.id} lines={planet.lines} />
              )}
            </div>
          ) : (
            <p className={css.pMuted}>{t('planetsHint')}</p>
          )}
        </section>
      </div>
    </div>
    </FocusCtx.Provider>
  )
}
