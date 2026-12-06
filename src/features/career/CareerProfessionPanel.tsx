'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/career/CareerProfessionPanel.tsx
//  Birth-chart career and profession desk
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { termHi } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import React, { useEffect, useMemo, useState, useTransition } from 'react'
import type { ChartOutput, GrahaId, Rashi, UserPlan } from '@/types/astrology'
import { RASHI_SHORT } from '@/types/astrology'
import { ChakraSelector } from '@/features/chakra/ChakraSelector'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { useAppLayout } from '@/components/providers/LayoutProvider'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { ScoreMeter } from '@/features/relationship/marriedLifeUi'
import { BriefcaseArt, CAREER_SCORE_ICONS, KarmaSkyline, Signpost } from '@/features/career/careerArt'
import { CareerMethodPanel } from '@/features/career/CareerMethodPanel'
import { CareerChangeSection } from '@/features/career/CareerChangeSection'
import type {
  CareerNote,
  CareerTone,
  CareerFit,
  CareerTracker,
  CareerTransitReading,
  CareerTrackSegment,
} from '@/lib/engine/careerProfession'
import type { CareerReading as CareerReadingData } from '@/lib/readings/career'
import { useReading } from '@/hooks/useReading'
import { cn } from '@/lib/ui/cn'
import styles from './CareerProfessionPanel.module.css'

type CareerMode = 'desk' | 'method'

/** A reading block. Several sections are stacked inside one tab. */
type Section = 'delivery' | 'strength' | 'chain' | 'turns' | 'support' | 'overview' | 'houses' | 'yogas' | 'planets' | 'stars' | 'confirm' | 'timing' | 'remedies' | 'brief' | 'change'

type View = 'overview' | 'promise' | 'houses' | 'yogas' | 'turns' | 'change' | 'timing' | 'action'

const TONE_CLASS: Record<CareerTone, string> = {
  supportive: styles.toneSupportive,
  caution: styles.toneCaution,
  mixed: styles.toneMixed,
}

const FIT_CLASS: Record<CareerFit, string> = {
  good: styles.fitGood,
  mixed: styles.fitMixed,
  poor: styles.fitPoor,
}

interface Props {
  chart: ChartOutput
  userPlan?: UserPlan
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn(styles.caps, styles.sectionLabel)}>
      {children}
    </div>
  )
}

function NoteList({ notes }: { notes: CareerNote[] }) {
  if (!notes.length) return null
  return (
    <div className={styles.stack}>
      {notes.map(n => (
        <article
          key={n.id}
          className={cn(styles.toneCard, TONE_CLASS[n.tone])}
        >
          <div className={cn(styles.title, styles.titleBelow)}>{n.title}</div>
          <p className={cn(styles.text, styles.textRelaxed)}>{n.detail}</p>
        </article>
      ))}
    </div>
  )
}

function AnswerGrid({ notes }: { notes: { id: string; title: string; answer: string; reading: string; tone: CareerTone }[] }) {
  if (!notes.length) return null
  return (
    <div className={styles.answerGrid}>
      {notes.map(n => (
        <article
          key={n.id}
          className={cn(styles.toneCard, TONE_CLASS[n.tone])}
        >
          <SectionLabel>{n.title}</SectionLabel>
          <div className={cn(styles.title, styles.titleLarge)}>{n.answer}</div>
          <p className={styles.textSmall}>{n.reading}</p>
        </article>
      ))}
    </div>
  )
}

function PeriodBar({
  segments,
  height,
  minShare = 9,
}: {
  segments: CareerTrackSegment[]
  height: number
  minShare?: number
}) {
  return (
    <div className={styles.periodBar} style={{ height }}>
      {segments.map(seg => (
        <div
          key={seg.id}
          title={`${seg.lord} · ${seg.label}. ${seg.reason}`}
          className={cn(styles.periodSeg, FIT_CLASS[seg.fit], height > 28 && styles.periodSegTall, seg.live && styles.periodSegLive)} style={{ width: `${seg.share}%` }}
        >
          {seg.share >= minShare ? seg.lord : ''}
        </div>
      ))}
    </div>
  )
}

function ZoomTrack({
  caption,
  segments,
  nowShare,
}: {
  caption: string
  segments: CareerTrackSegment[]
  nowShare: number | null
}) {
  const tTiming = useTranslations('careerProfession.timing')
  return (
    <div className={styles.zoom}>
      <div className={cn(styles.caps, styles.capsSmall)}>{caption}</div>
      <div className={styles.relative}>
        <PeriodBar segments={segments} height={30} minShare={7} />
        {nowShare != null && (
          <div
            aria-hidden
            className={styles.nowMarker} style={{ left: `${Math.min(100, Math.max(0, nowShare))}%` }}
          />
        )}
      </div>
      <div className={styles.zoomGrid}>
        {segments.map(seg => (
          <article key={seg.id} className={cn(styles.fitCard, FIT_CLASS[seg.fit])}>
            <SectionLabel>
              {seg.live ? tTiming('nowPrefix') : ''}
              {tTiming('periodRange', { lord: seg.lord, start: seg.start, end: seg.end })}
            </SectionLabel>
            <div className={cn(styles.title, styles.titleSmall)}>{seg.label}</div>
            <p className={styles.textTiny}>{seg.reason}</p>
          </article>
        ))}
      </div>
    </div>
  )
}

function CareerPeriodTracker({
  tracker,
  transits,
}: {
  tracker: CareerTracker
  transits: CareerTransitReading | null
}) {
  const tTiming = useTranslations('careerProfession.timing')
  if (!tracker.mahas.length) {
    return (
      <p className={styles.trackerEmpty}>{tracker.headline}</p>
    )
  }
  return (
    <div className={styles.tracker}>
      <p className={styles.trackerHead}>{tracker.headline}</p>
      <div className={styles.legend}>
        {(['good', 'mixed', 'poor'] as CareerFit[]).map(fit => (
          <span key={fit} className={styles.legendItem}>
            <span className={cn(styles.swatch, FIT_CLASS[fit])} />
            {fit === 'good' ? tTiming('fitGood') : fit === 'poor' ? tTiming('fitPoor') : tTiming('fitMixed')}
          </span>
        ))}
      </div>
      <div className={styles.relative}>
        <div className={cn(styles.caps, styles.capsSmall, styles.capsBelow)}>{tTiming('mahadasha')}</div>
        <PeriodBar segments={tracker.mahas} height={38} />
        {tracker.antars.length ? (
          <>
            <div className={cn(styles.caps, styles.capsSmall, styles.capsSpaced)}>{tTiming('antardasha')}</div>
            <PeriodBar segments={tracker.antars} height={22} />
          </>
        ) : null}
        {tracker.nowShare != null && (
          <div
            aria-hidden
            className={cn(styles.nowMarker, styles.nowMarkerBelowLabel)} style={{ left: `${Math.min(100, Math.max(0, tracker.nowShare))}%` }}
          />
        )}
      </div>
      <p className={styles.muted}>{tracker.nowLabel}</p>
      {tracker.pratyantars.length ? (
        <ZoomTrack
          caption={tTiming('pratyantardasha', { window: tracker.pratyantarWindow })}
          segments={tracker.pratyantars}
          nowShare={tracker.pratyantarNowShare}
        />
      ) : tracker.pratyantarWindow ? (
        <p className={styles.windowNote}>{tracker.pratyantarWindow}</p>
      ) : null}
      {tracker.sookshmas.length ? (
        <ZoomTrack
          caption={tTiming('sookshma', { window: tracker.sookshmaWindow })}
          segments={tracker.sookshmas}
          nowShare={tracker.sookshmaNowShare}
        />
      ) : null}
      <div>
        <div className={cn(styles.caps, styles.capsSmall, styles.capsBelow)}>{tTiming('transitsGochar')}</div>
        {!transits ? (
          <p className={styles.muted}>{tTiming('readingTransits')}</p>
        ) : !transits.available ? (
          <p className={styles.muted}>{transits.headline}</p>
        ) : (
          <div className={styles.stackTight}>
            <p className={cn(styles.textLarge, styles.textLargeTight)}>{transits.headline}</p>
            <div className={styles.transitGrid}>
              {transits.hits.map(hit => (
                <article key={hit.id} className={cn(styles.fitCard, FIT_CLASS[hit.fit])}>
                  <SectionLabel>
                    {tTiming('transitHit', {
                      planet: hit.planet,
                      house: hit.house,
                      sign: hit.signName,
                      retro: hit.retro ? tTiming('retrogradeSuffix') : '',
                    })}
                  </SectionLabel>
                  <div className={cn(styles.title, styles.titleSmall)}>{hit.label}</div>
                  <p className={styles.textTiny}>{hit.reading}</p>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className={styles.stackTight}>
        {tracker.mahas.map(seg => (
          <article key={seg.id} className={cn(styles.fitCard, styles.fitCardLarge, FIT_CLASS[seg.fit])}>
            <SectionLabel>
              {seg.live ? tTiming('nowPrefix') : ''}
              {tTiming('periodRange', { lord: seg.lord, start: seg.start, end: seg.end })}
            </SectionLabel>
            <div className={cn(styles.title, styles.titleLargeTight)}>{seg.label}</div>
            <p className={styles.textSmall}>{seg.reason}</p>
          </article>
        ))}
      </div>
    </div>
  )
}

function CareerCharts({ chart, showD10, highlight, d10Highlight }: { chart: ChartOutput; showD10: boolean; highlight: number[]; d10Highlight: number[] }) {
  const t = useTranslations('careerProfession.charts')
  const { hi } = useLang()
  const moonNakIndex = chart.grahas.find(g => g.id === 'Mo')?.nakshatraIndex ?? 0
  const d1Asc = chart.lagnas.ascRashi as Rashi
  const d10Asc = (chart.vargaLagnas?.D10 ?? d1Asc) as Rashi
  const d10Grahas = chart.vargas?.D10 ?? []
  const lagnaSign = (rashi: Rashi) => {
    const en = RASHI_SHORT[rashi]
    const sign = hi ? termHi(en) : en
    return t('lagna', { sign })
  }
  return (
    <div className={styles.chartGrid}>
      <article className={styles.chartCard}>
        <div className={styles.chartHead}>
          <span className={styles.caps}>{t('d1Label')}</span>
          <span className={styles.lagnaTag}>{lagnaSign(d1Asc)}</span>
        </div>
        <ChakraSelector
          ascRashi={d1Asc}
          grahas={chart.vargas?.D1 ?? chart.grahas}
          vargaName="D1"
          moonNakIndex={moonNakIndex}
          arudhas={chart.arudhas}
          tithiNumber={chart.panchang?.tithi?.number}
          varaNumber={chart.panchang?.vara?.number}
          lagnas={chart.lagnas}
          defaultStyle="north"
          size={280}
          highlightHouses={highlight}
        />
      </article>
      {showD10 && d10Grahas.length ? (
        <article className={styles.chartCard}>
          <div className={styles.chartHead}>
            <span className={styles.caps}>{t('d10Label')}</span>
            <span className={styles.lagnaTag}>{lagnaSign(d10Asc)}</span>
          </div>
          <ChakraSelector
            ascRashi={d10Asc}
            grahas={d10Grahas}
            vargaName="D10"
            moonNakIndex={moonNakIndex}
            lagnas={chart.lagnas}
            defaultStyle="north"
            size={280}
            highlightHouses={d10Highlight}
          />
        </article>
      ) : null}
    </div>
  )
}

function CareerReadingLoader() {
  const t = useTranslations('careerProfession.page')
  return (
    <div className={styles.loader}>
      <VedaanshLoader size={44} message={t('loader')} />
    </div>
  )
}

function CareerReading({ chart, userPlan = 'free' }: Props) {
  const tHero = useTranslations('careerProfession.hero')
  const tTabs = useTranslations('careerProfession.tabs')
  const tSections = useTranslations('careerProfession.sections')
  const tMethods = useTranslations('careerProfession.methods')
  const tPage = useTranslations('careerProfession.page')
  const tLocked = useTranslations('careerProfession.locked')
  const tBrief = useTranslations('careerProfession.brief')
  const tUi = useTranslations('careerProfession.ui')
  const tChange = useTranslations('careerProfession.change')
  const { setActiveTab } = useAppLayout()
  // Built on the server: Free gets a teaser, Gold+ the full reading (plan read from MongoDB).
  const { data: reading, error, loading } = useReading<CareerReadingData>('career', chart)
  const full = reading ? reading.full : planMeetsUiGate(userPlan, 'gold')
  const data = reading?.full ? reading.desk : null
  const teaser = reading && !reading.full ? reading : null
  const changeTeaser = teaser?.changeTeaser ?? null
  const head = data
    ? { headline: data.headline, summary: data.summary, verdict: data.advanced.delivery.verdict }
    : teaser?.desk ?? null
  const heroScores = data?.scores ?? teaser?.desk?.scores ?? []
  const transits: CareerTransitReading | null = reading?.full ? reading.transits : null
  const careerMethods = useMemo(
    (): { id: CareerMode; code: string; name: string; topic: string }[] => [
      { id: 'desk', code: tMethods('desk.code'), name: tMethods('desk.name'), topic: tMethods('desk.topic') },
      { id: 'method', code: tMethods('method.code'), name: tMethods('method.name'), topic: tMethods('method.topic') },
    ],
    [tMethods],
  )
  const views = useMemo(
    (): { id: View; label: string; hint: string; sections: Section[] }[] => [
      { id: 'overview', label: tTabs('overview'), hint: tTabs('overviewHint'), sections: ['overview'] },
      { id: 'promise', label: tTabs('promise'), hint: tTabs('promiseHint'), sections: ['delivery', 'strength', 'confirm'] },
      { id: 'houses', label: tTabs('houses'), hint: tTabs('housesHint'), sections: ['houses', 'planets', 'chain'] },
      { id: 'yogas', label: tTabs('yogas'), hint: tTabs('yogasHint'), sections: ['yogas', 'stars'] },
      { id: 'turns', label: tTabs('turns'), hint: tTabs('turnsHint'), sections: ['turns', 'support'] },
      { id: 'change', label: tTabs('change'), hint: tTabs('changeHint'), sections: ['change'] },
      { id: 'timing', label: tTabs('timing'), hint: tTabs('timingHint'), sections: ['timing'] },
      { id: 'action', label: tTabs('action'), hint: tTabs('actionHint'), sections: ['remedies', 'brief'] },
    ],
    [tTabs],
  )
  const [mode, setMode] = useState<CareerMode>('desk')
  const [view, setView] = useState<View>('overview')
  const activeView = views.find(v => v.id === view) ?? views[0]
  const has = (section: Section) => activeView.sections.includes(section)
  const [copied, setCopied] = useState(false)

  if (loading && !reading) return <CareerReadingLoader />
  if (error && !reading) {
    return (
      <div role="alert" className={styles.message}>
        {error}
      </div>
    )
  }
  if (!head) {
    return (
      <div className={styles.message}>
        {tPage('noAscendant')}
      </div>
    )
  }

  const copyBrief = async () => {
    if (!data) return
    try {
      await navigator.clipboard.writeText(data.brief.plain)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className={styles.root}>
      <header className={styles.hero}>
        <div className={styles.heroBody}>
          <div className={cn(styles.caps, styles.sectionLabel)}>{tHero('eyebrow')}</div>
          <label className={styles.methodField}>
            <span className={cn(styles.caps, styles.capsSmall)}>{tHero('methodLabel')}</span>
            <select
              aria-label={tHero('methodAria')}
              value={mode}
              onChange={e => setMode(e.target.value as CareerMode)}
              className={styles.methodSelect}
            >
              {careerMethods.map(m => (
                <option key={m.id} value={m.id}>
                  {m.code} · {m.name}
                </option>
              ))}
            </select>
          </label>
          <p className={styles.methodTopic}>
            {careerMethods.find(m => m.id === mode)?.topic}
          </p>
          {mode === 'desk' && (
            <>
              <h2 className={styles.headline}>{head.headline}</h2>
              <p className={styles.summary}>
                {head.summary}
              </p>
              <p className={styles.verdict}>
                {head.verdict}
              </p>
            </>
          )}
        </div>
        {heroScores.length ? <KarmaSkyline chart={chart} scores={heroScores} /> : null}
      </header>

      <CareerCharts
        chart={chart}
        showD10={full}
        highlight={mode === 'method' ? [1, 6, 7, 10, 11] : [10]}
        d10Highlight={mode === 'method' ? [1, 5, 10] : [10]}
      />

      {mode === 'method' && <CareerMethodPanel reading={reading} />}

      {mode === 'desk' && teaser && (
        <>
          <div className={styles.scoreGrid}>
            {(teaser.desk?.scores ?? []).map(d => (
              <ScoreMeter key={d.id} icon={CAREER_SCORE_ICONS[d.id]} label={d.label} planet={d.planet} score={d.score} summary={d.summary} />
            ))}
          </div>
          {changeTeaser && (
            <article className={cn(styles.panelCard, styles.teaserCard, styles.artCard)}>
              <Signpost />
              <div>
                <SectionLabel>{tChange('teaserTitle')}</SectionLabel>
                <div className={cn(styles.title, styles.titleTeaser)}>{changeTeaser.stabilityLabel}</div>
                <p className={styles.teaserNow}>{changeTeaser.nowAnswer}</p>
                <p className={styles.teaserText}>{tChange('teaserText')}</p>
              </div>
            </article>
          )}
          <PlanGate userPlan={userPlan} required="gold" featureName={tPage('featureName')}>
            <div className={cn(styles.lockedBox, styles.artCard)}>
              <BriefcaseArt />
              <div>
                <div className={styles.lockedTitle}>{tLocked('title')}</div>
                <div className={styles.lockedText}>
                  {tLocked('text')}
                </div>
              </div>
            </div>
          </PlanGate>
        </>
      )}

      {mode === 'desk' && data && reading?.full && (
        <>
          <div
            className={styles.viewBar}
            role="group"
            aria-label={tTabs('aria')}
          >
            {views.map(v => (
              <button
                key={v.id}
                type="button"
                title={v.hint}
                aria-pressed={view === v.id}
                onClick={() => setView(v.id)}
                className={cn(styles.viewBtn, view === v.id && styles.viewBtnActive)}
              >
                {v.label}
              </button>
            ))}
          </div>
          <p className={styles.viewHint}>{activeView.hint}</p>

          {has('delivery') && (
            <>
              <article className={styles.panelCard}>
                <SectionLabel>{tSections('delivery')}</SectionLabel>
                <h3 className={cn(styles.deliveryTitle, TONE_CLASS[data.advanced.delivery.tone])}>
                  {data.advanced.delivery.verdict}
                </h3>
                <p className={styles.textLarge}>{data.advanced.delivery.reading}</p>
              </article>
              <SectionLabel>{tSections('deliveryVotes')}</SectionLabel>
              <AnswerGrid notes={data.advanced.delivery.votes} />
              <SectionLabel>{tSections('prosperity')}</SectionLabel>
              <AnswerGrid notes={data.advanced.prosperity.notes} />
              <p className={styles.closing}>{data.advanced.prosperity.closing}</p>
            </>
          )}

          {has('strength') && (
            <>
              <SectionLabel>{tSections('strengthPlanets')}</SectionLabel>
              <div className={styles.stack}>
                {data.advanced.strength.rows.map(row => (
                  <article key={row.id} className={cn(styles.toneCardRoomy, TONE_CLASS[row.tone])}>
                    <SectionLabel>{tSections('rolePlanet', { role: row.role, planet: row.planet })}</SectionLabel>
                    <div className={cn(styles.title, styles.titleLarge)}>{row.dignity}</div>
                    <p className={styles.text}>{row.reading}</p>
                  </article>
                ))}
              </div>
              {data.advanced.strength.houses.length ? (
                <>
                  <SectionLabel>{tSections('livelihoodHouses')}</SectionLabel>
                  <div className={styles.narrowGrid}>
                    {data.advanced.strength.houses.map(h => (
                      <article key={h.house} className={cn(styles.outlineCard, styles.outlineCardToned, TONE_CLASS[h.tone])}>
                        <SectionLabel>{tSections('livelihoodHouseRow', { house: h.house, label: h.label })}</SectionLabel>
                        <div className={cn(styles.title, styles.titleLarge)}>
                          {[h.bindus != null ? tUi('bindus', { count: h.bindus }) : '', h.bhava ?? ''].filter(Boolean).join(' · ')}
                        </div>
                        <p className={styles.textSmall}>{h.reading}</p>
                      </article>
                    ))}
                  </div>
                </>
              ) : null}
              <p className={styles.closing}>{data.advanced.strength.closing}</p>
            </>
          )}

          {has('turns') && (
            <>
              <article className={styles.panelCard}>
                <SectionLabel>{tSections('turns')}</SectionLabel>
                <h3 className={styles.panelTitle}>
                  {data.advanced.turns.headline}
                </h3>
                <p className={styles.panelClosing}>{data.advanced.turns.closing}</p>
              </article>
              <AnswerGrid notes={data.advanced.turns.notes} />
            </>
          )}

          {has('support') && (
            <>
              <article className={styles.panelCard}>
                <SectionLabel>{tSections('support')}</SectionLabel>
                <h3 className={cn(styles.panelTitle, styles.panelTitleToned, TONE_CLASS[data.advanced.support.tone])}>
                  {data.advanced.support.headline}
                </h3>
                <p className={styles.panelClosing}>{data.advanced.support.closing}</p>
              </article>
              <SectionLabel>{tSections('argala')}</SectionLabel>
              <AnswerGrid notes={data.advanced.support.argala} />
              <SectionLabel>{tSections('room')}</SectionLabel>
              <AnswerGrid notes={data.advanced.support.room} />
            </>
          )}

          {has('overview') && (
            <>
              <div className={styles.scoreGrid}>
                {data.scores.map(d => (
                  <ScoreMeter key={d.id} icon={CAREER_SCORE_ICONS[d.id]} label={d.label} planet={d.planet} score={d.score} summary={d.summary} />
                ))}
              </div>
              <SectionLabel>{tSections('sixQuestions')}</SectionLabel>
              <div className={styles.questionGrid}>
                {data.significators.map(s => (
                  <article
                    key={s.id}
                    className={cn(styles.significator, TONE_CLASS[s.tone])}
                  >
                    <div className={styles.sigTitle}>{s.title}</div>
                    <div className={styles.sigQuestion}>{s.question}</div>
                    <div className={styles.sigPlacement}>{s.placement}</div>
                    <p className={styles.text}>{s.reading}</p>
                  </article>
                ))}
              </div>
              <div className={styles.wideGrid}>
                <article className={cn(styles.boxCard, styles.boxCardShaded)}>
                  <SectionLabel>{data.track.headline}</SectionLabel>
                  <p className={styles.textLarge}>{data.track.prediction}</p>
                  <p className={styles.trackDo}>{data.track.doThis}</p>
                  {data.track.factors.length ? (
                    <p className={styles.factors}>
                      {data.track.factors.join(' · ')}
                    </p>
                  ) : null}
                </article>
                <article className={styles.boxCard}>
                  <SectionLabel>{data.foreign.headline}</SectionLabel>
                  <p className={styles.textLarge}>{data.foreign.prediction}</p>
                  {data.foreign.factors.length ? (
                    <p className={styles.factors}>
                      {data.foreign.factors.join(' · ')}
                    </p>
                  ) : null}
                </article>
              </div>
              <SectionLabel>{tSections('professionFields')}</SectionLabel>
              <div className={styles.narrowGrid}>
                {data.fields.map(f => (
                  <article key={f.field} className={cn(styles.softCard, styles.fieldCard)}>
                    <div className={styles.title}>{f.field}</div>
                    <p className={styles.fieldWhy}>{f.why}</p>
                  </article>
                ))}
              </div>
            </>
          )}

          {has('houses') && (
            <>
              <SectionLabel>{tSections('feedLivelihood')}</SectionLabel>
              <div className={styles.wideGrid}>
                {data.houses.map(h => (
                  <article key={h.house} className={cn(styles.toneCardRoomy, TONE_CLASS[h.tone])}>
                    <SectionLabel>{tSections('houseSign', { house: h.house, sign: h.signName })}</SectionLabel>
                    <div className={cn(styles.title, styles.titleBelow)}>{h.role}</div>
                    <p className={styles.text}>{h.reading}</p>
                  </article>
                ))}
              </div>
              {(data.fromMoon || data.fromSun) && (
                <>
                  <SectionLabel>{tSections('phaladeepika')}</SectionLabel>
                  <div className={styles.wideGrid}>
                    {[data.fromMoon, data.fromSun].filter(Boolean).map(card => (
                      <article key={card!.title} className={cn(styles.outlineCard, styles.outlineCardRoomy, styles.outlineCardToned, TONE_CLASS[card!.tone])}>
                        <SectionLabel>{tSections('cardTitleSign', { title: card!.title, sign: card!.signName })}</SectionLabel>
                        <p className={styles.text}>{card!.reading}</p>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {has('yogas') && (
            <>
              <SectionLabel>{tSections('careerYogas')}</SectionLabel>
              <NoteList notes={data.yogas} />
            </>
          )}

          {has('planets') && (
            <>
              <SectionLabel>{tSections('planetsAtWork')}</SectionLabel>
              <NoteList notes={data.planets} />
            </>
          )}

          {has('chain') && (
            <>
              <SectionLabel>{tSections('dispositorChain')}</SectionLabel>
              <div className={styles.stack}>
                {data.advanced.chain.steps.map((step, index) => (
                  <article key={`${step.planet}-${index}`} className={styles.softCard}>
                    <SectionLabel>{tSections('stepHouse', { step: index + 1, house: step.house })}</SectionLabel>
                    <div className={cn(styles.title, styles.titleLarge)}>{tSections('planetInSign', { planet: step.planet, sign: step.signName })}</div>
                    <p className={styles.text}>{step.reading}</p>
                  </article>
                ))}
              </div>
              <p className={styles.closing}>{data.advanced.chain.closing}</p>
              <SectionLabel>{tSections('whoSees')}</SectionLabel>
              <AnswerGrid notes={data.advanced.chain.aspects} />
              <SectionLabel>{tSections('planetConditions')}</SectionLabel>
              <AnswerGrid notes={data.advanced.chain.conditions} />
              <SectionLabel>{tSections('vargaLadder')}</SectionLabel>
              <div className={styles.narrowGrid}>
                {data.advanced.ladder.rows.map(row => (
                  <article key={row.varga} className={cn(styles.toneCard, TONE_CLASS[row.tone])}>
                    <SectionLabel>
                      {row.house != null ? tSections('vargaHouse', { varga: row.varga, house: row.house }) : tSections('vargaOnly', { varga: row.varga })}
                    </SectionLabel>
                    <div className={cn(styles.title, styles.titleLarge)}>{row.signName}</div>
                    <p className={styles.textSmall}>{row.reading}</p>
                  </article>
                ))}
              </div>
              <p className={styles.closing}>{data.advanced.ladder.closing}</p>
            </>
          )}

          {has('stars') && (
            <>
              <SectionLabel>{tSections('nakshatraFormula')}</SectionLabel>
              <article className={styles.softPanel}>
                <p className={styles.formulaText}>{data.nakshatra.formula}</p>
              </article>
              <div className={styles.stack}>
                {data.nakshatra.rows.map(row => (
                  <article key={row.label} className={cn(styles.outlineCard, styles.outlineCardRoomy)}>
                    <div className={styles.rowHead}>
                      <strong className={styles.rowLabel}>{row.label}</strong>
                      <span className={styles.rowPriority}>{row.priority}</span>
                    </div>
                    <div className={styles.rowNak}>
                      {tSections('nakshatraPada', { nakshatra: row.nakshatra, pada: row.pada })}
                    </div>
                    <p className={styles.text}>{row.line}</p>
                    {row.fields.length ? (
                      <p className={styles.rowFields}>
                        {row.fields.join(' · ')}
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
              <p className={styles.linkLine}>
                <Link href="/nakshatra/profession" className={styles.labLink}>
                  {tSections('openNakshatraLab')}
                </Link>
              </p>
            </>
          )}

          {has('confirm') && (
            <>
              <SectionLabel>{tSections('confirmHold')}</SectionLabel>
              <div className={styles.stack}>
                {data.navamsha && (
                  <article className={cn(styles.toneCardRoomy, TONE_CLASS[data.navamsha.tone])}>
                    <SectionLabel>{tSections('navamshaLord', { sign: data.navamsha.signName })}</SectionLabel>
                    <p className={cn(styles.text, styles.textRelaxed)}>{data.navamsha.reading}</p>
                  </article>
                )}
                {data.dashamsha && (
                  <article className={cn(styles.toneCardRoomy, TONE_CLASS[data.dashamsha.tone])}>
                    <SectionLabel>{tSections('dashamshaLagna', { lagna: data.dashamsha.lagnaName })}</SectionLabel>
                    <p className={cn(styles.text, styles.textRelaxed)}>{data.dashamsha.reading}</p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('dashamsa')}
                      className={cn(styles.pillBtn, styles.dashBtn)}
                    >
                      {tSections('openDashamsha')}
                    </button>
                  </article>
                )}
                {data.a10 && (
                  <article className={cn(styles.toneCardRoomy, TONE_CLASS[data.a10.tone])}>
                    <SectionLabel>{tSections('a10', { sign: data.a10.signName, house: data.a10.house })}</SectionLabel>
                    <p className={cn(styles.text, styles.textRelaxed)}>{data.a10.reading}</p>
                  </article>
                )}
                {!data.navamsha && !data.dashamsha && !data.a10 && (
                  <p className={styles.mutedLarge}>
                    {tSections('recalculateDivisionals')}
                  </p>
                )}
              </div>
            </>
          )}

          {has('change') && <CareerChangeSection data={reading.change} />}

          {has('timing') && (
            <>
              <SectionLabel>{tSections('timingFavor')}</SectionLabel>
              <CareerPeriodTracker tracker={data.tracker} transits={transits} />
            </>
          )}

          {has('remedies') && (
            <>
              <SectionLabel>{tSections('remedies')}</SectionLabel>
              <NoteList notes={data.remedies} />
              <p className={styles.closing}>{data.ethics}</p>
            </>
          )}

          {has('brief') && (
            <>
              <div className={styles.briefHead}>
                <SectionLabel>{tSections('consultantBrief')}</SectionLabel>
                <button
                  type="button"
                  onClick={copyBrief}
                  className={cn(styles.pillBtn, styles.copyBtn)}
                >
                  {copied ? tBrief('copied') : tBrief('copy')}
                </button>
              </div>
              {data.brief.sections.map(s => (
                <article key={s.heading} className={cn(styles.softPanel, styles.briefCard)}>
                  <SectionLabel>{s.heading}</SectionLabel>
                  <p className={styles.briefText}>{s.body}</p>
                </article>
              ))}
            </>
          )}
        </>
      )}
    </div>
  )
}

export function CareerProfessionPanel({ chart, userPlan = 'free' }: Props) {
  const [shown, setShown] = useState(false)
  const [, startTransition] = useTransition()

  useEffect(() => {
    setShown(false)
    const frame = requestAnimationFrame(() => {
      startTransition(() => setShown(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [chart, startTransition])

  if (!shown) {
    return <CareerReadingLoader />
  }
  return <CareerReading chart={chart} userPlan={userPlan} />
}
