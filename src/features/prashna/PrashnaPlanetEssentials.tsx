'use client'
/**
 * Planets tab of Prashna Essentials: readings for the cast moment (dignity,
 * avastha, strength by time, mrityu / pushkara bhaga, paksha and ayana),
 * a per-planet profile, the dignity table, the classical planet tables, and
 * mrityu / pushkara bhaga.
 */

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { GRAHA_NAMES, RASHI_NAMES, type ChartOutput, type GrahaId, type Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import {
  EVENT_TIME,
  GLANCE_FIELDS,
  MOON_PUSHKARA,
  MRITYU_BHAGA,
  MRITYU_KEYS,
  PLANETS,
  PLANET_DIGNITY,
  getBhagaText,
  getDignityText,
  getPlanetDwelling,
  getPlanetHomePlaces,
  getPlanetGlance,
  getPlanetTables,
  nodeDignity,
  readPrashnaPlanets,
} from '@/lib/engine/prashnaPlanetEssentials'
import { computeAvasthas } from '@/lib/engine/prashnaGlance'
import { glancePlanets, shadvargaOf } from './prashnaChartInput'
import { cn } from '@/lib/ui/cn'
import css from './PrashnaPlanetEssentials.module.css'

const SIGNS: Rashi[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

export function PrashnaPlanetEssentials({ chart, at }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials.planet')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const [picked, setPicked] = useState<GrahaId>('Su')

  const gName = (g: GrahaId) => (hi ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
  const sName = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const deg = (n: number) => `${Math.floor(n)}°`

  const tables = useMemo(() => getPlanetTables(lang), [lang])
  const dignityText = getDignityText(lang)
  const bhaga = getBhagaText(lang)

  const reading = useMemo(() => {
    if (!chart || !at) return null
    const sun = chart.grahas.find(g => g.id === 'Su')
    if (!sun) return null
    const rise = new Date(chart.panchang.sunrise).getTime()
    const set = new Date(chart.panchang.sunset).getTime()
    const ms = at.getTime()
    const mandi = chart.upagrahas?.Maandi
    return readPrashnaPlanets({
      grahas: chart.grahas.filter(g => PLANETS.includes(g.id)).map(g => ({ id: g.id, rashi: g.rashi, degree: g.degree, isCombust: g.isCombust, isRetro: g.isRetro })),
      ascRashi: chart.lagnas.ascRashi,
      ascDegree: chart.lagnas.ascDegree,
      mandi: mandi ? { rashi: mandi.rashi, degree: mandi.degree } : undefined,
      isDay: Number.isFinite(rise) && Number.isFinite(set) && ms >= rise && ms < set,
      tithi: chart.panchang.tithi.number,
      sunTropical: sun.lonTropical,
    })
  }, [chart, at])

  const avasthas = useMemo(() => (chart ? computeAvasthas(glancePlanets(chart), shadvargaOf(chart)) : {}), [chart])

  const dignityCells = (id: GrahaId) => {
    if (id === 'Ra' || id === 'Ke') {
      const n = nodeDignity(id, lang)
      return [n.exalt, n.deepExalt, n.debil, n.deepDebil, n.mt, n.own]
    }
    const d = PLANET_DIGNITY[id]!
    const abs = (r: Rashi, x: number) => `${x}° ${sName(r)} (${(r - 1) * 30 + x}°)`
    return [
      sName(d.exalt), abs(d.exalt, d.deepExalt), sName(d.debil), abs(d.debil, d.deepDebil),
      `${sName(d.mt.sign)} ${d.mt.from}°–${d.mt.to}°`,
      d.own.map(r => (r === d.mt.sign ? `${sName(r)} ${d.mt.to}°–30°` : sName(r))).join(', '),
    ]
  }

  const glance = getPlanetGlance(picked, lang)
  const dwelling = getPlanetDwelling(picked, lang)
  const homePlaces = getPlanetHomePlaces(picked, lang)
  const eventTimes = reading ? [...new Set(reading.lagnaPlanets.map(id => EVENT_TIME[id]).filter(Boolean))] : []

  return (
    <div className={css.root}>
      {/* ── Readings for the cast moment ─────────────────── */}
      {reading ? (
        <div className={cn(css.box, css.boxLive)}>
          <h3 className={cn(css.h4, css.h4Large)}>{t('atPrashna')}</h3>
          <ul className={css.facts}>
            <li>{t(reading.shukla ? 'shukla' : 'krishna')} {t(reading.uttarayana ? 'uttarayana' : 'dakshinayana')}</li>
            <li>{t(reading.moonBenefic ? 'moonBenefic' : 'moonMalefic')}</li>
            {eventTimes.length > 0 && (
              <li>{t('eventTime', { planets: reading.lagnaPlanets.filter(id => EVENT_TIME[id]).map(gName).join(', '), time: eventTimes.map(x => t(`time.${x}`)).join(', ') })}</li>
            )}
            {reading.lagnaMrityu && <li className={css.rose}>{t('lagnaMrityu')}</li>}
            {reading.mandiMrityu && <li className={css.rose}>{t('mandiMrityu')}</li>}
          </ul>
          <div className={css.scroll}>
            <table className={css.table}>
              <thead>
                <tr>{[t('col.planet'), t('col.position'), t('col.dignity'), t('col.avastha'), t('col.strongNow'), t('col.notes')].map(h => <th key={h} className={cn(css.cell, css.th)}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {reading.rows.map(r => {
                  const flags: string[] = [
                    r.retro && t('flag.retro'),
                    r.mrityu && t('flag.mrityu'),
                    r.pushkara && t('flag.pushkara'),
                  ].filter((x): x is string => !!x)
                  const av = avasthas[r.id]
                  const avastha = av?.kinds.map(k => t(`avastha.${k}`)) ?? []
                  if (av?.war) flags.push(t(av.war.won ? 'flag.warWon' : 'flag.warLost', { other: gName(av.war.with) }))
                  return (
                    <tr key={r.id} className={css.tr}>
                      <td className={cn(css.cell, css.strong)}>{gName(r.id)}</td>
                      <td className={css.cell}>{sName(r.rashi)} {deg(r.degree)}</td>
                      <td className={css.cell}>{r.dignity ? t(`dignity.${r.dignity}`) : '—'}</td>
                      <td className={css.cell}>{avastha.length ? avastha.join(', ') : '—'}</td>
                      <td className={cn(css.cell, r.timeStrong ? css.teal : css.dim)}>{r.timeStrong ? t('yes') : t('no')}</td>
                      <td className={cn(css.cell, r.mrityu && css.rose)}>{flags.join(', ')}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className={css.muted}>{t('readingNote')}</p>
        </div>
      ) : (
        <p className={css.muted}>{t('castHint')}</p>
      )}

      {/* ── Planet picker + profile ──────────────────────── */}
      <div role="group" aria-label={t('pickAria')} className={css.picker}>
        {PLANETS.map(id => {
          const on = id === picked
          return (
            <button key={id} type="button" aria-pressed={on} onClick={() => setPicked(id)}
              className={cn(css.pick, on && css.pickOn)}>
              {gName(id)}
            </button>
          )
        })}
      </div>

      <div className={css.profile}>
        <div className={css.box}>
          <h3 className={css.name}>{gName(picked)}</h3>
          <dl className={css.dl}>
            {dignityText.head.slice(1).map((h, i) => (
              <div key={h} className={css.contents}>
                <dt className={css.dim}>{h}</dt>
                <dd className={css.dd}>{dignityCells(picked)[i]}</dd>
              </div>
            ))}
            {GLANCE_FIELDS.filter(f => glance[f]).map(f => (
              <div key={f} className={css.contents}>
                <dt className={css.dim}>{t(`field.${f}`)}</dt>
                <dd className={css.dd}>{glance[f]}</dd>
              </div>
            ))}
          </dl>
        </div>
        {dwelling.length > 0 && (
          <div className={css.box}>
            <h4 className={css.h4}>{t('dwelling', { planet: gName(picked) })}</h4>
            <ul className={css.dwelling}>
              {dwelling.map(d => <li key={d}>{d}</li>)}
            </ul>
          </div>
        )}
        {homePlaces.length > 0 && (
          <div className={css.box}>
            <h4 className={css.h4}>{t('homePlaces', { planet: gName(picked) })}</h4>
            <ul className={css.dwelling}>
              {homePlaces.map(d => <li key={d}>{d}</li>)}
            </ul>
          </div>
        )}
      </div>

      {/* ── Dignities ───────────────────────────────────── */}
      <div className={css.box}>
        <h4 className={css.h4}>{dignityText.title}</h4>
        <div className={css.scroll}>
          <table className={cn(css.table, css.tableSmall)}>
            <thead><tr>{dignityText.head.map(h => <th key={h} className={cn(css.cell, css.th)}>{h}</th>)}</tr></thead>
            <tbody>
              {PLANETS.map(id => (
                <tr key={id} onClick={() => setPicked(id)} className={cn(css.tr, css.picked, id === picked && css.pickedOn)}>
                  <td className={cn(css.cell, css.strong)}>{gName(id)}</td>
                  {dignityCells(id).map((c, i) => <td key={i} className={css.cell}>{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {dignityText.notes.map(n => <p key={n} className={css.muted}>{n}</p>)}
      </div>

      {/* ── Classical tables ─────────────────────────────── */}
      <h3 className={cn('label-caps', css.tablesTitle)}>{t('tables')}</h3>
      <div className={css.tables}>
        {tables.map(tb => (
          <div key={tb.id} className={cn(css.box, (tb.head.length > 3 || ['deity', 'humour', 'avastha', 'death', 'jeeva'].includes(tb.id)) && css.wide)}>
            <h4 className={css.h4}>{tb.title}</h4>
            {tb.intro && <p className={css.muted}>{tb.intro}</p>}
            <div className={css.scroll}>
              <table className={cn(css.table, css.tableSmall)}>
                <thead><tr>{tb.head.map(h => <th key={h} className={cn(css.cell, css.th)}>{h}</th>)}</tr></thead>
                <tbody>
                  {tb.rows.map((r, i) => (
                    <tr key={i} className={css.tr}>
                      {r.map((c, j) => <td key={j} className={cn(css.cell, j === 0 && css.strong)}>{c}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {tb.notes?.map(n => <p key={n} className={css.muted}>{n}</p>)}
          </div>
        ))}
      </div>

      {/* ── Mrityu and pushkara bhaga ────────────────────── */}
      <div className={css.box}>
        <h4 className={css.h4}>{bhaga.mrityuTitle}</h4>
        <p className={css.muted}>{bhaga.mrityuIntro}</p>
        <div className={css.scroll}>
          <table className={cn(css.table, css.tableSmall)}>
            <thead>
              <tr>
                <th className={cn(css.cell, css.th)}>{t('col.sign')}</th>
                {MRITYU_KEYS.map(k => <th key={k} className={cn(css.cell, css.th)}>{k === 'Md' ? bhaga.mandi : k === 'La' ? bhaga.lagna : gName(k)}</th>)}
              </tr>
            </thead>
            <tbody>
              {SIGNS.map(r => (
                <tr key={r} className={css.tr}>
                  <td className={cn(css.cell, css.strong)}>{sName(r)}</td>
                  {MRITYU_KEYS.map(k => {
                    const live = k !== 'Md' && k !== 'La' && reading?.rows.some(x => x.id === k && x.rashi === r)
                    const hit = live && reading?.rows.some(x => x.id === k && x.rashi === r && x.mrityu)
                    return (
                      <td key={k} className={cn(css.cell, live && css.live, hit && css.rose)}>
                        {MRITYU_BHAGA[k][r - 1]}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {reading && <p className={css.muted}>{t('mrityuLive')}</p>}
      </div>

      <div className={css.box}>
        <h4 className={css.h4}>{bhaga.pushkaraTitle}</h4>
        <p className={css.muted}>{bhaga.pushkaraIntro}</p>
        <div className={css.pushkara}>
          {SIGNS.map(r => <div key={r}><strong>{sName(r)}:</strong> {MOON_PUSHKARA[r - 1]}°</div>)}
        </div>
      </div>
    </div>
  )
}
