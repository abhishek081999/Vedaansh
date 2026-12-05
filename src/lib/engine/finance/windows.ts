// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/windows.ts
//  Money weather, month by month, for the next two years. Pure:
//  takes monthly sky samples (sky.ts) and eclipses from the route.
//
//  Gochara from the Moon — Phaladeepika (Gochara), via gocharRules.ts:
//    Jupiter good in 2, 5, 7, 9, 11; Saturn and the nodes in 3, 6, 11;
//    a planet in the paired vedha house cancels the good result.
//  Sade Sati (Saturn 12th, 1st, 2nd from the Moon) and Saturn 4th or
//  8th from the Moon strain money.
//  Double transit — K. N. Rao: Jupiter and Saturn both influencing a
//  money house (2, 11), or its lord, by occupation or aspect.
//  Ashtakavarga — BPHS: a transit through a sign where the planet has
//  more bindus in its own BAV gives good results; the kakshya (3°45')
//  it is in gives them only if its lord contributed a bindu there.
//  Dasha first: a transit gives what the running period promises.
// ─────────────────────────────────────────────────────────────

import { GOCHAR_FAVOURABLE, GOCHAR_VEDHA } from '@/lib/engine/gocharRules'
import { kakshyaLordFromDegree } from '@/lib/engine/ashtakavargaKakshya'
import { hasParasharaAspect } from '@/lib/engine/aspects'
import {
  countFrom,
  lordOfHouse,
  rashiOf,
  rashiOfHouse,
  type FinanceChart,
  type House,
} from '@/lib/engine/finance/input'
import type { SkyPlanet, SkySample } from '@/lib/engine/finance/sky'
import type { MoneyPeriod, MoneyTimeline } from '@/lib/engine/finance/timeline'
import { src, type SourceRef } from '@/lib/engine/finance/sources'
import { bandOf, sumWeights, type Band, type Factor } from '@/lib/engine/finance/types'
import type { Rashi } from '@/types/astrology'

const REF_GOCHARA: SourceRef = src('phaladeepika', 'Gochara')
const REF_DT: SourceRef = src('knRao')
const REF_AV: SourceRef = src('bphs', 'Ashtakavarga')
const REF_ECLIPSE: SourceRef = src('vedaansh')
const REF_DASHA: SourceRef = src('bphs', 'Effects of the dashas')

export interface EclipseEvent {
  /** ISO time of greatest eclipse. */
  max: string
  kind: 'solar' | 'lunar'
  /** Sidereal sign of the Moon at maximum. */
  sign: Rashi
}

export interface MoneyMonth {
  month: string
  date: string
  signs: Record<SkyPlanet, Rashi>
  /** Money houses (2, 11) under double transit this month. */
  doubleTransit: House[]
  sadeSati: boolean
  /** Eclipses this month (a month can hold a solar and a lunar one). */
  eclipses: EclipseEvent[]
  dasha: { md: string; ad: string; band: Band } | null
  factors: Factor[]
  score: number
  band: Band
}

export interface MoneyWindow {
  kind: 'peak' | 'caution'
  start: string
  end: string
  months: number
  /** Factor ids seen in the window, for its chips. */
  highlights: string[]
}

export interface MoneyWindows {
  months: MoneyMonth[]
  windows: MoneyWindow[]
  refs: SourceRef[]
}

const JU_ASPECTS = [5, 7, 9]
const SA_ASPECTS = [3, 7, 10]

/** Occupies the sign, or casts a Parashari aspect on it. */
function touches(id: 'Ju' | 'Sa', from: Rashi, target: Rashi): boolean {
  if (from === target) return true
  const n = countFrom(from, target)
  return (id === 'Ju' ? JU_ASPECTS : SA_ASPECTS).includes(n)
}

function periodAt(timeline: MoneyTimeline | null, date: string): MoneyPeriod | null {
  if (!timeline) return null
  const t = new Date(date).getTime()
  return timeline.periods.find(p => new Date(p.start).getTime() <= t && t < new Date(p.end).getTime()) ?? null
}

export function scanMoneyWindows(
  c: FinanceChart,
  samples: readonly SkySample[],
  opts: { timeline?: MoneyTimeline | null; eclipses?: readonly EclipseEvent[] } = {},
): MoneyWindows {
  const moon = c.grahas.Mo.rashi
  const money: House[] = [2, 11]
  const bav = c.input.bav
  const prastara = c.input.prastara
  const months: MoneyMonth[] = []
  const say = c.say

  for (const s of samples) {
    const signs = {
      Ju: rashiOf(s.pos.Ju.lon), Sa: rashiOf(s.pos.Sa.lon), Ra: rashiOf(s.pos.Ra.lon), Ke: rashiOf(s.pos.Ke.lon),
    } as Record<SkyPlanet, Rashi>
    const f: Factor[] = []
    const add = (id: string, text: string, weight: number, planets: Factor['planets'], houses: House[], refs: SourceRef[]) =>
      f.push({ id, text, weight, planets, houses, refs })

    // Gochara from the Moon, with vedha among the slow planets.
    for (const id of ['Ju', 'Sa', 'Ra'] as const) {
      const h = countFrom(moon, signs[id])
      if (GOCHAR_FAVOURABLE[id].includes(h)) {
        const vedhaHouse = GOCHAR_VEDHA[id]?.[h]
        const blocker = vedhaHouse ? (['Ju', 'Sa', 'Ra', 'Ke'] as SkyPlanet[]).find(o => o !== id && countFrom(moon, signs[o]) === vedhaHouse) : undefined
        if (blocker) {
          add(`${id.toLowerCase()}-gochara-vedha`, say.t('win.vedha', '{p} is {o} from the Moon, but {q} in the {v} blocks it (vedha).', { p: say.g(id), o: say.o(h), q: say.g(blocker), v: say.o(vedhaHouse!) }), 0, [id, blocker], [], [REF_GOCHARA])
        } else {
          add(`${id.toLowerCase()}-gochara-good`, say.t('win.gocharaGood', '{p} transits the {o} from the Moon, a good place for it.', { p: say.g(id), o: say.o(h) }), id === 'Ra' ? 0.5 : 1, [id], [], [REF_GOCHARA])
        }
      } else if (id === 'Ju' && [8, 12].includes(h)) {
        add('ju-gochara-hard', say.t('win.juHard', 'Jupiter transits the {o} from the Moon.', { o: say.o(h) }), -0.5, ['Ju'], [], [REF_GOCHARA])
      }
    }
    const saFromMoon = countFrom(moon, signs.Sa)
    const sadeSati = [12, 1, 2].includes(saFromMoon)
    if (sadeSati) add('sade-sati', say.t('win.sadeSati', 'Sade Sati: Saturn is {o} from the Moon.', { o: say.o(saFromMoon) }), -1, ['Sa', 'Mo'], [], [REF_GOCHARA])
    else if ([4, 8].includes(saFromMoon)) add('sa-kantaka', say.t('win.kantaka', 'Saturn is {o} from the Moon.', { o: say.o(saFromMoon) }), -1, ['Sa', 'Mo'], [], [REF_GOCHARA])

    // Double transit on the 2nd and the 11th, or on their lords.
    const doubleTransit: House[] = []
    for (const h of money) {
      const houseSign = rashiOfHouse(c, h)
      const lordSign = c.grahas[lordOfHouse(c, h)].rashi
      const ju = touches('Ju', signs.Ju, houseSign) || touches('Ju', signs.Ju, lordSign)
      const sa = touches('Sa', signs.Sa, houseSign) || touches('Sa', signs.Sa, lordSign)
      if (ju && sa) {
        doubleTransit.push(h)
        add(`double-transit-${h}`, say.t('win.double', 'Double transit: Jupiter and Saturn both reach the {o} house or its lord.', { o: say.o(h) }), 2, ['Ju', 'Sa'], [h], [REF_DT])
      }
    }

    // Ashtakavarga and kakshya of Jupiter and Saturn.
    for (const id of ['Ju', 'Sa'] as const) {
      const sign = signs[id]
      const b = bav?.[id]?.[sign - 1]
      const goodAt = id === 'Ju' ? 5 : 4
      if (typeof b === 'number') {
        if (b >= goodAt) add(`${id.toLowerCase()}-bav-good`, say.t('win.bavGood', '{p} transits a sign where it has {b} of 8 bindus.', { p: say.g(id), b }), 0.5, [id], [], [REF_AV])
        else if (b <= 2) add(`${id.toLowerCase()}-bav-poor`, say.t('win.bavPoor', '{p} transits a sign where it has only {b} of 8 bindus.', { p: say.g(id), b }), -0.5, [id], [], [REF_AV])
      }
      const lord = kakshyaLordFromDegree(((s.pos[id].lon % 30) + 30) % 30)
      const hit = prastara?.[id]?.[lord]?.[sign - 1]
      if (hit === 1) add(`${id.toLowerCase()}-kakshya-bindu`, say.t('win.kakshya', '{p} is in the kakshya of {k}, which gave it a bindu here.', { p: say.g(id), k: lord === 'As' ? say.t('win.theLagna', 'the Lagna') : say.g(lord) }), 0.5, [id], [], [REF_AV])
    }

    // Eclipses on a money point this month (on the sign or its opposite).
    const eclipses = (opts.eclipses ?? []).filter(e => e.max.slice(0, 7) === s.month)
    const points: [Rashi, string][] = [
      [rashiOfHouse(c, 2), say.t('win.pt.h2', 'the 2nd house')], [rashiOfHouse(c, 11), say.t('win.pt.h11', 'the 11th house')],
      [c.grahas[lordOfHouse(c, 2)].rashi, say.t('win.pt.l2', 'the 2nd lord')], [c.grahas[lordOfHouse(c, 11)].rashi, say.t('win.pt.l11', 'the 11th lord')],
      [c.grahas.Ju.rashi, say.t('win.pt.ju', 'natal Jupiter')], [moon, say.t('win.pt.mo', 'the natal Moon')],
    ]
    for (const e of eclipses) {
      const opposite = ((((e.sign + 5) % 12) + 1)) as Rashi
      const hit = [...new Set(points.filter(([r]) => r === e.sign || r === opposite).map(([, n]) => n))]
      if (hit.length) add('eclipse-money-point', say.t(`win.eclipse.${e.kind}`, `A ${e.kind} eclipse on {date} falls on, or opposite, {points}.`, { date: e.max.slice(0, 10), points: say.list(hit) }), -1, [], [], [REF_ECLIPSE])
    }

    // The running period decides how much of this can happen.
    const p = periodAt(opts.timeline ?? null, s.date)
    if (p) {
      const w = { strong: 2, supportive: 1, mixed: 0, weak: -1.5 }[p.band]
      if (w) add(w > 0 ? 'dasha-support' : 'dasha-strain', w > 0
        ? say.t('win.dashaSupport', '{md}–{ad} period: the period supports money.', { md: say.g(p.md), ad: say.g(p.ad) })
        : say.t('win.dashaStrain', '{md}–{ad} period: the period strains money.', { md: say.g(p.md), ad: say.g(p.ad) }), w, [p.md, p.ad], [], [REF_DASHA])
    }

    const score = sumWeights(f)
    months.push({
      month: s.month, date: s.date, signs, doubleTransit, sadeSati, eclipses,
      dasha: p ? { md: p.md, ad: p.ad, band: p.band } : null,
      factors: f, score, band: bandOf(score, 4, 1.5, -1),
    })
  }

  // Merge runs of strong months into peaks, and of weak months into cautions.
  const windows: MoneyWindow[] = []
  let run: MoneyMonth[] = []
  let kind: MoneyWindow['kind'] | null = null
  const flush = () => {
    if (kind && run.length) {
      windows.push({
        kind,
        start: run[0].month,
        end: run[run.length - 1].month,
        months: run.length,
        highlights: [...new Set(run.flatMap(m => m.factors.filter(x => (kind === 'peak' ? x.weight > 0 : x.weight < 0)).map(x => x.id)))],
      })
    }
    run = []
    kind = null
  }
  for (const m of months) {
    const k = m.band === 'strong' ? 'peak' : m.band === 'weak' ? 'caution' : null
    if (k !== kind) flush()
    if (k) { kind = k; run.push(m) }
  }
  flush()

  return { months, windows, refs: [REF_GOCHARA, REF_DT, REF_AV, REF_DASHA] }
}
