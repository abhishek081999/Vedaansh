// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/yogas.ts
//  Muhurta M1 — Chapter 3 yogas made by the panchang limbs and the
//  Sun / Moon (sections A–F): tithi + weekday, weekday + nakshatra,
//  month combinations, the 28 Anandadi yogas, Pushkara, Panchaka,
//  Baana, Holashtaka, Aadal / Vidal / Ravi. Where a benefic yoga
//  meets a malefic one of the same kind, the benefic one prevails
//  (Muhurta Chintamani 1.42) and the malefic check is kept as a note.
// ─────────────────────────────────────────────────────────────

import type { M1Check, M1Input, M1Status } from './analyze'
import type { M1Purpose } from './tables'
import { pakshaNumber, tithiGroup } from './tables'
import {
  AADAL_COUNTS, AMRITA_SIDDHI, AMRITA_SIDDHI_EXCEPT, BAANA_RULES, DAGDHA_NAKSHATRA, DAGDHA_TITHI,
  DWIPUSHKARA_NAKSHATRAS, HOLASHTAKA, HUTASHANA_TITHI, KAKRACHA_SUM, MADHUSARPISHA_TITHI,
  MAHARASHTRA_BAANA, MASA_SHOONYA_NAKSHATRA, MASA_SHOONYA_RASHI, MASA_SHOONYA_TITHI, MRITYU_VAAR,
  PANCHAKA_SIGNS, PUSHKARA_TITHIS, PUSHKARA_VAARS, RAVI_COUNTS, SAMVARTAKA, SANDHYA_MS,
  SARVARTHA_SIDDHI, SIDDHA_VAAR, TITHI_SHOONYA_LAGNA, TITHI_SHOONYA_NAKSHATRA,
  TRIPUSHKARA_NAKSHATRAS, VIDAL_REMAINDERS, JOURNEY_STRESS, VISHA_TITHI, YAMAGHANTA, ANANDADI_BENEFIC,
  anandadiYoga, baanaAt, count28, star28,
} from './yogaTables'

export interface YogaContext {
  /** Moon / Sun in the Abhijit span. */
  moonAbhijit: boolean
  sunNak: number
  sunAbhijit: boolean
}

const norm = (lon: number) => ((lon % 360) + 360) % 360

/** Benefic combination yogas, strongest first: any one of them overrides the malefic ones below. */
const BENEFIC_PREVAILS = ['amritaSiddhi', 'sarvarthaSiddhi', 'siddhaYoga', 'raviYoga'] as const
/**
 * Malefic yogas formed by combining panchanga parts. Not here: Madhusarpisha (the
 * benefic turned poison), Baana, Panchaka, Holashtaka and the Chapter 3 general
 * considerations, which are not yogas of this kind.
 */
const CANCELLABLE_YOGAS: readonly string[] = [
  'mrityuYoga', 'kakracha', 'samvartaka', 'dagdhaTithi', 'vishaYoga', 'hutashana',
  'dagdhaNakshatra', 'yamaghanta', 'masaShoonyaTithi', 'masaShoonyaNakshatra', 'masaShoonyaRashi',
  'tithiShoonyaNakshatra', 'tithiShoonyaLagna', 'anandadi', 'aadal', 'vidal',
]

export function yogaChecks(input: M1Input, ctx: YogaContext): M1Check[] {
  const out: M1Check[] = []
  const add = (id: string, status: M1Status, params?: M1Check['params']) =>
    out.push({ id, group: 'yogas', status, ...(params ? { params } : {}) })
  const scoped = (...p: M1Purpose[]) => p.some(x => input.purposes.includes(x))
  const regions = input.regions ?? []

  const t = input.tithi.number
  const pn = pakshaNumber(t)
  const group = tithiGroup(t)
  const vaar = input.vaar
  const nak = input.nakshatra.index
  const moonSign = Math.floor(norm(input.moonLon) / 30) + 1
  const month = input.month.index

  // ── A. Tithi + weekday ──
  const siddha = SIDDHA_VAAR[group] === vaar
  if (siddha) add('siddhaYoga', 'good', { group })
  const malefic: string[] = []
  if (MRITYU_VAAR[group].includes(vaar)) malefic.push('mrityuYoga')
  if (vaar + 1 + pn === KAKRACHA_SUM) malefic.push('kakracha')
  if (SAMVARTAKA.some(s => s.vaar === vaar && s.tithi === pn)) malefic.push('samvartaka')
  if (DAGDHA_TITHI[vaar] === pn) malefic.push('dagdhaTithi')
  if (VISHA_TITHI[vaar] === pn) malefic.push('vishaYoga')
  if (HUTASHANA_TITHI[vaar] === pn) malefic.push('hutashana')
  for (const id of malefic) add(id, siddha ? 'info' : 'avoid', siddha ? { cancelledBy: 'siddhaYoga' } : undefined)

  // ── B. Weekday + nakshatra ──
  const amrita = AMRITA_SIDDHI[vaar] === nak
  // Madhusarpisha (honey with poison): the Amrita Siddhi pair on its tithi turns malefic.
  const madhu = amrita && MADHUSARPISHA_TITHI[vaar] === pn
  const except = amrita ? AMRITA_SIDDHI_EXCEPT[vaar] : undefined
  const barred = madhu || (!!except && scoped(except))
  if (madhu) add('madhusarpisha', 'avoid', { tithi: pn })
  else if (except && scoped(except)) add('amritaSiddhiExcept', 'avoid', { purpose: except })
  else if (amrita) add('amritaSiddhi', 'good', vaar === 4 ? { guruPushya: 1 } : undefined)
  if (!barred && SARVARTHA_SIDDHI[vaar].includes(nak)) add('sarvarthaSiddhi', 'good')
  if (DAGDHA_NAKSHATRA[vaar] === nak) add('dagdhaNakshatra', 'avoid')
  if (YAMAGHANTA[vaar] === nak) add('yamaghanta', 'avoid')

  // ── C. Month and tithi combinations ──
  const madhya = regions.includes('madhyaDesha')
  if (MASA_SHOONYA_TITHI[month][t <= 15 ? 0 : 1].includes(pn)) add('masaShoonyaTithi', madhya ? 'avoid' : 'info', { regional: madhya ? 0 : 1 })
  if (MASA_SHOONYA_NAKSHATRA[month].includes(nak)) add('masaShoonyaNakshatra', 'avoid')
  if (MASA_SHOONYA_RASHI[month] === moonSign) add('masaShoonyaRashi', 'avoid', { sign: moonSign })
  if (TITHI_SHOONYA_NAKSHATRA[pn]?.includes(nak)) add('tithiShoonyaNakshatra', 'avoid')
  if (TITHI_SHOONYA_LAGNA[pn]?.includes(input.lagnaSign)) add('tithiShoonyaLagna', madhya ? 'avoid' : 'info', { sign: input.lagnaSign, regional: madhya ? 0 : 1 })

  // ── D. The 28 Anandadi yogas ──
  const moonPos = star28(nak, ctx.moonAbhijit)
  const yoga28 = anandadiYoga(vaar, moonPos)
  // A malefic one of the 28 is a warning, not a veto: about half of all days carry one.
  add('anandadi', ANANDADI_BENEFIC.includes(yoga28) ? 'good' : 'caution', { yoga: yoga28 })

  // ── E. Pushkara ──
  if (PUSHKARA_TITHIS.includes(pn) && PUSHKARA_VAARS.includes(vaar)) {
    const kind = TRIPUSHKARA_NAKSHATRAS.includes(nak) ? 'tripushkara' : DWIPUSHKARA_NAKSHATRAS.includes(nak) ? 'dwipushkara' : null
    if (kind) add(kind, scoped('lastRites') ? 'avoid' : 'info')
  }

  // ── F. Sun and Moon ──
  if (PANCHAKA_SIGNS.includes(moonSign)) {
    // Barred for travel to the south only; with no direction given, a journey is warned.
    const dir = input.activity?.direction ?? null
    const status: M1Status = scoped('lastRites') || dir === 'south' ? 'avoid'
      : scoped('journey') && !dir ? 'caution' : 'info'
    add('panchaka', status, dir === 'south' ? { south: 1 } : undefined)
  }

  const sunDegree = norm(input.sunLon) % 30
  const baana = baanaAt(sunDegree)
  if (baana) {
    const rule = BAANA_RULES[baana]
    const night = input.at >= input.sunset
    // Sandhya: 3 ghatis after sunset and 3 ghatis before sunrise (Ch 3, Punya-kala rule 5).
    const sandhya = (input.at >= input.sunset && input.at < input.sunset + SANDHYA_MS)
      || (input.at >= input.nextSunrise - SANDHYA_MS)
    const timeHit = rule.time === 'always' || (rule.time === 'night' ? night : rule.time === 'day' ? !night : sandhya)
    const why = [scoped(rule.purpose) && 'purpose', vaar === rule.vaar && 'weekday', timeHit && 'time'].filter(Boolean) as string[]
    // Vetoes only its own occasion; its weekday or time of day alone is a warning.
    const status: M1Status = why.includes('purpose') ? 'avoid' : why.length ? 'caution' : 'info'
    add('baana', status, { baana, degree: Math.floor(sunDegree), why: why.join(',') })
  }
  if (regions.includes('maharashtra') && scoped('marriage')) {
    const b = MAHARASHTRA_BAANA[(pn + input.lagnaSign) % 9]
    if (b) add('maharashtraBaana', 'avoid', { baana: b })
  }

  if (month === HOLASHTAKA.month && t >= HOLASHTAKA.from && t <= HOLASHTAKA.to) {
    const here = regions.includes('punjabRivers') || regions.includes('pushkar')
    add('holashtaka', here ? 'avoid' : 'info', { regional: here ? 0 : 1 })
  }

  const count = count28(star28(ctx.sunNak, ctx.sunAbhijit), moonPos)
  const ravi = RAVI_COUNTS.includes(count)
  if (ravi) add('raviYoga', 'good', { count })
  if (AADAL_COUNTS.includes(count)) {
    const status: M1Status = ravi ? 'info' : scoped('agriculture') ? 'avoid' : scoped('marriage', 'education') ? 'info' : 'caution'
    add('aadal', status, { count, ...(ravi ? { cancelledBy: 'raviYoga' } : {}) })
  }
  if (VIDAL_REMAINDERS.includes(count % 7)) {
    add('vidal', ravi ? 'info' : 'avoid', { count, ...(ravi ? { cancelledBy: 'raviYoga' } : {}) })
  }

  // When a benefic and a malefic yoga fall together, the benefic prevails (Muhurta Chintamani 1.42).
  const prevailing = BENEFIC_PREVAILS.find(id => out.some(c => c.id === id && c.status === 'good'))
  if (prevailing) {
    for (const c of out) {
      if (CANCELLABLE_YOGAS.includes(c.id) && (c.status === 'avoid' || c.status === 'caution') && !c.params?.cancelledBy) {
        c.status = 'info'
        c.params = { ...c.params, cancelledBy: prevailing }
      }
    }
  }

  if (scoped('journey')) {
    for (const c of out) if (JOURNEY_STRESS.includes(c.id) && c.status === 'avoid') c.params = { ...c.params, journey: 1 }
  }
  return out
}
