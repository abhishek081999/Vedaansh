// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/activities.ts
//  Muhurta M1 — Chapters 7–9: checks one moment against the rules
//  of the chosen activity (cremation of an effigy, a branch of
//  education, an occupation): nakshatra, tithi, weekday, things to
//  avoid, lagna, Sun-to-Moon count, Chandra and Tara shuddhi, and
//  for a servant the match with the master. Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaId, Rashi } from '@/types/astrology'
import { getDignity } from '@/lib/engine/dignity'
import type { M1Check, M1Input, M1Status } from './analyze'
import { BENEFICS, MALEFICS, MALEFIC_YOGA_GHATIS, karanaOf, pakshaNumber } from './tables'
import { houseFrom, type TransitRow } from './transit'
import { NAK_YONI, YONI_POINTS, YONIS, RELATION, type Yoni } from './matching'
import { shadvargaLords } from './marriage'
import { isHarishayana } from './samskaraTables'
import {
  ACTIVITY_SPECS, BUSINESS_AVOID, type ActivityId, type ActivitySpec, type DeathNews,
} from './activityTables'

export interface M1ActivityInput {
  id: ActivityId
  /** Cremation of an effigy: when the news of the death came. */
  news?: DeathNews | null
  /** Keeping a servant: the master's and servant's natal Moon longitudes. */
  master?: { moonLon: number } | null
  servant?: { moonLon: number } | null
  /** Lunar month (0 = Chaitra) of birth: interrogation avoids it. */
  birthMonth?: number | null
  /** Local days since birth, for the age rule of education in general. */
  daysSinceBirth?: number | null
  /** Bringing home a pet: the animal, for its Yoni stars. */
  animal?: Yoni | null
}

export interface ActivityContext {
  transit: TransitRow[] | null
  natalMoonSign: number | null
  lagnaLon: number | null
  /** Lord of the hora running at the moment. */
  horaLord?: GrahaId | null
}

const SIGN_LORD: readonly GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const NAK = 360 / 27
const YEAR = 365.2425
const norm = (lon: number) => ((lon % 360) + 360) % 360
const navamsha = (lon: number) => (Math.floor(norm(lon) / (30 / 9)) % 12) + 1
const nakOf = (lon: number) => Math.floor(norm(lon) / NAK)
/** Count from star `a` to star `b`, 1-based, of 27. */
const count27 = (a: number, b: number) => ((b - a + 27) % 27) + 1
const GOOD_DIGNITY = ['exalted', 'moolatrikona', 'own', 'great_friend', 'friend']
const BAD_DIGNITY = ['debilitated', 'enemy', 'great_enemy']
/** Strength by sign dignity at the moment: strong, weak or neither. Rahu and Ketu count as neither. */
function dignityStrength(p: { id: GrahaId; sign: number; lon?: number }): 'strong' | 'weak' | 'neutral' {
  if (p.id === 'Ra' || p.id === 'Ke') return 'neutral'
  const d = getDignity(p.id, p.sign as Rashi, p.lon != null ? norm(p.lon) % 30 : 15)
  return GOOD_DIGNITY.includes(d) ? 'strong' : BAD_DIGNITY.includes(d) ? 'weak' : 'neutral'
}

/** Nakshatra panchaka: the Moon from the second half of Dhanishtha to the end of Revati. */
export const inPanchaka = (moonLon: number) => norm(moonLon) >= 300

/** The spec actually used (Puttala-daha after a year adds Uttarayana). */
export function activitySpec(a: M1ActivityInput): ActivitySpec {
  const spec = ACTIVITY_SPECS[a.id]
  return a.id === 'puttalaDaha' && a.news === 'later' ? { ...spec, uttarayana: true } : spec
}

export function activityChecks(input: M1Input, a: M1ActivityInput, ctx: ActivityContext): M1Check[] {
  const out: M1Check[] = []
  const add = (id: string, status: M1Status, params?: M1Check['params']) =>
    out.push({ id, group: 'activity', status, ...(params ? { params } : {}) })

  // ── Cremation: with the body, or news within the Sootaka, only Panchaka matters ──
  if (a.id === 'puttalaDaha') {
    const news = a.news ?? 'year'
    add('deathNews', 'info', { news })
    const panchaka = inPanchaka(input.moonLon)
    if (news === 'body') {
      add(panchaka ? 'panchakaShanti' : 'noPanchaka', panchaka ? 'caution' : 'good')
      return out
    }
    if (panchaka) add('panchaka', 'avoid')
    if (news === 'sootaka') {
      if (!panchaka) add('noPanchaka', 'good')
      return out
    }
  }

  const spec = activitySpec(a)
  const t = input.tithi.number
  const pn = pakshaNumber(t)
  const nak = input.nakshatra.index
  const vaar = input.vaar
  const lagna = input.lagnaSign
  const day = input.at >= input.sunrise && input.at < input.sunset
  const signOf = new Map<string, number>(input.planets.map(p => [p.id, p.sign]))
  const houseOf = (id: string) => (signOf.has(id) ? ((signOf.get(id)! - lagna + 12) % 12) + 1 : null)
  const isBenefic = (id: string) => (BENEFICS as readonly string[]).includes(id)
  const isMalefic = (id: string) => (MALEFICS as readonly string[]).includes(id)

  // ── Nakshatra ──
  const nk = spec.naks
  const nakStatus: M1Status = nk.avoid !== 'rest' && nk.avoid?.includes(nak) ? 'avoid'
    : nk.good.includes(nak) ? 'good' : nk.medium?.includes(nak) ? 'info' : nk.avoid === 'rest' ? 'avoid' : 'caution'
  const yoniStar = spec.petYoni && a.animal != null && nak < 27 && NAK_YONI[nak] === a.animal
  add('activityNakshatra', yoniStar && nakStatus !== 'avoid' ? 'good' : nakStatus, yoniStar ? { yoni: a.animal! } : undefined)
  if (spec.petYoni && a.animal == null) add('petAnimalNone', 'info')

  // ── Tithi ──
  const tt = spec.tithis
  if (tt) {
    let st: M1Status = 'caution'
    if (t === 30 && tt.amavasya === 'avoid') st = 'avoid'
    else if (tt.raw) st = tt.raw.includes(t) ? 'good' : 'caution'
    else if (tt.avoid?.includes(pn)) st = 'avoid'
    else if (tt.good?.includes(pn) || tt.rest === 'good') st = 'good'
    add('activityTithi', st)
  }

  // ── Weekday ──
  const dd = spec.days
  if (dd) {
    const st: M1Status = dd.good.includes(vaar) ? 'good' : dd.medium?.includes(vaar) ? 'info'
      : dd.avoid === 'rest' || (Array.isArray(dd.avoid) && dd.avoid.includes(vaar)) ? 'avoid' : 'caution'
    add('activityWeekday', st)
  }

  // ── Things to avoid ──
  const karana = karanaOf(t, input.karana.half)
  for (const x of spec.avoid ?? []) {
    switch (x) {
      case 'bhadra': if (karana === 'vishti') add('activityBhadra', 'avoid'); break
      case 'maleficYogas': if (MALEFIC_YOGA_GHATIS[input.yoga.number] != null) add('activityMaleficYoga', 'avoid'); break
      case 'rikta': if ([4, 9, 14].includes(pn)) add('activityRikta', 'avoid'); break
      case 'amavasya': if (t === 30) add('activityAmavasya', 'avoid'); break
      case 'combustion': {
        const c = (input.general?.combust ?? []).filter(c => c.phase === 'combust').map(c => c.id)
        if (c.length) add('activityCombust', 'avoid', { list: c.join(',') })
        break
      }
      case 'adhikaKshaya': break // the month card already bars Adhika and Kshaya masa for these
      case 'tripushkara': break // the yogas card already bars Tripushkara for last rites
      case 'shukla': if (t <= 15) add('activityShukla', 'avoid'); break
      case 'parighaVyatipataVaidhriti': if ([17, 19, 27].includes(input.yoga.number)) add('activityYoga', 'avoid', { yoga: input.yoga.number }); break
      case 'sankranti': if (input.sankrantiDay) add('activitySankranti', 'avoid'); break
      case 'vriddhiYoga': if (input.yoga.number === 11) add('activityVriddhi', 'avoid'); break
      case 'sundayHasta': if (vaar === 0 && nak === 12) add('activitySundayHasta', 'avoid'); break
      case 'earlyMorning': if (input.at >= input.sunrise && input.at < input.sunrise + 2 * 3_600_000) add('activityEarly', 'caution'); break
    }
  }
  if (spec.beneficYoga) add('activityBeneficYoga', MALEFIC_YOGA_GHATIS[input.yoga.number] == null ? 'good' : 'avoid')
  if (spec.uttarayana) {
    const sunSign = Math.floor(norm(input.sunLon) / 30) + 1
    const north = sunSign >= 10 || sunSign <= 3
    // Education: Uttarayana is best; some allow the rest of the year outside Harishayana.
    const hari = isHarishayana(input.month.index, t)
    add('activityUttarayana', north ? 'good' : a.id === 'puttalaDaha' ? 'avoid' : hari ? 'caution' : 'info', hari && !north ? { harishayana: 1 } : undefined)
  }
  if (spec.sunHora && vaar !== 0 && ctx.horaLord === 'Su') add('sunHora', 'good')
  if (spec.asEducation) {
    const edu = ACTIVITY_SPECS.eduGeneral
    if (edu.naks.good.includes(nak) && edu.tithis?.good?.includes(pn) && edu.days?.good.includes(vaar)) add('asEducation', 'good')
  }
  if (spec.time === 'day') add('activityDaytime', day ? 'good' : 'caution')
  if (spec.time === 'afternoon') add('activityAfternoon', day && input.at >= (input.sunrise + input.sunset) / 2 ? 'good' : 'info')

  // ── Sun-to-Moon count ──
  if (spec.sunMoonCount) {
    const n = count27(nakOf(input.sunLon), nakOf(input.moonLon))
    add('sunMoonCount', spec.sunMoonCount.includes(n) ? 'good' : 'avoid', { count: n })
  }

  // ── Lagna ──
  const L = spec.lagna
  if (L) {
    const lagnaNav = ctx.lagnaLon != null ? navamsha(ctx.lagnaLon) : null
    if (L.goodSigns) add('activityLagna', L.goodSigns.includes(lagna) ? 'good' : 'caution', { sign: lagna })
    if (L.avoidSigns?.includes(lagna)) add('activityLagna', 'avoid', { sign: lagna })
    if (L.navamshaSigns && lagnaNav != null) add('activityNavamsha', L.navamshaSigns.includes(lagnaNav) ? 'good' : 'caution', { sign: lagnaNav })
    if (L.shadvargaOf && ctx.lagnaLon != null) {
      const n = shadvargaLords(ctx.lagnaLon).filter(id => L.shadvargaOf!.includes(id)).length
      add('activityVarga', n > 3 ? 'good' : 'caution', { list: L.shadvargaOf.join(','), count: n })
    }
    for (const id of L.strong ?? []) {
      const p = input.planets.find(x => x.id === id)
      if (!p) continue
      const st = dignityStrength(p)
      add('activityStrong', st === 'strong' ? 'good' : st === 'weak' ? 'caution' : 'info', { planet: id, strength: st })
    }
    if (L.weakMalefics) {
      const strong = input.planets.filter(p => isMalefic(p.id) && dignityStrength(p) === 'strong').map(p => p.id)
      add('weakMalefics', strong.length ? 'caution' : 'good', { list: strong.join(',') })
    }
    if (L.beneficHouses) {
      const good = input.planets.filter(p => isBenefic(p.id) && L.beneficHouses!.includes(houseOf(p.id)!)).map(p => p.id)
      add('activityBenefics', good.length ? 'good' : 'caution', { list: good.join(','), houses: L.beneficHouses.join(', ') })
    }
    if (L.maleficHouses) {
      const bad = input.planets.filter(p => isMalefic(p.id) && !L.maleficHouses!.includes(houseOf(p.id)!) && [1, 4, 7, 10, 5, 9].includes(houseOf(p.id)!)).map(p => p.id)
      if (bad.length) add('activityMalefics', 'caution', { list: bad.join(','), houses: L.maleficHouses.join(', ') })
    }
    for (const h of L.empty ?? []) {
      const there = input.planets.filter(p => houseOf(p.id) === h).map(p => p.id)
      if (there.length) add('activityHouseEmpty', 'avoid', { house: h, list: there.join(',') })
    }
    for (const h of L.noMalefics ?? []) {
      const there = input.planets.filter(p => isMalefic(p.id) && houseOf(p.id) === h).map(p => p.id)
      if (there.length) add('activityNoMalefics', 'avoid', { house: h, list: there.join(',') })
    }
    for (const w of L.want ?? []) {
      const found = w.planets.filter(id => w.houses.includes(houseOf(id) ?? 0))
      add('activityWant', found.length ? 'good' : 'info', { planets: w.planets.join(','), houses: w.houses.join(', '), found: found.join(',') })
    }
    if (L.moonSigns) {
      const ms = Math.floor(norm(input.moonLon) / 30) + 1
      add('activityMoonSign', L.moonSigns.includes(ms) ? 'good' : 'info', { sign: ms })
    }
    if (L.moonNavamsha) add('activityMoonNavamsha', L.moonNavamsha.includes(navamsha(input.moonLon)) ? 'good' : 'info')
    if (L.saturnSigns) add('activitySaturn', L.saturnSigns.includes(signOf.get('Sa') ?? 0) ? 'good' : 'caution')
    if (L.strongHouses) add('activityStrongHouses', 'info', { houses: L.strongHouses.join(', ') })
  }

  // ── Personal: Chandra and Tara shuddhi, counts from the birth star ──
  if (input.natalNak != null) {
    const n = count27(input.natalNak, nak)
    const tara = ((n - 1) % 9) + 1
    add('taraShuddhi', [3, 5, 7].includes(tara) ? 'avoid' : 'good', { tara })
    if (spec.avoidFromJanma?.includes(n)) add('janmaCount', 'avoid', { count: n })
  }
  if (ctx.natalMoonSign != null) {
    const moonSign = Math.floor(norm(input.moonLon) / 30) + 1
    const h = houseFrom(ctx.natalMoonSign, moonSign)
    add('chandraShuddhi', [4, 8, 12].includes(h) ? 'avoid' : 'good', { house: h })
    if (a.id === 'interrogation') {
      const sunH = houseFrom(ctx.natalMoonSign, Math.floor(norm(input.sunLon) / 30) + 1)
      if (sunH === 8 || h === 8) add('eighthFromMoon', 'avoid')
    }
  }
  if (input.natalNak == null && ctx.natalMoonSign == null) add('shuddhiNoChart', 'info')
  if (a.id === 'interrogation' && a.birthMonth != null && a.birthMonth === input.month.index) add('janmaMasa', 'avoid')

  // ── Transit strength of the Moon and the activity's planets ──
  if (ctx.transit) {
    for (const id of ['Mo', ...(spec.strong ?? [])] as const) {
      const row = ctx.transit.find(r => r.id === id)
      if (!row) continue
      add('activityPlanet', row.favourable ? 'good' : row.strength === 'strong' ? 'caution' : 'avoid', { planet: id, house: row.house })
    }
  }

  // ── Education in general: the age ──
  if (a.id === 'eduGeneral' && a.daysSinceBirth != null) {
    const year = Math.floor(a.daysSinceBirth / YEAR) + 1
    const month = Math.floor((a.daysSinceBirth % YEAR) / (YEAR / 12)) + 1
    const ok = year % 2 === 1 || month <= 3 || month >= 10
    add('eduAge', ok ? 'good' : 'caution', { year, month })
  }

  // ── Business: what some also avoid ──
  if (spec.business) {
    const hit: string[] = []
    if (BUSINESS_AVOID.naks.includes(nak)) hit.push('nakshatra')
    if (BUSINESS_AVOID.tithis.includes(pn) || t === 30) hit.push('tithi')
    if (BUSINESS_AVOID.days.includes(vaar)) hit.push('weekday')
    if (MALEFIC_YOGA_GHATIS[input.yoga.number] != null) hit.push('yoga')
    if (hit.length) add('businessAvoid', 'info', { list: hit.join(',') })
  }

  // ── Keeping a servant: master and servant ──
  if (a.id === 'servant') {
    if (a.master && a.servant) out.push(...servantMatch(a.master.moonLon, a.servant.moonLon))
    else add('servantNoCharts', 'info')
  }
  return out
}

/** Rashi lords friendly, Yoni, and the master's star not right before the servant's. */
export function servantMatch(masterMoon: number, servantMoon: number): M1Check[] {
  const out: M1Check[] = []
  const add = (id: string, status: M1Status, params?: M1Check['params']) =>
    out.push({ id, group: 'activity', status, ...(params ? { params } : {}) })
  const ml = SIGN_LORD[Math.floor(norm(masterMoon) / 30)]
  const sl = SIGN_LORD[Math.floor(norm(servantMoon) / 30)]
  const rel = (a: GrahaId, b: GrahaId) => (a === b ? 'friend' : RELATION[a][b] ?? 'neutral')
  const friends = rel(ml, sl) === 'friend' && rel(sl, ml) === 'friend'
  const enemies = rel(ml, sl) === 'enemy' || rel(sl, ml) === 'enemy'
  add('servantLords', friends ? 'good' : enemies ? 'caution' : 'info', { master: ml, servant: sl })
  const mn = nakOf(masterMoon), sn = nakOf(servantMoon)
  const my = NAK_YONI[mn], sy = NAK_YONI[sn]
  const pts = YONI_POINTS[YONIS.indexOf(my)][YONIS.indexOf(sy)]
  add('servantYoni', pts >= 3 ? 'good' : pts >= 2 ? 'info' : 'caution', { master: my, servant: sy, points: pts })
  if (sn === (mn + 1) % 27) add('servantStar', 'avoid')
  return out
}
