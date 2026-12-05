'use client'
/**
 * Houses tab of Prashna Essentials: per house, its significators, praśna and
 * general significations, the classical dhatu / mula / jeeva table and the
 * "Nth from Mth" relationships; then mundane significations for all houses.
 * With a cast chart each house shows its sign, lord and occupants.
 */

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { GRAHA_NAMES, RASHI_NAMES, type ChartOutput, type GrahaId, type Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { getHouseSignifications, type HouseSignificationGroup } from '@/lib/engine/prashnaHouseSignifications'
import { getRashiProfile } from '@/lib/engine/prashnaRashiEssentials'
import {
  HOUSE_FIELDS,
  HOUSE_KARAKAS,
  getHouseClassical,
  getHouseMundane,
  getHouseRelations,
  nthFrom,
} from '@/lib/engine/prashnaHouseEssentials'
import { cn } from '@/lib/ui/cn'
import css from './PrashnaHouseEssentials.module.css'

const HOUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const CLASSICAL_GRAHAS = new Set<GrahaId>(['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'])

function Groups({ groups }: { groups: HouseSignificationGroup[] }) {
  return (
    <>
      {groups.map(g => (
        <div key={g.id} className={css.group}>
          <div className={css.groupTitle}>{g.title}</div>
          <ul className={css.items}>
            {g.items.map(it => (
              <li key={it.text} className={css.item}>
                {it.text}
                {it.note && <span className={css.note}>{it.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}

export function PrashnaHouseEssentials({ chart }: { chart?: ChartOutput | null }) {
  const t = useTranslations('prashna.m1.essentials.house')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const [house, setHouse] = useState(1)

  const grahaName = (g: GrahaId) => (hi ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
  const signName = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const ord = (n: number) => (hi ? String(n) : `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`)

  const asc = chart?.lagnas.ascRashi as Rashi | undefined
  const signOfHouse = (h: number) => (asc ? (nthFrom(asc, h) as Rashi) : undefined)
  const occupants = (h: number) => {
    const s = signOfHouse(h)
    return s && chart ? chart.grahas.filter(g => g.rashi === s && CLASSICAL_GRAHAS.has(g.id)).map(g => g.id) : []
  }

  const sig = getHouseSignifications(house, lang)?.groups ?? []
  const prashna = sig.filter(g => g.prashna)
  const general = sig.filter(g => !g.prashna)
  const classical = getHouseClassical(house, lang)
  const relations = getHouseRelations(house, lang)
  const mundane = getHouseMundane(lang)
  const sign = signOfHouse(house)
  const occ = occupants(house)

  return (
    <div className={css.root}>
      {!chart && <p className={css.muted}>{t('castHint')}</p>}

      {/* ── House picker ─────────────────────────────────── */}
      <div role="group" aria-label={t('pickAria')} className={css.picker}>
        {HOUSES.map(h => {
          const on = h === house
          const s = signOfHouse(h)
          return (
            <button key={h} type="button" aria-pressed={on} onClick={() => setHouse(h)}
              className={cn(css.pick, on && css.pickOn)}>
              <span className={css.pickNum}>{h}</span>
              {s && <span className={css.pickSign}>{signName(s)}</span>}
            </button>
          )
        })}
      </div>

      {/* ── Selected house ───────────────────────────────── */}
      <div className={cn(css.box, css.boxLive)}>
        <h3 className={css.name}>{t('houseN', { n: house })}</h3>
        <dl className={css.facts}>
          <dt className={css.dim}>{t('karaka')}</dt>
          <dd className={cn(css.dd, css.ddStrong)}>{HOUSE_KARAKAS[house].map(grahaName).join(', ')}</dd>
          {sign && (
            <>
              <dt className={css.dim}>{t('signLord')}</dt>
              <dd className={cn(css.dd, css.ddStrong)}>{signName(sign)} · {grahaName(getRashiProfile(sign).lord)}</dd>
              <dt className={css.dim}>{t('occupants')}</dt>
              <dd className={cn(css.dd, css.ddStrong)}>{occ.length ? occ.map(grahaName).join(', ') : t('empty')}</dd>
            </>
          )}
        </dl>
      </div>

      <div className={css.split}>
        <div className={css.column}>
          {prashna.length > 0 && (
            <div className={css.box}>
              <h4 className={cn(css.h4, css.h4Teal)}>{t('inPrashna')}</h4>
              <Groups groups={prashna} />
            </div>
          )}
          {general.length > 0 && (
            <details className={css.box}>
              <summary className={cn(css.h4, css.summary)}>{t('general')}</summary>
              <div className={css.generalBody}>
                <Groups groups={general} />
              </div>
            </details>
          )}
        </div>

        <div className={css.column}>
          <div className={css.box}>
            <h4 className={css.h4}>{t('classical')}</h4>
            <dl className={css.dl}>
              {HOUSE_FIELDS.filter(f => classical[f]).map(f => (
                <div key={f} className={css.contents}>
                  <dt className={css.dim}>{t(`field.${f}`)}</dt>
                  <dd className={css.dd}>{classical[f]}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className={css.box}>
            <h4 className={css.h4}>{t('relations')}</h4>
            <p className={css.muted}>{mundane.relationsNote}</p>
            <table className={css.relations}>
              <tbody>
                {relations.map(([n, from, meaning]) => (
                  <tr key={`${n}-${from}`} className={css.tr}>
                    <td className={cn(css.cell, css.relLabel)}>
                      <button type="button" onClick={() => setHouse(from)} className={css.link}>
                        {t('nthFrom', { n: ord(n), m: ord(from) })}
                      </button>
                    </td>
                    <td className={css.cell}>{meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── All houses ───────────────────────────────────── */}
      <div className={css.box}>
        <h4 className={css.h4}>{t('karakaTitle')}</h4>
        <div className={css.karakas}>
          {HOUSES.map(h => (
            <div key={h}><strong>{t('houseN', { n: h })}:</strong> {HOUSE_KARAKAS[h].map(grahaName).join(', ')}</div>
          ))}
        </div>
      </div>

      <div className={css.box}>
        <h4 className={css.h4}>{t('mundaneTitle')}</h4>
        <p className={css.muted}>{mundane.intro}</p>
        <div className={css.scroll}>
          <table className={css.table}>
            <thead>
              <tr className={css.headRow}>
                <th className={cn(css.cell, css.strong)}>{t('house')}</th>
                <th className={cn(css.cell, css.strong)}>{t('ancient')}</th>
                <th className={cn(css.cell, css.strong)}>{t('present')}</th>
              </tr>
            </thead>
            <tbody>
              {mundane.rows.map(([then, now], i) => (
                <tr key={i} className={cn(css.tr, i + 1 === house && css.trOn)}>
                  <td className={cn(css.cell, css.strong)}>{i + 1}</td>
                  <td className={css.cell}>{then}</td>
                  <td className={css.cell}>{now}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.muted}>{mundane.note}</p>
      </div>
    </div>
  )
}
