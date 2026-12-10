// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/marriage.ts
//  Muhurta M1 — Chapter 6: the marriage muhurta in five stages
//  (the ten doshas, other doshas, months / nakshatras / lagna,
//  Tribala of bride and groom, the rest), Godhooli, and the
//  related events (Vara-varana, Kanya-varana, love marriage,
//  preparations, Vadhu-pravesha, Dwiragamana). Also the
//  Saptashalaka vedha the chapter gives for all other work.
//  Pure; the two charts come in as natal Moon longitudes.
// ─────────────────────────────────────────────────────────────

import type { GrahaId, Rashi } from '@/types/astrology'
import { getDignity } from '@/lib/engine/dignity'
import type { M1Check, M1Input, M1Status } from './analyze'
import {
  ABHIJIT_END_LON, ABHIJIT_START_LON, BENEFICS, FIXED_KARANAS, MALEFICS, VAAR_QUALITY, karanaOf, pakshaNumber,
  pakshaStrength, signMobility,
} from './tables'
import { AFFLICTING_MALEFICS, baanaAt, count28, star28 } from './yogaTables'
import { isHarishayana, KHARA_SIGNS } from './samskaraTables'
import { transitRows, type TransitPlanet, type TransitRow } from './transit'
import {
  ARDHA_YAMA, COMBUST_ORB, DASHA_DOSHAS, DOSHAS_MIN_AVOIDED, DWIRAGAMANA_LAGNAS, DWIRAGAMANA_NAKS,
  DWIRAGAMANA_SUN_SIGNS, DWIRAGAMANA_TITHIS, DWIRAGAMANA_YEARS, EKARGALA_YOGAS, GODHOOLI_MS, HILLS_SUN_SIGNS,
  KANYA_VARANA_NAKS, KRANTI_PAIRS, KULIKA_DAY, KULIKA_NIGHT, LATTA, MARRIAGE_BAD_HOUSES,
  MARRIAGE_DAGDHA, MARRIAGE_EMERGENCY_NAKS, MARRIAGE_NAKS, MARRIAGE_NAVAMSHAS, MARRIAGE_SUN_SIGNS,
  MARRIAGE_TITHIS, MOVABLE_BAR_MOON_SIGNS, PAATA_YOGAS, PANCHASHALAKA, PRAVESHA_DAYS, PRAVESHA_NAKS,
  PREP_DAYS_BAD, PREP_DAYS_GOOD, PUNJAB_SUN_SIGNS, SAPTASHALAKA, SHUDDHI_HOUSES, TRIBALA_PLANETS, TRIPADI_COUNTS,
  UPAGRAHA_COUNTS, VARA_VARANA_NAKS, VISHWA_BALA, YUTI_WORSE, tribalaClass, vishwaGrade,
  type DashaDosha, type MarriageEventId,
} from './marriageTables'

export interface M1MarriagePerson {
  /** Natal Moon's sidereal longitude. */
  natalMoonLon: number
  /** Natal lagna sign (1–12), for "8th from the Janma lagna". */
  natalLagnaSign?: number | null
  /** Ashtakavarga bindus by sign (index 0 = Aries), for Tribala strength. */
  bav?: Partial<Record<TransitPlanet, readonly number[]>>
}

export interface M1MarriageInput {
  event: MarriageEventId
  bride?: M1MarriagePerson | null
  groom?: M1MarriagePerson | null
  /** Both are the eldest child (no marriage with the Sun in Taurus). */
  eldestBoth?: boolean
  /** Local calendar days from the wedding day (negative = before it). */
  daysFromWedding?: number | null
}

const NAK = 360 / 27
const PADA = NAK / 4
const NAV = 30 / 9
const SIGN_LORD: readonly GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const GOOD_DIGNITY = ['exalted', 'moolatrikona', 'own', 'great_friend', 'friend']
const YEAR = 365.2425

const norm = (lon: number) => ((lon % 360) + 360) % 360
const signOf = (lon: number) => Math.floor(norm(lon) / 30) + 1
const navamshaOf = (lon: number) => (Math.floor(norm(lon) / NAV) % 12) + 1
const padaOf = (lon: number) => Math.floor((norm(lon) % NAK) / PADA) + 1
const house = (from: number, sign: number) => ((sign - from + 12) % 12) + 1
const isBenefic = (id: string) => (BENEFICS as readonly string[]).includes(id)
const isMalefic = (id: string) => (MALEFICS as readonly string[]).includes(id)
/** Star in the 28 list (Abhijit = 21) for a longitude. */
export function star28At(lon: number): number {
  const l = norm(lon)
  if (l >= ABHIJIT_START_LON && l < ABHIJIT_END_LON) return 21
  return star28(Math.floor(l / NAK), false)
}
/** Signs a planet in `sign` aspects (full aspects). */
function aspectsSign(id: string, from: number, to: number): boolean {
  const h = house(from, to)
  return h === 7 || (id === 'Ma' && (h === 4 || h === 8)) || (id === 'Ju' && (h === 5 || h === 9)) || (id === 'Sa' && (h === 3 || h === 10))
}

/** The six vargas of a longitude: lords of rashi, hora, drekkana, navamsha, dwadashamsha, trimshamsha. */
export function shadvargaLords(lon: number): GrahaId[] {
  const l = norm(lon)
  const sign = signOf(l)
  const deg = l % 30
  const odd = sign % 2 === 1
  const hora: GrahaId = (odd ? deg < 15 : deg >= 15) ? 'Su' : 'Mo'
  const drekkana = ((sign - 1 + Math.floor(deg / 10) * 4) % 12) + 1
  const dwadasha = ((sign - 1 + Math.floor(deg / 2.5)) % 12) + 1
  const trimsha: GrahaId = odd
    ? deg < 5 ? 'Ma' : deg < 10 ? 'Sa' : deg < 18 ? 'Ju' : deg < 25 ? 'Me' : 'Ve'
    : deg < 5 ? 'Ve' : deg < 12 ? 'Me' : deg < 20 ? 'Ju' : deg < 25 ? 'Sa' : 'Ma'
  return [SIGN_LORD[sign - 1], hora, SIGN_LORD[drekkana - 1], SIGN_LORD[navamshaOf(l) - 1], SIGN_LORD[dwadasha - 1], trimsha]
}

/** Gandanta of tithi, nakshatra or lagna at `at` (shared with the samskara rules). */
export function gandantaAt(input: M1Input): boolean {
  const pn = pakshaNumber(input.tithi.number)
  const nak = input.nakshatra.index
  const tg = (input.tithi.end - input.tithi.start) / 60
  const ng = (input.nakshatra.end - input.nakshatra.start) / 60
  const lagna = input.lagnaSign
  return ([5, 10, 15].includes(pn) && input.at >= input.tithi.end - tg)
    || ([1, 6, 11].includes(pn) && input.at < input.tithi.start + tg)
    || ([8, 17, 26].includes(nak) && input.at >= input.nakshatra.end - 2 * ng)
    || ([0, 9, 18].includes(nak) && input.at < input.nakshatra.start + 2 * ng)
    || (input.lagnaSpan != null && (
      ([4, 8, 12].includes(lagna) && input.at >= input.lagnaSpan.end - 12 * 60_000)
      || ([1, 5, 9].includes(lagna) && input.at < input.lagnaSpan.start + 12 * 60_000)))
}

/** Part (1-based) of `span` divided in `parts` that holds `at`. */
const partOf = (at: number, start: number, end: number, parts: number) =>
  Math.min(parts, Math.floor(((at - start) / (end - start)) * parts) + 1)

interface Ctx {
  input: M1Input
  lon: Map<string, number>
  retro: Map<string, boolean>
  lagnaLon: number | null
  moonStrong: boolean
  inRegion: (r: string) => boolean
}

function context(input: M1Input): Ctx {
  const lon = new Map<string, number>(input.planets.filter(p => p.lon != null).map(p => [p.id, p.lon!]))
  lon.set('Su', input.sunLon)
  lon.set('Mo', input.moonLon)
  const moonDignity = getDignity('Mo', signOf(input.moonLon) as Rashi, norm(input.moonLon) % 30)
  return {
    input,
    lon,
    retro: new Map(input.planets.map(p => [p.id, !!p.retro])),
    lagnaLon: input.lagnaLon ?? null,
    moonStrong: GOOD_DIGNITY.includes(moonDignity) || pakshaStrength(input.tithi.number) === 'full',
    inRegion: r => (input.regions as readonly string[] | undefined)?.includes(r) ?? false,
  }
}

// ── Stage 1: the ten doshas ──────────────────────────────────

interface DoshaResult { dosha: DashaDosha; present: boolean; status: M1Status; params?: Record<string, string | number>; counted: boolean }

function tenDoshas(c: Ctx): DoshaResult[] {
  const { input, lon } = c
  const moonLon = input.moonLon
  const moonNak = Math.floor(norm(moonLon) / NAK)
  const moonStar = star28At(moonLon)
  const moonPada = padaOf(moonLon)
  const sunStar = star28At(input.sunLon)
  const sunSign = signOf(input.sunLon)
  const moonSign = signOf(moonLon)
  const others = [...lon.entries()].filter(([id]) => id !== 'Mo')
  const out: DoshaResult[] = []
  const push = (dosha: DashaDosha, present: boolean, status: M1Status, params?: DoshaResult['params'], counted = true) =>
    out.push({ dosha, present, status: present ? status : 'good', ...(params ? { params } : {}), counted })

  // (i) Latta: a planet kicks the star N places ahead (or behind) of its own.
  const kicks = LATTA.filter(l => l.id !== 'Mo' && lon.has(l.id)).filter(l => {
    const from = Math.floor(norm(lon.get(l.id)!) / NAK)
    return (from + l.dir * (l.count - 1) + 27 * 3) % 27 === moonNak
  })
  const lattaPada = kicks.some(l => padaOf(lon.get(l.id)!) === moonPada)
  push('latta', kicks.length > 0, 'caution', kicks.length
    ? { list: kicks.map(k => k.id).join(','), result: kicks.map(k => k.result).join(','), pada: lattaPada ? 1 : 0 }
    : undefined)

  // (ii) Paata: one of six yogas ends while the Moon is in this star.
  const sun = norm(input.sunLon)
  const paata = PAATA_YOGAS.filter(y => Math.floor(norm(y * NAK - sun) / NAK) === moonNak)
  push('paata', paata.length > 0, 'caution', paata.length ? { yoga: paata[0], pada: padaOf(sun) === moonPada ? 1 : 0 } : undefined)

  // (iii) Yuti: another planet in the marriage star. Counted only in North Bengal.
  const yuti = others.filter(([, l]) => Math.floor(norm(l) / NAK) === moonNak && star28At(l) === moonStar).map(([id]) => id)
  if (yuti.length) {
    const ju = lon.get('Ju')
    const juKendra = ju != null && input.lagnaSign && [1, 4, 7, 10].includes(house(input.lagnaSign, signOf(ju)))
    const juVargottama = ju != null && signOf(ju) === navamshaOf(ju)
    const juAspects = ju != null && aspectsSign('Ju', signOf(ju), moonSign)
    const reduced = c.moonStrong || (juAspects && (juKendra || juVargottama)) || yuti.every(id => signOf(lon.get(id)!) !== moonSign)
    const worse = yuti.some(id => (YUTI_WORSE as readonly string[]).includes(id))
    const region = c.inRegion('northBengal')
    push('yuti', true, !region ? 'info' : worse && !reduced ? 'avoid' : 'caution',
      { list: yuti.join(','), reduced: reduced ? 1 : 0, regional: region ? 0 : 1 }, region)
  } else push('yuti', false, 'good')

  // (iv) Vedha on the Panchashalaka chakra. Counted only near the Vindhyas.
  const target = PANCHASHALAKA[moonStar]
  const vedha = others.filter(([, l]) => star28At(l) === target).map(([id]) => id)
  if (vedha.length) {
    const charana = vedha.some(id => padaOf(lon.get(id)!) + moonPada === 5)
    const malefic = vedha.some(isMalefic)
    const lagnaLord = SIGN_LORD[input.lagnaSign - 1]
    const lordLon = lon.get(lagnaLord)
    const reduced = others.some(([id, l]) => isBenefic(id) && signOf(l) === input.lagnaSign)
      || (lordLon != null && house(input.lagnaSign, signOf(lordLon)) === 11)
      || c.moonStrong
    const region = c.inRegion('vindhyas')
    push('vedha', true, !region ? 'info' : malefic && !reduced ? 'avoid' : 'caution',
      { list: vedha.join(','), charana: charana ? 1 : 0, reduced: reduced ? 1 : 0, regional: region ? 0 : 1 }, region)
  } else push('vedha', false, 'good')

  // (v) Jamitra: a planet 7th from the lagna or the Moon; worst in the 55th navamsha. Counted on the Yamuna.
  const jam = others.filter(([id, l]) => {
    const s = signOf(l)
    const fromLagna = house(input.lagnaSign, s) === 7 && !(id === 'Ju' && c.moonStrong)
    const fromMoon = house(moonSign, s) === 7 && id !== 'Me'
    return fromLagna || fromMoon
  }).map(([id]) => id)
  if (jam.length) {
    const opposite = (a: number, b: number) => Math.floor(norm(a) / NAV) === Math.floor(norm(b + 180) / NAV)
    const navamsha55 = jam.some(id => opposite(lon.get(id)!, moonLon) || (c.lagnaLon != null && opposite(lon.get(id)!, c.lagnaLon)))
    const malefic = jam.some(isMalefic)
    const region = c.inRegion('yamuna')
    push('jamitra', true, !region ? 'info' : (malefic || navamsha55) && !c.moonStrong ? 'avoid' : 'caution',
      { list: jam.join(','), navamsha55: navamsha55 ? 1 : 0, regional: region ? 0 : 1 }, region)
  } else push('jamitra', false, 'good')

  // (vi) Mrityu panchaka (Mrityu baana): the Sun at 1, 10, 19 or 28 degrees.
  push('mrityuBaana', baanaAt(norm(input.sunLon) % 30) === 'mrityu', 'avoid')

  // (vii) Ekargala: a malefic yoga with the Moon an odd count from the Sun (28 stars).
  const count = count28(sunStar, moonStar)
  push('ekargala', EKARGALA_YOGAS.includes(input.yoga.number) && count % 2 === 1, 'caution', { count })
  // (viii) Upagraha.
  push('upagraha', UPAGRAHA_COUNTS.includes(count), 'caution', { count })
  // (ix) Kranti samya.
  push('krantiSamya', KRANTI_PAIRS.some(([a, b]) => (sunSign === a && moonSign === b) || (sunSign === b && moonSign === a)), 'avoid')
  // (x) Dagdha tithi by solar month.
  push('dagdhaTithi', (MARRIAGE_DAGDHA[pakshaNumber(input.tithi.number)] ?? []).includes(sunSign), 'avoid')

  return out
}

// ── Stage 2: other doshas ────────────────────────────────────

function otherDoshas(c: Ctx, add: (id: string, s: M1Status, p?: M1Check['params'], w?: M1Check['window']) => void) {
  const { input, lon } = c
  if (input.tithi.start > input.sunrise && input.tithi.end < input.nextSunrise) add('tithiKshaya', 'caution')
  if (input.tithi.start < input.sunrise && input.tithi.end > input.nextSunrise) add('tithiVriddhi', 'caution')
  if (gandantaAt(input)) add('gandanta', 'avoid')
  if (input.sankrantiDay) add('sankrantiDay', 'caution')

  // (vi) Combust lagna lord or navamsha lord.
  if (c.lagnaLon != null) {
    const lords = [...new Set([SIGN_LORD[input.lagnaSign - 1], SIGN_LORD[navamshaOf(c.lagnaLon) - 1]])]
    const combust = lords.filter(id => {
      const orb = COMBUST_ORB[id]
      const l = lon.get(id)
      if (orb == null || l == null) return false
      const d = Math.abs(norm(l - input.sunLon))
      return Math.min(d, 360 - d) < orb
    })
    if (combust.length) add('combustLord', 'caution', { list: combust.join(',') })

    // (vii) Shadvarga of malefics in the lagna.
    const lords6 = shadvargaLords(c.lagnaLon)
    const malefic = lords6.filter(isMalefic).length
    add('shadvarga', malefic > 3 ? 'caution' : malefic < 3 ? 'good' : 'info', { malefic, benefic: 6 - malefic })
  }

  // (viii) Kartari: lagna or 7th hemmed in between malefics.
  const housesOf = (h: number) => [...lon.entries()].filter(([, l]) => house(input.lagnaSign, signOf(l)) === h).map(([id]) => id)
  for (const [mid, before, after] of [[1, 12, 2], [7, 6, 8]] as const) {
    const b = housesOf(before).filter(isMalefic)
    const a = housesOf(after).filter(isMalefic)
    if (b.length && a.length) {
      const worse = a.some(id => c.retro.get(id)) && b.some(id => !c.retro.get(id))
      add('kartari', worse ? 'avoid' : 'caution', { house: mid, list: [...b, ...a].join(','), worse: worse ? 1 : 0 })
    }
  }

  // (ix) Malefic ardha-yama and (x) Kulika muhurta.
  const day = input.at >= input.sunrise && input.at < input.sunset
  if (day) {
    const part = partOf(input.at, input.sunrise, input.sunset, 8)
    if (part === ARDHA_YAMA[input.vaar]) {
      const len = (input.sunset - input.sunrise) / 8
      add('ardhaYama', 'avoid', { part }, { start: input.sunrise + (part - 1) * len, end: input.sunrise + part * len })
    }
  }
  const [s, e, list] = day ? [input.sunrise, input.sunset, KULIKA_DAY] : [input.sunset, input.nextSunrise, KULIKA_NIGHT]
  const m = partOf(input.at, s, e, 15)
  if (m === list[input.vaar]) {
    const len = (e - s) / 15
    add('kulika', 'avoid', { muhurta: m, part: day ? 'day' : 'night' }, { start: s + (m - 1) * len, end: s + m * len })
  }

  // (xi) The star a malefic is in, and the stars either side.
  const moonNak = input.nakshatra.index
  const near = AFFLICTING_MALEFICS.filter(id => lon.has(id)).filter(id => {
    const n = Math.floor(norm(lon.get(id)!) / NAK)
    return [0, 1, 26].includes((moonNak - n + 27) % 27)
  })
  if (near.length) add('maleficNear', 'avoid', { list: near.join(',') })

  // (xii) A star eclipsed in the last six months.
  const SIX_MONTHS = 183 * 86_400_000
  const ecl = input.general?.eclipses.find(x => x.nak === moonNak && x.max <= input.at && input.at - x.max < SIX_MONTHS)
  if (ecl) add('eclipseStar', 'avoid', { kind: ecl.kind })
}

// ── Stage 3: months, nakshatras, tithis, lagna ───────────────

function stageThree(c: Ctx, add: (id: string, s: M1Status, p?: M1Check['params']) => void) {
  const { input, lon } = c
  const sunSign = signOf(input.sunLon)
  const t = input.tithi.number

  if (isHarishayana(input.month.index, t)) add('harishayana', 'avoid')
  if (KHARA_SIGNS.includes(sunSign)) add('kharaMasa', 'avoid')
  else if (MARRIAGE_SUN_SIGNS.includes(sunSign)) add('marriageMonth', 'good', { sign: sunSign })
  else {
    const local = (c.inRegion('punjabRivers') && PUNJAB_SUN_SIGNS.includes(sunSign)) || (c.inRegion('hills') && HILLS_SUN_SIGNS.includes(sunSign))
    add('marriageMonth', local ? 'info' : 'caution', { sign: sunSign, local: local ? 1 : 0 })
  }

  const nak = input.nakshatra.index
  add('marriageNakshatra', MARRIAGE_NAKS.includes(nak) ? 'good' : MARRIAGE_EMERGENCY_NAKS.includes(nak) ? 'caution' : 'avoid',
    MARRIAGE_EMERGENCY_NAKS.includes(nak) ? { emergency: 1 } : undefined)
  add('marriageTithi', t === 30 ? 'avoid' : MARRIAGE_TITHIS.includes(pakshaNumber(t)) ? 'good' : 'caution')
  add('marriageDay', VAAR_QUALITY[input.vaar] === 'benefic' ? 'good' : 'info')
  const karana = karanaOf(t, input.karana.half)
  if (karana === 'vishti' || FIXED_KARANAS.includes(karana)) add('marriageKarana', 'avoid', { karana })
  else if (karana === 'bava') add('marriageKarana', 'info', { karana })

  // Where planets should not be, and Vishwa-bala.
  const bad: string[] = []
  let bala = 0
  for (const [id, l] of lon) {
    const h = house(input.lagnaSign, signOf(l))
    if (MARRIAGE_BAD_HOUSES[id as GrahaId]?.includes(h)) bad.push(`${id}:${h}`)
    const v = VISHWA_BALA[id as GrahaId]
    if (v?.houses.includes(h)) bala += v.bala
  }
  const lord = SIGN_LORD[input.lagnaSign - 1]
  const lordH = lon.has(lord) ? house(input.lagnaSign, signOf(lon.get(lord)!)) : null
  if (lordH != null && MARRIAGE_BAD_HOUSES.lord!.includes(lordH)) bad.push(`lord:${lordH}`)
  add('marriageBadHouses', bad.length ? 'avoid' : 'good', bad.length ? { list: bad.join(',') } : undefined)
  const grade = vishwaGrade(bala)
  add('vishwaBala', grade === 'best' || grade === 'good' ? 'good' : grade === 'medium' ? 'caution' : 'avoid', { bala, grade })

  // Navamsha.
  if (c.lagnaLon != null) {
    const nav = navamshaOf(c.lagnaLon)
    const lastNav = Math.floor((norm(c.lagnaLon) % 30) / NAV) === 8
    if (lastNav && nav !== input.lagnaSign) add('lastNavamsha', 'avoid')
    const moonSign = signOf(input.moonLon)
    if (MOVABLE_BAR_MOON_SIGNS.includes(moonSign) && signMobility(input.lagnaSign) === 'movable' && signMobility(nav) === 'movable') {
      add('movableLagnaNavamsha', 'avoid')
    }
    add('marriageNavamsha', MARRIAGE_NAVAMSHAS.includes(nav) ? 'good' : 'info', { sign: nav })
  }

  // Lagna shuddhi: strong benefics in 1/4/5/9/10, or lagna lord, navamsha lord, Sun or Moon in the 11th.
  const strongBenefics = [...lon.entries()].filter(([id, l]) => isBenefic(id) && id !== 'Mo'
    && SHUDDHI_HOUSES.includes(house(input.lagnaSign, signOf(l)))
    && GOOD_DIGNITY.includes(getDignity(id as GrahaId, signOf(l) as Rashi, norm(l) % 30))).map(([id]) => id)
  const navLord = c.lagnaLon != null ? SIGN_LORD[navamshaOf(c.lagnaLon) - 1] : null
  const eleventh = [...new Set([lord, navLord, 'Su', 'Mo'].filter((id): id is GrahaId => id != null))]
    .filter(id => lon.has(id) && house(input.lagnaSign, signOf(lon.get(id)!)) === 11)
  if (strongBenefics.length || eleventh.length) add('lagnaShuddhi', 'good', { list: [...strongBenefics, ...eleventh].join(',') })
}

// ── Stage 4: Tribala ─────────────────────────────────────────

function tribala(c: Ctx, m: M1MarriageInput, add: (id: string, s: M1Status, p?: M1Check['params']) => void, only?: 'Mo') {
  const { input, lon } = c
  for (const who of ['groom', 'bride'] as const) {
    const person = m[who]
    if (!person) { add('tribalaNoChart', 'info', { who }); continue }
    const natal = signOf(person.natalMoonLon)
    const planets = TRIBALA_PLANETS[who].filter(id => !only || id === only)
    const rows: TransitRow[] = transitRows({
      planets: planets.filter(id => lon.has(id)).map(id => ({ id, lon: lon.get(id)! })),
      natalMoonSign: natal,
      shukla: input.tithi.number <= 15,
      bav: person.bav,
    })
    for (const r of rows) {
      const cls = tribalaClass(r.id as 'Su' | 'Mo' | 'Ju', r.house)
      const status: M1Status = cls === 'benefic'
        ? r.strength === 'weak' ? 'caution' : 'good'
        : cls === 'poojya' ? 'caution'
          : r.strength === 'strong' ? 'caution' : 'avoid'
      add('tribala', status, { who, planet: r.id, house: r.house, cls, strength: r.strength, bindus: r.bindus ?? '' })
    }
    // Lagna and navamsha 8th (or 12th) from the Janma rashi or Janma lagna.
    if (!only) {
      const nav = c.lagnaLon != null ? navamshaOf(c.lagnaLon) : null
      for (const [from, kind] of [[natal, 'rashi'], [person.natalLagnaSign ?? null, 'lagna']] as const) {
        if (from == null) continue
        for (const [sign, what] of [[input.lagnaSign, 'lagna'], [nav, 'navamsha']] as const) {
          if (sign == null) continue
          const h = house(from, sign)
          if (h === 8) add('janma8', 'avoid', { who, from: kind, what, house: 8 })
          else if (h === 12 && kind === 'rashi') add('janma8', 'caution', { who, from: kind, what, house: 12 })
        }
      }
    }
  }
}

// ── Godhooli ─────────────────────────────────────────────────

function godhooli(c: Ctx, checks: M1Check[], add: (id: string, s: M1Status, p?: M1Check['params'], w?: M1Check['window']) => void) {
  const { input } = c
  const w = { start: input.sunset - GODHOOLI_MS, end: input.sunset + GODHOOLI_MS }
  if (input.at < w.start || input.at >= w.end) return
  const before = input.at < input.sunset
  const moonH = house(input.lagnaSign, signOf(input.moonLon))
  const marsH = c.lon.has('Ma') ? house(input.lagnaSign, signOf(c.lon.get('Ma')!)) : null
  const blockedBy = [
    checks.some(x => x.id === 'kulika') && 'kulika',
    checks.some(x => x.id === 'dosha' && x.params?.dosha === 'krantiSamya' && x.status !== 'good') && 'krantiSamya',
    [1, 6, 8].includes(moonH) && 'moon',
    checks.some(x => x.id === 'maleficNear') && 'maleficStar',
    input.vaar === 6 && 'saturday',
    marsH != null && [1, 7, 8].includes(marsH) && 'mars',
    ((input.vaar === 4 && before) || (input.vaar === 6 && !before)) && 'dayHalf',
  ].filter(Boolean) as string[]
  add('godhooli', blockedBy.length ? 'caution' : 'good', blockedBy.length ? { list: blockedBy.join(',') } : undefined, w)
}

// ── Entry ────────────────────────────────────────────────────

export function marriageChecks(input: M1Input, m: M1MarriageInput): M1Check[] {
  const c = context(input)
  const out: M1Check[] = []
  const add = (id: string, status: M1Status, params?: M1Check['params'], window?: M1Check['window']) =>
    out.push({ id, group: 'marriage', status, ...(params ? { params } : {}), ...(window ? { window } : {}) })
  const nak = input.nakshatra.index
  const t = input.tithi.number
  const pn = pakshaNumber(t)
  const sunSign = signOf(input.sunLon)
  const goodDay = VAAR_QUALITY[input.vaar] === 'benefic'

  switch (m.event) {
    case 'marriage': {
      const doshas = tenDoshas(c)
      for (const d of doshas) {
        if (d.present) add('dosha', d.status, { dosha: d.dosha, ...(d.params ?? {}) })
      }
      const present = doshas.filter(d => d.present && d.counted).length
      add('doshaCount', DASHA_DOSHAS.length - present >= DOSHAS_MIN_AVOIDED ? (present ? 'info' : 'good') : 'avoid',
        { present, avoided: DASHA_DOSHAS.length - present, need: DOSHAS_MIN_AVOIDED })
      otherDoshas(c, add)
      stageThree(c, add)
      tribala(c, m, add)
      if (m.eldestBoth && sunSign === 2) add('eldestTaurus', 'avoid')
      godhooli(c, out, add)
      break
    }
    case 'varaVarana':
    case 'kanyaVarana': {
      const own = m.event === 'varaVarana' ? VARA_VARANA_NAKS : KANYA_VARANA_NAKS
      add('eventNakshatra', own.includes(nak) || MARRIAGE_NAKS.includes(nak) ? 'good' : 'caution')
      add('eventTithi', t === 30 || [4, 9, 14].includes(pn) ? 'avoid' : 'good')
      add('eventDay', goodDay ? 'good' : 'caution')
      break
    }
    case 'loveMarriage': {
      const count = count28(star28At(input.sunLon), star28At(input.moonLon))
      add('tripadi', TRIPADI_COUNTS.includes(count) ? 'good' : 'avoid', { count })
      break
    }
    case 'preparations': {
      const before = m.daysFromWedding == null ? null : -m.daysFromWedding
      if (before == null) add('needWedding', 'info')
      else if (PREP_DAYS_BAD.includes(before)) add('prepDays', 'avoid', { days: before })
      else add('prepDays', PREP_DAYS_GOOD.includes(before) ? 'good' : 'caution', { days: before })
      tribala(c, m, add, 'Mo')
      break
    }
    case 'vadhuPravesha': {
      const d = m.daysFromWedding
      if (d == null) add('needWedding', 'info')
      else if (d < 0) add('afterWedding', 'avoid')
      else if (d < 30) add('praveshaTime', PRAVESHA_DAYS.includes(d) ? 'good' : 'avoid', { unit: 'day', n: d })
      else if (d < YEAR) {
        const month = Math.floor(d / (YEAR / 12)) + 1
        add('praveshaTime', month % 2 === 1 ? 'good' : 'avoid', { unit: 'month', n: month })
      } else if (d < 5 * YEAR) {
        const year = Math.floor(d / YEAR) + 1
        add('praveshaTime', [3, 5].includes(year) ? 'good' : 'avoid', { unit: 'year', n: year })
      } else add('praveshaTime', 'good', { unit: 'any', n: 0 })
      add('eventNakshatra', PRAVESHA_NAKS.includes(nak) ? 'good' : 'caution')
      add('eventTithi', [4, 9, 14].includes(pn) ? 'avoid' : 'good')
      add('eventDay', input.vaar === 0 || input.vaar === 2 ? 'avoid' : 'good')
      break
    }
    case 'dwiragamana': {
      const d = m.daysFromWedding
      if (d == null) add('needWedding', 'info')
      else if (d < 0) add('afterWedding', 'avoid')
      else {
        const year = Math.floor(d / YEAR) + 1
        add('dwiragamanaYear', DWIRAGAMANA_YEARS.includes(year) ? 'good' : 'avoid', { n: year })
      }
      add('dwiragamanaSun', DWIRAGAMANA_SUN_SIGNS.includes(sunSign) ? 'good' : 'avoid', { sign: sunSign })
      add('eventNakshatra', DWIRAGAMANA_NAKS.includes(nak) ? 'good' : 'caution')
      add('eventTithi', DWIRAGAMANA_TITHIS.includes(pn) && t !== 30 ? 'good' : 'caution')
      add('eventDay', [1, 3, 4, 5].includes(input.vaar) ? 'good' : 'caution')
      add('eventLagna', DWIRAGAMANA_LAGNAS.includes(input.lagnaSign) ? 'good' : 'caution', { sign: input.lagnaSign })
      // The bride's Sun and Jupiter should be strong in transit.
      if (m.bride) {
        const rows = transitRows({
          planets: (['Su', 'Ju'] as const).filter(id => c.lon.has(id)).map(id => ({ id, lon: c.lon.get(id)! })),
          natalMoonSign: signOf(m.bride.natalMoonLon), shukla: t <= 15, bav: m.bride.bav,
        })
        for (const r of rows) add('dwiragamanaTransit', r.favourable ? 'good' : r.strength === 'strong' ? 'caution' : 'avoid', { planet: r.id, house: r.house })
      } else add('tribalaNoChart', 'info', { who: 'bride' })
      add('venusFront', 'info')
      break
    }
  }
  return out
}

/** Saptashalaka vedha (Ch 6) for work other than marriage: a malefic straight across from the Moon's star. */
export function saptashalakaCheck(input: M1Input): M1Check | null {
  const lon = context(input).lon
  const target = SAPTASHALAKA[star28At(input.moonLon)]
  const hit = [...lon.entries()].filter(([id, l]) => id !== 'Mo' && star28At(l) === target).map(([id]) => id)
  if (!hit.length) return null
  const malefic = hit.filter(isMalefic)
  return { id: 'saptashalaka', group: 'general', status: malefic.length ? 'caution' : 'info', params: { list: hit.join(',') } }
}
