// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/activities.ts
//  Muhurta M1 — Chapters 7–13: checks one moment against the rules
//  of the chosen activity (cremation, education, occupation, house
//  construction / entry, journey, coronation / royal, miscellaneous):
//  nakshatra, tithi, weekday, lagna, direction / door overlays,
//  Chandra and Tara shuddhi. Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaId, Rashi } from '@/types/astrology'
import { getDignity } from '@/lib/engine/dignity'
import type { M1Check, M1Input, M1Status } from './analyze'
import {
  BENEFICS, MALEFICS, MALEFIC_YOGA_GHATIS, karanaOf, pakshaNumber, isUttarayana, SIRSHODAYA_SIGNS,
  DAY_MUHURTA_LORDS, NIGHT_MUHURTA_LORDS, VAAR_LORDS,
} from './tables'
import { houseFrom, type TransitRow } from './transit'
import { NAK_YONI, YONI_POINTS, YONIS, RELATION, type Yoni } from './matching'
import { shadvargaLords } from './marriage'
import { isHarishayana } from './samskaraTables'
import {
  ACTIVITY_SPECS, BUSINESS_AVOID, type ActivityId, type ActivitySpec, type DeathNews,
} from './activityTables'
import {
  constructionDoorAvoidNaks, constructionDoorMonths, constructionPlanetYoga,
  digdwaraNaks, doorByNatalMoon, doorByNatalMoonAlt, doorSunCountGood,
  doorTithiGood, earthSleeping, HOUSE_LONGEVITY_YOGAS, HOUSE_WEALTH_YOGAS,
  kumbhaChakraGood, OLD_PRAVESHA_MONTHS, PRAVESHA_MONTHS, praveshaDoorTithiClass,
  praveshaSunHouses, rahuMukhaDigCorner, VAMA_SWAMI, VILLAGE_AVOID,
  WELL_GOOD_DIRS, vastuChakraGood, type Cardinal,
} from './houseTables'
import {
  CHANDRA_NIVASA, GHAATA, inUttarayana, isCardinal, journeyDayNightThird,
  JOURNEY_URGENCY_GHATIS, KAALA_PASHA, lawsuitClass, matchVictoryYoga, NAK_SHOOLA,
  nakDirection, parighaGood, rahuPaksha, VAAR_SHOOLA, venusRiseSide, VICTORY_YOGAS,
  yoginiAvoid, yoginiDik, type Dik,
} from './journeyTables'
import { assessPinda, houseOwnerNakNotes } from './pinda'
import {
  baladiAvastha, diseaseRecovery, diseaseSerious, MARRIED_WOMAN_AVOID_NAKS,
  medicineAyuFavorable, mintingAvasthaBad,
} from './royalMiscTables'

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
  /** Journey direction (8 diks). */
  direction?: Dik | null
  /** Door / main-gate facing (4 cardinals). */
  door?: Cardinal | null
  /** Plot size in Dhanusha for Pinda / owner-nak matching. */
  pindaLength?: number | null
  pindaWidth?: number | null
  /** Owner varna for Vama Swami (construction). */
  varna?: 'brahmin' | 'kshatriya' | 'vaishya' | 'shudra' | 'outcaste' | null
  /** Village / locality sector where the person wants to live. */
  villageSector?: keyof typeof VILLAGE_AVOID | null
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

  // ── Disease onset (Ch 13): predictive recovery table, not an elected muhurta ──
  if (a.id === 'diseaseOnset') {
    const nak = input.nakshatra.index
    const pn = pakshaNumber(input.tithi.number)
    const rec = diseaseRecovery(nak)
    if (rec.kind === 'death') add('diseaseRecovery', 'avoid', { kind: 'death' })
    else if (rec.kind === 'delayed') add('diseaseRecovery', 'caution', { kind: 'delayed' })
    else if (rec.kind === 'days') add('diseaseRecovery', 'info', { kind: 'days', days: rec.days })
    else add('diseaseRecovery', 'info', { kind: 'unknown' })
    if (diseaseSerious(nak, pn, input.vaar)) add('diseaseSerious', 'avoid')
    add('diseaseSnakeBite', 'info')
    add('diseaseOnsetNote', 'info')
    return out
  }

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
      case 'night': if (!day) add('activityNight', 'avoid'); break
      case 'dakshinayana': {
        const sunSign = Math.floor(norm(input.sunLon) / 30) + 1
        if (!isUttarayana(sunSign)) add('activityDakshinayana', 'avoid')
        break
      }
      case 'vyatipataVaidhriti': if ([17, 27].includes(input.yoga.number)) add('activityYoga', 'avoid', { yoga: input.yoga.number }); break
      case 'purnima': if (t === 15) add('activityPurnima', 'avoid'); break
      case 'shuklaPratipada': if (t === 1) add('activityShuklaPratipada', 'avoid'); break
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

  // ── Chapters 10–11 specialized overlays ──
  out.push(...houseJourneyExtras(input, a, spec, {
    nak, pn, t, vaar, day, houseOf, sunNak: nakOf(input.sunLon), moonNak: nak,
    sunSign: Math.floor(norm(input.sunLon) / 30) + 1,
    moonSign: Math.floor(norm(input.moonLon) / 30) + 1,
    natalMoonSign: ctx.natalMoonSign,
    horaLord: ctx.horaLord ?? null,
  }))

  // ── Chapters 12–13 specialized overlays ──
  out.push(...royalMiscExtras(input, a, spec, {
    nak, pn, t, vaar, day, houseOf,
    sunSign: Math.floor(norm(input.sunLon) / 30) + 1,
    moonSign: Math.floor(norm(input.moonLon) / 30) + 1,
    natalMoonSign: ctx.natalMoonSign,
  }))

  return out
}

interface ExtraCtx {
  /** Lord of the running hora (journey direction). */
  horaLord?: GrahaId | null
  nak: number
  pn: number
  t: number
  vaar: number
  day: boolean
  houseOf: (id: string) => number | null
  sunNak: number
  moonNak: number
  sunSign: number
  moonSign: number
  natalMoonSign: number | null
}

function houseJourneyExtras(
  input: M1Input,
  a: M1ActivityInput,
  spec: ActivitySpec,
  x: ExtraCtx,
): M1Check[] {
  const out: M1Check[] = []
  const add = (id: string, status: M1Status, params?: M1Check['params']) =>
    out.push({ id, group: 'activity', status, ...(params ? { params } : {}) })

  if (spec.earthSleeping) {
    add('earthSleeping', earthSleeping(input.sunLon, x.sunNak, x.moonNak) ? 'avoid' : 'good')
  }
  if (spec.rahuMukha) {
    const corner = rahuMukhaDigCorner(x.sunSign)
    add('rahuMukha', 'info', { corner })
  }
  if (spec.vastuChakra) {
    add('vastuChakra', vastuChakraGood(x.sunNak, x.moonNak) ? 'good' : 'avoid')
  }
  if (spec.kumbhaChakra) {
    add('kumbhaChakra', kumbhaChakraGood(x.sunNak, x.moonNak) ? 'good' : 'avoid')
  }
  if (spec.panchakaAvoid) {
    add('nakshatraPanchaka', inPanchaka(input.moonLon) ? 'avoid' : 'good')
  }
  if (spec.doorSunCount) {
    add('doorSunCount', doorSunCountGood(x.sunNak, x.moonNak) ? 'good' : 'avoid')
  }

  const door = a.door ?? null
  if (spec.needsDoor && !door) add('doorNeeded', 'info')

  if (door && spec.doorOverlay === 'construction') {
    const avoid = constructionDoorAvoidNaks(door)
    add('doorNakAvoid', avoid.includes(x.nak) ? 'avoid' : 'good', { door })
    const months = constructionDoorMonths(door)
    add('doorMonth', months.includes(input.month.index) ? 'good' : 'info', { door, month: input.month.index })
    add('doorTithi', doorTithiGood(door, x.t) ? 'good' : 'caution', { door })
  }
  if (door && (spec.doorOverlay === 'pravesha' || spec.doorOverlay === 'praveshaOld')) {
    const dig = digdwaraNaks(door)
    add('doorDigdwara', dig.includes(x.nak) ? 'good' : 'info', { door })
    const cls = praveshaDoorTithiClass(door)
    add('doorTithiClass', cls.includes(x.pn) || (x.t === 30 && door === 'south') ? 'good' : 'info', { door })
    const sunH = x.houseOf('Su')
    const want = praveshaSunHouses(door)
    if (sunH != null) add('praveshaSun', want.includes(sunH) ? 'good' : 'caution', { door, house: sunH })
    const months = spec.doorOverlay === 'praveshaOld' ? OLD_PRAVESHA_MONTHS : PRAVESHA_MONTHS
    add('praveshaMonth', (months as readonly number[]).includes(input.month.index) ? 'good' : 'caution', {
      month: input.month.index,
    })
  }
  if (spec.doorOverlay === 'pravesha' && !spec.skipJuVeBars) {
    // Ju in Leo (5) or Capricorn (10) barred for new-house entry
    const juSign = input.planets.find(p => p.id === 'Ju')?.sign
    if (juSign === 5 || juSign === 10) add('praveshaJupiter', 'avoid', { sign: juSign })
    if (x.sunSign === 12) add('praveshaSunPisces', 'avoid')
  }

  // Journey direction overlays
  const dir = a.direction ?? null
  if (spec.needsDirection && !dir) add('directionNeeded', 'info')
  if (spec.journeyDirection && dir) {
    add('journeyPriority', 'info')
    const shoolaDays = VAAR_SHOOLA[dir]
    add('vaarShoola', shoolaDays.includes(x.vaar) ? 'avoid' : 'good', { direction: dir })
    // Ch 2: the hora of a barred weekday's lord is barred for that direction too.
    const horaDay = x.horaLord ? shoolaDays.find(d => VAAR_LORDS[d] === x.horaLord) : undefined
    if (horaDay != null && x.horaLord) add('vaarShoolaHora', 'avoid', { direction: dir, planet: x.horaLord })
    if (isCardinal(dir)) {
      const ns = NAK_SHOOLA[dir]
      add('nakShoola', x.nak === ns ? 'avoid' : 'good', { direction: dir, nak: ns })
      // Ch 2: so is the muhurta (1/15 of day or night) ruled by that nakshatra.
      const day = input.at < input.sunset
      const from = day ? input.sunrise : input.sunset
      const to = day ? input.sunset : input.nextSunrise
      const slot = Math.min(14, Math.max(0, Math.floor((input.at - from) / ((to - from) / 15))))
      if ((day ? DAY_MUHURTA_LORDS : NIGHT_MUHURTA_LORDS)[slot] === ns) add('nakShoolaMuhurta', 'avoid', { direction: dir, nak: ns })
      const cn = CHANDRA_NIVASA[dir]
      add('chandraNivasa', cn.good.includes(x.moonSign) ? 'good' : cn.bad.includes(x.moonSign) ? 'avoid' : 'caution', {
        direction: dir, sign: x.moonSign,
      })
      add('lagnaNivasa', cn.good.includes(input.lagnaSign) ? 'good' : cn.bad.includes(input.lagnaSign) ? 'caution' : 'info', {
        direction: dir, sign: input.lagnaSign,
      })
      add('parighaDanda', parighaGood(x.moonNak, dir) ? 'good' : 'avoid', { direction: dir })
    }
    const ve = input.planets.find(p => p.id === 'Ve')
    if (ve?.lon != null) {
      const rise = venusRiseSide(ve.lon, input.sunLon)
      const face = nakDirection(nakOf(ve.lon))
      const bad = (dir === 'east' && rise === 'east') || (dir === 'west' && rise === 'west') || face === dir
      add('sammukhaShukra', bad ? 'caution' : 'good', { direction: dir, side: rise })
    }
    const yog = yoginiDik(x.pn === 15 && x.t === 30 ? 30 : x.pn)
    add('yoginiNivasa', yoginiAvoid(dir, yog) ? 'avoid' : 'good', { direction: dir, yogini: yog })
    const kp = KAALA_PASHA[x.vaar]
    if (kp) {
      const band = x.day ? kp.day : kp.night
      add('kaalaPasha', band.includes(dir) ? 'avoid' : 'good', { direction: dir })
    }
    const sunU = inUttarayana(x.sunSign)
    const moonU = inUttarayana(x.moonSign)
    const northEast = dir === 'north' || dir === 'east' || dir === 'ne' || dir === 'nw'
    let ayanaOk = true
    if (sunU && moonU) ayanaOk = northEast
    else if (!sunU && !moonU) ayanaOk = !northEast
    else if (!sunU && moonU) ayanaOk = x.day ? !northEast : northEast
    else ayanaOk = x.day ? northEast : !northEast
    add('ayanaDirection', ayanaOk ? 'good' : 'caution', { direction: dir })

    // Urgency ghati cut: if nak is in the cut table, first N ghatis of the nak are bad
    const cut = JOURNEY_URGENCY_GHATIS[x.nak]
    if (cut != null && input.nakshatra.start != null) {
      const elapsed = (input.at - input.nakshatra.start) / (24 * 60_000) // ghatis
      add('journeyUrgency', elapsed < cut ? 'avoid' : 'info', { count: cut, nak: x.nak })
    }
  }
  if (spec.journeyDirection) {
    const third = journeyDayNightThird(x.nak, x.day, input.at, input.sunrise, input.sunset, input.nextSunrise)
    add('journeyThird', third.avoid ? 'avoid' : 'good', { third: third.third, period: x.day ? 'day' : 'night' })
  }
  if (a.id === 'prasthana') {
    add('prasthanaNote', 'info', { direction: dir ?? '' })
  }

  if (spec.journeyKind === 'long') {
    // Ashadha(3), Shravana(4), Bhadrapada(5); Holanta = Phalguna Shukla; dual Sun
    if ([3, 4, 5].includes(input.month.index)) add('journeyLongMonth', 'avoid')
    if (input.month.index === 11 && x.t <= 15) add('holantaPaksha', 'avoid')
    if (isHarishayana(input.month.index, x.t)) add('journeyHarishayana', 'caution')
    if ([3, 6, 9, 12].includes(x.sunSign)) add('journeyDualSun', 'avoid')
    // Weak Moon: Krishna 10 to Shukla 5
    const weak = (x.t >= 25 && x.t <= 30) || (x.t >= 1 && x.t <= 5)
    if (weak) add('journeyWeakMoon', 'caution')
  }
  // Journey: Krishna Pratipada is also good (both pakshas' 2/3/5/7/10/11/13 already in the table)
  if (spec.journeyDirection && x.t === 16) add('journeyKrishnaPratipada', 'good')
  if (spec.journeyKind === 'sea' && [2, 5, 8].includes(x.sunSign)) add('journeySeaSun', 'avoid')
  if (spec.journeyKind === 'pilgrimage') {
    const ju = input.planets.find(p => p.id === 'Ju')
    if (ju?.sign === 5) add('pilgrimageJupiterLeo', 'avoid')
    if (ju && dignityStrength(ju) === 'weak') add('pilgrimageJupiterWeak', 'caution')
    add('pilgrimageExempt', 'info')
  }
  if (spec.journeyKind === 'trade') add('journeyTradeHouses', 'info', { houses: '2, 10, 11' })

  // Ghaata from natal Moon sign
  if (spec.journeyDirection && x.natalMoonSign != null) {
    const g = GHAATA[x.natalMoonSign]
    if (g) {
      const hits: string[] = []
      if (g.month === input.month.index) hits.push('month')
      if (g.moonSign === x.moonSign) hits.push('moon')
      if (g.vaar === x.vaar) hits.push('weekday')
      if (g.nakFull === x.nak) hits.push('nakshatra')
      if (g.lagna === input.lagnaSign) hits.push('lagna')
      if (g.nanda && [1, 6, 11].includes(x.pn)) hits.push('tithi')
      if (g.nakPada && x.nak === g.nakPada.nak) {
        const pada = Math.floor((norm(input.moonLon) % NAK) / (NAK / 4)) + 1
        if (pada === g.nakPada.pada) hits.push('nakshatra')
      }
      if (hits.length) add('ghaata', 'avoid', { list: [...new Set(hits)].join(',') })
      else add('ghaata', 'good')
    }
  }

  // Owner house: door by natal Moon, village sector, Pinda owner-nak
  if (spec.ownerHouse && x.natalMoonSign != null) {
    const want = doorByNatalMoon(x.natalMoonSign)
    const alt = doorByNatalMoonAlt(x.natalMoonSign)
    if (door) {
      const ok = door === want.primary || door === alt
      add('doorByRashi', ok ? 'good' : 'caution', { door, want: want.primary, alt })
    } else {
      add('doorByRashi', 'info', { want: want.primary, alt })
    }
    const avoidSectors = Object.entries(VILLAGE_AVOID)
      .filter(([, signs]) => (signs as readonly number[]).includes(x.natalMoonSign!))
      .map(([sec]) => sec)
    if (avoidSectors.length) add('villageSector', 'caution', { list: avoidSectors.join(',') })
    if (a.villageSector && (VILLAGE_AVOID[a.villageSector] as readonly number[] | undefined)?.includes(x.natalMoonSign)) {
      add('villageSectorPick', 'avoid', { sector: a.villageSector })
    }
  }
  if (a.pindaLength != null && a.pindaWidth != null && a.pindaLength > 0 && a.pindaWidth > 0) {
    const p = assessPinda(a.pindaLength, a.pindaWidth)
    add('pindaAssess', p.majorityBenefic ? 'good' : 'caution', {
      aaya: p.aaya, nak: p.houseNak, age: p.age,
    })
    if (input.natalNak != null) {
      const notes = houseOwnerNakNotes(p.houseNak, input.natalNak)
      if (notes.same) add('houseOwnerNak', 'avoid', { why: 'same' })
      else if (notes.houseBeforeOwner) add('houseOwnerNak', 'avoid', { why: 'before' })
      else add('houseOwnerNak', 'good')
    }
  }

  // Construction longevity / wealth / planet yogas / Vama Swami
  if (spec.constructionYogas) {
    let longe = false
    for (let i = 0; i < HOUSE_LONGEVITY_YOGAS.length; i++) {
      const pat = HOUSE_LONGEVITY_YOGAS[i]
      const ok = Object.entries(pat).every(([id, h]) => {
        if (id === 'Ju' && h === 1 && i === 2) {
          const jh = x.houseOf('Ju')
          return jh != null && [1, 4, 7, 10].includes(jh)
        }
        return x.houseOf(id) === h
      })
      if (ok) { add('houseLongevity', 'good', { count: i + 1 }); longe = true; break }
    }
    if (!longe) add('houseLongevity', 'info')
    const wealthHit = HOUSE_WEALTH_YOGAS.some(w => {
      const p = input.planets.find(pl => pl.id === w.planet)
      if (!p || x.houseOf(w.planet) !== w.house) return false
      const d = getDignity(p.id as never, p.sign as never, p.lon != null ? norm(p.lon) % 30 : 15)
      return d === 'exalted'
    })
    add('houseWealth', wealthHit ? 'good' : 'info')
    const planetNak: Partial<Record<string, number>> = {}
    for (const p of input.planets) {
      if (p.lon != null) planetNak[p.id] = nakOf(p.lon)
      else planetNak[p.id] = Math.floor(((p.sign - 1) * 30 + 15) / NAK)
    }
    const cy = constructionPlanetYoga(x.vaar, planetNak)
    if (cy) add('constructionPlanetYoga', cy === 'marsFire' || cy === 'saturnSpirits' ? 'avoid' : 'good', { yoga: cy })
    if (a.varna) {
      const lords = VAMA_SWAMI[a.varna]
      const weak = lords.filter(id => {
        const p = input.planets.find(pl => pl.id === id)
        return p && dignityStrength(p) === 'weak'
      })
      const in7or10 = input.planets.some(p => {
        const h = x.houseOf(p.id)
        return h != null && [7, 10].includes(h)
      })
      // Book: planet in 7/10 in inimical navamsha + weak Vama Swami → lose house in a year
      if (weak.length && in7or10) add('vamaSwami', 'caution', { list: weak.join(',') })
      else add('vamaSwami', 'good', { list: lords.join(',') })
    }
    add('wellDirs', 'info', { list: WELL_GOOD_DIRS.join(',') })
  }

  // Lawsuit
  if (spec.lawsuit) {
    const cls = lawsuitClass(x.nak, x.t === 30 ? 30 : x.pn, x.vaar)
    add('lawsuitClass', cls === 'akula' ? 'good' : cls === 'kulakula' ? 'info' : cls === 'kula' ? 'avoid' : 'caution', { cls })
    const ra = input.planets.find(p => p.id === 'Ra')
    if (ra) {
      const moonP = rahuPaksha(nakOf(ra.lon ?? (ra.sign - 1) * 30 + 15), x.moonNak)
      const sunP = rahuPaksha(nakOf(ra.lon ?? (ra.sign - 1) * 30 + 15), x.sunNak)
      add('jeevaMrita', moonP === 'mrita' || moonP === 'kartari' || moonP === 'grasta' ? 'avoid' : 'good', {
        moon: moonP, sun: sunP,
      })
    }
    let hit = false
    for (let i = 0; i < VICTORY_YOGAS.length; i++) {
      if (matchVictoryYoga(x.houseOf, VICTORY_YOGAS[i], { vaar: x.vaar })) {
        add('victoryYoga', 'good', { count: i + 1 })
        hit = true
        break
      }
    }
    if (!hit) add('victoryYoga', 'info')
  }

  return out
}

/** Full Vedic aspects from a planet's sign (same as samskaras). */
function aspectsFrom(id: string, sign: number): number[] {
  const extra = id === 'Ma' ? [4, 8] : id === 'Ju' ? [5, 9] : id === 'Sa' ? [3, 10] : []
  return [7, ...extra].map(h => ((sign - 1 + h - 1) % 12) + 1)
}

function royalMiscExtras(
  input: M1Input,
  a: M1ActivityInput,
  spec: ActivitySpec,
  x: Pick<ExtraCtx, 'nak' | 'pn' | 't' | 'vaar' | 'day' | 'houseOf' | 'sunSign' | 'moonSign' | 'natalMoonSign'>,
): M1Check[] {
  const out: M1Check[] = []
  const add = (id: string, status: M1Status, params?: M1Check['params']) =>
    out.push({ id, group: 'activity', status, ...(params ? { params } : {}) })

  if (spec.coronationExtras) {
    if (x.sunSign === 12) add('coronationSunPisces', 'avoid')
    const rising = (['Ju', 'Ve', 'Ma'] as const).filter(id => x.houseOf(id) === 1)
    add('coronationRising', rising.length ? 'good' : 'info', { list: rising.join(',') })
    for (const id of ['Su', 'Ma'] as const) {
      const p = input.planets.find(pl => pl.id === id)
      if (!p) continue
      const st = dignityStrength(p)
      add('coronationStrong', st === 'strong' ? 'good' : st === 'weak' ? 'caution' : 'info', { planet: id, strength: st })
    }
    const lords: { role: string; id: string; strength: string }[] = []
    if (input.natalLagnaSign != null) {
      const natalLord = SIGN_LORD[input.natalLagnaSign - 1]
      const p = input.planets.find(pl => pl.id === natalLord)
      const st = p ? dignityStrength(p) : 'neutral'
      lords.push({ role: 'natalLagna', id: natalLord, strength: st })
      add('coronationNatalLagnaLord', st === 'strong' ? 'good' : st === 'weak' ? 'caution' : 'info', {
        planet: natalLord, strength: st,
      })
    }
    const muhurtaLord = SIGN_LORD[input.lagnaSign - 1]
    {
      const p = input.planets.find(pl => pl.id === muhurtaLord)
      const st = p ? dignityStrength(p) : 'neutral'
      lords.push({ role: 'muhurtaLagna', id: muhurtaLord, strength: st })
      add('coronationMuhurtaLagnaLord', st === 'strong' ? 'good' : st === 'weak' ? 'caution' : 'info', {
        planet: muhurtaLord, strength: st,
      })
    }
    if (input.dashaLord) {
      const p = input.planets.find(pl => pl.id === input.dashaLord)
      const st = p ? dignityStrength(p) : 'neutral'
      lords.push({ role: 'dasha', id: input.dashaLord, strength: st })
      add('coronationDashaLord', st === 'strong' ? 'good' : st === 'weak' ? 'caution' : 'info', {
        planet: input.dashaLord, strength: st,
      })
    } else {
      add('coronationDashaLord', 'info', { planet: '' })
    }
    void lords
    const fromMoon = x.natalMoonSign != null ? houseFrom(x.natalMoonSign, input.lagnaSign) : null
    const fromLagna = input.natalLagnaSign != null ? houseFrom(input.natalLagnaSign, input.lagnaSign) : null
    const okSirsha = SIRSHODAYA_SIGNS.includes(input.lagnaSign)
    const okFrom = (h: number | null) => h != null && [3, 6, 10, 11].includes(h)
    const ok = okSirsha || okFrom(fromMoon) || okFrom(fromLagna)
    if (x.natalMoonSign != null || input.natalLagnaSign != null) {
      add('coronationLagnaFromNatal', ok ? 'good' : 'caution', {
        house: fromMoon ?? fromLagna ?? 0, sign: input.lagnaSign,
      })
    }
    const moonH = x.houseOf('Mo')
    if (moonH != null && [6, 8, 12].includes(moonH)) add('coronationMoonDusthana', 'avoid', { house: moonH })
  }

  if (spec.kavachaFromMoon) {
    const moonSign = x.moonSign
    const fromMoon = (sign: number) => ((sign - moonSign + 12) % 12) + 1
    const beneficOk = input.planets.some(p =>
      (BENEFICS as readonly string[]).includes(p.id) && [4, 7, 10].includes(fromMoon(p.sign)))
    const maleficOk = input.planets.filter(p => (MALEFICS as readonly string[]).includes(p.id))
      .every(p => [6, 11].includes(fromMoon(p.sign)) || ![1, 4, 5, 7, 9, 10].includes(fromMoon(p.sign)))
    add('kavachaFromMoon', beneficOk && maleficOk ? 'good' : beneficOk ? 'info' : 'caution')
  }

  if (spec.beneficKarana) {
    const karana = karanaOf(x.t, input.karana.half)
    add('beneficKarana', karana === 'vishti' ? 'avoid' : 'good', { karana })
  }

  if (spec.mintingAvastha) {
    const bad: string[] = []
    for (const id of ['Ju', 'Ve'] as const) {
      const p = input.planets.find(pl => pl.id === id)
      if (!p || p.lon == null) continue
      const deg = norm(p.lon) % 30
      const av = baladiAvastha(p.sign, deg)
      if (mintingAvasthaBad(av)) bad.push(`${id}:${av}`)
    }
    add('mintingAvastha', bad.length ? 'avoid' : 'good', { list: bad.join(',') })
  }

  if (spec.preferVargottama && input.lagnaLon != null) {
    const nav = navamsha(input.lagnaLon)
    add('meetVargottama', nav === input.lagnaSign ? 'good' : 'info', { sign: input.lagnaSign, nav })
  }

  if (spec.marriedWomanRule) {
    const hit = x.vaar === 0 || MARRIED_WOMAN_AVOID_NAKS.includes(x.nak)
    add('marriedWomanClothes', hit ? 'caution' : 'info', {
      weekday: x.vaar, nak: x.nak,
    })
  }

  if (spec.avoidJanmaNak && input.natalNak != null) {
    add('medicineJanmaNak', x.nak === input.natalNak ? 'avoid' : 'good')
  }

  if (spec.medicineAyu) {
    const ids = input.planets.map(p => p.id)
    const ok = medicineAyuFavorable(x.houseOf, ids, BENEFICS as readonly string[])
    add('medicineAyu', ok ? 'good' : 'info')
  }

  if (a.id === 'rogaMuktaSnana') {
    const ma = input.planets.find(p => p.id === 'Ma')
    if (ma) {
      const st = dignityStrength(ma)
      add('rogaMuktaMars', st === 'weak' ? 'good' : 'caution', { strength: st })
    }
  }

  if (a.id === 'treaty') {
    const karana = karanaOf(x.t, input.karana.half)
    add('treatyTaitila', karana === 'taitila' ? 'good' : 'info', { karana })
    const ve = input.planets.find(p => p.id === 'Ve')
    if (ve) {
      const hits = ve.sign === input.lagnaSign || aspectsFrom('Ve', ve.sign).includes(input.lagnaSign)
      add('treatyVenusAspect', hits ? 'good' : 'info')
    } else {
      add('treatyVenusAspect', 'info')
    }
  }

  if (spec.shantiWhen) add('shantiWhen', 'info')

  if (spec.digWellExtras) {
    const juOrMe = x.houseOf('Ju') === 1 || x.houseOf('Me') === 1
    const ve10 = x.houseOf('Ve') === 10
    const moonWater = [4, 8, 12].includes(x.moonSign)
    add('digWellLagna', juOrMe ? 'good' : 'info')
    add('digWellVenus', ve10 ? 'good' : 'info')
    add('digWellMoon', moonWater ? 'good' : 'caution', { sign: x.moonSign })
    const strongMal = input.planets.filter(p =>
      (MALEFICS as readonly string[]).includes(p.id) && dignityStrength(p) === 'strong').map(p => p.id)
    add('digWellMalefics', strongMal.length ? 'caution' : 'good', { list: strongMal.join(',') })
  }

  if (spec.agnihotraYogas) {
    const weakOrCombust = (['Mo', 'Ma', 'Ju', 'Ve'] as const).filter(id => {
      const p = input.planets.find(pl => pl.id === id)
      if (!p) return false
      if (dignityStrength(p) === 'weak') return true
      const c = (input.general?.combust ?? []).find(row => row.id === id && row.phase === 'combust')
      return !!c
    })
    if (weakOrCombust.length) add('agnihotraWeak', 'avoid', { list: weakOrCombust.join(',') })
    const watch = new Set(['Mo', 'Ma', 'Ju', 'Ve'])
    if ((input.general?.wars ?? []).some(w => watch.has(w.a) || watch.has(w.b))) add('agnihotraWar', 'avoid')
    const yogas: string[] = []
    if (input.lagnaSign === 9 && x.houseOf('Ju') === 1) yogas.push('juSag')
    if (input.lagnaSign === 1 && x.houseOf('Ma') === 1) yogas.push('maAries')
    if ([7, 10].includes(x.houseOf('Ma') ?? 0)) yogas.push('ma710')
    if ([3, 6, 11].includes(x.houseOf('Mo') ?? 0)) yogas.push('moUpachaya')
    if ([3, 6, 11].includes(x.houseOf('Su') ?? 0)) yogas.push('suUpachaya')
    add('agnihotraYoga', yogas.length ? 'good' : 'info', { list: yogas.join(',') })
    const prefer = [1, 3, 4, 5, 6, 7, 9, 10, 11]
    const placed = (['Su', 'Mo', 'Ma', 'Ju'] as const).filter(id => prefer.includes(x.houseOf(id) ?? 0))
    add('agnihotraHouses', placed.length >= 2 ? 'good' : 'info', { list: placed.join(',') })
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
