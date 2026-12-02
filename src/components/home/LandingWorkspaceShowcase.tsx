'use client'
// ─────────────────────────────────────────────────────────────
//  src/components/home/LandingWorkspaceShowcase.tsx
//  Bento preview of the chart workspace. Values are one coherent,
//  labelled sample: Simha lagna, Moon in Mula (so Ketu dasha first).
// ─────────────────────────────────────────────────────────────

import { useLocale, useTranslations } from 'next-intl'
import { VedicSectionHeader } from '@/components/ui/VedicSectionHeader'
import { GRAHA_HI, GRAHA_SHORT_HI } from '@/i18n/jyotish'
import { GRAHA_NAMES, type GrahaId } from '@/types/astrology'
import styles from '@/components/home/LandingSections.module.css'

const S = 240
const Q = S / 4
const M = S / 2

const LAGNA_RASHI = 5 // Simha
/** North Indian layout: house 1 is the top diamond, counting anticlockwise. */
const HOUSES: { label: [number, number]; grahas: [GrahaId, number][] }[] = [
  { label: [M, Q + 14], grahas: [['Ju', 14]] },
  { label: [Q, 26], grahas: [] },
  { label: [26, Q], grahas: [['Ke', 22]] },
  { label: [Q, M], grahas: [] },
  { label: [26, 3 * Q], grahas: [['Mo', 1]] },
  { label: [Q, S - 26], grahas: [['Sa', 3]] },
  { label: [M, 3 * Q - 14], grahas: [] },
  { label: [3 * Q, S - 26], grahas: [] },
  { label: [S - 26, 3 * Q], grahas: [['Ra', 22]] },
  { label: [3 * Q, M], grahas: [['Su', 18], ['Me', 4]] },
  { label: [S - 26, Q], grahas: [['Ve', 11]] },
  { label: [3 * Q, 26], grahas: [['Ma', 9]] },
]
const rashiOfHouse = (house: number) => ((LAGNA_RASHI + house - 2) % 12) + 1

// Vimshottari from birth: Moon at 1° Dhanu (Mula) leaves ~6.5 years of Ketu.
const MAHADASHAS: [GrahaId, number][] = [
  ['Ke', 6.5], ['Ve', 20], ['Su', 6], ['Mo', 10], ['Ma', 7], ['Ra', 18], ['Ju', 16], ['Sa', 19], ['Me', 17],
]
const LIFESPAN = MAHADASHAS.reduce((sum, [, years]) => sum + years, 0)
const SAMPLE_AGE = 34
const ACTIVE_MD: GrahaId = 'Mo'
/** Moon mahadasha sub-periods, in months (they sum to the 120 months of Moon's 10 years). */
const MOON_ANTARDASHAS: [GrahaId, number][] = [
  ['Mo', 10], ['Ma', 7], ['Ra', 18], ['Ju', 16], ['Sa', 19], ['Me', 17], ['Ke', 7], ['Ve', 20], ['Su', 6],
]
const ACTIVE_AD: GrahaId = 'Ra'
const AGE_TICKS = [0, 20, 40, 60, 80, 100, 120]

// Sample Sarvashtakavarga by sign (Mesha first); bindus total the classical 337.
const SAMPLE_SAV = [28, 31, 25, 33, 27, 30, 26, 29, 24, 32, 26, 26]
const SAV_AVERAGE = 28
const SAV_MIN = 18
const SAV_MAX = 34
const RASHI_GLYPHS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓']

// Shadbala in rupas against the BPHS minimum for each graha.
const SAMPLE_SHADBALA: [GrahaId, number, number][] = [
  ['Su', 8.3, 6.5], ['Mo', 6.4, 6], ['Ma', 4.6, 5], ['Me', 6.8, 7], ['Ju', 9.2, 6.5], ['Ve', 6.5, 5.5], ['Sa', 5.4, 5],
]
const SHADBALA_SCALE = 10

const SHODASHAVARGA = ['D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10', 'D12', 'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45', 'D60']
const KEY_VARGAS = new Set(['D1', 'D9', 'D10'])

const pct = (value: number, total: number) => `${(value / total) * 100}%`

export function LandingWorkspaceShowcase({ onOpen }: { onOpen: () => void }) {
  const t = useTranslations('home.showcase')
  const isHi = useLocale() === 'hi'
  const short = (id: GrahaId) => (isHi ? GRAHA_SHORT_HI[id] : id)
  const name = (id: GrahaId) => (isHi ? GRAHA_HI[id] : GRAHA_NAMES[id])

  let mdStart = 0
  const mdRows = MAHADASHAS.map(([lord, years]) => {
    const row = { lord, years, start: mdStart }
    mdStart += years
    return row
  })
  const strongCount = SAMPLE_SHADBALA.filter(([, rupas, min]) => rupas >= min).length

  return (
    <div className="landing-section-row-content">
      <VedicSectionHeader
        kicker={t('kicker')}
        title={t('title')}
        description={t('description')}
        theme="gold"
      />
      <div className={styles.bento} data-stagger>
        <article className={`${styles.bentoCard} ${styles.bentoChart}`} data-spotlight>
          <header>
            <h3>{t('rashi.title')}</h3>
            <p>{t('rashi.text')}</p>
          </header>
          <svg viewBox={`-1 -1 ${S + 2} ${S + 2}`} role="img" aria-label={t('rashi.aria')}>
            <path className={styles.chartLagna} d={`M${M} 0L${3 * Q} ${Q}L${M} ${M}L${Q} ${Q}Z`} />
            <g className={styles.chartLines}>
              <rect width={S} height={S} />
              <path d={`M0 0L${S} ${S}M${S} 0L0 ${S}M${M} 0L${S} ${M}L${M} ${S}L0 ${M}Z`} />
            </g>
            <text x={M} y={14} className={styles.chartLagnaLabel}>{t('rashi.lagna')}</text>
            {HOUSES.map((house, i) => (
              <g key={i}>
                <text x={house.label[0]} y={house.label[1] - 9} className={styles.chartHouse}>{rashiOfHouse(i + 1)}</text>
                {house.grahas.map(([id, deg], j) => (
                  <text
                    key={id}
                    x={house.label[0]}
                    y={house.label[1] + 5 + j * 13 - (house.grahas.length - 1) * 4}
                    className={styles.chartGraha}
                  >
                    {short(id)}
                    <tspan className={styles.chartDeg} dx={1}>{deg}°</tspan>
                  </text>
                ))}
              </g>
            ))}
          </svg>
          <p className={styles.chartFoot}>
            <span>{t('rashi.legend')}</span>
            <span className={styles.sampleTag}>{t('rashi.sample')}</span>
          </p>
        </article>

        <article className={`${styles.bentoCard} ${styles.bentoWide}`} data-spotlight>
          <header>
            <h3>{t('dasha.title')}</h3>
            <p>{t('dasha.text')}</p>
          </header>
          <div className={styles.dashaTimeline}>
            <div className={styles.dashaBar} role="img" aria-label={t('dasha.aria')}>
              {mdRows.map(({ lord, years }) => (
                <span key={lord} style={{ flexGrow: years }} data-active={lord === ACTIVE_MD || undefined}>
                  <b>{short(lord)}</b>
                  <small>{Math.round(years)}</small>
                </span>
              ))}
            </div>
            <div className={styles.dashaNow} style={{ left: pct(SAMPLE_AGE, LIFESPAN) }}>
              <span>{t('dasha.now', { age: SAMPLE_AGE })}</span>
            </div>
            <div className={styles.dashaAxis} aria-hidden>
              {AGE_TICKS.map((age) => (
                <span key={age} style={{ left: pct(Math.min(age, LIFESPAN), LIFESPAN) }}>{age}</span>
              ))}
            </div>
          </div>
          <div className={styles.antardasha}>
            <p>{t('dasha.sub', { lord: name(ACTIVE_MD) })}</p>
            <div className={styles.dashaBar} role="img" aria-label={t('dasha.subAria', { lord: name(ACTIVE_MD), current: name(ACTIVE_AD) })}>
              {MOON_ANTARDASHAS.map(([lord, months]) => (
                <span key={lord} style={{ flexGrow: months }} data-active={lord === ACTIVE_AD || undefined}>
                  <b>{short(lord)}</b>
                </span>
              ))}
            </div>
          </div>
        </article>

        <article className={styles.bentoCard} data-spotlight>
          <header>
            <h3>{t('ashtakavarga.title')}</h3>
            <p>{t('ashtakavarga.text', { average: SAV_AVERAGE })}</p>
          </header>
          <div className={styles.sav} role="img" aria-label={t('ashtakavarga.aria')}>
            <div className={styles.savBars}>
              <i className={styles.savAverage} style={{ bottom: pct(SAV_AVERAGE - SAV_MIN, SAV_MAX - SAV_MIN) }} />
              {SAMPLE_SAV.map((bindus, i) => (
                <span key={i} data-strong={bindus >= SAV_AVERAGE || undefined} style={{ height: pct(bindus - SAV_MIN, SAV_MAX - SAV_MIN) }}>
                  <small>{bindus}</small>
                </span>
              ))}
            </div>
            <div className={styles.savSigns} aria-hidden>
              {RASHI_GLYPHS.map((glyph) => <span key={glyph}>{glyph}{'︎'}</span>)}
            </div>
          </div>
        </article>

        <article className={styles.bentoCard} data-spotlight>
          <header>
            <h3>{t('shadbala.title')}</h3>
            <p>{t('shadbala.text', { count: strongCount })}</p>
          </header>
          <ul className={styles.strengthList} aria-label={t('shadbala.aria')}>
            {SAMPLE_SHADBALA.map(([graha, rupas, min]) => (
              <li key={graha} data-weak={rupas < min || undefined}>
                <span>{short(graha)}</span>
                <i>
                  <b style={{ width: pct(rupas, SHADBALA_SCALE) }} />
                  <em style={{ left: pct(min, SHADBALA_SCALE) }} />
                </i>
                <span>{rupas.toFixed(1)}<small>/{min}</small></span>
              </li>
            ))}
          </ul>
        </article>

        <article className={`${styles.bentoCard} ${styles.bentoFull}`} data-spotlight>
          <header>
            <h3>{t('vargas.title')}</h3>
            <p>{t('vargas.text')}</p>
          </header>
          <div className={styles.vargaChips}>
            {SHODASHAVARGA.map((varga) => (
              <span key={varga} data-key={KEY_VARGAS.has(varga) || undefined}>{varga}</span>
            ))}
          </div>
          <button type="button" className="btn btn-primary" onClick={onOpen}>
            {t('vargas.cta')}
          </button>
        </article>
      </div>
    </div>
  )
}
