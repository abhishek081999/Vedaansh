'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/SevenChakrasPanel.tsx
//  Seven chakras from the D1 birth chart, transits and the running dasha.
//  Built on the server (POST /api/readings/chakras). Free gets the
//  birth-chart preview; Gold+ gets transit/dasha, reasons and remedies.
//
//  Layout: seated body map with the lotuses on the spine (select one to
//  read it), the selected chakra's card (with its D9 check and body
//  links), the rainbow chakra chart, the lifetime dasha map, remedies
//  weakest first, and the 21/43-day practice tracker.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import { Lock, Moon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { ReadingPending } from '@/components/ui/patterns/ReadingPending'
import { Button } from '@/components/ui/primitives/Button'
import { useReading } from '@/hooks/useReading'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { cn } from '@/lib/ui/cn'
import type { ChakraReadingResult } from '@/lib/readings/chakras'
import type { ChakraId, ChakraReading, ChakraRemedy } from '@/lib/engine/sevenChakras'
import { GRAHA_NAMES, RASHI_SHORT, type ChartOutput, type GrahaId, type Rashi, type UserPlan } from '@/types/astrology'
import { CHAKRA_HUE, ChakraBodyMap, ChakraLotus } from './chakraVisuals'
import { ChakraDashaMap } from './ChakraDashaMap'
import { ChakraPracticeTracker } from './ChakraPracticeTracker'
import css from './SevenChakrasPanel.module.css'

interface Props {
  chart: ChartOutput
  userPlan?: UserPlan
}

type T = ReturnType<typeof useTranslations>

/** Local calendar day as YYYY-MM-DD. */
const localDay = (d: Date) => d.toLocaleDateString('en-CA')

const fmtDelta = (n: number) => (n > 0 ? `+${n}` : `${n}`)

export function SevenChakrasPanel({ chart, userPlan = 'free' }: Props) {
  const t = useTranslations('chart.sevenChakras')
  const { hi } = useLang()
  const gold = planMeetsUiGate(userPlan, 'gold')
  const [today] = useState(() => localDay(new Date()))
  const [date, setDate] = useState(today)
  const [picked, setPicked] = useState<ChakraId | null>(null)

  const res = useReading<ChakraReadingResult>('chakras', chart, gold ? { date } : {})
  const data = res.data
  if (!data) return <ReadingPending error={res.error} />

  const planet = (id: GrahaId) => (hi ? GRAHA_HI[id] : GRAHA_NAMES[id])
  const sign = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_SHORT[r])
  const nameOf = (id: string) => data.chakras.find(c => c.id === id)?.name ?? id
  const pick = (id: ChakraId) => {
    setPicked(id)
    document.getElementById('chakra-body-map')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const selectedId = picked ?? data.pattern.weakest
  const selected = data.chakras.find(c => c.id === selectedId) ?? data.chakras[0]
  // Crown first, as the body reads top to bottom.
  const topDown = [...data.chakras].reverse()
  const moonChakra = data.moonToday?.chakraId ?? null
  const showNow = data.full && data.chakras.some(c => c.total !== c.natal)

  const mapProps = {
    rows: topDown,
    selected: selected.id,
    moonChakra,
    onSelect: setPicked,
    ariaLabel: t('bodyAria'),
  }

  return (
    <div className={css.root}>
      {!data.full && (
        <div className={css.freeNote}>
          <span className={css.freeNoteText}>
            <Lock size={14} aria-hidden />
            {t('freeNote')}
          </span>
          <Link href="/pricing">
            <Button variant="primary" size="sm">{t('viewPlans')}</Button>
          </Link>
        </div>
      )}

      {data.full && (
        <div className={css.toolbar}>
          <label className={css.dateLabel}>
            {t('dateLabel')}
            <input
              type="date"
              className={css.dateInput}
              value={date}
              min="1900-01-01"
              max="2100-12-31"
              onChange={e => e.target.value && setDate(e.target.value)}
            />
          </label>
          {date !== today && (
            <button type="button" className={css.linkBtn} onClick={() => setDate(today)}>
              {t('today')}
            </button>
          )}
          {res.loading && <span className={css.muted} aria-live="polite">…</span>}
        </div>
      )}

      {/* ── Body map ─────────────────────────────────────── */}
      <section className={css.hero} id="chakra-body-map">
        <div className={css.heroHead}>
          <h4 className={css.heroTitle}>{t('columnTitle')}</h4>
          <p className={css.muted}>{t('selectHint')}</p>
        </div>
        <ChakraBodyMap {...mapProps} withLabels className={css.mapWide} />
        <ChakraBodyMap {...mapProps} withLabels={false} className={css.mapNarrow} />
        <div className={css.legend}>
          <span><i className={css.swatchNatal} />{t('seriesNatal')}</span>
          {showNow && <span><i className={css.swatchNow} />{t('seriesNow')}</span>}
          {moonChakra && <span><Moon size={12} aria-hidden />{t('moonTitle')}</span>}
        </div>
      </section>

      <div className={css.grid}>
        <SelectedCard c={selected} full={data.full} planet={planet} sign={sign} t={t} />
        <div className={css.stack}>
          {data.moonToday && (
            <section className={css.card} style={{ ['--c' as string]: CHAKRA_HUE[data.moonToday.chakraId] }}>
              <h4 className={css.cardTitle}>
                <Moon size={14} aria-hidden /> {t('moonTitle')}
                <button type="button" className={css.moonName} onClick={() => setPicked(data.moonToday!.chakraId)}>
                  {nameOf(data.moonToday.chakraId)}
                </button>
              </h4>
              <p className={css.text}>{data.moonToday.text}</p>
            </section>
          )}
          <section className={css.card}>
            <h4 className={css.cardTitle}>{t('patternTitle')}</h4>
            <p className={css.patternName}>{data.pattern.title}</p>
            {data.pattern.text && <p className={css.text}>{data.pattern.text}</p>}
            <div className={css.chips}>
              <span className={css.chip}>{t('lowerAvg', { n: data.pattern.lowerAvg })}</span>
              <span className={css.chip}>{t('heartScore', { n: data.pattern.heart })}</span>
              <span className={css.chip}>{t('upperAvg', { n: data.pattern.upperAvg })}</span>
              <span className={css.chip}>{t('weakest', { name: nameOf(data.pattern.weakest) })}</span>
              <span className={css.chip}>{t('strongest', { name: nameOf(data.pattern.strongest) })}</span>
            </div>
          </section>
        </div>
      </div>

      {/* ── Rainbow chakra chart ─────────────────────────── */}
      <section className={css.card}>
        <h4 className={css.cardTitle}>{t('radarTitle')}</h4>
        <div className={css.strip} role="list">
          {data.chakras.map(c => (
            <button
              key={c.id}
              type="button"
              role="listitem"
              className={cn(css.col, c.id === selected.id && css.colActive)}
              style={{ ['--c' as string]: CHAKRA_HUE[c.id] }}
              onClick={() => setPicked(c.id)}
              aria-label={t('scoreAria', { name: c.name, n: c.total })}
            >
              <span className={css.colName}>{c.name}</span>
              <span className={css.colPlain}>{c.plainName}</span>
              <svg viewBox="-24 -24 48 48" className={css.colLotus} aria-hidden>
                <circle r={23} fill="rgba(255,255,255,0.92)" />
                <ChakraLotus id={c.id} R={15} glow={0} />
              </svg>
              <span className={css.colBija}>{c.bija}</span>
              <span className={css.colElement}>{c.element}</span>
              <span className={css.colScore}>{c.total}</span>
              <span className={css.colState}>{c.stateLabel}</span>
            </button>
          ))}
        </div>
      </section>

      {/* ── Lifetime dasha map ───────────────────────────── */}
      <ChakraDashaMap
        map={data.dashaMap}
        birth={(chart.meta.julianDay - 2440587.5) * 86_400_000}
        at={data.at}
        full={data.full}
        nameOf={nameOf}
        onSelect={pick}
        t={t}
        locale={hi ? 'hi-IN' : 'en-IN'}
      />

      {/* ── Remedies ─────────────────────────────────────── */}
      <section className={css.card}>
        <h4 className={css.cardTitle}>{t('remediesTitle')}</h4>
        <p className={css.muted}>{t('remediesHint')}</p>
        {data.full ? (
          <div className={css.remedyGrid}>
            {data.remedies.map(r => (
              <RemedyCard key={r.chakraId} r={r} name={nameOf(r.chakraId)} t={t} />
            ))}
          </div>
        ) : (
          <>
            <div className={css.chips}>
              {data.remedies.map(r => (
                <span key={r.chakraId} className={css.bijaChip} style={{ ['--c' as string]: CHAKRA_HUE[r.chakraId] }}>
                  {nameOf(r.chakraId)} · {r.bija}
                </span>
              ))}
            </div>
            <p className={css.lockLine}><Lock size={12} aria-hidden /> {t('lockedRemedies')}</p>
          </>
        )}
      </section>

      <ChakraPracticeTracker
        chart={chart}
        gold={gold}
        order={data.remedies.map(r => r.chakraId)}
        nameOf={nameOf}
      />

      <p className={css.source}>
        <strong>{t('sourceLabel')}:</strong> {data.mappingSource}
      </p>
    </div>
  )
}

function SelectedCard({
  c, full, planet, sign, t,
}: {
  c: ChakraReading
  full: boolean
  planet: (id: GrahaId) => string
  sign: (r: Rashi) => string
  t: T
}) {
  return (
    <section className={css.selected} style={{ ['--c' as string]: CHAKRA_HUE[c.id] }} aria-live="polite">
      <header className={css.selHead}>
        <svg viewBox="-26 -26 52 52" className={css.selLotus} aria-hidden>
          <ChakraLotus id={c.id} R={17} glow={0.8} />
        </svg>
        <div className={css.selTitle}>
          <h4>{c.name} <span>{c.plainName}</span></h4>
          <p>{c.theme}</p>
        </div>
        <div className={css.selScore}>
          <strong>{c.total}</strong>
          <span className={cn(css.state, css[`s_${c.state}`])}>{c.stateLabel}</span>
        </div>
      </header>

      {full && (c.transitDelta !== 0 || c.dashaDelta !== 0) && (
        <p className={css.deltas}>
          {t('natal')} {c.natal}
          {c.transitDelta !== 0 && <> · {t('transit')} {fmtDelta(c.transitDelta)}</>}
          {c.dashaDelta !== 0 && <> · {t('dasha')} {fmtDelta(c.dashaDelta)}</>}
        </p>
      )}

      <dl className={css.meta}>
        <div><dt>{t('rulers')}</dt><dd>{c.rulers.map(planet).join(', ')}</dd></div>
        <div><dt>{t('signs')}</dt><dd>{c.signs.map(sign).join(', ')}</dd></div>
        <div><dt>{t('element')}</dt><dd>{c.element}</dd></div>
        <div><dt>{t('bija')}</dt><dd>{c.bija}</dd></div>
        <div className={css.metaWide}><dt>{t('body')}</dt><dd>{c.body}</dd></div>
      </dl>

      {c.summary && <p className={css.text}>{c.summary}</p>}

      <h5 className={css.subTitle}>{t('d9Title')}</h5>
      {c.navamsha ? (
        <div className={css.d9}>
          <p className={css.d9Verdict}><strong>{c.navamsha.title}.</strong> {c.navamsha.text}</p>
          <div className={css.chips}>
            {c.navamsha.rulers.map(r => (
              <span key={r.graha} className={css.chip}>
                {planet(r.graha)}: {r.vargottama ? t('vargottama') : t('d1d9', { d1: t(`dig_${r.d1}`), d9: t(`dig_${r.d9}`) })}
              </span>
            ))}
          </div>
        </div>
      ) : full ? (
        <p className={css.muted}>{t('d9None')}</p>
      ) : (
        <p className={css.lockLine}><Lock size={12} aria-hidden /> {t('d9Locked')}</p>
      )}

      <h5 className={css.subTitle}>{t('bodyTitle')}</h5>
      <dl className={css.meta}>
        <div><dt>{t('dosha')}</dt><dd>{c.health.doshaLabel}</dd></div>
        <div><dt>{t('gland')}</dt><dd>{c.health.gland}</dd></div>
        {c.health.watch && (
          <div className={css.metaWide}>
            <dt>{t(c.state === 'blocked' || c.state === 'weak' || c.state === 'overactive' ? 'watchNow' : 'watch')}</dt>
            <dd>{c.health.watch}</dd>
          </div>
        )}
      </dl>
      <p className={css.muted}>{t('healthNote')}</p>

      {full ? (
        <>
          <h5 className={css.subTitle}>{t('whyTitle')}</h5>
          <ul className={css.reasons}>
            {c.reasons.map((r, i) => (
              <li key={`${r.code}-${i}`}>
                <span className={cn(css.delta, r.delta > 0 ? css.pos : css.neg)}>{fmtDelta(r.delta)}</span>
                <span>{r.text}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className={css.lockLine}><Lock size={12} aria-hidden /> {t('lockedReasons')}</p>
      )}
    </section>
  )
}

function RemedyCard({ r, name, t }: { r: ChakraRemedy; name: string; t: T }) {
  return (
    <article className={css.remedy} style={{ ['--c' as string]: CHAKRA_HUE[r.chakraId] }}>
      <header className={css.remedyHead}>
        <svg viewBox="-24 -24 48 48" className={css.remedyLotus} aria-hidden>
          <ChakraLotus id={r.chakraId} R={16} glow={0.5} />
        </svg>
        <span className={css.remedyName}>{name}</span>
        <span className={cn(css.priority, css[`p_${r.priority}`])}>{t(`priority_${r.priority}`)}</span>
      </header>
      <dl className={cn(css.meta, css.metaStack)}>
        <div><dt>{t('bija')}</dt><dd>{r.bija}</dd></div>
        <div><dt>{t('mantra')}</dt><dd>{r.mantra}</dd></div>
        <div><dt>{t('timing')}</dt><dd>{r.timing}</dd></div>
        <div><dt>{t('asanas')}</dt><dd>{r.asanas.join(' · ')}</dd></div>
        <div><dt>{t('pranayama')}</dt><dd>{r.pranayama}</dd></div>
        <div><dt>{t('gemstone')}</dt><dd>{r.gemstone}</dd></div>
      </dl>
    </article>
  )
}
