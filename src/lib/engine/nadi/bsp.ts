// ─────────────────────────────────────────────────────────────
//  src/lib/engine/nadi/bsp.ts
//  Bhrigu Saral Paddhati (BSP): fixed years of life in which a
//  planet "implements" (activates) a house of the birth chart.
//  Year N runs from the (N-1)th birthday to the Nth. The house
//  reached is counted in whole signs from the planet's natal sign
//  (natal = 1st, "3rd aspect" = 3rd from it). Each activation is
//  read with the planet's lordships, karaka role, dignity and
//  retrogression, and with the target house's occupants, aspects,
//  lord and Arudha padas. Pure: no DB, no React.
//  Source table: "All BSP Techniques on One Chart", Saptarishis.
// ─────────────────────────────────────────────────────────────

import type { Dignity, Rashi } from '@/types/astrology'
import type { ClassicalGrahaId, HouseNumber } from '@/lib/engine/houseInterpretations'
import { nG, nJoin, nLang, nOrd, nR, nSay, type EngineLang } from '@/lib/engine/nadi/text'

// ── Rule table ───────────────────────────────────────────────

/** How the rule names the house: at the natal sign, Nth from it, its Nth aspect, or a vibration. */
export type BspKind = 'natal' | 'fromNatal' | 'aspect' | 'vibrate'
/** full = the stated house; quarter = the article's "1/4th" / "25%" share; sometimes = an optional extra house. */
export type BspWeight = 'full' | 'quarter' | 'sometimes'

export interface BspTargetSpec {
  kind: BspKind
  /** Count from the natal sign, natal sign = 1. */
  n: number
  weight: BspWeight
}

export interface BspRule {
  id: string
  year: number
  planet: ClassicalGrahaId
  /** BSP number as published, null when it was shared privately. */
  bspNo: number | null
  targets: readonly BspTargetSpec[]
}

const T = (kind: BspKind, n: number, weight: BspWeight = 'full'): BspTargetSpec => ({ kind, n, weight })

export const BSP_RULES: readonly BspRule[] = [
  { id: 'y10-su', year: 10, planet: 'Su', bspNo: 23, targets: [T('fromNatal', 6)] },
  { id: 'y18-mo', year: 18, planet: 'Mo', bspNo: null, targets: [T('vibrate', 1)] },
  { id: 'y20-sa', year: 20, planet: 'Sa', bspNo: 13, targets: [T('aspect', 3)] },
  { id: 'y22-ju', year: 22, planet: 'Ju', bspNo: 19, targets: [T('aspect', 9)] },
  { id: 'y22-ra', year: 22, planet: 'Ra', bspNo: 21, targets: [T('aspect', 5)] },
  { id: 'y24-ke', year: 24, planet: 'Ke', bspNo: 9, targets: [T('fromNatal', 12)] },
  { id: 'y24-sa', year: 24, planet: 'Sa', bspNo: 27, targets: [T('fromNatal', 4)] },
  { id: 'y24-me', year: 24, planet: 'Me', bspNo: 28, targets: [T('fromNatal', 10)] },
  { id: 'y25-su', year: 25, planet: 'Su', bspNo: 23, targets: [T('natal', 1)] },
  { id: 'y27-ma', year: 27, planet: 'Ma', bspNo: 6, targets: [T('fromNatal', 10)] },
  { id: 'y28-sa', year: 28, planet: 'Sa', bspNo: 22, targets: [T('fromNatal', 6)] },
  { id: 'y28-me', year: 28, planet: 'Me', bspNo: null, targets: [T('vibrate', 5)] },
  { id: 'y30-ra', year: 30, planet: 'Ra', bspNo: 30, targets: [T('natal', 1)] },
  { id: 'y32-ju', year: 32, planet: 'Ju', bspNo: 11, targets: [T('aspect', 5), T('natal', 1, 'sometimes'), T('aspect', 7, 'sometimes')] },
  { id: 'y32-ma', year: 32, planet: 'Ma', bspNo: 29, targets: [T('aspect', 4)] },
  { id: 'y32-su', year: 32, planet: 'Su', bspNo: null, targets: [T('natal', 1)] },
  { id: 'y35-ju', year: 35, planet: 'Ju', bspNo: null, targets: [T('natal', 1), T('fromNatal', 5, 'quarter')] },
  { id: 'y36-ma', year: 36, planet: 'Ma', bspNo: 31, targets: [T('aspect', 8)] },
  { id: 'y37-ra', year: 37, planet: 'Ra', bspNo: 17, targets: [T('natal', 1), T('aspect', 9)] },
  { id: 'y37-ju', year: 37, planet: 'Ju', bspNo: 32, targets: [T('natal', 1)] },
  { id: 'y38-ra', year: 38, planet: 'Ra', bspNo: 8, targets: [T('fromNatal', 6)] },
  { id: 'y40-ju', year: 40, planet: 'Ju', bspNo: 10, targets: [T('aspect', 9), T('natal', 1)] },
  { id: 'y40-me', year: 40, planet: 'Me', bspNo: 24, targets: [T('fromNatal', 7)] },
  { id: 'y48-sa', year: 48, planet: 'Sa', bspNo: 27, targets: [T('fromNatal', 4)] },
  { id: 'y51-sa', year: 51, planet: 'Sa', bspNo: 26, targets: [T('natal', 1), T('aspect', 3, 'quarter')] },
  { id: 'y66-sa', year: 66, planet: 'Sa', bspNo: null, targets: [T('natal', 1)] },
  { id: 'y69-ju', year: 69, planet: 'Ju', bspNo: 18, targets: [T('natal', 1)] },
]

export const BSP_YEARS: readonly number[] = [...new Set(BSP_RULES.map((r) => r.year))].sort((a, b) => a - b)

// ── Input / output ───────────────────────────────────────────

export interface BspPlacement {
  id: string
  rashi: Rashi
  isRetro?: boolean
  dignity?: Dignity
  charaKaraka?: string | null
}

export interface BspInput {
  ascRashi: Rashi
  grahas: readonly BspPlacement[]
  /** Bhava Arudhas keyed AL, A2 … A12. */
  arudhas?: Partial<Record<string, Rashi>>
  /** YYYY-MM-DD (time ignored). */
  birthDate: string
  now?: Date
  lang?: EngineLang
}

export type BspTone = 'supportive' | 'mixed' | 'challenging'
export type BspStatus = 'past' | 'current' | 'future'

export interface BspActivation {
  ruleId: string
  year: number
  planet: ClassicalGrahaId
  bspNo: number | null
  kind: BspKind
  n: number
  weight: BspWeight
  /** Rule in words, e.g. "3rd aspect". */
  rule: string
  house: HouseNumber
  sign: Rashi
  planetHouse: HouseNumber
  lordOf: HouseNumber[]
  karaka: string | null
  retro: boolean
  dignity: Dignity | null
  occupants: ClassicalGrahaId[]
  aspectedBy: ClassicalGrahaId[]
  houseLord: ClassicalGrahaId
  houseLordHouse: HouseNumber | null
  arudhas: string[]
  themes: string[]
  tone: BspTone
  headline: string
  lines: string[]
}

export interface BspYear {
  year: number
  /** ISO dates, start inclusive, end exclusive. */
  start: string
  end: string
  status: BspStatus
  activations: BspActivation[]
  houses: HouseNumber[]
  /** Two or more planets implement together. */
  key: boolean
  tone: BspTone
  summary: string
}

export interface BspHouseRow {
  house: HouseNumber
  sign: Rashi
  themes: string[]
  hits: { year: number; planet: ClassicalGrahaId; weight: BspWeight; status: BspStatus; tone: BspTone }[]
  /** First year still ahead (or running) that opens this house. */
  next: number | null
}

export interface BspReport {
  /** Running year of life (completed age + 1). */
  currentYear: number
  years: BspYear[]
  houses: BspHouseRow[]
  current: BspYear | null
  next: BspYear | null
  keyYears: number[]
  /** Houses opened most often across the table, strongest first. */
  hotHouses: HouseNumber[]
  note: string
  method: string[]
}

// ── Static tables ────────────────────────────────────────────

const ORDER: readonly ClassicalGrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const BENEFIC = new Set<ClassicalGrahaId>(['Ju', 'Ve', 'Me', 'Mo'])
const MALEFIC = new Set<ClassicalGrahaId>(['Sa', 'Ma', 'Ra', 'Ke', 'Su'])
const DUSTHANA = new Set<number>([6, 8, 12])
const GOOD_HOUSE = new Set<number>([1, 2, 4, 5, 7, 9, 10, 11])

const SIGN_LORD: Record<number, ClassicalGrahaId> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
  7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}
/** Node co-lordship used in the source article (Ketu co-lord of Scorpio, Rahu of Aquarius). */
const NODE_SIGN: Partial<Record<ClassicalGrahaId, Rashi>> = { Ra: 11, Ke: 8 }

/** Graha drishti counted from the planet (7th for all; Ma 4/8, Ju 5/9, Sa 3/10; nodes 5/9 as BSP uses them). */
const DRISHTI: Record<ClassicalGrahaId, number[]> = {
  Su: [7], Mo: [7], Me: [7], Ve: [7],
  Ma: [4, 7, 8], Ju: [5, 7, 9], Sa: [3, 7, 10], Ra: [5, 7, 9], Ke: [5, 7, 9],
}

const HOUSE_THEMES: Record<number, { en: string[]; hi: string[] }> = {
  1: { en: ['self', 'body', 'fame', 'ability to work'], hi: ['स्वयं', 'शरीर', 'यश', 'कार्य-क्षमता'] },
  2: { en: ['wealth', 'family', 'livelihood', 'speech'], hi: ['धन', 'परिवार', 'आजीविका', 'वाणी'] },
  3: { en: ['short travel', 'effort', 'siblings', 'writing', 'change of residence'], hi: ['छोटी यात्रा', 'प्रयास', 'भाई-बहन', 'लेखन', 'निवास परिवर्तन'] },
  4: { en: ['home', 'mother', 'early education', 'comfort', 'vehicles'], hi: ['घर', 'माता', 'प्रारंभिक शिक्षा', 'सुख', 'वाहन'] },
  5: { en: ['education', 'children', 'romance', 'seat of power', 'creativity'], hi: ['शिक्षा', 'संतान', 'प्रेम', 'पद', 'सृजन'] },
  6: { en: ['competition', 'service', 'illness', 'disputes'], hi: ['प्रतियोगिता', 'सेवा', 'रोग', 'विवाद'] },
  7: { en: ['marriage', 'partnership', 'position gained', 'second child'], hi: ['विवाह', 'साझेदारी', 'पद-प्राप्ति', 'दूसरी संतान'] },
  8: { en: ['sudden events', 'research', 'loss', 'transformation'], hi: ['आकस्मिक घटनाएँ', 'शोध', 'हानि', 'रूपांतरण'] },
  9: { en: ['fortune', 'father', 'long travel', 'dharma'], hi: ['भाग्य', 'पिता', 'लंबी यात्रा', 'धर्म'] },
  10: { en: ['career', 'authority', 'rank', 'ambition'], hi: ['करियर', 'अधिकार', 'पद', 'महत्वाकांक्षा'] },
  11: { en: ['gains', 'fulfilled desires', 'income', 'elder siblings'], hi: ['लाभ', 'इच्छापूर्ति', 'आय', 'बड़े भाई-बहन'] },
  12: { en: ['expense', 'hospital', 'foreign', 'losses', 'retreat'], hi: ['व्यय', 'अस्पताल', 'विदेश', 'हानि', 'एकांत'] },
}

const PLANET_THEMES: Record<ClassicalGrahaId, { en: string; hi: string }> = {
  Su: { en: 'government, father, authority', hi: 'सरकार, पिता, अधिकार' },
  Mo: { en: 'mind, mother, care', hi: 'मन, माता, देखभाल' },
  Ma: { en: 'siblings, energy, surgery, land', hi: 'भाई-बहन, ऊर्जा, शल्य, भूमि' },
  Me: { en: 'education, communication, sudden changes', hi: 'शिक्षा, संवाद, आकस्मिक परिवर्तन' },
  Ju: { en: 'children, wisdom, fortune, blessings', hi: 'संतान, ज्ञान, भाग्य, आशीर्वाद' },
  Ve: { en: 'marriage, comfort, vehicles, arts', hi: 'विवाह, सुख, वाहन, कला' },
  Sa: { en: 'work, service, travel on foot, delay, discipline', hi: 'कर्म, सेवा, पैदल यात्रा, विलंब, अनुशासन' },
  Ra: { en: 'sudden change, foreign, electricity, research', hi: 'आकस्मिक परिवर्तन, विदेश, बिजली, शोध' },
  Ke: { en: 'knowledge, breaks, doctors, spirituality', hi: 'ज्ञान, अवरोध, चिकित्सक, अध्यात्म' },
}

const KARAKA_NAME: Record<string, { en: string; hi: string }> = {
  AK: { en: 'Atmakaraka', hi: 'आत्मकारक' },
  AmK: { en: 'Amatyakaraka', hi: 'अमात्यकारक' },
  BK: { en: 'Bhratrikaraka', hi: 'भ्रातृकारक' },
  MK: { en: 'Matrikaraka', hi: 'मातृकारक' },
  PK: { en: 'Pitrukaraka', hi: 'पितृकारक' },
  PiK: { en: 'Putrikaraka', hi: 'पुत्रीकारक' },
  GK: { en: 'Gnatikaraka', hi: 'ज्ञातिकारक' },
  DK: { en: 'Darakaraka', hi: 'दारकारक' },
}

const NOTE_EN =
  'Bhrigu Saral Paddhati gives fixed years of life in which a planet implements a house. Year N runs from the (N-1)th birthday to the Nth. The house is counted from the planet’s natal sign: its natal sign is the 1st. Read the house with the planet’s lordships and karaka role, then the house’s planets, aspects, lord and Arudha. No dasha or transit is used. Start with the earliest year that has already passed and build the life portrait forward.'
const NOTE_HI =
  'भृगु सरल पद्धति जीवन के निश्चित वर्ष बताती है जिनमें कोई ग्रह किसी भाव को सक्रिय करता है। N-वाँ वर्ष (N-1) वें जन्मदिन से N-वें जन्मदिन तक चलता है। भाव ग्रह की जन्म राशि से गिना जाता है: जन्म राशि पहला है। भाव को ग्रह के स्वामित्व और कारकत्व के साथ पढ़ें, फिर उस भाव के ग्रह, दृष्टि, स्वामी और आरूढ़। इसमें दशा या गोचर नहीं लगता। बीते हुए सबसे पहले वर्ष से शुरू कर जीवन-चित्र आगे बनाएँ।'

const METHOD_EN = [
  'Count the house from the planet’s natal sign, natal sign = 1st (whole signs).',
  'The planet brings the houses it rules and its karaka role (Atmakaraka, Amatyakaraka …) into the house it implements.',
  'Planets in that house, planets aspecting it, its lord’s placement and the Arudha padas in it shape the event.',
  'A retrograde planet removes protection: it tests first and gives the fruit later.',
  'Years where several planets implement together (22, 24, 28, 32, 37, 40) are turning points.',
  'Apply desh, kaal, patra: age, gender, culture and the events already lived decide the form the result takes.',
]
const METHOD_HI = [
  'भाव ग्रह की जन्म राशि से गिनें, जन्म राशि = पहला (संपूर्ण राशि)।',
  'ग्रह अपने स्वामित्व वाले भाव और अपना कारकत्व (आत्मकारक, अमात्यकारक …) उस भाव में ले आता है जिसे वह सक्रिय करता है।',
  'उस भाव के ग्रह, उस पर दृष्टि डालने वाले ग्रह, उसके स्वामी की स्थिति और उसमें बैठे आरूढ़ पद घटना का रूप तय करते हैं।',
  'वक्री ग्रह रक्षा हटाता है: पहले परीक्षा लेता है, फल बाद में देता है।',
  'जिन वर्षों में कई ग्रह साथ सक्रिय होते हैं (22, 24, 28, 32, 37, 40) वे मोड़ के वर्ष हैं।',
  'देश, काल, पात्र लागू करें: आयु, लिंग, संस्कृति और बीती घटनाएँ फल का रूप तय करती हैं।',
]

// ── Helpers ──────────────────────────────────────────────────

function isClassical(id: string): id is ClassicalGrahaId {
  return (ORDER as readonly string[]).includes(id)
}

function houseOf(asc: Rashi, sign: number): HouseNumber {
  return ((((sign - asc) % 12) + 12) % 12 + 1) as HouseNumber
}

function signAt(fromSign: number, n: number): Rashi {
  return ((((fromSign - 1 + n - 1) % 12) + 12) % 12 + 1) as Rashi
}

function ruleLabel(spec: BspTargetSpec, lang: EngineLang): string {
  const o = nOrd(spec.n, lang)
  const base =
    spec.kind === 'natal' ? nSay(lang, 'natal position', 'जन्म स्थिति')
      : spec.kind === 'aspect' ? nSay(lang, `${o} aspect`, `${spec.n}वीं दृष्टि`)
        : spec.kind === 'vibrate'
          ? spec.n === 1 ? nSay(lang, 'vibrates at natal position', 'जन्म स्थिति पर स्पंदन') : nSay(lang, `vibrates in the ${o} from natal`, `जन्म से ${o} में स्पंदन`)
          : nSay(lang, `${o} from natal`, `जन्म से ${o}`)
  if (spec.weight === 'quarter') return nSay(lang, `${base} (¼ share)`, `${base} (¼ अंश)`)
  if (spec.weight === 'sometimes') return nSay(lang, `${base} (sometimes)`, `${base} (कभी-कभी)`)
  return base
}

function karakaLabel(code: string | null | undefined, lang: EngineLang): string | null {
  if (!code) return null
  const k = KARAKA_NAME[code]
  return k ? (lang === 'hi' ? k.hi : k.en) : code
}

function addYears(birth: { y: number; m: number; d: number }, years: number): string {
  const dt = new Date(Date.UTC(birth.y + years, birth.m - 1, birth.d))
  return dt.toISOString().slice(0, 10)
}

function parseBirth(date: string): { y: number; m: number; d: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date)
  if (!m) {
    const dt = new Date(date)
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() }
  }
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) }
}

/** Running year of life on `now`: completed whole years + 1. */
export function bspRunningYear(birthDate: string, now: Date): number {
  const b = parseBirth(birthDate)
  let age = now.getUTCFullYear() - b.y
  const beforeBirthday = now.getUTCMonth() + 1 < b.m || (now.getUTCMonth() + 1 === b.m && now.getUTCDate() < b.d)
  if (beforeBirthday) age -= 1
  return Math.max(1, age + 1)
}

function names(ids: readonly ClassicalGrahaId[], lang: EngineLang): string {
  return nJoin(ids.map((id) => nG(id, lang)), lang)
}

function ords(ns: readonly number[], lang: EngineLang): string {
  return nJoin(ns.map((n) => nOrd(n, lang)), lang)
}

/** Short themes of a house (1–12) in the given language. */
export function bspHouseThemes(house: number, lang: EngineLang = 'en'): string[] {
  return themesOf(house, nLang(lang))
}

function themesOf(house: number, lang: EngineLang): string[] {
  const t = HOUSE_THEMES[house]
  return t ? (lang === 'hi' ? t.hi : t.en) : []
}

// ── Core ─────────────────────────────────────────────────────

interface Chart {
  asc: Rashi
  byId: Map<ClassicalGrahaId, BspPlacement>
  arudhas: Partial<Record<string, Rashi>>
}

function lordshipsOf(planet: ClassicalGrahaId, asc: Rashi): HouseNumber[] {
  const out: HouseNumber[] = []
  for (let s = 1; s <= 12; s++) {
    if (SIGN_LORD[s] === planet || NODE_SIGN[planet] === s) out.push(houseOf(asc, s))
  }
  return out.sort((a, b) => a - b)
}

function analyse(rule: BspRule, spec: BspTargetSpec, chart: Chart, lang: EngineLang): BspActivation | null {
  const p = chart.byId.get(rule.planet)
  if (!p) return null
  const sign = signAt(p.rashi, spec.n)
  const house = houseOf(chart.asc, sign)
  const planetHouse = houseOf(chart.asc, p.rashi)
  const lordOf = lordshipsOf(rule.planet, chart.asc)
  const karaka = karakaLabel(p.charaKaraka, lang)

  const occupants = ORDER.filter((id) => id !== rule.planet && chart.byId.get(id)?.rashi === sign)
  const aspectedBy = ORDER.filter((id) => {
    if (id === rule.planet) return false
    const g = chart.byId.get(id)
    if (!g || g.rashi === sign) return false
    const count = ((sign - g.rashi + 12) % 12) + 1
    return DRISHTI[id].includes(count)
  })
  const houseLord = SIGN_LORD[sign]!
  const lordPlace = chart.byId.get(houseLord)
  const houseLordHouse = lordPlace ? houseOf(chart.asc, lordPlace.rashi) : null
  const arudhas = Object.entries(chart.arudhas)
    .filter(([key, r]) => r === sign && /^(AL|A\d{1,2})$/.test(key))
    .map(([key]) => key)
    .sort((a, b) => (a === 'AL' ? 1 : Number(a.slice(1))) - (b === 'AL' ? 1 : Number(b.slice(1))))

  // ── Tone ──
  let score = 0
  if (GOOD_HOUSE.has(house)) score += 1
  if (DUSTHANA.has(house)) score -= 1
  const dig = p.dignity ?? null
  if (dig === 'exalted' || dig === 'moolatrikona' || dig === 'own') score += 1
  if (dig === 'debilitated') score -= 1
  for (const id of [...occupants, ...aspectedBy]) {
    if (BENEFIC.has(id)) score += 0.5
    else if (MALEFIC.has(id) && id !== 'Su') score -= 0.5
  }
  if (lordOf.some((h) => DUSTHANA.has(h)) && !lordOf.some((h) => [1, 5, 9].includes(h))) score -= 0.5
  if (p.isRetro && !['Ra', 'Ke'].includes(rule.planet)) score -= 0.25
  const tone: BspTone = score >= 1.5 ? 'supportive' : score <= -1 ? 'challenging' : 'mixed'

  // ── Text ──
  const pn = nG(rule.planet, lang)
  const themes = themesOf(house, lang)
  const role: string[] = []
  if (lordOf.length) role.push(nSay(lang, `lord of ${ords(lordOf, lang)}`, `${ords(lordOf, lang)} का स्वामी`))
  if (karaka) role.push(karaka)
  const roleText = role.length ? ` (${role.join(', ')})` : ''
  const headline = nSay(
    lang,
    `${pn}${roleText} implements the ${nOrd(house, 'en')} house in ${nR(sign, 'en')}: ${themes.join(', ')}.`,
    `${pn}${roleText} ${nR(sign, 'hi')} में ${nOrd(house, 'hi')} भाव को सक्रिय करता है: ${themes.join(', ')}।`,
  )

  const lines: string[] = []
  lines.push(nSay(
    lang,
    `${pn} sits in the ${nOrd(planetHouse, 'en')} at birth; by its ${ruleLabel(spec, 'en')} it reaches the ${nOrd(house, 'en')}.`,
    `${pn} जन्म के समय ${nOrd(planetHouse, 'hi')} भाव में है; ${ruleLabel(spec, 'hi')} से यह ${nOrd(house, 'hi')} भाव तक पहुँचता है।`,
  ))
  if (lordOf.length) {
    const carried = lordOf.map((h) => `${nOrd(h, lang)} (${themesOf(h, lang).slice(0, 2).join(', ')})`)
    lines.push(nSay(
      lang,
      `It carries the matters of the ${carried.join('; ')} into this house.`,
      `यह ${carried.join('; ')} के विषय इस भाव में लाता है।`,
    ))
  }
  lines.push(nSay(lang, `Natural signification: ${PLANET_THEMES[rule.planet].en}.`, `नैसर्गिक कारकत्व: ${PLANET_THEMES[rule.planet].hi}।`))
  if (occupants.length) {
    lines.push(nSay(lang, `${names(occupants, 'en')} already sit${occupants.length === 1 ? 's' : ''} in the ${nOrd(house, 'en')} and join the result.`, `${names(occupants, 'hi')} पहले से ${nOrd(house, 'hi')} भाव में है और फल में जुड़ता है।`))
  }
  if (aspectedBy.length) {
    lines.push(nSay(lang, `Aspected by ${names(aspectedBy, 'en')}.`, `${names(aspectedBy, 'hi')} की दृष्टि है।`))
  }
  if (houseLordHouse) {
    lines.push(nSay(
      lang,
      `The house lord ${nG(houseLord, 'en')} sits in the ${nOrd(houseLordHouse, 'en')} (${themesOf(houseLordHouse, 'en').slice(0, 2).join(', ')}).`,
      `भाव स्वामी ${nG(houseLord, 'hi')} ${nOrd(houseLordHouse, 'hi')} भाव (${themesOf(houseLordHouse, 'hi').slice(0, 2).join(', ')}) में है।`,
    ))
  }
  if (arudhas.length) {
    const ar = arudhas.map((a) => (a === 'AL' ? nSay(lang, 'AL (image)', 'AL (छवि)') : `${a} (${themesOf(Number(a.slice(1)), lang)[0] ?? ''})`))
    lines.push(nSay(lang, `Arudha here: ${ar.join(', ')}. The event shows outwardly in that area.`, `यहाँ आरूढ़: ${ar.join(', ')}। घटना उस क्षेत्र में बाहर दिखती है।`))
  }
  if (dig === 'exalted' || dig === 'own' || dig === 'moolatrikona') {
    lines.push(nSay(lang, `${pn} is strong by sign (${dig}); the result comes with support.`, `${pn} राशि से बली है; फल सहारे के साथ आता है।`))
  } else if (dig === 'debilitated') {
    lines.push(nSay(lang, `${pn} is debilitated; expect effort or a setback before the result.`, `${pn} नीच है; फल से पहले परिश्रम या बाधा देखें।`))
  }
  if (p.isRetro && !['Ra', 'Ke'].includes(rule.planet)) {
    lines.push(nSay(lang, `${pn} is retrograde: protection is removed, it tests first and gives the fruit later.`, `${pn} वक्री है: रक्षा हटती है, पहले परीक्षा फिर फल।`))
  }
  if (spec.weight === 'quarter') lines.push(nSay(lang, 'Only a quarter share reaches this house: a lighter echo.', 'इस भाव तक केवल चौथाई अंश पहुँचता है: हल्का प्रभाव।'))
  if (spec.weight === 'sometimes') lines.push(nSay(lang, 'This extra house works only sometimes: confirm with the rest of the chart.', 'यह अतिरिक्त भाव कभी-कभी ही काम करता है: बाकी कुंडली से पुष्टि करें।'))

  return {
    ruleId: rule.id,
    year: rule.year,
    planet: rule.planet,
    bspNo: rule.bspNo,
    kind: spec.kind,
    n: spec.n,
    weight: spec.weight,
    rule: ruleLabel(spec, lang),
    house,
    sign,
    planetHouse,
    lordOf,
    karaka,
    retro: Boolean(p.isRetro),
    dignity: dig,
    occupants,
    aspectedBy,
    houseLord,
    houseLordHouse,
    arudhas,
    themes,
    tone,
    headline,
    lines,
  }
}

function yearTone(acts: readonly BspActivation[]): BspTone {
  const full = acts.filter((a) => a.weight === 'full')
  const list = full.length ? full : acts
  const s = list.reduce((n, a) => n + (a.tone === 'supportive' ? 1 : a.tone === 'challenging' ? -1 : 0), 0)
  return s > 0 ? 'supportive' : s < 0 ? 'challenging' : 'mixed'
}

function yearSummary(year: number, acts: readonly BspActivation[], lang: EngineLang): string {
  const full = acts.filter((a) => a.weight === 'full')
  const planets = [...new Set(acts.map((a) => a.planet))]
  const houses = [...new Set(full.map((a) => a.house))]
  const themes = [...new Set(houses.flatMap((h) => themesOf(h, lang).slice(0, 2)))]
  if (planets.length > 1) {
    return nSay(
      lang,
      `Year ${year}: ${names(planets, 'en')} implement together on the ${ords(houses, 'en')}. Combine them into one event: ${themes.join(', ')}.`,
      `वर्ष ${year}: ${names(planets, 'hi')} साथ मिलकर ${ords(houses, 'hi')} भाव को सक्रिय करते हैं। इन्हें एक घटना में जोड़ें: ${themes.join(', ')}।`,
    )
  }
  return nSay(
    lang,
    `Year ${year}: ${names(planets, 'en')} opens the ${ords(houses, 'en')}. Look for ${themes.join(', ')}.`,
    `वर्ष ${year}: ${names(planets, 'hi')} ${ords(houses, 'hi')} भाव को खोलता है। ${themes.join(', ')} देखें।`,
  )
}

export function buildBspReport(input: BspInput): BspReport {
  const lang = nLang(input.lang)
  const now = input.now ?? new Date()
  const birth = parseBirth(input.birthDate)
  const currentYear = bspRunningYear(input.birthDate, now)
  const byId = new Map<ClassicalGrahaId, BspPlacement>()
  for (const g of input.grahas) if (isClassical(g.id)) byId.set(g.id, g)
  const chart: Chart = { asc: input.ascRashi, byId, arudhas: input.arudhas ?? {} }

  const years: BspYear[] = BSP_YEARS.map((year) => {
    const activations = BSP_RULES
      .filter((r) => r.year === year)
      .flatMap((r) => r.targets.map((spec) => analyse(r, spec, chart, lang)))
      .filter((a): a is BspActivation => a != null)
    const status: BspStatus = year < currentYear ? 'past' : year === currentYear ? 'current' : 'future'
    const planets = new Set(activations.map((a) => a.planet))
    return {
      year,
      start: addYears(birth, year - 1),
      end: addYears(birth, year),
      status,
      activations,
      houses: [...new Set(activations.filter((a) => a.weight === 'full').map((a) => a.house))].sort((a, b) => a - b),
      key: planets.size >= 2,
      tone: yearTone(activations),
      summary: yearSummary(year, activations, lang),
    }
  })

  const houses: BspHouseRow[] = []
  for (let h = 1; h <= 12; h++) {
    const sign = signAt(input.ascRashi, h)
    const hits = years.flatMap((y) => y.activations
      .filter((a) => a.house === h)
      .map((a) => ({ year: y.year, planet: a.planet, weight: a.weight, status: y.status, tone: a.tone })))
    houses.push({
      house: h as HouseNumber,
      sign,
      themes: themesOf(h, lang),
      hits,
      next: hits.find((x) => x.status !== 'past')?.year ?? null,
    })
  }

  const hotHouses = [...houses]
    .map((row) => ({ house: row.house, w: row.hits.reduce((n, x) => n + (x.weight === 'full' ? 1 : 0.25), 0) }))
    .filter((x) => x.w > 0)
    .sort((a, b) => b.w - a.w || a.house - b.house)
    .slice(0, 3)
    .map((x) => x.house)

  return {
    currentYear,
    years,
    houses,
    current: years.find((y) => y.status === 'current') ?? null,
    next: years.find((y) => y.status === 'future') ?? null,
    keyYears: years.filter((y) => y.key).map((y) => y.year),
    hotHouses,
    note: lang === 'hi' ? NOTE_HI : NOTE_EN,
    method: lang === 'hi' ? METHOD_HI : METHOD_EN,
  }
}

/** Convenience wrapper for a calculated chart. */
export function buildBspFromChart(
  chart: {
    meta: { birthDate: string }
    lagnas: { ascRashi: Rashi }
    grahas: readonly BspPlacement[]
    arudhas?: object
  },
  opts: { now?: Date; lang?: EngineLang } = {},
): BspReport {
  const arudhas: Partial<Record<string, Rashi>> = {}
  for (const [k, v] of Object.entries(chart.arudhas ?? {})) {
    if (typeof v === 'number' && /^(AL|A\d{1,2})$/.test(k)) arudhas[k] = v as Rashi
  }
  return buildBspReport({
    ascRashi: chart.lagnas.ascRashi,
    grahas: chart.grahas,
    arudhas,
    birthDate: chart.meta.birthDate,
    now: opts.now,
    lang: opts.lang,
  })
}

// ── UI chrome ────────────────────────────────────────────────

const UI_EN = {
  title: 'Bhrigu Saral Paddhati',
  subtitle: 'Fixed years in which a planet activates a house. No dasha or transit needed.',
  running: 'Running year',
  next: 'Next activation',
  keyYears: 'Turning-point years',
  hotHouses: 'Most activated houses',
  none: 'None ahead',
  viewTimeline: 'Year timeline',
  viewHouses: 'House map',
  viewMethod: 'Method',
  filterAll: 'All',
  filterPast: 'Lived',
  filterAhead: 'Ahead',
  past: 'Lived',
  current: 'Now',
  future: 'Ahead',
  key: 'Key year',
  year: 'Year',
  house: 'House',
  rule: 'Rule',
  occupants: 'In house',
  aspects: 'Aspects',
  arudha: 'Arudha',
  lordOf: 'Lord of',
  karaka: 'Karaka',
  retro: 'Retrograde',
  quarter: '¼ share',
  sometimes: 'Sometimes',
  supportive: 'Supportive',
  mixed: 'Mixed',
  challenging: 'Challenging',
  opensAt: 'Opens at ages',
  nextAt: 'Next at',
  noHits: 'No BSP year opens this house.',
  details: 'Read the activation',
  portrait: 'Check the lived years first: they show how this chart gives its results, then read the years ahead.',
  bspNo: 'BSP',
  privately: 'shared privately',
  source: 'Rules from "All BSP Techniques on One Chart" (Saptarishis Astrology). Test each against lived events before relying on it.',
  confidence: 'Confidence',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  checks: 'Confidence checks',
  agree: '{agree} of {checked} agree',
  events: 'Likely events',
  strongAhead: 'Strong years ahead',
  filterStrong: 'High confidence',
  transitLoading: 'Loading Jupiter and Saturn transits…',
  transitFailed: 'Transits could not be loaded; confidence uses the other checks.',
  eventsNote: 'Likelihoods are a guide from house, planet, lordship, karaka and age rules, scaled by confidence. Apply desh, kaal, patra before predicting.',
  noEvents: 'No clear event pattern this year.',
  situation: 'Life situation (optional)',
  situationHint: 'Used for the running year and the years ahead. Nothing is saved.',
  marital: 'Marital status',
  children: 'Children',
  work: 'Work',
  notSet: 'Not set',
  single: 'Single',
  married: 'Married',
  student: 'Student',
  employed: 'Employed',
  business: 'Business',
  homemaker: 'Homemaker',
  retired: 'Retired',
  threePlus: '3 or more',
  family: 'Family',
  familyNone: 'No relative is clearly touched this year.',
  vargaStrong: 'Supported',
  vargaWeak: 'Weak',
  vargaNeutral: 'Neutral',
  adjusted: 'Situation',
  timing: 'Likely months',
  timingNone: 'No month stands out: the year works as a whole.',
  remedies: 'Remedies for this year',
  didHappen: 'Did it happen?',
  outcomeYes: 'Yes',
  outcomePartly: 'Partly',
  outcomeNo: 'No',
  whatHappened: 'What happened',
  anyEvent: 'Not specified',
  clear: 'Clear',
  learning: 'Learning from your lived years',
  learningEmpty: 'Mark a few lived years below (“Did it happen?”). The reading then learns which planets deliver in this chart. Marks stay on this device only.',
  lagnaCheck: 'Lagna check',
  lifeStrip: 'Life at a glance',
  age: 'Age',
  heatTitle: 'House × year',
}

const UI_HI: typeof UI_EN = {
  title: 'भृगु सरल पद्धति',
  subtitle: 'वे निश्चित वर्ष जिनमें कोई ग्रह भाव सक्रिय करता है। दशा या गोचर की ज़रूरत नहीं।',
  running: 'चालू वर्ष',
  next: 'अगली सक्रियता',
  keyYears: 'मोड़ के वर्ष',
  hotHouses: 'सबसे सक्रिय भाव',
  none: 'आगे कोई नहीं',
  viewTimeline: 'वर्ष क्रम',
  viewHouses: 'भाव मानचित्र',
  viewMethod: 'विधि',
  filterAll: 'सभी',
  filterPast: 'बीते',
  filterAhead: 'आगे',
  past: 'बीता',
  current: 'अभी',
  future: 'आगे',
  key: 'मुख्य वर्ष',
  year: 'वर्ष',
  house: 'भाव',
  rule: 'नियम',
  occupants: 'भाव में',
  aspects: 'दृष्टि',
  arudha: 'आरूढ़',
  lordOf: 'स्वामी',
  karaka: 'कारक',
  retro: 'वक्री',
  quarter: '¼ अंश',
  sometimes: 'कभी-कभी',
  supportive: 'सहायक',
  mixed: 'मिश्रित',
  challenging: 'कठिन',
  opensAt: 'सक्रिय आयु',
  nextAt: 'अगली बार',
  noHits: 'कोई BSP वर्ष यह भाव नहीं खोलता।',
  details: 'सक्रियता पढ़ें',
  portrait: 'पहले बीते वर्ष जाँचें: वे दिखाते हैं कि यह कुंडली फल कैसे देती है, फिर आगे के वर्ष पढ़ें।',
  bspNo: 'BSP',
  privately: 'निजी रूप से साझा',
  source: 'नियम "All BSP Techniques on One Chart" (सप्तर्षि एस्ट्रोलॉजी) से। भरोसा करने से पहले हर नियम को बीती घटनाओं पर परखें।',
  confidence: 'विश्वसनीयता',
  high: 'उच्च',
  medium: 'मध्यम',
  low: 'कम',
  checks: 'पुष्टि जाँच',
  agree: '{checked} में से {agree} सहमत',
  events: 'संभावित घटनाएँ',
  strongAhead: 'आगे के प्रबल वर्ष',
  filterStrong: 'उच्च विश्वसनीयता',
  transitLoading: 'गुरु और शनि का गोचर लोड हो रहा है…',
  transitFailed: 'गोचर लोड नहीं हो सका; विश्वसनीयता बाकी जाँचों से है।',
  eventsNote: 'संभावना भाव, ग्रह, स्वामित्व, कारक और आयु के नियमों से एक संकेत है, विश्वसनीयता से समायोजित। फलादेश से पहले देश, काल, पात्र लागू करें।',
  noEvents: 'इस वर्ष कोई स्पष्ट घटना-संकेत नहीं।',
  situation: 'जीवन की स्थिति (वैकल्पिक)',
  situationHint: 'चालू और आगे के वर्षों पर लागू। कुछ भी सहेजा नहीं जाता।',
  marital: 'वैवाहिक स्थिति',
  children: 'संतान',
  work: 'कार्य',
  notSet: 'नहीं चुना',
  single: 'अविवाहित',
  married: 'विवाहित',
  student: 'विद्यार्थी',
  employed: 'नौकरी',
  business: 'व्यापार',
  homemaker: 'गृहस्थी',
  retired: 'सेवानिवृत्त',
  threePlus: '3 या अधिक',
  family: 'परिवार',
  familyNone: 'इस वर्ष कोई संबंधी स्पष्ट रूप से प्रभावित नहीं।',
  vargaStrong: 'समर्थित',
  vargaWeak: 'कमज़ोर',
  vargaNeutral: 'तटस्थ',
  adjusted: 'स्थिति',
  timing: 'संभावित महीने',
  timingNone: 'कोई महीना अलग नहीं दिखता: पूरा वर्ष एक साथ काम करता है।',
  remedies: 'इस वर्ष के उपाय',
  didHappen: 'क्या ऐसा हुआ?',
  outcomeYes: 'हाँ',
  outcomePartly: 'कुछ हद तक',
  outcomeNo: 'नहीं',
  whatHappened: 'क्या हुआ',
  anyEvent: 'नहीं बताया',
  clear: 'हटाएँ',
  learning: 'आपके बीते वर्षों से सीख',
  learningEmpty: 'नीचे कुछ बीते वर्ष चिह्नित करें (“क्या ऐसा हुआ?”)। फिर पढ़ाई सीखती है कि इस कुंडली में कौन से ग्रह फल देते हैं। चिह्न केवल इसी डिवाइस पर रहते हैं।',
  lagnaCheck: 'लग्न जाँच',
  lifeStrip: 'जीवन एक नज़र में',
  age: 'आयु',
  heatTitle: 'भाव × वर्ष',
}

export function bspUiText(lang: EngineLang = 'en'): typeof UI_EN {
  return lang === 'hi' ? UI_HI : UI_EN
}
