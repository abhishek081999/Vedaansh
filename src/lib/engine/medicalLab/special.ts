// ─────────────────────────────────────────────────────────────
//  src/lib/engine/medicalLab/special.ts
//  Health-sensitive points from the classes: karma nakshatras, mukha
//  zones (Sun-house method), 22nd drekkana, 64th navamsha, mrityu bhaga,
//  Gulika, balarishta with its cancellations.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { GrahaId, Rashi } from '@/types/astrology'
import { SIGN_LORD } from '@/lib/engine/nakshatraSystem'
import { getNakshatraMedical } from '@/lib/engine/nakshatraMedical'
import { houseOf, wrap } from '@/lib/engine/remedyWorkbench/util'
import {
  bi, MUKHA_TEXT, MUKHA_ZONE, NAK_DEITY_KARMA, NAK_MUKHA, NAK_SYSTEMS, ZONE_TEXT,
  type Mukha, type SystemId, type Zone,
} from '@/lib/engine/medicalLab/knowledge'
import { DUSTHANA, KENDRA, NINE, type MedCtx } from '@/lib/engine/medicalLab/ctx'

const NAK_SPAN = 360 / 27
const norm = (x: number) => ((x % 360) + 360) % 360
export const nakOf = (lon: number) => Math.floor(norm(lon) / NAK_SPAN) % 27
const signOf = (lon: number) => Math.floor(norm(lon) / 30) + 1
const navSign = (lon: number) => (Math.floor(norm(lon) / (30 / 9)) % 12) + 1
const drekSign = (lon: number) => wrap(signOf(lon) + [0, 4, 8][Math.min(2, Math.floor((norm(lon) % 30) / 10))])

const DOSHA_HI: Record<string, string> = { Vata: 'वात', Pitta: 'पित्त', Kapha: 'कफ' }

// ── Karma nakshatras ──

export interface KarmaPoint {
  id: 'moon' | 'lagna' | 'sixth' | 'eighth' | 'dasha'
  label: string
  meaning: string
  nakshatra: string
  nakshatraIndex: number
  lord: string
  deity: string
  deityKarma: string
  mukha: Mukha
  mukhaName: string
  zone: string
  external: string[]
  internal: string[]
  glands: string[]
  diseases: string[]
  karmicHealing: string
  diseaseNature: string
  trigger: string
  dosha: string
  systems: SystemId[]
}

function karmaPoint(c: MedCtx, id: KarmaPoint['id'], lon: number, label: string, meaning: string): KarmaPoint {
  const i = nakOf(lon)
  const m = getNakshatraMedical(i, c.lang)
  const mk = NAK_MUKHA[i]
  return {
    id, label, meaning,
    nakshatra: c.nakName(i), nakshatraIndex: i,
    lord: c.gName(m.lord),
    deity: m.deity,
    deityKarma: NAK_DEITY_KARMA[i] ? c.t(NAK_DEITY_KARMA[i]!) : '',
    mukha: mk, mukhaName: c.t(MUKHA_TEXT[mk].name), zone: c.t(MUKHA_TEXT[mk].zone),
    external: m.externalBodyParts, internal: m.internalOrgans, glands: m.glandsSystems,
    diseases: [...m.primaryDiseases, ...m.additionalDiseases],
    karmicHealing: m.karmicHealing, diseaseNature: m.diseaseNature, trigger: m.keyTrigger ?? '',
    dosha: c.hi ? DOSHA_HI[m.dosha] ?? m.dosha : m.dosha,
    systems: NAK_SYSTEMS[i],
  }
}

/** Moon nakshatra = mental karma, lagna = physical, 6th / 8th cusps (lagna degree carried over) = karma of disease. */
export function karmaPoints(c: MedCtx, dashaLord?: string | null): KarmaPoint[] {
  const pts: KarmaPoint[] = []
  const mo = c.g('Mo')
  if (mo) pts.push(karmaPoint(c, 'moon', mo.lonSidereal, c.t(bi('Moon nakshatra', 'चंद्र नक्षत्र')), c.t(bi('mental karma — how the mind carries illness', 'मानसिक कर्म — मन रोग को कैसे ढोता है'))))
  pts.push(karmaPoint(c, 'lagna', c.ascLon, c.t(bi('Lagna nakshatra', 'लग्न नक्षत्र')), c.t(bi('physical karma — the body\'s built-in weak spot', 'शारीरिक कर्म — शरीर का जन्मजात कमज़ोर बिंदु'))))
  pts.push(karmaPoint(c, 'sixth', c.ascLon + 150, c.t(bi('6th house cusp nakshatra', '6ठे भाव के बिंदु का नक्षत्र')), c.t(bi('karma of disease — what kind of illness comes', 'रोग का कर्म — किस प्रकार का रोग आता है'))))
  pts.push(karmaPoint(c, 'eighth', c.ascLon + 210, c.t(bi('8th house cusp nakshatra', '8वें भाव के बिंदु का नक्षत्र')), c.t(bi('chronic and hidden karma — long or sudden illness', 'पुराना और छुपा कर्म — लंबा या अचानक रोग'))))
  const dl = dashaLord ? c.g(dashaLord) : null
  if (dl) pts.push(karmaPoint(c, 'dasha', dl.lonSidereal, c.f(bi('Running dasha lord ({p})', 'चल रही दशा का स्वामी ({p})'), { p: c.gName(dl.id) }), c.t(bi('the karma that is open now', 'जो कर्म अभी खुला है'))))
  return pts
}

// ── Mukha zones (Sun-house method) ──

export interface MukhaPlanet { id: GrahaId; name: string; nakshatra: string; mukha: Mukha; mukhaName: string; zone: Zone; zoneName: string }
export interface MukhaReport {
  sunHouse: number
  sunZone: Zone
  sunZoneName: string
  sunNote: string
  planets: MukhaPlanet[]
  counts: Record<Zone, number>
  dominant: Zone
}

export function mukhaReport(c: MedCtx): MukhaReport {
  const sh = c.house('Su')
  const sunZone: Zone = [1, 4, 7, 10].includes(sh) ? 'lower' : [2, 5, 8, 11].includes(sh) ? 'middle' : 'upper'
  const planets: MukhaPlanet[] = NINE.filter((id) => c.g(id)).map((id) => {
    const i = c.g(id)!.nakshatraIndex
    const mk = NAK_MUKHA[i]
    const z = MUKHA_ZONE[mk]
    return { id, name: c.gName(id), nakshatra: c.nakName(i), mukha: mk, mukhaName: c.t(MUKHA_TEXT[mk].name), zone: z, zoneName: c.t(ZONE_TEXT[z]) }
  })
  const counts: Record<Zone, number> = { upper: 0, middle: 0, lower: 0 }
  for (const p of planets) counts[p.zone] += 1
  // Afflicted planets weigh double: they are where the trouble lands.
  const weighted: Record<Zone, number> = { upper: 0, middle: 0, lower: 0 }
  for (const p of planets) weighted[p.zone] += c.afflicted(p.id) ? 2 : 1
  const dominant = (Object.keys(weighted) as Zone[]).sort((a, b) => weighted[b] - weighted[a])[0]
  return {
    sunHouse: sh, sunZone, sunZoneName: c.t(ZONE_TEXT[sunZone]),
    sunNote: c.f(bi('Sun in the {h} house: {m} mukha — disease tends to settle {z}.', 'सूर्य {h} भाव में: {m} मुख — रोग {z} टिकने की प्रवृत्ति।'), {
      h: c.ord(sh),
      m: c.t(MUKHA_TEXT[sunZone === 'lower' ? 'adho' : sunZone === 'middle' ? 'tiryak' : 'urdhva'].name),
      z: c.t(ZONE_TEXT[sunZone]),
    }),
    planets, counts, dominant,
  }
}

// ── 22nd drekkana and 64th navamsha ──

export interface SpecialPoint {
  id: 'drekkana-lagna' | 'drekkana-moon' | 'navamsha-moon' | 'navamsha-lagna'
  label: string
  primary: boolean
  sign: number
  signName: string
  house: number
  lord: GrahaId
  lordName: string
  lordHouse: number
  lordAfflicted: boolean
  occupants: string[]
  /** Planets in that sign in the matching varga (D3 for drekkana, D9 for navamsha). */
  vargaOccupants: string[]
  part?: string
  type?: string
  note: string
}

const SARPA: Record<number, number[]> = { 4: [1, 2], 8: [0, 1], 12: [2] }
const PAKSHI: Record<number, number[]> = { 2: [2] }

function point(c: MedCtx, id: SpecialPoint['id'], baseLon: number, primary: boolean): SpecialPoint {
  const lon = norm(baseLon + 210)
  const isD = id.startsWith('drekkana')
  const sign = isD ? drekSign(lon) : navSign(lon)
  const lord = SIGN_LORD[sign as Rashi]
  const v = isD ? 'D3' : 'D9'
  const vargaOccupants = NINE.filter((g) => c.varga(v, g)?.rashi === sign).map(c.gName)
  const out: SpecialPoint = {
    id, primary,
    label: c.t({
      'drekkana-lagna': bi('22nd drekkana (from lagna)', '22वां द्रेष्काण (लग्न से)'),
      'drekkana-moon': bi('22nd drekkana (from the Moon)', '22वां द्रेष्काण (चंद्र से)'),
      'navamsha-moon': bi('64th navamsha (from the Moon)', '64वां नवांश (चंद्र से)'),
      'navamsha-lagna': bi('64th navamsha (from lagna)', '64वां नवांश (लग्न से)'),
    }[id]),
    sign, signName: c.signName(sign), house: houseOf(sign, c.asc),
    lord, lordName: c.gName(lord), lordHouse: c.house(lord), lordAfflicted: c.afflicted(lord),
    occupants: c.inSign(sign).map(c.gName), vargaOccupants,
    note: '',
  }
  if (isD) {
    const part = Math.min(2, Math.floor((lon % 30) / 10))
    out.part = c.t([bi('1st part — Narada (stays in the sign)', 'पहला भाग — नारद (उसी राशि में)'), bi('2nd part — Agastya (5th sign)', 'दूसरा भाग — अगस्त्य (5वीं राशि)'), bi('3rd part — Durvasa (9th sign)', 'तीसरा भाग — दुर्वासा (9वीं राशि)')][part])
    const s8 = signOf(lon)
    if (SARPA[s8]?.includes(part)) out.type = c.t(bi('Sarpa (serpent) drekkana — poison, sudden attack', 'सर्प द्रेष्काण — विष, अचानक आघात'))
    else if (PAKSHI[s8]?.includes(part)) out.type = c.t(bi('Pakshi (bird) drekkana', 'पक्षी द्रेष्काण'))
    out.note = c.f(bi('Its lord {p} and anything in {s} can give serious health trouble in their dasha — read with the 8th house.', 'इसका स्वामी {p} और {s} में बैठे ग्रह अपनी दशा में गंभीर स्वास्थ्य कष्ट दे सकते हैं — 8वें भाव के साथ पढ़ें।'), { p: out.lordName, s: out.signName })
  } else {
    out.note = c.f(bi('4th from the {b} in D9. Its lord {p} and planets in {s} (D1 or D9) are health-critical in their periods and transits.', 'D9 में {b} से 4था। इसका स्वामी {p} और {s} (D1 या D9) में ग्रह अपनी अवधि और गोचर में स्वास्थ्य के लिए संवेदनशील।'), { b: c.t(id === 'navamsha-moon' ? bi('Moon', 'चंद्र') : bi('lagna', 'लग्न')), p: out.lordName, s: out.signName })
  }
  return out
}

export function specialPoints(c: MedCtx): SpecialPoint[] {
  const mo = c.g('Mo')
  const pts = [point(c, 'drekkana-lagna', c.ascLon, true)]
  if (mo) pts.push(point(c, 'navamsha-moon', mo.lonSidereal, true), point(c, 'drekkana-moon', mo.lonSidereal, false))
  pts.push(point(c, 'navamsha-lagna', c.ascLon, false))
  return pts
}

// ── Mrityu bhaga, gandanta, Gulika ──

export interface CriticalDegree { id: string; name: string; degree: number; sign: string; kind: 'mrityu' | 'gandanta'; note: string }

export function criticalDegrees(c: MedCtx): CriticalDegree[] {
  const out: CriticalDegree[] = []
  for (const id of NINE) {
    const p = c.g(id)
    if (!p) continue
    if (p.mrityuBhaga?.isMrityuBhaga) out.push({ id, name: c.gName(id), degree: Math.round(p.degree * 100) / 100, sign: c.signName(p.rashi), kind: 'mrityu', note: c.t(bi('in mrityu bhaga — its dasha and its significations are health-sensitive', 'मृत्यु भाग में — इसकी दशा और कारकत्व स्वास्थ्य के लिए संवेदनशील')) })
    if (p.gandanta?.isGandanta) out.push({ id, name: c.gName(id), degree: Math.round(p.degree * 100) / 100, sign: c.signName(p.rashi), kind: 'gandanta', note: c.t(id === 'Mo' ? bi('Moon in gandanta — a karmic knot of the mind; balarishta factor in childhood', 'चंद्र गंडांत में — मन की कर्म गांठ; बचपन में बालारिष्ट का कारक') : bi('in gandanta — a karmic knot; its periods test the body', 'गंडांत में — कर्म गांठ; इसकी अवधि शरीर की परीक्षा लेती है')) })
  }
  return out
}

export interface GulikaReport { sign: string; house: number; degree: number; nakshatra: string; lord: string; with: string[]; note: string }

export function gulikaReport(c: MedCtx): GulikaReport | null {
  const gk = c.chart.upagrahas?.Gulika ?? c.chart.upagrahas?.Maandi
  if (!gk) return null
  const h = houseOf(gk.rashi, c.asc)
  const lord = SIGN_LORD[gk.rashi as Rashi]
  const withP = c.inSign(gk.rashi).map(c.gName)
  const note = [1, 6, 8, 12].includes(h)
    ? c.f(bi('Gulika in the {h} house poisons it — chronic, toxic or slow-healing trouble there; its sign lord {p} carries it in dasha.', 'गुलिक {h} भाव में उसे विषैला करता है — वहां पुराना, विषैला या धीरे भरने वाला कष्ट; राशि स्वामी {p} दशा में इसे लाता है।'), { h: c.ord(h), p: c.gName(lord) })
    : c.f(bi('Gulika in the {h} house; its sign lord {p} carries its poison in dasha. Planets with Gulika get spoiled.', 'गुलिक {h} भाव में; राशि स्वामी {p} दशा में इसका विष लाता है। गुलिक के साथ बैठे ग्रह दूषित होते हैं।'), { h: c.ord(h), p: c.gName(lord) })
  return { sign: c.signName(gk.rashi), house: h, degree: Math.round(gk.degree * 100) / 100, nakshatra: c.nakName(nakOf(gk.lonSidereal)), lord: c.gName(lord), with: withP, note }
}

// ── Balarishta ──

export interface Balarishta {
  yogas: { id: string; name: string; logic: string; evidence: string[] }[]
  cancellations: { id: string; name: string; evidence: string }[]
  verdict: 'none' | 'cancelled' | 'partial' | 'present'
  verdictText: string
  /** Child age phase now, when under 12. */
  phase: { age: number; text: string } | null
}

const HORA_SEQ: GrahaId[] = ['Su', 'Ve', 'Me', 'Mo', 'Sa', 'Ju', 'Ma']

function birthHoraLord(c: MedCtx): GrahaId | null {
  const birth = (c.chart.meta.julianDay - 2440587.5) * 86_400_000
  for (const h of c.chart.panchang?.horaTable ?? []) {
    const s = new Date(h.start as unknown as string).getTime(), e = new Date(h.end as unknown as string).getTime()
    if (birth >= s && birth < e) return h.lord
  }
  return null
}

function sandhyaMinutes(c: MedCtx): number | null {
  const birth = (c.chart.meta.julianDay - 2440587.5) * 86_400_000
  const ts = [c.chart.panchang?.sunrise, c.chart.panchang?.sunset].map((x) => new Date(x as unknown as string).getTime()).filter(Number.isFinite)
  if (!ts.length) return null
  return Math.min(...ts.map((t) => Math.abs(birth - t) / 60_000))
}

export function balarishta(c: MedCtx, now: Date): Balarishta {
  const yogas: Balarishta['yogas'] = []
  const add = (id: string, name: ReturnType<typeof bi>, logic: ReturnType<typeof bi>, evidence: string[]) => yogas.push({ id, name: c.t(name), logic: c.t(logic), evidence })
  const mo = c.g('Mo')
  const mh = c.house('Mo')
  const malefics = ['Sa', 'Ma', 'Ra', 'Ke', 'Su']
  const hard = ['Sa', 'Ma', 'Ra', 'Ke']
  const benefics = ['Ju', 'Ve', 'Me']
  const malAsp = hard.filter((m) => c.aspects(m, c.rashi('Mo')) || c.conj(m, 'Mo'))
  const benAsp = benefics.filter((b) => c.aspects(b, c.rashi('Mo')) || c.conj(b, 'Mo'))

  if (mo && DUSTHANA.includes(mh) && malAsp.length) add('moon-trik', bi('Moon in a trik house under malefics', 'त्रिक भाव में पाप दृष्ट चंद्र'), bi('The mind and body\'s fluids sit in the house of disease, loss or death and malefics look at them.', 'मन और शरीर के तरल रोग, हानि या मृत्यु के भाव में और पाप ग्रह उन्हें देख रहे।'), [c.f(bi('Moon in the {h}', 'चंद्र {h} भाव में'), { h: c.ord(mh) }), malAsp.map(c.gName).join(', ')])
  if (mo?.gandanta?.isGandanta) add('moon-gandanta', bi('Moon in gandanta', 'गंडांत में चंद्र'), bi('A nakshatra-junction Moon: the mind is born at a karmic knot.', 'नक्षत्र संधि पर चंद्र: मन कर्म की गांठ पर जन्मा।'), [c.nakName(mo.nakshatraIndex)])
  if (mo && c.moonWeak && mh === 1 && c.occ(8).some((x) => hard.includes(x)) && KENDRA.some((k) => k !== 1 && c.occ(k).some((x) => hard.includes(x)))) add('weak-moon-lagna', bi('Weak Moon in the lagna, malefics in kendras and the 8th', 'लग्न में कमज़ोर चंद्र, केंद्र और 8वें में पाप ग्रह'), bi('The weak mind sits on the body while malefics hold the pillars and the house of life span.', 'कमज़ोर मन शरीर पर और पाप ग्रह स्तंभों व आयु भाव पर।'), [c.t(bi('Moon weak in the lagna', 'लग्न में कमज़ोर चंद्र'))])
  if (mo && mh === 1 && c.occ(7).some((x) => hard.includes(x))) add('moon-lagna-7', bi('Moon in the lagna, malefics in the 7th', 'लग्न में चंद्र, 7वें में पाप ग्रह'), bi('Malefics in the 7th aspect the Moon in the lagna straight on.', '7वें के पाप ग्रह लग्न के चंद्र पर सीधी दृष्टि डालते हैं।'), [c.occ(7).filter((x) => hard.includes(x)).map(c.gName).join(', ')])
  if (mo && c.papakartari(c.rashi('Mo'), 'Mo') && benAsp.length === 0) add('moon-hemmed', bi('Moon hemmed between malefics, no benefic help', 'चंद्र पाप ग्रहों के बीच फंसा, शुभ सहायता नहीं'), bi('Malefics on both sides and no benefic aspect or company: the mind is squeezed.', 'दोनों ओर पाप ग्रह और कोई शुभ दृष्टि या साथ नहीं: मन दबा हुआ।'), [c.t(bi('papa kartari on the Moon', 'चंद्र पर पाप कर्तरी'))])
  for (const r of ['Ju', 'Ve']) {
    const p = c.g(r)
    if (p?.isRetro && DUSTHANA.includes(c.house(r))) add(`retro-${r}`, bi('Retrograde benefic in a trik house', 'त्रिक भाव में वक्री शुभ ग्रह'), bi('Taught in class: a retrograde Jupiter or Venus in 6, 8 or 12 also gives balarishta.', 'कक्षा में बताया: 6, 8 या 12 में वक्री गुरु या शुक्र भी बालारिष्ट देता है।'), [c.f(bi('{p} retrograde in the {h}', '{p} वक्री {h} भाव में'), { p: c.gName(r), h: c.ord(c.house(r)) })])
  }
  const sm = sandhyaMinutes(c)
  const hora = birthHoraLord(c)
  if (sm != null && sm <= 24 && hora === 'Mo' && mo?.gandanta?.isGandanta) add('sandhya', bi('Sandhya birth in Moon hora with gandanta Moon', 'संध्या जन्म, चंद्र होरा और गंडांत चंद्र'), bi('Born at the junction of day and night, in the Moon\'s hora, with the Moon at a nakshatra junction.', 'दिन-रात की संधि पर, चंद्र की होरा में, चंद्र नक्षत्र संधि पर।'), [c.f(bi('{m} minutes from sunrise / sunset', 'सूर्योदय / सूर्यास्त से {m} मिनट'), { m: Math.round(sm) })])
  if ([4, 8].includes(c.asc)) {
    const arc1 = [10, 11, 12, 1, 2, 3, 4], arc2 = [4, 5, 6, 7, 8, 9, 10]
    if (malefics.every((m) => arc1.includes(c.house(m))) && ['Ju', 'Ve', 'Me'].every((b) => arc2.includes(c.house(b)))) add('vajramushti', bi('Vajramushti', 'वज्रमुष्टि'), bi('Cancer or Scorpio rising, every malefic from the 10th round to the 4th and every benefic from the 4th to the 10th: a fist clenched hard — extreme pressure in early life.', 'कर्क या वृश्चिक लग्न, सभी पाप ग्रह 10वें से 4थे तक और सभी शुभ 4थे से 10वें तक: कसकर बंधी मुट्ठी — आरंभिक जीवन में अत्यधिक दबाव।'), [c.signName(c.asc)])
  }
  const su = c.g('Su'), ra = c.chart.grahas.find((g) => g.id === 'Ra')
  if (su && mo && ra) {
    const elong = norm(mo.lonSidereal - su.lonSidereal)
    const syzygy = elong < 12 || elong > 348 || Math.abs(elong - 180) < 12
    const nodeDist = Math.min(norm(su.lonSidereal - ra.lonSidereal), norm(ra.lonSidereal - su.lonSidereal))
    const near = Math.min(nodeDist, Math.abs(nodeDist - 180)) < 15
    if (syzygy && near) add('eclipse', bi('Birth near an eclipse', 'ग्रहण के समय का जन्म'), bi('Classical: a birth at an eclipse means coming to cut a very big karma.', 'शास्त्रीय: ग्रहण में जन्म अर्थात बहुत बड़ा कर्म काटने आए हैं।'), [c.t(elong < 180 && (elong < 12 || elong > 348) ? bi('new Moon close to the node axis', 'राहु-केतु अक्ष के पास अमावस्या') : bi('full Moon close to the node axis', 'राहु-केतु अक्ष के पास पूर्णिमा'))])
  }
  if (mo && c.moonWeak && mh === 12 && c.occ(1).some((x) => hard.includes(x)) && c.occ(8).some((x) => hard.includes(x))) add('moon-12', bi('Weak Moon in the 12th, malefics in the lagna and 8th', '12वें में कमज़ोर चंद्र, लग्न और 8वें में पाप ग्रह'), bi('Classical: the weak Moon in loss with malefics on the body and on life span.', 'शास्त्रीय: हानि भाव में कमज़ोर चंद्र और शरीर व आयु पर पाप ग्रह।'), [c.t(bi('Moon weak in the 12th', '12वें में कमज़ोर चंद्र'))])

  const cancellations: Balarishta['cancellations'] = []
  const cx = (id: string, name: ReturnType<typeof bi>, evidence: string) => cancellations.push({ id, name: c.t(name), evidence })
  if (c.house('Ju') === 1 && c.strong('Ju')) cx('jupiter-lagna', bi('Strong Jupiter in the lagna', 'लग्न में बलवान गुरु'), c.signName(c.rashi('Ju')))
  if (['Ju', 'Ve', 'Me'].every((b) => KENDRA.includes(c.house(b)))) cx('benefics-kendra', bi('All benefics in kendras', 'सभी शुभ ग्रह केंद्र में'), ['Ju', 'Ve', 'Me'].map((b) => `${c.gName(b)} ${c.ord(c.house(b))}`).join(', '))
  const l1 = c.lordOf(1)
  if (KENDRA.includes(c.house(l1)) && c.strong(l1) && ['Ju', 'Ve', 'Me'].some((b) => b !== l1 && (c.aspects(b, c.rashi(l1)) || c.conj(b, l1)))) cx('lagna-lord', bi('Strong lagna lord in a kendra with a benefic\'s aspect', 'केंद्र में बलवान लग्नेश पर शुभ दृष्टि'), c.f(bi('{p} in the {h}', '{p} {h} भाव में'), { p: c.gName(l1), h: c.ord(c.house(l1)) }))
  if (mo && DUSTHANA.includes(mh) && ((c.isDay && !c.waxing) || (!c.isDay && c.waxing))) cx('paksha', bi('Day birth in Krishna paksha / night birth in Shukla paksha', 'दिन का जन्म कृष्ण पक्ष में / रात का जन्म शुक्ल पक्ष में'), c.t(c.isDay ? bi('day birth, waning Moon', 'दिन का जन्म, घटता चंद्र') : bi('night birth, waxing Moon', 'रात का जन्म, बढ़ता चंद्र')))
  const benLord = (s?: number) => (s ? ['Ve', 'Me', 'Ju'].includes(SIGN_LORD[s as Rashi]) : false)
  if (mo && (benLord(mo.rashi) || benLord(c.varga('D3', 'Mo')?.rashi) || benLord(c.varga('D9', 'Mo')?.rashi))) {
    const where = benLord(mo.rashi) ? 'D1' : benLord(c.varga('D3', 'Mo')?.rashi) ? 'D3' : 'D9'
    cx('moon-benefic-sign', bi('Moon in a sign of Venus, Mercury or Jupiter (D1, D3 or D9)', 'चंद्र शुक्र, बुध या गुरु की राशि में (D1, D3 या D9)'), where)
  }
  if ([3, 6, 11].includes(c.house('Ra')) && ['Ju', 'Ve', 'Me'].some((b) => c.aspects(b, c.rashi('Ra')) || c.conj(b, 'Ra'))) cx('rahu-upachaya', bi('Rahu in the 3rd, 6th or 11th with a benefic\'s aspect', '3रे, 6ठे या 11वें में राहु पर शुभ दृष्टि'), c.ord(c.house('Ra')))
  if (c.house('Ra') === 1 && [1, 2, 4].includes(c.rashi('Ra'))) cx('rahu-lagna', bi('Rahu in the lagna in Aries, Taurus or Cancer', 'मेष, वृषभ या कर्क लग्न में राहु'), c.signName(c.rashi('Ra')))
  if (mo && c.waxing && ['Ju', 'Ve', 'Me'].every((b) => c.aspects(b, mo.rashi) || c.conj(b, 'Mo'))) cx('waxing-moon', bi('Waxing Moon seen by every benefic', 'बढ़ते चंद्र पर सभी शुभ ग्रहों की दृष्टि'), c.t(bi('rare — Shukla paksha Moon', 'दुर्लभ — शुक्ल पक्ष चंद्र')))
  const benTrik = (from: number) => ['Ju', 'Ve', 'Me'].filter((b) => DUSTHANA.includes(houseOf(c.rashi(b), from)))
  const bt = [...new Set([...benTrik(c.asc), ...(mo ? benTrik(mo.rashi) : [])])]
  if (bt.length) cx('benefic-trik', bi('Benefics in a trik house from the lagna or the Moon', 'लग्न या चंद्र से त्रिक भाव में शुभ ग्रह'), bt.map(c.gName).join(', '))

  const verdict: Balarishta['verdict'] = yogas.length === 0 ? 'none' : cancellations.length >= yogas.length ? 'cancelled' : cancellations.length ? 'partial' : 'present'
  const verdictText = c.t({
    none: bi('No balarishta combination found.', 'कोई बालारिष्ट योग नहीं मिला।'),
    cancelled: bi('Balarishta combinations are present but cancelled — childhood troubles pass.', 'बालारिष्ट योग हैं पर भंग — बचपन के कष्ट निकल जाते हैं।'),
    partial: bi('Balarishta present with some cancellation — childhood health needed care; suffering rather than danger.', 'बालारिष्ट कुछ भंग के साथ — बचपन में स्वास्थ्य की देखभाल चाहिए थी; खतरे से अधिक कष्ट।'),
    present: bi('Balarishta present without cancellation — the first 12 years carry real health pressure (read with the parents\' karma).', 'बालारिष्ट बिना भंग — पहले 12 वर्षों में वास्तविक स्वास्थ्य दबाव (माता-पिता के कर्म के साथ पढ़ें)।'),
  }[verdict])

  const birth = new Date((c.chart.meta.julianDay - 2440587.5) * 86_400_000)
  const age = (now.getTime() - birth.getTime()) / (365.25 * 86_400_000)
  let phase: Balarishta['phase'] = null
  if (age >= 0 && age < 12) {
    const t = age < 4 ? bi('Age 0–4: the mother\'s past karma acts on the child.', 'आयु 0–4: माता के पूर्व कर्म बच्चे पर असर करते हैं।') : age < 8 ? bi('Age 4–8: the father\'s karma acts on the child.', 'आयु 4–8: पिता के कर्म बच्चे पर असर करते हैं।') : bi('Age 8–12: the child\'s own karma.', 'आयु 8–12: बच्चे के अपने कर्म।')
    phase = { age: Math.round(age * 10) / 10, text: c.t(t) }
  }
  return { yogas, cancellations, verdict, verdictText, phase }
}

export const _internal = { navSign, drekSign, signOf }
