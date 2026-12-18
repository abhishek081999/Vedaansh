'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaMiscEssentials.tsx
//  Prashna Essentials → Misc: house-topic snapshot, Deva, travel,
//  conference, rumour, prison, rain, birth nak/rashi, policies.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import {
  readMisc, miscSections, HOUSE_TOPIC_ROWS, BODY_NAK, DEVA_HOUSES, MISC_COMBOS,
  DEVA_PLANET_RULES, TRAVEL_NAK_GOOD, TRAVEL_NAK_VARAHA,
  type MiscChart, type MiscTone, type TravelDir, type RumourKind, type BodyTouchId,
} from '@/lib/engine/prashnaMisc'
import { NAKSHATRA_NAMES } from '@/types/astrology'
import { NAKSHATRA_HI } from '@/i18n/jyotish'

const TONE: Record<MiscTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }
const TRAVEL_TONE = { go: 'var(--teal)', caution: 'var(--gold)', avoid: 'var(--rose)', open: 'var(--text-secondary)' } as const
const RUMOUR_TONE = { correct: 'var(--gold)', incorrect: 'var(--teal)', mixed: 'var(--gold)', open: 'var(--text-secondary)' } as const
const PRISON_TONE = { likely: 'var(--rose)', unlikely: 'var(--teal)', open: 'var(--text-secondary)' } as const
const RAIN_TONE = { good: 'var(--teal)', average: 'var(--gold)', poor: 'var(--rose)', wind: 'var(--gold)', open: 'var(--text-secondary)' } as const
const CONF_TONE = { success: 'var(--teal)', stall: 'var(--gold)', fail: 'var(--rose)', open: 'var(--text-secondary)' } as const
const DEVA_TONE = { calm: 'var(--teal)', displeased: 'var(--rose)', mixed: 'var(--gold)', open: 'var(--text-secondary)' } as const

const card: React.CSSProperties = { padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }
const h3: React.CSSProperties = { margin: 0, fontSize: 'var(--text-ui)', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }
const small: React.CSSProperties = { margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }
const ul: React.CSSProperties = { margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }
const tile: React.CSSProperties = { padding: '0.45rem 0.6rem', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border-soft)' }
const label: React.CSSProperties = { fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }
const value: React.CSSProperties = { fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)' }
const sub: React.CSSProperties = { fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }
const tabsRow: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }
const tabBtn = (on: boolean): React.CSSProperties => ({
  fontSize: 'var(--text-xs)', padding: '0.35rem 0.65rem', borderRadius: 8, cursor: 'pointer',
  border: `1px solid ${on ? 'var(--gold)' : 'var(--border-soft)'}`,
  background: on ? 'var(--surface-1)' : 'transparent', color: on ? 'var(--text-gold)' : 'var(--text-secondary)',
})
const dot = (color: string) => <span aria-hidden style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 999, background: color, marginRight: 6, verticalAlign: 'middle' }} />

type Tab = 'analysis' | 'houses' | 'combos' | 'deva' | 'travel' | 'conference' | 'rumour' | 'prison' | 'rain' | 'birth' | 'method'

export function PrashnaMiscEssentials({ chart, at }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials.misc')
  const { lang } = useLang()
  const sections = useMemo(() => miscSections(lang), [lang])
  const [tab, setTab] = useState<Tab>('analysis')
  const [travelDir, setTravelDir] = useState<'' | TravelDir>('')
  const [rumourKind, setRumourKind] = useState<'' | RumourKind>('')
  const [bodyTouch, setBodyTouch] = useState<'' | BodyTouchId>('')
  const [birthNak, setBirthNak] = useState<'' | string>('')

  const input = useMemo<MiscChart | null>(() => {
    if (!chart) return null
    const mandi = chart.upagrahas?.Maandi ?? chart.upagrahas?.Gulika
    let isDay: boolean | undefined
    let dayPartFrac: number | undefined
    let dayPartIsDay: boolean | undefined
    if (at && chart.panchang?.sunrise && chart.panchang?.sunset) {
      const ms = at.getTime()
      const rise = new Date(chart.panchang.sunrise).getTime()
      const set = new Date(chart.panchang.sunset).getTime()
      isDay = ms >= rise && ms < set
      if (Number.isFinite(rise) && Number.isFinite(set) && set > rise) {
        if (isDay) {
          dayPartIsDay = true
          dayPartFrac = (ms - rise) / (set - rise)
        } else {
          dayPartIsDay = false
          const nextRise = rise + 24 * 60 * 60 * 1000
          const nightStart = ms >= set ? set : set - 24 * 60 * 60 * 1000
          const nightEnd = ms >= set ? nextRise : rise
          const span = nightEnd - nightStart
          if (span > 0) dayPartFrac = Math.max(0, Math.min(0.999, (ms - nightStart) / span))
        }
      }
    }
    const bn = birthNak === '' ? undefined : Number(birthNak)
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      vara: chart.panchang?.vara?.number,
      tithi: chart.panchang?.tithi?.number,
      nakshatra: chart.panchang?.nakshatra?.index,
      karana: chart.panchang?.karana?.name,
      ...(isDay != null ? { isDay } : {}),
      ...(dayPartFrac != null ? { dayPartFrac, dayPartIsDay } : {}),
      ...(mandi ? { mandiLon: mandi.lonSidereal } : {}),
      ...(travelDir ? { travelDir } : {}),
      ...(rumourKind ? { rumourKind } : {}),
      ...(bodyTouch ? { bodyTouch } : {}),
      ...(bn != null && Number.isFinite(bn) ? { birthNak: bn } : {}),
    }
  }, [chart, at, travelDir, rumourKind, bodyTouch, birthNak])
  const r = useMemo(() => (input ? readMisc(input, lang) : null), [input, lang])

  const TABS: Tab[] = ['analysis', 'houses', 'combos', 'deva', 'travel', 'conference', 'rumour', 'prison', 'rain', 'birth', 'method']

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <section style={{ ...card, borderColor: 'var(--gold)' }}>
        <h3 style={h3}>{t('title')}</h3>
        <p style={small}>{t('intro')}</p>
        <div role="tablist" aria-label={t('tabsAria')} style={tabsRow}>
          {TABS.map(id => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} style={tabBtn(tab === id)} onClick={() => setTab(id)}>
              {t(`tabs.${id}`)}
            </button>
          ))}
        </div>
      </section>

      {tab === 'analysis' && (
        !r ? (
          <section style={card}><p style={small}>{t('castHint')}</p></section>
        ) : (
          <>
            <section aria-labelledby="misc-summary" style={{ ...card, borderColor: 'var(--gold)' }}>
              <h3 id="misc-summary" style={h3}>{t('summaryTitle')}</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.4rem' }}>
                <div style={{ ...tile, borderColor: DEVA_TONE[r.deva.wrath] }}>
                  <div style={label}>{t('devaLabel')}</div>
                  <div style={{ ...value, color: DEVA_TONE[r.deva.wrath] }}>{t(`deva.${r.deva.wrath}`)}</div>
                  {r.deva.blackMagic && <div style={sub}>{t('blackMagic')}</div>}
                </div>
                <div style={{ ...tile, borderColor: TRAVEL_TONE[r.travel.lean] }}>
                  <div style={label}>{t('travelLabel')}</div>
                  <div style={{ ...value, color: TRAVEL_TONE[r.travel.lean] }}>{t(`travel.${r.travel.lean}`)}</div>
                  <div style={sub}>{t(`willGo.${r.travel.willGo}`)}</div>
                </div>
                <div style={{ ...tile, borderColor: CONF_TONE[r.conference.lean] }}>
                  <div style={label}>{t('conferenceLabel')}</div>
                  <div style={{ ...value, color: CONF_TONE[r.conference.lean] }}>{t(`conference.${r.conference.lean}`)}</div>
                </div>
                <div style={{ ...tile, borderColor: RUMOUR_TONE[r.rumour.verdict] }}>
                  <div style={label}>{t('rumourLabel')}</div>
                  <div style={{ ...value, color: RUMOUR_TONE[r.rumour.verdict] }}>{t(`rumour.${r.rumour.verdict}`)}</div>
                </div>
                <div style={{ ...tile, borderColor: PRISON_TONE[r.prison.lean] }}>
                  <div style={label}>{t('prisonLabel')}</div>
                  <div style={{ ...value, color: PRISON_TONE[r.prison.lean] }}>{t(`prison.${r.prison.lean}`)}</div>
                  {r.prison.mode && <div style={sub}>{r.prison.mode}</div>}
                </div>
                <div style={{ ...tile, borderColor: RAIN_TONE[r.rain.lean] }}>
                  <div style={label}>{t('rainLabel')}</div>
                  <div style={{ ...value, color: RAIN_TONE[r.rain.lean] }}>{t(`rain.${r.rain.lean}`)}</div>
                </div>
                <div style={tile}>
                  <div style={label}>{t('methodLabel')}</div>
                  <div style={value}>{r.method.policy ?? '—'}</div>
                  {r.method.planet && <div style={sub}>{r.method.planet}</div>}
                </div>
              </div>
              <p style={{ ...small, color: r.grave ? 'var(--rose)' : 'var(--text-muted)', fontSize: 'var(--text-2xs)' }}>
                {r.grave ? t('graveNote', { n: r.grave }) : t('summaryNote')}
              </p>
            </section>

            <section style={card}>
              <h3 style={h3}>{t('inputsTitle')}</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', fontSize: 'var(--text-xs)' }}>
                <label>{t('travelDir')}
                  <select value={travelDir} onChange={e => setTravelDir(e.target.value as typeof travelDir)} style={{ marginLeft: 6 }}>
                    <option value="">{t('none')}</option>
                    {(['E', 'S', 'W', 'N', 'NE', 'SE', 'SW', 'NW'] as const).map(d => <option key={d} value={d}>{t(`dir.${d}`)}</option>)}
                  </select>
                </label>
                <label>{t('rumourKind')}
                  <select value={rumourKind} onChange={e => setRumourKind(e.target.value as typeof rumourKind)} style={{ marginLeft: 6 }}>
                    <option value="">{t('none')}</option>
                    <option value="favourable">{t('rumourOpt.favourable')}</option>
                    <option value="unfavourable">{t('rumourOpt.unfavourable')}</option>
                  </select>
                </label>
                <label>{t('bodyTouch')}
                  <select value={bodyTouch} onChange={e => setBodyTouch(e.target.value as typeof bodyTouch)} style={{ marginLeft: 6 }}>
                    <option value="">{t('none')}</option>
                    {BODY_NAK.map(b => <option key={b.id} value={b.id}>{lang === 'hi' ? b.label.hi : b.label.en}</option>)}
                  </select>
                </label>
                <label>{t('birthNak')}
                  <select value={birthNak} onChange={e => setBirthNak(e.target.value)} style={{ marginLeft: 6 }}>
                    <option value="">{t('none')}</option>
                    {Array.from({ length: 27 }, (_, i) => (
                      <option key={i} value={String(i)}>{lang === 'hi' ? NAKSHATRA_HI[i] : NAKSHATRA_NAMES[i]}</option>
                    ))}
                  </select>
                </label>
              </div>
            </section>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
              {r.groups.filter(g => g.items.length).map(g => (
                <section key={g.id} aria-labelledby={`misc-${g.id}`} style={card}>
                  <h3 id={`misc-${g.id}`} style={h3}>{g.title}</h3>
                  <ul style={{ ...ul, listStyle: 'none', paddingLeft: 0 }}>
                    {g.items.map(it => <li key={it.id}>{dot(TONE[it.tone ?? 'neutral'])}{it.text}</li>)}
                  </ul>
                </section>
              ))}
            </div>
          </>
        )
      )}

      {tab === 'houses' && (
        <section style={card}>
          <h3 style={h3}>{t('housesTable')}</h3>
          <p style={small}>{t('housesHint')}</p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-xs)' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '0.3rem' }}>{t('colTopic')}</th>
                  <th style={{ textAlign: 'left', padding: '0.3rem' }}>1</th>
                  <th style={{ textAlign: 'left', padding: '0.3rem' }}>4</th>
                  <th style={{ textAlign: 'left', padding: '0.3rem' }}>7</th>
                  <th style={{ textAlign: 'left', padding: '0.3rem' }}>10</th>
                </tr>
              </thead>
              <tbody>
                {HOUSE_TOPIC_ROWS.map(row => (
                  <tr key={row.id} style={{ borderTop: '1px solid var(--border-soft)' }}>
                    <td style={{ padding: '0.3rem' }}>{lang === 'hi' ? row.topic.hi : row.topic.en}</td>
                    <td style={{ padding: '0.3rem', color: 'var(--text-secondary)' }}>{lang === 'hi' ? row.h1.hi : row.h1.en}</td>
                    <td style={{ padding: '0.3rem', color: 'var(--text-secondary)' }}>{lang === 'hi' ? row.h4.hi : row.h4.en}</td>
                    <td style={{ padding: '0.3rem', color: 'var(--text-secondary)' }}>{lang === 'hi' ? row.h7.hi : row.h7.en}</td>
                    <td style={{ padding: '0.3rem', color: 'var(--text-secondary)' }}>{lang === 'hi' ? row.h10.hi : row.h10.en}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'combos' && (
        <section style={card}>
          <h3 style={h3}>{t('combosTitle')}</h3>
          <ul style={ul}>
            {MISC_COMBOS.map(c => (
              <li key={c.id}><strong>{lang === 'hi' ? c.title.hi : c.title.en}</strong> — {lang === 'hi' ? c.text.hi : c.text.en}</li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'deva' && (
        <>
          <section style={card}>
            <h3 style={h3}>{t('devaHouses')}</h3>
            <ul style={ul}>
              {DEVA_HOUSES.map(d => (
                <li key={d.h}><strong>{d.h}</strong> — {lang === 'hi' ? d.text.hi : d.text.en}</li>
              ))}
            </ul>
          </section>
          <section style={card}>
            <h3 style={h3}>{t('devaPlanetRules')}</h3>
            <ul style={ul}>
              {DEVA_PLANET_RULES.map(rule => (
                <li key={rule.id}>{lang === 'hi' ? rule.result.hi : rule.result.en}</li>
              ))}
            </ul>
          </section>
        </>
      )}

      {tab === 'travel' && (
        <section style={card}>
          <h3 style={h3}>{t('travelNakTitle')}</h3>
          <p style={small}>{t('travelNakGood')}</p>
          <ul style={ul}>
            {TRAVEL_NAK_GOOD.map(i => <li key={i}>{lang === 'hi' ? NAKSHATRA_HI[i] : NAKSHATRA_NAMES[i]}</li>)}
          </ul>
          <p style={small}>{t('travelNakVaraha')}</p>
          <ul style={ul}>
            {TRAVEL_NAK_VARAHA.map(i => <li key={`v${i}`}>{lang === 'hi' ? NAKSHATRA_HI[i] : NAKSHATRA_NAMES[i]}</li>)}
          </ul>
        </section>
      )}

      {tab === 'birth' && (
        <section style={card}>
          <h3 style={h3}>{t('bodyTable')}</h3>
          <ul style={ul}>
            {BODY_NAK.map(b => (
              <li key={b.id}>
                {lang === 'hi' ? b.label.hi : b.label.en}
                {' → '}
                {lang === 'hi' ? NAKSHATRA_HI[b.nak] : NAKSHATRA_NAMES[b.nak]}
              </li>
            ))}
          </ul>
        </section>
      )}

      {(tab === 'houses' || tab === 'combos' || tab === 'deva' || tab === 'travel' || tab === 'conference' || tab === 'rumour' || tab === 'prison' || tab === 'rain' || tab === 'birth' || tab === 'method' || tab === 'analysis') && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem' }}>
          {sections.filter(s => (tab === 'analysis' ? s.id === 'scope' : s.id === tab)).map(s => (
            <section key={s.id} style={card}>
              <h3 style={h3}>{s.title}</h3>
              {s.points && <ul style={ul}>{s.points.map(p => <li key={p}>{p}</li>)}</ul>}
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
