// ─────────────────────────────────────────────────────────────
//  src/lib/engine/medicalLab/ctx.ts
//  Chart reading helpers for the medical lab: placements, aspects,
//  planet and house affliction (health perspective), links to 6/8/12.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { NAKSHATRA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, NAKSHATRA_HI, RASHI_HI } from '@/i18n/jyotish'
import { SIGN_LORD } from '@/lib/engine/nakshatraSystem'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { ORD, PLANET_NAME, aspectsSign, houseOf, wrap } from '@/lib/engine/remedyWorkbench/util'
import { bi, type Bi } from '@/lib/engine/medicalLab/knowledge'

export const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
export const MALEFICS = new Set<string>(['Sa', 'Ma', 'Ra', 'Ke', 'Su'])
export const HARD_MALEFICS = new Set<string>(['Sa', 'Ma', 'Ra', 'Ke'])
export const DUSTHANA = [6, 8, 12]
export const KENDRA = [1, 4, 7, 10]
export const TRIKONA = [1, 5, 9]

/** Affliction score with what adds to it (reasons) and what eases it (relief). */
export interface Scored { score: number; reasons: string[]; relief: string[] }

export interface MedCtx {
  chart: ChartOutput
  lang: EngineLang
  hi: boolean
  t: (x: Bi) => string
  f: (x: Bi, v: Record<string, string | number>) => string
  gName: (id: string) => string
  signName: (r: number) => string
  nakName: (i: number) => string
  ord: (n: number) => string
  asc: number
  ascLon: number
  female: boolean
  g: (id: string) => GrahaData | undefined
  rashi: (id: string) => number
  house: (id: string) => number
  lordOf: (h: number) => GrahaId
  signOfHouse: (h: number) => number
  occ: (h: number) => GrahaId[]
  inSign: (s: number) => GrahaId[]
  conj: (a: string, b: string) => boolean
  /** Planet a aspects the sign s (graha drishti, Rahu / Ketu 7th only). */
  aspects: (a: string, s: number) => boolean
  aspectersOf: (s: number) => GrahaId[]
  /** Conjunct, either aspects the other, or exchange of signs. */
  linked: (a: string, b: string) => boolean
  inHouse: (id: string, hs: number[]) => boolean
  inWater: (id: string) => boolean
  dusthanaLink: (h: number) => string[]
  planetAffl: (id: string) => Scored
  houseAffl: (h: number) => Scored
  afflicted: (id: string) => boolean
  weak: (id: string) => boolean
  strong: (id: string) => boolean
  debil: (id: string) => boolean
  exaltedOrOwn: (id: string) => boolean
  papakartari: (s: number, self?: string) => boolean
  moonWeak: boolean
  waxing: boolean
  isDay: boolean
  jupiterOn: (s: number) => boolean
  varga: (v: string, id: string) => GrahaData | undefined
  vargaAsc: (v: string) => number
  ratio: (id: string) => number | undefined
}

export function buildCtx(chart: ChartOutput, lang: EngineLang): MedCtx {
  const hi = lang === 'hi'
  const t = (x: Bi) => (hi ? x.hi : x.en)
  const f = (x: Bi, v: Record<string, string | number>) => fill(t(x), v)
  const gName = (id: string) => (hi ? GRAHA_HI[id as GrahaId] ?? id : PLANET_NAME[id] ?? id)
  const signName = (r: number) => (hi ? RASHI_HI[r as Rashi] : RASHI_NAMES[r as Rashi]) ?? String(r)
  const nakName = (i: number) => (hi ? NAKSHATRA_HI[i] : NAKSHATRA_NAMES[i]) ?? ''
  const ord = (n: number) => ORD(n, hi)

  const asc = chart.lagnas.ascRashi
  const map = new Map<string, GrahaData>()
  for (const g of chart.grahas) if (NINE.includes(g.id)) map.set(g.id, g)
  const g = (id: string) => map.get(id)
  const rashi = (id: string) => g(id)?.rashi ?? asc
  const house = (id: string) => houseOf(rashi(id), asc)
  const signOfHouse = (h: number) => wrap(asc + h - 1)
  const lordOf = (h: number) => SIGN_LORD[signOfHouse(h) as Rashi]
  const inSign = (s: number) => NINE.filter((id) => map.has(id) && rashi(id) === s)
  const occ = (h: number) => inSign(signOfHouse(h))
  const conj = (a: string, b: string) => a !== b && rashi(a) === rashi(b)
  const aspects = (a: string, s: number) => aspectsSign(a, rashi(a), s)
  const aspectersOf = (s: number) => NINE.filter((id) => map.has(id) && aspects(id, s))
  const exchange = (a: string, b: string) => SIGN_LORD[rashi(a) as Rashi] === b && SIGN_LORD[rashi(b) as Rashi] === a
  const linked = (a: string, b: string) => a !== b && (conj(a, b) || aspects(a, rashi(b)) || aspects(b, rashi(a)) || exchange(a, b))
  const inHouse = (id: string, hs: number[]) => hs.includes(house(id))
  const inWater = (id: string) => [4, 8, 12].includes(rashi(id))

  const sun = g('Su'), moon = g('Mo')
  const elong = sun && moon ? (((moon.lonSidereal - sun.lonSidereal) % 360) + 360) % 360 : 180
  const waxing = elong < 180
  const debil = (id: string) => g(id)?.dignity === 'debilitated'
  const exaltedOrOwn = (id: string) => ['exalted', 'own', 'moolatrikona'].includes(g(id)?.dignity ?? '')
  const moonWeak = elong < 72 || elong > 288 || debil('Mo')
  const ratio = (id: string) => chart.shadbala?.planets?.[id]?.ratio

  const jupiterOn = (s: number) => map.has('Ju') && (rashi('Ju') === s || aspects('Ju', s))

  const papakartari = (s: number, self?: string) => {
    const prev = inSign(wrap(s - 1)).filter((x) => x !== self && HARD_MALEFICS.has(x))
    const next = inSign(wrap(s + 1)).filter((x) => x !== self && HARD_MALEFICS.has(x))
    return prev.length > 0 && next.length > 0
  }

  const planetCache = new Map<string, Scored>()
  const planetAffl = (id: string): Scored => {
    const hit = planetCache.get(id)
    if (hit) return hit
    const p = g(id)
    const reasons: string[] = []
    const relief: string[] = []
    let score = 0
    if (!p) return { score: 0, reasons, relief }
    const add = (n: number, x: Bi, v: Record<string, string | number> = {}) => { score += n; reasons.push(f(x, v)) }
    if (p.dignity === 'debilitated') add(2, bi('debilitated', 'नीच'))
    else if (p.dignity === 'enemy' || p.dignity === 'great_enemy') add(0.5, bi('in an enemy sign', 'शत्रु राशि में'))
    if (p.isCombust && !['Su', 'Mo', 'Ra', 'Ke'].includes(id)) add(1.5, bi('combust', 'अस्त'))
    for (const m of NINE) {
      if (m === id || !MALEFICS.has(m) || !conj(id, m)) continue
      if (id === 'Ra' && m === 'Ke') continue
      const w = m === 'Su' ? 0.5 : m === 'Ma' ? 1 : 1.5
      add(w, bi('with {p}', '{p} के साथ'), { p: gName(m) })
    }
    for (const m of ['Sa', 'Ma', 'Ra', 'Ke']) {
      if (m === id || conj(id, m) || !map.has(m) || !aspects(m, p.rashi)) continue
      add(m === 'Sa' || m === 'Ma' ? 1 : 0.5, bi('aspected by {p}', '{p} की दृष्टि'), { p: gName(m) })
    }
    if (DUSTHANA.includes(house(id))) add(1, bi('in the {h} house', '{h} भाव में'), { h: ord(house(id)) })
    if (p.gandanta?.isGandanta) add(1, bi('in gandanta', 'गंडांत में'))
    if (p.mrityuBhaga?.isMrityuBhaga) add(1.5, bi('in mrityu bhaga', 'मृत्यु भाग में'))
    if (papakartari(p.rashi, id)) add(1, bi('hemmed between malefics', 'पाप कर्तरी में'))
    if (id !== 'Ju' && jupiterOn(p.rashi)) { score -= 1; relief.push(t(bi('Jupiter protects (aspect / conjunction)', 'गुरु रक्षा करता है (दृष्टि / युति)'))) }
    const ben = ['Ve', 'Me'].find((b) => b !== id && conj(id, b))
    if (ben) { score -= 0.5; relief.push(f(bi('with benefic {p}', 'शुभ {p} के साथ'), { p: gName(ben) })) }
    const out = { score: Math.max(0, Math.round(score * 10) / 10), reasons, relief }
    planetCache.set(id, out)
    return out
  }

  const dusthanaLink = (h: number): string[] => {
    const out: string[] = []
    if (DUSTHANA.includes(h)) return out
    const L = lordOf(h)
    if (DUSTHANA.includes(house(L))) out.push(f(bi('its lord {p} sits in the {d}', 'उसका स्वामी {p} {d} भाव में'), { p: gName(L), d: ord(house(L)) }))
    for (const d of DUSTHANA) {
      const DL = lordOf(d)
      if (DL === L) { out.push(f(bi('its lord {p} also rules the {d}', 'उसका स्वामी {p} {d} भाव का भी स्वामी'), { p: gName(L), d: ord(d) })); continue }
      if (house(DL) === h) out.push(f(bi('the {d} lord {p} sits in it', '{d} भाव का स्वामी {p} उसमें'), { d: ord(d), p: gName(DL) }))
      else if (conj(L, DL)) out.push(f(bi('its lord joins the {d} lord {p}', 'उसका स्वामी {d}वें के स्वामी {p} के साथ'), { d: d, p: gName(DL) }))
    }
    return out
  }

  const houseCache = new Map<number, Scored>()
  const houseAffl = (h: number): Scored => {
    const hit = houseCache.get(h)
    if (hit) return hit
    const s = signOfHouse(h)
    const reasons: string[] = []
    const relief: string[] = []
    let score = 0
    for (const m of occ(h)) {
      if (!MALEFICS.has(m)) continue
      const w = m === 'Su' ? 0.5 : 1
      score += w
      reasons.push(f(bi('{p} sits in it', '{p} उसमें बैठा'), { p: gName(m) }))
    }
    for (const m of ['Sa', 'Ma', 'Ra', 'Ke']) {
      if (rashi(m) === s || !aspects(m, s)) continue
      score += m === 'Sa' || m === 'Ma' ? 0.75 : 0.5
      reasons.push(f(bi('{p} aspects it', '{p} की दृष्टि'), { p: gName(m) }))
    }
    const L = lordOf(h)
    const la = planetAffl(L)
    if (la.score >= 2) { score += 1; reasons.push(f(bi('its lord {p} is afflicted ({r})', 'उसका स्वामी {p} पीड़ित ({r})'), { p: gName(L), r: la.reasons.slice(0, 3).join(', ') })) }
    if (papakartari(s)) { score += 1; reasons.push(t(bi('hemmed between malefics', 'पाप कर्तरी में'))) }
    if (jupiterOn(s)) { score -= 1; relief.push(t(bi('Jupiter aspects or sits — protection', 'गुरु की दृष्टि या स्थिति — रक्षा'))) }
    if (occ(h).some((b) => b === 'Ve' || (b === 'Me' && !occ(h).some((m) => HARD_MALEFICS.has(m))))) { score -= 0.5; relief.push(t(bi('a benefic sits in it', 'उसमें शुभ ग्रह बैठा'))) }
    const out = { score: Math.max(0, Math.round(score * 10) / 10), reasons, relief }
    houseCache.set(h, out)
    return out
  }

  const afflicted = (id: string) => planetAffl(id).score >= 2
  const weak = (id: string) => {
    const p = g(id)
    if (!p) return false
    const r = ratio(id)
    return p.dignity === 'debilitated' || (p.isCombust && !['Su', 'Mo'].includes(id)) || DUSTHANA.includes(house(id)) || (r != null && r < 1) || (id === 'Mo' && moonWeak)
  }
  const strong = (id: string) => {
    const p = g(id)
    if (!p) return false
    const r = ratio(id)
    return (exaltedOrOwn(id) || (r != null && r >= 1.25)) && !(p.isCombust && !['Su', 'Mo'].includes(id))
  }

  // Day / night birth from the stored sunrise and sunset.
  const birthMs = (chart.meta.julianDay - 2440587.5) * 86_400_000
  const sr = new Date(chart.panchang?.sunrise as unknown as string).getTime()
  const ss = new Date(chart.panchang?.sunset as unknown as string).getTime()
  const isDay = Number.isFinite(sr) && Number.isFinite(ss) ? birthMs >= sr && birthMs < ss : house('Su') >= 7

  const varga = (v: string, id: string) => chart.vargas?.[v]?.find((x) => x.id === id)
  const vargaAsc = (v: string) => (chart.vargaLagnas?.[v] ?? asc) as number

  return {
    chart, lang, hi, t, f, gName, signName, nakName, ord,
    asc, ascLon: chart.lagnas.ascDegree, female: chart.meta.gender === 'female',
    g, rashi, house, lordOf, signOfHouse, occ, inSign, conj, aspects, aspectersOf, linked, inHouse, inWater,
    dusthanaLink, planetAffl, houseAffl, afflicted, weak, strong, debil, exaltedOrOwn, papakartari,
    moonWeak, waxing, isDay, jupiterOn, varga, vargaAsc, ratio,
  }
}
