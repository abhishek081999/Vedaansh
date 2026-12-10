// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/samskaras.ts
//  Muhurta M1 — Chapter 5: checks one moment against the rules of
//  the chosen samskara (nakshatra, tithi, weekday, lagna, things to
//  avoid, time window, transit strength, Upanayana's varna and
//  shakha rules). Pure; ages and counts come in as numbers.
// ─────────────────────────────────────────────────────────────

import type { M1Check, M1Input, M1Status } from './analyze'
import { GALGRAHA_TITHIS, MALEFIC_YOGA_GHATIS, pakshaNumber, signMobility, BENEFICS, MALEFICS } from './tables'
import { houseFrom, type TransitPlanet, type TransitRow } from './transit'
import { gandantaAt } from './marriage'
import {
  BENEFIC_OWNED_SIGNS, CHUDA_SUN_SIGNS, KHARA_SIGNS, PREGNANCY_MONTH_LORD, SAMSKARA_SPECS, SHAKHA_NAKS,
  SHAKHA_SWAMI, UPANAYANA_AGE, UPANAYANA_BARRED, UPANAYANA_NAVAMSHAS, UPANAYANA_SUN_SIGNS, VARNA_SWAMI,
  isHarishayana, type SamskaraId, type Shakha, type Varna,
} from './samskaraTables'

export interface M1SamskaraInput {
  id: SamskaraId
  sex?: 'male' | 'female' | null
  varna?: Varna | null
  shakha?: Shakha | null
  /** First child (Sun in Taurus is barred for the eldest's Chudakarana and Upanayana). */
  eldest?: boolean
  /** The mother is more than five months pregnant (bars Mundan of a child under five). */
  motherPregnant?: boolean
  /** Local calendar days since birth (birth day = 0), from the loaded chart. */
  daysSinceBirth?: number | null
  /** Night counted from the first day of menstruation (that day's night = 1). */
  night?: number | null
  /** Days since conception, for the month of pregnancy. */
  daysSinceConception?: number | null
  /** Sign of the conception lagna (lord of the 8th month of pregnancy). */
  conceptionLagna?: number | null
  /** Lunar month (0 = Chaitra) of birth, for Janma masa. */
  birthMonth?: number | null
}

export interface SamskaraContext {
  /** Transit rows from the natal Moon, when a chart is loaded. */
  transit: TransitRow[] | null
  natalMoonSign: number | null
  lagnaLon: number | null
  /** Eclipse maxima (epoch ms), for "avoid eclipse days". */
  eclipseMaxima: number[]
}

const YEAR = 365.2425
const MONTH = YEAR / 12
const SIGN_LORD = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju'] as const
const norm = (lon: number) => ((lon % 360) + 360) % 360
const navamsha = (lon: number) => (Math.floor(norm(lon) / (30 / 9)) % 12) + 1
/** Signs a planet in `sign` aspects (full Vedic aspects). */
function aspects(id: string, sign: number): number[] {
  const extra = id === 'Ma' ? [4, 8] : id === 'Ju' ? [5, 9] : id === 'Sa' ? [3, 10] : []
  return [7, ...extra].map(h => ((sign - 1 + h - 1) % 12) + 1)
}

/** Running year / month of life (1 = the first). */
export const runningYear = (days: number) => Math.floor(days / YEAR) + 1
export const runningMonth = (days: number) => Math.floor(days / MONTH) + 1

export function samskaraChecks(input: M1Input, s: M1SamskaraInput, ctx: SamskaraContext): M1Check[] {
  const spec = SAMSKARA_SPECS[s.id]
  const out: M1Check[] = []
  const add = (id: string, status: M1Status, params?: M1Check['params']) =>
    out.push({ id, group: 'samskara', status, ...(params ? { params } : {}) })

  const t = input.tithi.number
  const pn = pakshaNumber(t)
  const nak = input.nakshatra.index
  const vaar = input.vaar
  const day = input.at >= input.sunrise && input.at < input.sunset
  const moonSign = Math.floor(norm(input.moonLon) / 30) + 1
  const sunSign = Math.floor(norm(input.sunLon) / 30) + 1
  const lagna = input.lagnaSign
  const signOf = new Map<string, number>(input.planets.map(p => [p.id, p.sign]))
  const houseOf = (id: string) => (signOf.has(id) ? ((signOf.get(id)! - lagna + 12) % 12) + 1 : null)
  const isBenefic = (id: string) => (BENEFICS as readonly string[]).includes(id)
  const isMalefic = (id: string) => (MALEFICS as readonly string[]).includes(id)
  const transit = (id: TransitPlanet) => ctx.transit?.find(r => r.id === id) ?? null
  const upanayana = s.id === 'upanayana'

  // ── Nakshatra ──
  const naks = spec.naks
  let nakStatus: M1Status = naks.good.includes(nak) ? 'good'
    : naks.medium?.includes(nak) ? 'info'
      : naks.avoid === 'rest' || (Array.isArray(naks.avoid) && naks.avoid.includes(nak)) ? 'avoid' : 'caution'
  if (upanayana && nak === 6 && s.varna === 'brahmin') nakStatus = 'avoid'
  add('samskaraNakshatra', nakStatus, upanayana && nak === 6 && s.varna === 'brahmin' ? { punarvasuBrahmin: 1 } : undefined)
  if ((upanayana || s.id === 'vedarambha') && s.shakha) {
    add('shakhaNakshatra', SHAKHA_NAKS[s.shakha].includes(nak) ? 'good' : 'caution', { shakha: s.shakha })
  }

  // ── Tithi ──
  const tt = spec.tithis
  const shukla = t <= 15
  const hasTithiRule = !!(tt.good || tt.avoid || tt.shukla || tt.krishna || tt.rest || tt.amavasya || tt.purnima)
  let tithiStatus: M1Status = 'caution'
  if ((t === 30 && tt.amavasya === 'avoid') || (t === 15 && tt.purnima === 'avoid')) tithiStatus = 'avoid'
  else if (tt.avoid?.includes(pn)) tithiStatus = 'avoid'
  else if (tt.shukla || tt.krishna) tithiStatus = (shukla ? tt.shukla : tt.krishna)?.includes(pn) ? 'good' : 'caution'
  else if (tt.good?.includes(pn)) tithiStatus = 'good'
  else if (tt.rest === 'good') tithiStatus = 'good'
  if (upanayana) {
    // Rikta and Galgraha tithis, and the four barred dates.
    if ([4, 9, 14].includes(pn) || GALGRAHA_TITHIS.includes(t)) tithiStatus = 'avoid'
    if (UPANAYANA_BARRED.some(([m, d]) => m === input.month.index && d === t)) add('upanayanaBarredDate', 'avoid')
  }
  if (hasTithiRule) add('samskaraTithi', tithiStatus)

  // ── Weekday ──
  const dd = spec.days
  if (dd.good.length || dd.avoid) {
    const sama = upanayana && s.shakha === 'sama' && vaar === 2
    const st: M1Status = sama || dd.good.includes(vaar) ? 'good' : dd.medium?.includes(vaar) ? 'info'
      : dd.avoid === 'rest' || (Array.isArray(dd.avoid) && dd.avoid.includes(vaar)) ? 'avoid' : 'caution'
    add('samskaraWeekday', st, sama ? { samaTuesday: 1 } : undefined)
  }

  // ── To avoid ──
  for (const a of spec.avoid ?? []) {
    switch (a) {
      case 'vyatipataVaidhriti': if (input.yoga.number === 17 || input.yoga.number === 27) add('vyatipataVaidhriti', 'avoid'); break
      case 'parighaHalf':
        if (input.yoga.number === 19 && input.at < (input.yoga.start + input.yoga.end) / 2) add('parighaHalf', 'avoid')
        break
      case 'bhadra': break // Bhadra is already checked in the karana card for every moment.
      case 'gandanta': if (gandantaAt(input)) add('gandanta', 'avoid'); break
      case 'sankranti': if (input.sankrantiDay) add('sankrantiDay', 'avoid'); break
      case 'eclipse':
        if (ctx.eclipseMaxima.some(m => m >= input.sunrise && m < input.nextSunrise)) add('eclipseDay', 'avoid')
        break
      case 'daytime': if (day) add('daytime', 'avoid'); break
      case 'firstNightHours': if (!day && input.at < input.sunset + 3 * 3_600_000) add('firstNightHours', 'avoid'); break
      case 'maleficYogas': if (MALEFIC_YOGA_GHATIS[input.yoga.number] != null) add('maleficYogaSamskara', 'avoid'); break
    }
  }

  // Janma and Vadha tara (Garbhadhana) and Janma tara (Karnavedha); the tara card covers the rest.
  if (input.natalNak != null && (s.id === 'garbhadhana' || s.id === 'karnavedha')) {
    const count = ((nak - input.natalNak + 27) % 27) + 1
    if ([1, 10, 19].includes(count)) add('janmaTara', 'avoid')
    if (s.id === 'garbhadhana' && [7, 16, 25].includes(count)) add('vadhaTara', 'avoid')
  }

  // ── Time window ──
  const days = s.daysSinceBirth
  const tm = spec.timing
  if (tm) {
    switch (tm.kind) {
      case 'nights': {
        if (s.night == null) { add('needMenses', 'info'); break }
        const n = s.night
        const ok = n >= tm.from && n <= tm.to
        add('nightCount', ok ? (tm.best.includes(n) ? 'good' : 'info') : 'avoid', { night: n, child: n % 2 === 0 ? 'male' : 'female' })
        break
      }
      case 'pregnancyMonth': {
        if (s.daysSinceConception == null) { add('needConception', 'info'); break }
        const m = runningMonth(s.daysSinceConception)
        add('pregnancyMonth', tm.months.includes(m) ? 'good' : 'caution', { month: m, want: tm.months.join(',') })
        const lord = PREGNANCY_MONTH_LORD[m - 1]
        const id = lord === 'lagnaLord' ? (s.conceptionLagna ? SIGN_LORD[s.conceptionLagna - 1] : null) : lord
        if (id) {
          const row = transit(id as TransitPlanet)
          const sign = signOf.get(id)
          const dig = row?.dignity
          const strong = dig != null && ['exalted', 'moolatrikona', 'own', 'great_friend', 'friend'].includes(dig)
          add('monthLord', strong ? 'good' : 'caution', { planet: id, sign: sign ?? '' })
        }
        break
      }
      case 'days':
        if (days == null) { add('needBirth', 'info'); break }
        add('ageDays', tm.days.includes(days) ? 'good' : 'info', { days, want: tm.days.join(',') })
        break
      case 'months':
      case 'monthsBySex': {
        if (days == null) { add('needBirth', 'info'); break }
        const m = runningMonth(days)
        const want = tm.kind === 'months' ? tm.months : s.sex ? tm[s.sex] : [...tm.male, ...tm.female].sort((a, b) => a - b)
        add('ageMonths', want.includes(m) ? 'good' : 'caution', { month: m, want: want.join(','), ...(tm.kind === 'monthsBySex' && !s.sex ? { needSex: 1 } : {}) })
        break
      }
      case 'years': {
        if (days == null) { add('needBirth', 'info'); break }
        const y = runningYear(days)
        const even = tm.avoidEven && y % 2 === 0
        add('ageYears', even ? 'avoid' : tm.years.includes(y) ? 'good' : 'caution', { year: y, want: tm.years.join(',') })
        break
      }
      case 'karnavedha': {
        if (days == null) { add('needBirth', 'info'); break }
        const m = runningMonth(days)
        const y = runningYear(days)
        const ok = [10, 12, 16].includes(days) || [6, 7, 8].includes(m) || (y >= 3 && y % 2 === 1)
        add('karnavedhaTime', ok ? 'good' : y >= 2 && y % 2 === 0 ? 'avoid' : 'caution', { days, month: m, year: y })
        break
      }
      case 'upanayana': {
        if (days == null) { add('needBirth', 'info'); break }
        const y = runningYear(days)
        if (!s.varna) { add('ageYearsNote', 'info', { year: y }); break }
        const rule = UPANAYANA_AGE[s.varna]
        add('upanayanaAge', y > rule.max ? 'caution' : rule.years.includes(y) ? 'good' : 'info',
          { year: y, want: rule.years.join(','), max: rule.max, varna: s.varna })
        break
      }
    }
  }
  if (s.id === 'karnavedha') {
    if (KHARA_SIGNS.includes(sunSign)) add('kharaMasa', 'avoid')
    if (input.tithi.start > input.sunrise && input.tithi.end < input.nextSunrise) add('tithiKshaya', 'avoid')
    if (s.birthMonth != null && s.birthMonth === input.month.index) add('janmaMasa', 'avoid')
  }
  if ((s.id === 'karnavedha' || upanayana) && isHarishayana(input.month.index, t)) add('harishayana', 'avoid')

  // Solar months and the eldest child.
  if (s.id === 'chudakarana') {
    add('solarMonth', CHUDA_SUN_SIGNS.includes(sunSign) ? 'good' : 'caution', { sign: sunSign })
    if (s.motherPregnant && days != null && days < 5 * YEAR) add('motherPregnant', 'avoid')
  }
  if (upanayana) {
    const gemini = sunSign === 3 && s.varna === 'brahmin'
    add('solarMonth', sunSign === 12 ? 'good' : UPANAYANA_SUN_SIGNS.includes(sunSign) && !gemini ? 'good' : 'caution',
      { sign: sunSign, ...(sunSign === 12 ? { best: 1 } : {}), ...(gemini ? { gemini: 1 } : {}) })
    // Divide the day in three: first part good, last part not.
    if (day) {
      const third = (input.sunset - input.sunrise) / 3
      const part = input.at < input.sunrise + third ? 1 : input.at < input.sunrise + 2 * third ? 2 : 3
      add('dayPart', part === 1 ? 'good' : part === 3 ? 'avoid' : 'info', { part })
    } else add('dayPart', 'avoid', { part: 0 })
    if (input.natalNak != null && input.natalNak === nak) add('janmaNakshatraGood', 'good')
  }
  if ((s.id === 'chudakarana' || upanayana) && s.eldest && sunSign === 2) add('eldestTaurus', 'avoid')
  if (s.id === 'akshararambha') add('akshararambhaAyana', sunSign >= 10 || sunSign <= 3 ? 'good' : 'caution')

  // ── Lagna ──
  const L = spec.lagna
  if (L) {
    const lagnaNav = ctx.lagnaLon != null ? navamsha(ctx.lagnaLon) : null
    if (L.signs) add('samskaraLagnaSign', L.signs.includes(lagna) ? 'good' : 'avoid', { sign: lagna })
    if (L.avoidSigns?.includes(lagna)) add('samskaraLagnaSign', 'avoid', { sign: lagna })
    if (L.preferSigns) add('lagnaPreferred', L.preferSigns.includes(lagna) ? 'good' : 'info', { sign: lagna })
    if (L.avoidMovable && signMobility(lagna) === 'movable') add('movableLagna', 'avoid')
    if (L.maleSigns) add('maleLagna', lagna % 2 === 1 && (lagnaNav == null || lagnaNav % 2 === 1) ? 'good' : 'caution')
    if (L.beneficOwned) {
      add('beneficLagna', BENEFIC_OWNED_SIGNS.includes(lagna) && (lagnaNav == null || BENEFIC_OWNED_SIGNS.includes(lagnaNav)) ? 'good' : 'caution')
    }
    if (L.avoidFromNatalMoon && ctx.natalMoonSign != null) {
      const h = houseFrom(ctx.natalMoonSign, lagna)
      if (L.avoidFromNatalMoon.includes(h)) add('lagnaFromJanma', 'avoid', { house: h })
    }
    if (L.beneficHouses) {
      const good = input.planets.filter(p => isBenefic(p.id) && L.beneficHouses!.includes(houseOf(p.id)!)).map(p => p.id)
      const bad = input.planets.filter(p => isMalefic(p.id) && ![3, 6, 11].includes(houseOf(p.id)!)
        && (upanayana ? [5, 8].includes(houseOf(p.id)!) : [1, 4, 7, 10, 5, 9].includes(houseOf(p.id)!))).map(p => p.id)
      add('samskaraBenefics', good.length ? 'good' : 'caution', { list: good.join(',') })
      if (bad.length) add('samskaraMalefics', upanayana ? 'avoid' : 'caution', { list: bad.join(',') })
    }
    for (const h of L.empty ?? []) {
      const there = input.planets.filter(p => houseOf(p.id) === h).map(p => p.id)
      if (there.length) add('houseNotEmpty', 'avoid', { house: h, list: there.join(',') })
    }
    if (L.moonNotIn?.includes(houseOf('Mo') ?? 0)) add('moonHouse', 'avoid', { house: houseOf('Mo')! })
    if (L.avoidMaleficInLagna) {
      const there = input.planets.filter(p => isMalefic(p.id) && houseOf(p.id) === 1).map(p => p.id)
      if (there.length) add('maleficInLagna', 'avoid', { list: there.join(',') })
    }
    if (L.maleAspect) {
      const male = input.planets.filter(p => ['Su', 'Ma', 'Ju'].includes(p.id) && aspects(p.id, p.sign).includes(lagna)).map(p => p.id)
      add('maleAspect', male.length ? 'good' : 'caution', { list: male.join(',') })
      add('moonOddNavamsha', navamsha(input.moonLon) % 2 === 1 ? 'good' : 'caution')
    }
    if (L.beneficAspect) {
      const by = (list: readonly string[]) => input.planets.filter(p => list.includes(p.id) && (p.sign === lagna || aspects(p.id, p.sign).includes(lagna))).map(p => p.id)
      const b = by(BENEFICS as readonly string[])
      const m = input.planets.filter(p => isMalefic(p.id) && aspects(p.id, p.sign).includes(lagna)).map(p => p.id)
      add('beneficAspect', b.length && !m.length ? 'good' : m.length ? 'caution' : 'info', { benefics: b.join(','), malefics: m.join(',') })
    }
    if (L.beneficInLagna) {
      const b = input.planets.filter(p => isBenefic(p.id) && houseOf(p.id) === 1).map(p => p.id)
      add('beneficInLagna', b.length ? 'good' : 'caution', { list: b.join(',') })
    }
    if (L.jupiterInLagna) add('jupiterInLagna', houseOf('Ju') === 1 ? 'good' : 'info')
    if (L.upanayana) {
      const bad6or8 = ['Ju', 'Ve', 'Mo', SIGN_LORD[lagna - 1]].filter(id => [6, 8].includes(houseOf(id) ?? 0))
      const bad12 = ['Ve', 'Mo'].filter(id => houseOf(id) === 12)
      if (bad6or8.length || bad12.length) add('upanayanaDusthana', 'avoid', { list: [...new Set([...bad6or8, ...bad12])].join(',') })
      const conj = ['Ju', 'Ve', 'Mo'].filter(id => input.planets.some(p => isMalefic(p.id) && p.sign === signOf.get(id)))
      if (conj.length) add('beneficsWithMalefics', 'caution', { list: conj.join(',') })
      const moonNav = navamsha(input.moonLon)
      const navOk = (lagnaNav == null || UPANAYANA_NAVAMSHAS.includes(lagnaNav)) && UPANAYANA_NAVAMSHAS.includes(moonNav)
      add('upanayanaNavamsha', navOk ? 'good' : 'caution')
      // Moon in its own navamsha is bad, except in the 4th pada of Shravana or Punarvasu.
      const pada = Math.floor((norm(input.moonLon) % (360 / 27)) / (360 / 108)) + 1
      if (moonNav === 4 && !((nak === 21 || nak === 6) && pada === 4)) add('moonOwnNavamsha', 'avoid')
      const full = t >= 14 && t <= 16
      if (houseOf('Mo') === 1 && (full || moonSign === 2 || moonSign === 4)) add('moonInLagna', 'good')
    }
  }

  // ── Transit strength (needs a chart) ──
  const need = [...(spec.strong ?? [])] as TransitPlanet[]
  if (upanayana && s.varna) need.push(...VARNA_SWAMI[s.varna])
  if ((upanayana || s.id === 'vedarambha') && s.shakha) need.push(SHAKHA_SWAMI[s.shakha])
  if (ctx.transit) {
    for (const id of [...new Set(need)]) {
      const row = transit(id)
      if (!row) continue
      let status: M1Status = row.favourable ? 'good' : row.strength === 'strong' ? 'caution' : 'avoid'
      if (upanayana && id === 'Ju') status = [2, 5, 7, 9, 11].includes(row.house) && row.strength !== 'weak' ? 'good' : [4, 8, 12].includes(row.house) ? 'avoid' : 'caution'
      add('keyPlanet', status, { planet: id, house: row.house })
    }
  } else if (need.length) add('keyPlanetNoChart', 'info', { list: [...new Set(need)].join(',') })
  if (upanayana && (s.varna || s.shakha)) {
    const lords = [...new Set([...(s.varna ? VARNA_SWAMI[s.varna] : []), ...(s.shakha ? [SHAKHA_SWAMI[s.shakha]] : [])])]
    const dayLord = (['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as const)[vaar]
    const lagnaLord = SIGN_LORD[lagna - 1]
    add('swamiDayLagna', lords.includes(dayLord) || lords.includes(lagnaLord) ? 'good' : 'info', { list: lords.join(',') })
  }

  out.push({ id: 'samskaraStage', group: 'samskara', status: 'info', params: { early: spec.early ? 1 : 0, shuddhi: spec.shuddhiOf } })
  return out
}
