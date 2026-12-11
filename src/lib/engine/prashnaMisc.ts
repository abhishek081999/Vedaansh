// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaMisc.ts
//  Miscellaneous Prashnas (docs/research/prashna-misc-extract.md):
//  house-topic snapshot, misc combos, Deva prashna, travel, conference,
//  rumour/suspicion, imprisonment, rain, birth nak/rashi, saam-daam-
//  dand-bhed. Live Analysis on the cast chart; illustrations fixtures
//  only; no book names in UI. Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, NAKSHATRA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, NAKSHATRA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { calcArudha } from './arudhas'
import { mobilityOf, riseOf } from './prashnaPrinciples'
import { sunLooks } from './prashnaRashiEssentials'
import {
  BODY_NAK, DEVA_HOUSES, DIKSHULA, DIR_LABEL, HOUSE_TOPIC_ROWS, MISC_COMBOS,
  PLANET_DIR, POLICY, SIGN_DIR, TRAVEL_TITHI_DIR, TRAVEL_WEEKDAY, YOGINI_DIR,
} from './prashnaMiscTables'
import {
  DEVA_PLANET_RULES, TRAVEL_NAK_AVOID_DAY, TRAVEL_NAK_AVOID_NIGHT,
  TRAVEL_NAK_GOOD, TRAVEL_NAK_MEDIUM, TRAVEL_NAK_VARAHA,
} from './prashnaMiscExtra'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type MiscTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface MiscItem { id: string; text: string; tone?: MiscTone }
export type MiscGroupId =
  | 'houses' | 'combos' | 'deva' | 'travel' | 'conference' | 'rumour' | 'prison' | 'rain' | 'birth' | 'method'
export interface MiscGroup { id: MiscGroupId; title: string; items: MiscItem[] }

export type TravelDir = 'E' | 'S' | 'W' | 'N' | 'NE' | 'SE' | 'SW' | 'NW'
export type RumourKind = 'favourable' | 'unfavourable' | 'unknown'
export type BodyTouchId = (typeof BODY_NAK)[number]['id']

export interface MiscChart {
  ascRashi: Rashi
  ascDegree: number
  grahas: GrahaData[]
  vara?: number
  tithi?: number
  nakshatra?: number
  isDay?: boolean
  mandiLon?: number
  /** Intended travel direction when known. */
  travelDir?: TravelDir
  /** Rumour is said to be favourable or harmful. */
  rumourKind?: RumourKind
  /** Body part touched (birth nak pointer). */
  bodyTouch?: BodyTouchId
  /** Karana name when known (Vishti/Bhadra for travel). */
  karana?: string
  /** Querist's birth nakshatra 0–26 (for 25th/27th travel avoid). */
  birthNak?: number
  /** Fraction 0–1 through day from sunrise, or night from sunset, for nak thirds. */
  dayPartFrac?: number
  /** True when dayPartFrac is within daytime. */
  dayPartIsDay?: boolean
}

export interface MiscReading {
  groups: MiscGroup[]
  travel: { lean: 'go' | 'caution' | 'avoid' | 'open'; score: number; willGo: 'yes' | 'no' | 'foreign' | 'open' }
  rumour: { verdict: 'correct' | 'incorrect' | 'mixed' | 'open' }
  prison: { lean: 'likely' | 'unlikely' | 'open'; mode: string | null }
  rain: { lean: 'good' | 'average' | 'poor' | 'wind' | 'open' }
  birth: { arudha: Rashi; janmaRashi: Rashi | null; janmaNak: number | null; bodyNak: number | null }
  method: { planet: GrahaId | null; policy: string | null }
  conference: { lean: 'success' | 'stall' | 'fail' | 'open' }
  deva: { wrath: 'calm' | 'displeased' | 'mixed' | 'open'; blackMagic: boolean }
  grave: number
}

const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const lordOf = (r: Rashi): GrahaId => SIGN_LORD[r - 1]
const houseFrom = (from: Rashi, sign: Rashi) => ((sign - from + 12) % 12) + 1
const nth = (from: Rashi, n: number): Rashi => (((from - 1 + n - 1) % 12 + 12) % 12 + 1) as Rashi
const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const BEN = new Set<GrahaId>(['Ju', 'Ve', 'Me', 'Mo'])
const KENDRA = [1, 4, 7, 10]
const TRIKONA = [1, 5, 9]
const UPACHAYA = [3, 6, 10, 11]
const WATER = new Set<Rashi>([4, 8, 12])
const BADHAK_H: Record<Rashi, number> = { 1: 11, 2: 9, 3: 7, 4: 11, 5: 9, 6: 7, 7: 11, 8: 9, 9: 7, 10: 11, 11: 9, 12: 7 }
const OWN: Partial<Record<GrahaId, Rashi[]>> = {
  Su: [5], Mo: [4], Ma: [1, 8], Me: [3, 6], Ju: [9, 12], Ve: [2, 7], Sa: [10, 11],
}

const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const NK = (i: number, lang: EngineLang) => (lang === 'hi' ? NAKSHATRA_HI[((i % 27) + 27) % 27] : NAKSHATRA_NAMES[((i % 27) + 27) % 27])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
const dirL = (code: string, lang: EngineLang) => (DIR_LABEL[code] ? P(DIR_LABEL[code], lang) : code)
const signOfLon = (lon: number): Rashi => ((Math.floor((((lon % 360) + 360) % 360) / 30) % 12) + 1) as Rashi

function strongest(gs: GrahaData[]): GrahaData | null {
  if (!gs.length) return null
  const score = (g: GrahaData) => {
    let s = 0
    if (OWN[g.id]?.includes(g.rashi)) s += 3
    const dig = String(g.dignity ?? '')
    if (dig.includes('exalt')) s += 4
    else if (dig.includes('own') || dig.includes('mool')) s += 3
    else if (dig.includes('friend')) s += 1
    else if (dig.includes('enemy') || dig.includes('debil')) s -= 2
    if (g.isCombust) s -= 2
    if (g.isRetro && g.id !== 'Su' && g.id !== 'Mo') s += 1
    return s
  }
  return [...gs].sort((a, b) => score(b) - score(a) || a.degree - b.degree)[0] ?? null
}

export function readMisc(c: MiscChart, lang: EngineLang = 'en'): MiscReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const asc = c.ascRashi
  const ascDeg = ((c.ascDegree % 360) + 360) % 360 % 30
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const house = (g: GrahaData) => houseFrom(asc, g.rashi)
  const su = G.get('Su'), mo = G.get('Mo'), ma = G.get('Ma'), me = G.get('Me')
  const ju = G.get('Ju'), ve = G.get('Ve'), sa = G.get('Sa'), ke = G.get('Ke')
  const elong = su && mo ? Math.min(Math.abs(mo.lonSidereal - su.lonSidereal), 360 - Math.abs(mo.lonSidereal - su.lonSidereal)) : 180
  const isMal = (x: GrahaData): boolean => MALEFIC.has(x.id) || (x.id === 'Me' && nine.some(y => y.rashi === x.rashi && MALEFIC.has(y.id))) || (x.id === 'Mo' && elong < 12)
  const isBen = (x: GrahaData) => !isMal(x)
  const lordH = (h: number) => lordOf(nth(asc, h))
  const gl = (h: number) => G.get(lordH(h))
  const aspects = (g: GrahaData, sign: Rashi) => hasParasharaAspect(g.rashi, g.id, sign)
  const pac = (a: GrahaData, b: GrahaData) => a.id !== b.id && (a.rashi === b.rashi || aspects(a, b.rashi) || aspects(b, a.rashi))
  const inH = (h: number) => nine.filter(g => house(g) === h)
  const signH = (h: number) => nth(asc, h)
  const papaKartari = (s: Rashi) => nine.some(x => isMal(x) && x.rashi === nth(s, 12)) && nine.some(x => isMal(x) && x.rashi === nth(s, 2))
  const equalHem = (a: number, b: number) => {
    const na = inH(a).length, nb = inH(b).length
    return na > 0 && na === nb
  }
  const ll = gl(1), l4 = gl(4), l6 = gl(6), l10 = gl(10)
  const mob = mobilityOf(asc)
  const rise = riseOf(asc)
  const mandi = c.mandiLon != null ? { rashi: signOfLon(c.mandiLon), lon: c.mandiLon } : null
  let grave = 0

  const groups: MiscGroup[] = []
  const group = (id: MiscGroupId, title: T) => {
    const g: MiscGroup = { id, title: P(title, lang), items: [] }
    groups.push(g)
    return g.items
  }

  // ── House-topic snapshot (live Lagna/4/7/10 lords) ──
  const hs = group('houses', t('House-topic snapshot (1–4–7–10)', 'भाव–विषय स्नैपशॉट (1–4–7–10)'))
  const lords = [1, 4, 7, 10].map(h => {
    const lord = gl(h)
    return { h, lord, place: lord ? house(lord) : null, sign: lord ? lord.rashi : null }
  })
  for (const row of lords) {
    if (!row.lord) continue
    hs.push({
      id: `h${row.h}`,
      tone: isMal(row.lord) ? 'mixed' : 'neutral',
      text: L(
        `${row.h}H lord ${N(row.lord.id, lang)} in ${S(row.lord.rashi, lang)} (house ${row.place}).`,
        `${row.h} भावेश ${N(row.lord.id, lang)} ${S(row.lord.rashi, lang)} में (भाव ${row.place})।`,
      ),
    })
  }
  hs.push({
    id: 'hint',
    tone: 'neutral',
    text: L(
      'Match the query topic to Lagna / 4th / 7th / 10th meanings in the Houses tab, then weigh these lords.',
      'प्रश्न विषय को लग्न / 4 / 7 / 10 अर्थों से मिलाएँ (भाव टैब), फिर इन स्वामियों को तौलें।',
    ),
  })

  // ── Misc combos (live hits) ──
  const cb = group('combos', t('Miscellaneous combinations', 'विविध योग'))
  if (mob === 'movable' && (inH(12).length || gl(12))) {
    cb.push({ id: 'womb-yes', tone: 'good', text: L('Movable Lagna with 12th activity: pregnancy lean (baby in the womb).', 'चर लग्न में 12वीं सक्रियता: गर्भ झुकाव (गर्भस्थ शिशु)।') })
  }
  if (mob === 'fixed') {
    cb.push({ id: 'womb-no', tone: 'mixed', text: L('Fixed Lagna: pregnancy lean is negative for the womb query.', 'स्थिर लग्न: गर्भ प्रश्न हेतु नकारात्मक झुकाव।') })
  }
  if (ju && su && (ju.rashi === su.rashi || pac(ju, su))) {
    cb.push({ id: 'temple', tone: 'good', text: L('Jupiter with the Sun: temple-construction lean.', 'गुरु–सूर्य योग: मंदिर निर्माण झुकाव।') })
  }
  if (l4) {
    cb.push({ id: 'job4', tone: 'neutral', text: L(`4th lord ${N(l4.id, lang)} in ${S(l4.rashi, lang)}: weigh for suspension / property comfort.`, `चतुर्थेश ${N(l4.id, lang)} ${S(l4.rashi, lang)} में: निलंबन / संपत्ति सुख हेतु तौलें।`) })
  }
  const strong7 = strongest(inH(7).concat(inH(1), inH(4), inH(10)).filter((g, i, a) => a.findIndex(x => x.id === g.id) === i))
  if (strong7) {
    cb.push({ id: 'met', tone: 'neutral', text: L(`Strong planet ${N(strong7.id, lang)} on the way/kendras: persons met lean from this planet.`, `मार्ग/केंद्र पर बलवान ${N(strong7.id, lang)}: मिले व्यक्तियों का संकेत।`) })
  }
  const nakLordOf = (idx: number): GrahaId => (['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me'] as GrahaId[])[((idx % 27) + 27) % 27 % 9]
  if (ll && ['Su', 'Mo', 'Ma'].includes(nakLordOf(ll.nakshatraIndex))) {
    cb.push({ id: 'power-ll', tone: 'good', text: L('Lagna lord in a Sun/Moon/Mars star: political-power lean.', 'लग्नेश सूर्य/चंद्र/मंगल नक्षत्र में: राजनीतिक शक्ति झुकाव।') })
  }
  if (l10 && ['Su', 'Mo', 'Ma'].includes(nakLordOf(l10.nakshatraIndex))) {
    cb.push({ id: 'power-10', tone: 'good', text: L('10th lord in a Sun/Moon/Mars star: political-power lean.', 'दशमेश सूर्य/चंद्र/मंगल नक्षत्र में: राजनीतिक शक्ति झुकाव।') })
  }
  // Book / writings: 3, 5, 10 (+11 for gains)
  const writeHs = [3, 5, 10]
  const writeStrong = writeHs.filter(h => inH(h).some(isBen) || (gl(h) && isBen(gl(h)!)))
  if (writeStrong.length >= 2) {
    cb.push({ id: 'book', tone: 'good', text: L(`Benefics/lords support 3/5/10 (${writeStrong.join(', ')}): writing-a-book lean.`, `3/5/10 (${writeStrong.join(', ')}) पर शुभ/स्वामी सहारा: पुस्तक लेखन झुकाव।`) })
  }
  if (writeStrong.length && (inH(11).some(isBen) || (gl(11) && isBen(gl(11)!)))) {
    cb.push({ id: 'writings', tone: 'good', text: L('3/5/10 with 11th support: gains-from-writings lean.', '3/5/10 के साथ 11 सहारा: लेखन से लाभ झुकाव।') })
  }
  const l9 = gl(9)
  if (l9 || su) {
    const target = l9 ?? su!
    const own = (OWN[target.id] ?? []).includes(target.rashi)
    const mov = mobilityOf(target.rashi) === 'movable'
    const benAsp = nine.some(g => isBen(g) && g.id !== target.id && aspects(g, target.rashi))
    if (own || mov || benAsp) {
      cb.push({ id: 'pitr', tone: 'good', text: L(`9th lord/Sun well placed (${N(target.id, lang)}): parent's-ceremony / prosperity lean.`, `नवमेश/सूर्य सुस्थित (${N(target.id, lang)}): पितृ कर्म / समृद्धि झुकाव।`) })
    } else {
      cb.push({ id: 'pitr-weak', tone: 'mixed', text: L('9th lord/Sun not well placed: parent-ceremony lean weak.', 'नवमेश/सूर्य सुस्थित नहीं: पितृ कर्म झुकाव दुर्बल।') })
    }
  }
  if (!cb.length) cb.push({ id: 'none', tone: 'neutral', text: L('No sharp miscellaneous combo hit; see the Combos tab.', 'कोई तीक्ष्ण विविध योग नहीं; योग टैब देखें।') })

  // ── Deva ──
  const dv = group('deva', t('Deva prashna', 'देव प्रश्न'))
  let wrathScore = 0
  let calmScore = 0
  let blackMagic = false
  for (const h of [1, 2, 4, 5, 7, 9, 10] as const) {
    const mals = inH(h).filter(isMal)
    const bens = inH(h).filter(isBen)
    if (mals.length) {
      wrathScore += mals.length
      dv.push({
        id: `mal-${h}`,
        tone: 'bad',
        text: L(`Malefic(s) ${mals.map(x => N(x.id, lang)).join(', ')} on ${h}H: strain on ${P(DEVA_HOUSES.find(d => d.h === h)!.text, lang)}.`, `पाप ${mals.map(x => N(x.id, lang)).join(', ')} ${h} भाव पर: ${P(DEVA_HOUSES.find(d => d.h === h)!.text, lang)} पर दबाव।`),
      })
    }
    if (bens.length) {
      calmScore += bens.length
      dv.push({
        id: `ben-${h}`,
        tone: 'good',
        text: L(`Benefic(s) ${bens.map(x => N(x.id, lang)).join(', ')} on ${h}H support temple significations.`, `शुभ ${bens.map(x => N(x.id, lang)).join(', ')} ${h} भाव पर मंदिर संकेत सहारा दें।`),
      })
    }
  }
  const badH = BADHAK_H[asc]
  const badLord = gl(badH)
  if (badLord) {
    dv.push({ id: 'badhak', tone: 'mixed', text: L(`Badhak lord ${N(badLord.id, lang)} (${badH}H) in ${S(badLord.rashi, lang)}: weigh sthana-devata annoyance.`, `बाधक स्वामी ${N(badLord.id, lang)} (${badH} भाव) ${S(badLord.rashi, lang)} में: स्थान देवता अप्रसन्नता तौलें।`) })
    if ([2, 11].includes(house(badLord)) || (l6 && [2, 11].includes(house(l6)))) {
      wrathScore += 2
      dv.push({ id: 'funds', tone: 'bad', text: L('Badhak or 6th lord on 2/11: wrath lean from misused temple funds.', 'बाधक या षष्ठेश 2/11 पर: मंदिर निधि दुरुपयोग से कोप झुकाव।') })
    }
    if (l4 && (pac(l4, badLord) || house(l4) === badH || house(badLord) === 4)) {
      wrathScore += 2
      dv.push({ id: 'sthana', tone: 'bad', text: L('4th linked to badhak: sthana / dharma-devata displeasure.', 'चतुर्थ बाधक से जुड़ा: स्थान / धर्म देवता अप्रसन्नता।') })
    }
  }
  // Black magic combos
  const magHits: string[] = []
  if (ma && KENDRA.includes(house(ma))) magHits.push('mars-kendra')
  if (ma && (house(ma) === 1 || aspects(ma, asc))) magHits.push('mars-lagna')
  if (l6 && house(l6) === 1) magHits.push('l6-lagna')
  if (ke && [1, 4, 10].includes(house(ke))) magHits.push('ketu')
  if (mandi && ma && hasParasharaAspect(mandi.rashi, 'Sa', asc) && (house(ma) === 1 || aspects(ma, asc))) {
    magHits.push('mandi-mars')
  }
  if (sa && mandi && sa.rashi === mandi.rashi && (aspects(sa, asc) || (mo && pac(sa, mo)))) magHits.push('sa-mandi')
  if (mandi && KENDRA.includes(houseFrom(asc, mandi.rashi)) && sa && aspects(sa, mandi.rashi)) magHits.push('mandi-kendra-sa')
  // Mars in badhak house + 6L aspects Lagna
  if (ma && house(ma) === badH && l6 && aspects(l6, asc)) magHits.push('classic-abhichara')
  if (magHits.length) {
    blackMagic = true
    wrathScore += magHits.length
    grave++
    dv.push({ id: 'magic', tone: 'bad', text: L('Black-magic / abhichara pointers present (Mars, 6th, Ketu, Mandi patterns). Counsel carefully.', 'अभिचार / कृष्ण जादू संकेत (मंगल, षष्ठ, केतु, मंदी पैटर्न)। सावधानी से परामर्श दें।') })
  }
  // Specific planet × house Deva results
  const dusthaLordIds = new Set([lordH(6), lordH(8), lordH(12)])
  const moAfflicted = !!(mo && (isMal(mo) || nine.some(g => isMal(g) && (pac(g, mo) || aspects(g, mo.rashi)))))
  for (const rule of DEVA_PLANET_RULES) {
    let hit = false
    for (const h of rule.houses) {
      const occupants = inH(h)
      if (rule.mandi && mandi && houseFrom(asc, mandi.rashi) === h) hit = true
      if (rule.planets.some(pid => occupants.some(g => g.id === pid))) hit = true
      if (rule.dusthaLords && occupants.some(g => dusthaLordIds.has(g.id))) hit = true
      if (rule.afflictedMoon && mo && house(mo) === h && moAfflicted) hit = true
      if (rule.with9 && hit) {
        const l9 = gl(9)
        const ok9 = inH(9).length > 0 || (l9 && (house(l9) === h || pac(l9, occupants[0] ?? l9)))
        if (!ok9) hit = false
      }
      // Also: planet aspecting the house sign
      if (!hit && rule.planets.length) {
        const sign = signH(h)
        if (nine.some(g => rule.planets.includes(g.id) && aspects(g, sign))) hit = true
      }
    }
    if (hit) {
      const tone: MiscTone = rule.id.includes('bless') || rule.id.includes('ben') || rule.id === 'theft-ben' || rule.id === 'priest-ben' ? 'good' : 'bad'
      if (tone === 'bad') wrathScore++
      else calmScore++
      dv.push({ id: rule.id, tone, text: P(rule.result, lang) })
    }
  }
  const wrath: MiscReading['deva']['wrath'] =
    wrathScore >= calmScore + 3 ? 'displeased' : calmScore >= wrathScore + 2 ? 'calm' : wrathScore || calmScore ? 'mixed' : 'open'

  // ── Travel ──
  const tr = group('travel', t('Travel', 'यात्रा'))
  let travelScore = 0 // positive = go, negative = avoid
  if (mob === 'movable') { travelScore += 2; tr.push({ id: 'mov', tone: 'good', text: L('Movable Lagna: auspicious for onset of travel.', 'चर लग्न: यात्रा आरंभ हेतु शुभ।') }) }
  if (rise === 'shirsho') { travelScore += 1; tr.push({ id: 'shirsho', tone: 'good', text: L('Shirshodaya Lagna: favourable for travel success.', 'शीर्षोदय लग्न: यात्रा सफलता हेतु अनुकूल।') }) }
  if (su) {
    const looks = sunLooks(su.rashi)
    if (looks.adho.includes(asc)) {
      travelScore -= 3
      tr.push({ id: 'adho', tone: 'bad', text: L('Adhomukh Lagna (Sun\'s sign or its trines): avoid travel and auspicious works.', 'अधोमुख लग्न (सूर्य राशि या उसके त्रिकोण): यात्रा और शुभ कर्म त्यागें।') })
    } else if (looks.urdhva.includes(asc)) {
      travelScore += 2
      tr.push({ id: 'urdhva', tone: 'good', text: L('Urdhvamukh Lagna (sign just left by the Sun, and trines): preferred for travel.', 'ऊर्ध्वमुख लग्न (सूर्य द्वारा छोड़ी राशि और त्रिकोण): यात्रा हेतु श्रेष्ठ।') })
    } else if (looks.tiryak.includes(asc)) {
      travelScore -= 1
      tr.push({ id: 'tiryak', tone: 'mixed', text: L('Tiryanmukh Lagna: preferably avoid for travel.', 'तिर्यङ्मुख लग्न: यात्रा हेतु प्रायः त्याज्य।') })
    }
  }
  // Benefics in upachaya → "no journey" per PDF for some contexts of "will there be a journey"
  if (UPACHAYA.some(h => inH(h).some(isBen)) && inH(7).every(isBen) === false) {
    // PDF: if benefics in upachaya then also no journey — keep as mild note
    tr.push({ id: 'upachaya-ben', tone: 'mixed', text: L('Benefics in upachaya (3/6/10/11): some texts say journey may not materialise.', 'उपचय (3/6/10/11) में शुभ: कुछ मत कहते हैं यात्रा न बने।') })
  }
  if ([3, 12].includes(asc as number)) {
    travelScore -= 2
    tr.push({ id: 'gem-pis', tone: 'bad', text: L('Gemini or Pisces Lagna: impediments unless direction matches the rising sign.', 'मिथुन या मीन लग्न: बाधा — जब तक दिशा लग्न से मेल न खाए।') })
  }
  if (mo && house(mo) === 4) {
    travelScore -= 2
    tr.push({ id: 'mo4', tone: 'bad', text: L('Moon in the 4th: avoid starting the journey.', 'चतुर्थ में चंद्र: यात्रा आरंभ त्यागें।') })
  }
  if (l6 && house(l6) === 1) {
    travelScore -= 2
    tr.push({ id: 'l6lag', tone: 'bad', text: L('6th lord in Lagna: avoid travel onset.', 'षष्ठेश लग्न में: यात्रा आरंभ त्यागें।') })
  }
  if (inH(7).some(isMal) || papaKartari(signH(7))) {
    travelScore -= 2
    tr.push({ id: 'mal7', tone: 'bad', text: L('Malefic in or hemming the 7th: never travel thus; prefer starting two Lagnas earlier.', 'सप्तम में पाप या कर्तरी: ऐसी यात्रा न करें; दो लग्न पहले आरंभ करें।') })
  }
  if (c.vara != null) {
    const row = TRAVEL_WEEKDAY.find(x => x.vara === c.vara)
    if (row) {
      tr.push({ id: 'vaar', tone: 'neutral', text: L(`Weekday: ${P(row.indication, lang)}. Good direction ${dirL(row.good, lang)}; avoid ${row.bad.split(',').map(x => dirL(x.trim(), lang)).join(', ')}.`, `वार: ${P(row.indication, lang)}। अनुकूल दिशा ${dirL(row.good, lang)}; त्याज्य ${row.bad.split(',').map(x => dirL(x.trim(), lang)).join(', ')}।`) })
      if (c.travelDir) {
        if (row.good === c.travelDir || row.good.split(',').includes(c.travelDir)) travelScore += 1
        if (row.bad.split(',').map(x => x.trim()).includes(c.travelDir)) { travelScore -= 2; tr.push({ id: 'vaar-bad', tone: 'bad', text: L('Chosen direction conflicts with weekday.', 'चुनी दिशा वार से विरोध।') }) }
      }
      if ([2, 6].includes(c.vara)) {
        travelScore -= 1
        tr.push({ id: 'maal-day', tone: 'mixed', text: L('Tuesday/Saturday: generally avoid for auspicious journeys.', 'मंगल/शनिवार: शुभ यात्रा हेतु सामान्यतः त्याज्य।') })
      }
    }
    const wl = G.get((['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as GrahaId[])[c.vara])
    if (wl && UPACHAYA.includes(house(wl))) {
      travelScore += 1
      tr.push({ id: 'vaar-up', tone: 'good', text: L('Weekday lord in upachaya: favourable at onset.', 'वारेश उपचय में: आरंभ अनुकूल।') })
    }
  }
  if (c.tithi != null) {
    const t15 = ((c.tithi - 1) % 15) + 1
    if ([4, 9, 14].includes(t15)) {
      travelScore -= 2
      tr.push({ id: 'rikta', tone: 'bad', text: L('Rikta tithi: avoid travel.', 'रिक्त तिथि: यात्रा त्यागें।') })
    }
    const pref = TRAVEL_TITHI_DIR[t15]
    if (pref) {
      tr.push({ id: 'tithi-dir', tone: 'neutral', text: L(`Tithi group prefers ${dirL(pref, lang)}.`, `तिथि समूह ${dirL(pref, lang)} दिशा चाहे।`) })
      if (c.travelDir && c.travelDir === pref) travelScore += 1
    }
    const yogKey = c.tithi === 30 ? 8 : t15
    const yog = YOGINI_DIR[yogKey]
    if (yog) {
      tr.push({ id: 'yogini', tone: 'mixed', text: L(`Yogini resides in ${dirL(yog, lang)}: avoid that direction in front or left.`, `योगिनी ${dirL(yog, lang)} में: उस दिशा को सामने या बाएँ होने पर त्यागें।`) })
      if (c.travelDir && c.travelDir === yog) { travelScore -= 2; tr.push({ id: 'yog-front', tone: 'bad', text: L('Travel direction faces Yogini: heavy trouble lean.', 'यात्रा दिशा योगिनी की ओर: भारी कष्ट झुकाव।') }) }
    }
  }
  if (c.nakshatra != null) {
    const shula = DIKSHULA.find(d => d.nak === c.nakshatra)
    if (shula) {
      tr.push({ id: 'dikshula', tone: 'bad', text: L(`Dikshula: ${NK(c.nakshatra, lang)} — avoid ${dirL(shula.avoid, lang)}.`, `दिक्शूल: ${NK(c.nakshatra, lang)} — ${dirL(shula.avoid, lang)} त्यागें।`) })
      if (c.travelDir && c.travelDir === shula.avoid) travelScore -= 3
    }
  }
  if (c.travelDir) {
    const lagDir = SIGN_DIR[asc]
    if (lagDir === c.travelDir || (['E', 'S', 'W', 'N'] as string[]).includes(c.travelDir) && lagDir === c.travelDir) {
      travelScore += 1
      tr.push({ id: 'sign-dir', tone: 'good', text: L(`Rising sign direction ${dirL(lagDir, lang)} matches intended travel.`, `लग्न दिशा ${dirL(lagDir, lang)} अभीष्ट यात्रा से मेल।`) })
    } else if (lagDir && ['E', 'S', 'W', 'N'].includes(c.travelDir) && lagDir !== c.travelDir) {
      travelScore -= 1
      tr.push({ id: 'sign-mismatch', tone: 'mixed', text: L(`Rising sign prefers ${dirL(lagDir, lang)}; intended is ${dirL(c.travelDir, lang)}.`, `लग्न ${dirL(lagDir, lang)} चाहे; अभीष्ट ${dirL(c.travelDir, lang)}।`) })
    }
    for (const [pid, d] of Object.entries(PLANET_DIR) as [GrahaId, string][]) {
      if (d !== c.travelDir) continue
      const g = G.get(pid)
      if (g && [6, 8, 12].includes(house(g))) {
        travelScore -= 2
        tr.push({ id: `dir-p-${pid}`, tone: 'bad', text: L(`${N(pid, lang)} (planet of this direction) in dusthana.`, `${N(pid, lang)} (इस दिशा का ग्रह) दुःस्थान में।`) })
      }
    }
  }
  // Venus rise east/west
  if (ve && su) {
    const vh = houseFrom(su.rashi, ve.rashi)
    const east = vh === 11 || vh === 12 || (vh === 1 && ve.lonSidereal < su.lonSidereal)
    const west = vh === 2 || vh === 3 || (vh === 1 && ve.lonSidereal > su.lonSidereal)
    if (east) {
      tr.push({ id: 've-east', tone: 'mixed', text: L('Venus rising in the East: avoid journey toward the East.', 'शुक्र पूर्व में उदय: पूर्व दिशा यात्रा त्यागें।') })
      if (c.travelDir === 'E') travelScore -= 2
    }
    if (west) {
      tr.push({ id: 've-west', tone: 'mixed', text: L('Venus rising in the West: avoid journey toward the West.', 'शुक्र पश्चिम में उदय: पश्चिम दिशा यात्रा त्यागें।') })
      if (c.travelDir === 'W') travelScore -= 2
    }
  }
  // Ayana
  if (su && mo) {
    const ay = (r: Rashi) => (r >= 10 || r <= 3 ? 'uttara' : 'dakshina')
    const saA = ay(su.rashi), moA = ay(mo.rashi)
    if (saA === 'uttara' && moA === 'uttara') tr.push({ id: 'ay-both-u', tone: 'good', text: L('Sun and Moon in Uttarayana: North or East favoured.', 'सूर्य–चंद्र उत्तरायण: उत्तर या पूर्व अनुकूल।') })
    if (saA === 'dakshina' && moA === 'dakshina') tr.push({ id: 'ay-both-d', tone: 'good', text: L('Sun and Moon in Dakshinayana: South or West favoured.', 'सूर्य–चंद्र दक्षिणायन: दक्षिण या पश्चिम अनुकूल।') })
  }
  // Will there be a journey / foreign travel
  let willGo: MiscReading['travel']['willGo'] = 'open'
  let willYes = 0, willNo = 0
  if (ll && inH(12).some(isMal)) { willYes++; tr.push({ id: 'mal12-ll', tone: 'mixed', text: L('Malefic in 12th from Lagna lord: travel lean.', 'लग्नेश से 12 में पाप: यात्रा झुकाव।') }) }
  if (mo && nine.some(g => isMal(g) && houseFrom(mo.rashi, g.rashi) === 12)) { willYes++; tr.push({ id: 'mal12-mo', tone: 'mixed', text: L('Malefic in 12th from Moon: travel lean.', 'चंद्र से 12 में पाप: यात्रा झुकाव।') }) }
  if (ll && inH(12).some(isBen)) { willNo++; tr.push({ id: 'ben12-ll', tone: 'mixed', text: L('Benefic in 12th from Lagna lord: no-travel lean.', 'लग्नेश से 12 में शुभ: यात्रा नहीं झुकाव।') }) }
  if (mobilityOf(signH(4)) === 'fixed') { willNo += 2; tr.push({ id: 'fixed4', tone: 'mixed', text: L('Fixed sign on 4th (and thus fixed Lagna pattern): no-travel lean.', 'चतुर्थ पर स्थिर राशि: यात्रा नहीं झुकाव।') }) }
  if (mob === 'fixed') { willNo++; tr.push({ id: 'fixed-lag', tone: 'mixed', text: L('Fixed Lagna: no-travel lean.', 'स्थिर लग्न: यात्रा नहीं झुकाव।') }) }
  const l12 = gl(12), l8 = gl(8), l9g = gl(9)
  if (l4 && l12 && (pac(l4, l12) || house(l4) === 12 || house(l12) === 4)) {
    willYes += 2
    tr.push({ id: 'foreign-4-12', tone: 'mixed', text: L('4th linked to 12th: foreign-travel lean.', 'चतुर्थ–द्वादश जुड़ाव: विदेश यात्रा झुकाव।') })
  }
  if (l8 && l9g && pac(l8, l9g)) {
    willYes++
    tr.push({ id: 'foreign-8-9', tone: 'mixed', text: L('8th linked to 9th: foreign-travel lean.', 'अष्टम–नवम जुड़ाव: विदेश यात्रा झुकाव।') })
  }
  const gainers = nine.filter(g => ['Su', 'Ju', 'Ve', 'Me'].includes(g.id) && isBen(g))
  if (gainers.some(g => house(g) === 11)) {
    willYes++
    tr.push({ id: 'gain11', tone: 'good', text: L('Sun/Jupiter/Venus/Mercury in 11th: gains and foreign journey lean.', '11 में सूर्य/गुरु/शुक्र/बुध: लाभ और विदेश यात्रा झुकाव।') })
  }
  if (gainers.some(g => house(g) === 12)) {
    willNo++
    tr.push({ id: 'gain12', tone: 'bad', text: L('Those benefics in 12th: hindrance; if movable and direct then journey may still start.', 'वे शुभ 12 में: बाधा; चर और मार्गी हों तो यात्रा फिर भी हो।') })
    for (const g0 of gainers.filter(g => house(g) === 12)) {
      if (mobilityOf(g0.rashi) === 'movable' && !g0.isRetro) willYes++
      if (g0.isRetro) { willNo++; tr.push({ id: `ret12-${g0.id}`, tone: 'bad', text: L(`${N(g0.id, lang)} retrograde in 12th: planned journey may not materialise.`, `${N(g0.id, lang)} 12 में वक्री: नियोजित यात्रा न बने।`) }) }
    }
  }
  const movCount = [asc, ...(mo ? [mo.rashi] : []), ...(su ? [su.rashi] : []), ...nine.map(g => g.rashi)].filter(r => mobilityOf(r) === 'movable').length
  const fixCount = [asc, ...(mo ? [mo.rashi] : []), ...(su ? [su.rashi] : []), ...nine.map(g => g.rashi)].filter(r => mobilityOf(r) === 'fixed').length
  if (movCount >= fixCount + 3) { willYes += 2; tr.push({ id: 'maj-mov', tone: 'good', text: L('Majority movable (Lagna/Sun/Moon/planets): travel or abroad lean.', 'बहुमत चर (लग्न/सूर्य/चंद्र/ग्रह): यात्रा या विदेश झुकाव।') }) }
  if (fixCount >= movCount + 3) { willNo += 2; tr.push({ id: 'maj-fix', tone: 'mixed', text: L('Majority fixed: no-journey lean.', 'बहुमत स्थिर: यात्रा नहीं झुकाव।') }) }
  if (UPACHAYA.every(h => inH(h).some(isBen)) === false && UPACHAYA.some(h => inH(h).some(isBen))) {
    // PDF: benefics in upachaya → no journey (for "will there be")
  }
  if (UPACHAYA.filter(h => inH(h).some(isBen)).length >= 2 && mob === 'fixed') {
    willNo++
    tr.push({ id: 'upa-ben-no', tone: 'mixed', text: L('Benefics in upachayas with fixed pattern: no-journey lean.', 'उपचय में शुभ और स्थिर पैटर्न: यात्रा नहीं झुकाव।') })
  }
  if (inH(4).some(isMal)) {
    willYes++
    tr.push({ id: 'mal4', tone: 'mixed', text: L('Malefic in 4th: uneasiness at home/job — motive to move.', 'चतुर्थ में पाप: गृह/कर्म अशांति — स्थान छोड़ने हेतु।') })
  }
  if (inH(4).some(isBen) && !inH(4).some(isMal)) {
    willNo++
    tr.push({ id: 'ben4', tone: 'mixed', text: L('Benefic 4th without malefics: happy where he is — less travel urge.', 'केवल शुभ चतुर्थ: जहाँ है सुखी — यात्रा इच्छा कम।') })
  }
  willGo = willYes >= willNo + 2 ? (l4 && l12 && (pac(l4, l12) || house(l4) === 12) ? 'foreign' : 'yes') : willNo >= willYes + 2 ? 'no' : willYes || willNo ? (willYes >= willNo ? 'yes' : 'no') : 'open'
  if (willGo === 'foreign' || (willYes >= 2 && l4 && l12 && (pac(l4, l12) || house(l4) === 12 || house(l12) === 4))) {
    willGo = 'foreign'
  }

  // Nak thirds / good lists / Vishti / 25–27 from birth
  if (c.nakshatra != null) {
    const part = c.dayPartFrac != null ? Math.min(2, Math.floor(c.dayPartFrac * 3)) : null
    const avoidSets = c.dayPartIsDay === false ? TRAVEL_NAK_AVOID_NIGHT : TRAVEL_NAK_AVOID_DAY
    if (part != null && avoidSets[part]?.includes(c.nakshatra)) {
      travelScore -= 2
      tr.push({ id: 'nak-third', tone: 'bad', text: L(`Nakshatra ${NK(c.nakshatra, lang)} is avoided in this ${c.dayPartIsDay === false ? 'night' : 'day'} third.`, `${NK(c.nakshatra, lang)} इस ${c.dayPartIsDay === false ? 'रात्रि' : 'दिन'} तृतीयांश में त्याज्य।`) })
    }
    if (TRAVEL_NAK_GOOD.includes(c.nakshatra)) {
      travelScore += 1
      tr.push({ id: 'nak-good', tone: 'good', text: L(`${NK(c.nakshatra, lang)} is generally favourable for travel in all directions.`, `${NK(c.nakshatra, lang)} सभी दिशाओं की यात्रा हेतु सामान्यतः अनुकूल।`) })
    } else if (TRAVEL_NAK_MEDIUM.includes(c.nakshatra)) {
      tr.push({ id: 'nak-med', tone: 'mixed', text: L(`${NK(c.nakshatra, lang)} is medium for travel.`, `${NK(c.nakshatra, lang)} यात्रा हेतु मध्यम।`) })
    }
    if (TRAVEL_NAK_VARAHA.includes(c.nakshatra)) {
      tr.push({ id: 'nak-varaha', tone: 'good', text: L(`${NK(c.nakshatra, lang)} is among the short favourable travel set.`, `${NK(c.nakshatra, lang)} संक्षिप्त अनुकूल यात्रा समूह में।`) })
    }
  }
  if (c.karana) {
    const k = c.karana.toLowerCase()
    if (k.includes('vishti') || k.includes('bhadra')) {
      travelScore -= 2
      tr.push({ id: 'vishti', tone: 'bad', text: L('Vishti (Bhadra) karana: avoid for auspicious journeys.', 'विष्टि (भद्रा) करण: शुभ यात्रा हेतु त्याज्य।') })
    }
  }
  if (c.birthNak != null && c.nakshatra != null) {
    const dist = ((c.nakshatra - c.birthNak + 27) % 27) + 1
    if (dist === 25 || dist === 27) {
      travelScore -= 3
      grave++
      tr.push({ id: 'nak-25-27', tone: 'bad', text: L(`Prashna star is the ${dist}th from birth nakshatra: avoid journey and auspicious works.`, `प्रश्न नक्षत्र जन्म से ${dist}वाँ: यात्रा और शुभ कर्म त्यागें।`) })
    }
  }

  if (!tr.length) tr.push({ id: 'open', tone: 'neutral', text: L('Set travel direction (optional) and cast with panchang for finer travel flags.', 'सूक्ष्म यात्रा संकेतों हेतु दिशा (वैकल्पिक) दें और पंचांग सहित कुंडली बनाएँ।') })
  const travelLean: MiscReading['travel']['lean'] =
    travelScore >= 3 ? 'go' : travelScore <= -3 ? 'avoid' : travelScore !== 0 ? 'caution' : 'open'

  // ── Conference ──
  const cf = group('conference', t('Success of a conference', 'सम्मेलन की सफलता'))
  let confPro = 0, confCon = 0
  if (rise === 'shirsho') { confPro++; cf.push({ id: 'hope', tone: 'good', text: L('Shirshodaya Lagna: pleasant cause; hope of accomplishment.', 'शीर्षोदय लग्न: सुखद हेतु; सिद्धि की आशा।') }) }
  if (mob === 'dual') { confCon++; cf.push({ id: 'dual', tone: 'mixed', text: L('Dual Lagna: little lasting change; status may continue.', 'द्विस्वभाव लग्न: स्थायी परिवर्तन कम; स्थिति जारी रह सकती है।') }) }
  if (mob === 'fixed') { confCon++; cf.push({ id: 'fixed', tone: 'mixed', text: L('Fixed Lagna: stubborn status quo for the gathering.', 'स्थिर लग्न: सभा हेतु जड़ यथास्थिति।') }) }
  if (ll && house(ll) === 8) { confCon += 2; cf.push({ id: 'll8', tone: 'bad', text: L('Lagna lord in the 8th: effort under turmoil; consensus hard to implement.', 'लग्नेश अष्टम में: प्रयास संकट में; सहमति लागू कठिन।') }) }
  if (papaKartari(asc)) { confCon += 2; cf.push({ id: 'pk', tone: 'bad', text: L('Papa kartari on Lagna: gathering under pressure.', 'लग्न पर पाप कर्तरी: सभा दबाव में।') }) }
  if (ju?.isRetro) { confCon++; cf.push({ id: 'ju-r', tone: 'mixed', text: L('Retrograde Jupiter: traditional side may reverse decisions.', 'वक्री गुरु: पारंपरिक पक्ष निर्णय पलट सकता है।') }) }
  if (mo && house(mo) === 1 && lordH(11) === 'Mo') { confCon++; cf.push({ id: 'gain-desire', tone: 'mixed', text: L('11th lord Moon in Lagna: gain-desire colours the agenda.', 'एकादशेश चंद्र लग्न में: लाभ इच्छा एजेंडा रंगे।') }) }
  if (ll && isBen(ll) && KENDRA.includes(house(ll))) { confPro += 2; cf.push({ id: 'll-k', tone: 'good', text: L('Lagna lord strong in a kendra: agenda can advance.', 'लग्नेश केंद्र में बलवान: एजेंडा आगे बढ़े।') }) }
  if (ju && [2].includes(house(ju))) cf.push({ id: 'ju2', tone: 'neutral', text: L('Jupiter in the 2nd: debates and speech are central.', 'द्वितीय में गुरु: वाद-विवाद केंद्र में।') })
  const conferenceLean: MiscReading['conference']['lean'] =
    confCon >= confPro + 2 ? 'fail' : confPro >= confCon + 2 ? 'success' : confCon || confPro ? 'stall' : 'open'

  // ── Rumour ──
  const ru = group('rumour', t('Suspicion or rumour', 'संदेह या अफवाह'))
  let rumCorrect = 0, rumWrong = 0
  if (mob === 'fixed') { rumCorrect += 2; ru.push({ id: 'fixed', tone: 'mixed', text: L('Fixed Lagna: suspicion lean is correct.', 'स्थिर लग्न: संदेह सही झुकाव।') }) }
  if (ll?.isRetro) { rumWrong += 2; ru.push({ id: 'retro', tone: 'good', text: L('Lagna lord retrograde: ignore the rumour/suspicion.', 'लग्नेश वक्री: अफवाह/संदेह अनदेखा करें।') }) }
  const lagInfluenced = (wantMal: boolean) => {
    const hits = nine.filter(g => (wantMal ? isMal(g) : isBen(g)) && (house(g) === 1 || aspects(g, asc) || (ll && pac(g, ll)) || (mo && pac(g, mo))))
    return hits
  }
  const malInf = lagInfluenced(true)
  const benInf = lagInfluenced(false)
  const kind = c.rumourKind ?? 'unknown'
  if (kind === 'favourable') {
    if (benInf.length) { rumCorrect++; ru.push({ id: 'fav-ben', tone: 'good', text: L('Favourable rumour under benefic influence: lean correct.', 'अनुकूल अफवाह शुभ प्रभाव में: सही झुकाव।') }) }
    if (malInf.length) { rumWrong++; ru.push({ id: 'fav-mal', tone: 'bad', text: L('Favourable rumour under malefic influence: lean incorrect.', 'अनुकूल अफवाह पाप प्रभाव में: गलत झुकाव।') }) }
  } else if (kind === 'unfavourable') {
    if (malInf.length) { rumCorrect++; ru.push({ id: 'unfav-mal', tone: 'mixed', text: L('Unfavourable rumour under malefic influence: lean correct.', 'प्रतिकूल अफवाह पाप प्रभाव में: सही झुकाव।') }) }
    if (benInf.length) { rumWrong++; ru.push({ id: 'unfav-ben', tone: 'good', text: L('Unfavourable rumour under benefic influence: lean incorrect.', 'प्रतिकूल अफवाह शुभ प्रभाव में: गलत झुकाव।') }) }
  }
  if (mo && ll && KENDRA.includes(house(mo)) && KENDRA.includes(house(ll)) && nine.some(g => isBen(g) && KENDRA.includes(house(g)))) {
    rumCorrect += 2
    ru.push({ id: 'kend-ben', tone: 'mixed', text: L('Moon, Lagna lord and benefics in kendras: rumour lean correct.', 'चंद्र, लग्नेश और शुभ केंद्र में: अफवाह सही झुकाव।') })
  }
  if (mo && ll && !KENDRA.includes(house(mo)) && !KENDRA.includes(house(ll)) && nine.some(g => isMal(g) && KENDRA.includes(house(g)))) {
    rumWrong += 2
    ru.push({ id: 'kend-mal', tone: 'good', text: L('Moon/LL off kendras with malefics in kendras: rumour lean incorrect.', 'चंद्र/लग्नेश केंद्र से बाहर, पाप केंद्र में: अफवाह गलत झुकाव।') })
  }
  if (!ru.length) ru.push({ id: 'open', tone: 'neutral', text: L('Optional: mark whether the rumour is favourable or harmful.', 'वैकल्पिक: अफवाह अनुकूल है या हानिकारक चिह्नित करें।') })
  const rumourVerdict: MiscReading['rumour']['verdict'] =
    rumCorrect >= rumWrong + 2 ? 'correct' : rumWrong >= rumCorrect + 2 ? 'incorrect' : rumCorrect || rumWrong ? 'mixed' : 'open'

  // ── Prison ──
  const pr = group('prison', t('Imprisonment', 'बंदी/कारावास'))
  let prisonHits = 0
  if (equalHem(2, 12) || equalHem(5, 9) || equalHem(3, 11) || equalHem(4, 10) || equalHem(6, 8)) {
    prisonHits += 2
    pr.push({ id: 'hem', tone: 'bad', text: L('Equal planets hemming opposite houses (incl. 2–12 / 5–9): bandhan lean.', 'समान ग्रह विपरीत भावों पर (2–12 / 5–9 सहित): बंधन झुकाव।') })
  }
  if (papaKartari(asc) && inH(12).some(isMal) && inH(2).some(isMal)) {
    prisonHits += 2
    grave++
    pr.push({ id: 'pk-mal', tone: 'bad', text: L('Malefic papa kartari on Lagna: rigorous bandhan lean.', 'लग्न पर पाप कर्तरी: कठोर बंधन झुकाव।') })
  }
  if (ll && l6 && ll.rashi === l6.rashi && sa && (KENDRA.includes(house(ll)) || TRIKONA.includes(house(ll))) && pac(ll, sa)) {
    prisonHits += 2
    pr.push({ id: 'll6sa', tone: 'bad', text: L('Lagna lord with 6th lord in kendra/trikona linked to Saturn: bandhan.', 'लग्नेश–षष्ठेश केंद्र/त्रिकोण में शनि युक्त: बंधन।') })
  }
  // Sarpa dreshkona: Ca 2–3rd (10–30°), Sc 1–2nd (0–20°), Pi 3rd (20–30°)
  const sarpa =
    (asc === 4 && ascDeg >= 10) ||
    (asc === 8 && ascDeg < 20) ||
    (asc === 12 && ascDeg >= 20)
  if (sarpa) {
    prisonHits++
    pr.push({ id: 'sarpa', tone: 'bad', text: L('Lagna in a sarpa dreshkona: captivity lean.', 'लग्न सर्प द्रेष्काण में: बंदी झुकाव।') })
  }
  if (sa && (aspects(sa, asc) || lordOf((((asc - 1 + Math.floor(ascDeg / 10) * 4) % 12) + 1) as Rashi) === 'Sa')) {
    prisonHits++
    pr.push({ id: 'sa-lag', tone: 'bad', text: L('Saturn aspects Lagna or owns Lagna dreshkona: imprisonment lean.', 'शनि लग्न दृष्ट या लग्न द्रेष्काणेश: कारावास झुकाव।') })
  }
  let mode: string | null = null
  const mal2589 = [2, 5, 9, 12].some(h => inH(h).some(isMal))
  if (mal2589) {
    if ([1, 2, 9].includes(asc)) mode = L('Tied by ropes', 'रस्सियों से बाँधा')
    else if ([1, 3, 6, 7].includes(asc)) mode = L('Handcuffed / iron restraints', 'हथकड़ी / लौह बंधन')
    else if ([4, 10, 12].includes(asc)) mode = L('Held in prison', 'कारागार में')
    else if (asc === 8) mode = L('Prison and/or restraints', 'कारागार और/या बंधन')
    if (mode) pr.push({ id: 'mode', tone: 'mixed', text: L(`Mode pointer: ${mode}.`, `बंधन रीति संकेत: ${mode}।`) })
  }
  const durMob = sa ? mobilityOf(sa.rashi) : mob
  if (prisonHits) {
    pr.push({
      id: 'duration',
      tone: 'neutral',
      text: L(
        `Duration lean from mobility: ${durMob === 'movable' ? 'short' : durMob === 'fixed' ? 'long' : 'medium'}.`,
        `अवधि झुकाव गति से: ${durMob === 'movable' ? 'अल्प' : durMob === 'fixed' ? 'दीर्घ' : 'मध्यम'}।`,
      ),
    })
  }
  if (su && nine.filter(g => isMal(g) && g.rashi === nth(su.rashi, 2)).length && nine.filter(g => isMal(g) && g.rashi === nth(su.rashi, 12)).length) {
    pr.push({ id: 'father', tone: 'bad', text: L('Malefics hem the Sun: fear for father\'s detention (political if Sun strong).', 'पाप सूर्य को घेरें: पिता की हिरासत भय (सूर्य बलवान तो राजनीतिक)।') })
  }
  if (!pr.length) pr.push({ id: 'clear', tone: 'good', text: L('No classical bandhan hem flagged.', 'कोई शास्त्रीय बंधन घेरा नहीं।') })
  const prisonLean: MiscReading['prison']['lean'] = prisonHits >= 3 ? 'likely' : prisonHits === 0 ? 'unlikely' : 'open'

  // ── Rain ──
  const rn = group('rain', t('Rain', 'वर्षा'))
  let rainGood = 0, rainBad = 0, windOnly = false
  const shukla = c.tithi != null ? c.tithi <= 15 : true
  const wetKend = (g?: GrahaData) => g && WATER.has(g.rashi) && [1, 4, 7, 10].includes(house(g))
  if ((wetKend(mo) || wetKend(ve)) && shukla) {
    const aspBen = (mo && nine.some(g => isBen(g) && g.id !== mo.id && aspects(g, mo.rashi))) || (ve && nine.some(g => isBen(g) && g.id !== ve.id && aspects(g, ve.rashi)))
    const aspMal = (mo && nine.some(g => isMal(g) && aspects(g, mo.rashi)))
    if (aspBen && !aspMal) { rainGood += 2; rn.push({ id: 'wet-ben', tone: 'good', text: L('Moon/Venus in watery kendra in bright fortnight, aspected by benefics: good rains.', 'शुक्ल पक्ष में जल केंद्र में चंद्र/शुक्र, शुभ दृष्टि: अच्छी वर्षा।') }) }
    else if (aspMal && !aspBen) { rainBad += 2; rn.push({ id: 'wet-mal', tone: 'bad', text: L('Watery kendra Moon under malefics: inadequate rains.', 'जल केंद्र चंद्र पाप दृष्टि में: अपर्याप्त वर्षा।') }) }
    else { rainGood++; rainBad++; rn.push({ id: 'wet-mix', tone: 'mixed', text: L('Mixed aspects on watery kendra Moon/Venus: average rains.', 'जल केंद्र चंद्र/शुक्र पर मिश्र दृष्टि: औसत वर्षा।') }) }
  }
  if (mo && ve) {
    const dist = houseFrom(mo.rashi, ve.rashi)
    if ([1, 5, 9].includes(dist) || [1, 5, 9].includes(houseFrom(ve.rashi, mo.rashi))) {
      rainGood++
      rn.push({ id: 'trine', tone: 'good', text: L('Moon–Venus mutual trines: cooler weather, often with rains.', 'चंद्र–शुक्र परस्पर त्रिकोण: तापमान गिरे, प्रायः वर्षा।') })
    }
    if (houseFrom(ve.rashi, mo.rashi) === 7 || [5, 7, 9].includes(houseFrom(sa?.rashi ?? ve.rashi, mo.rashi))) {
      if (nine.some(g => isBen(g) && mo && aspects(g, mo.rashi))) {
        rainGood++
        rn.push({ id: 'mo7ve', tone: 'good', text: L('Moon 7th from Venus or trinal from Saturn with benefic aspect: good rains.', 'शुक्र से 7 या शनि से त्रिकोण चंद्र शुभ दृष्टि सहित: अच्छी वर्षा।') })
      }
    }
  }
  const conj = (a?: GrahaData, b?: GrahaData) => a && b && a.rashi === b.rashi
  if (conj(ve, me) || conj(me, ju) || conj(ju, ve)) {
    rainGood += 2
    rn.push({ id: 'conj-rain', tone: 'good', text: L('Venus–Mercury, Mercury–Jupiter or Jupiter–Venus conjunction: rains.', 'शुक्र–बुध, बुध–गुरु या गुरु–शुक्र युति: वर्षा।') })
  }
  if (conj(ma, sa)) {
    windOnly = true
    rainBad++
    rn.push({ id: 'wind', tone: 'mixed', text: L('Mars–Saturn conjunction: wind but no rains.', 'मंगल–शनि युति: पवन, वर्षा नहीं।') })
  }
  if (!rn.length) rn.push({ id: 'open', tone: 'neutral', text: L('No sharp rain combination from available limbs.', 'उपलब्ध अंगों से कोई तीक्ष्ण वर्षा योग नहीं।') })
  const rainLean: MiscReading['rain']['lean'] =
    windOnly && rainGood === 0 ? 'wind' : rainGood >= rainBad + 2 ? 'good' : rainBad >= rainGood + 2 ? 'poor' : rainGood || rainBad ? 'average' : 'open'

  // ── Birth nak / rashi ──
  const bi = group('birth', t('Birth nakshatra and rashi', 'जन्म नक्षत्र और राशि'))
  const arudha = calcArudha(asc, nine.map(g => ({ id: g.id, rashi: g.rashi })))
  bi.push({ id: 'arudha', tone: 'neutral', text: L(`Arudha Lagna ${S(arudha, lang)}: pointer to birth Lagna.`, `आरूढ़ लग्न ${S(arudha, lang)}: जन्म लग्न संकेत।`) })
  const aspectors = nine.filter(g => aspects(g, arudha) && g.rashi !== arudha)
  const best = strongest(aspectors)
  let janmaRashi: Rashi | null = null
  if (best) {
    const owns = OWN[best.id] ?? []
    const odd = best.rashi % 2 === 1
    janmaRashi = (owns.length === 2 ? (odd ? owns[0] : owns[1]) : owns[0]) ?? null
    bi.push({
      id: 'jr',
      tone: 'neutral',
      text: L(
        `Strongest aspector of Arudha: ${N(best.id, lang)} from ${S(best.rashi, lang)} → birth Moon sign lean ${janmaRashi ? S(janmaRashi, lang) : '—'}.`,
        `आरूढ़ का बलवान दृष्टा: ${N(best.id, lang)} ${S(best.rashi, lang)} से → जन्म चंद्र राशि झुकाव ${janmaRashi ? S(janmaRashi, lang) : '—'}।`,
      ),
    })
  } else {
    const kendraSigns = [1, 4, 7, 10].map(h => signH(h))
    const filled = kendraSigns.map(s => ({ s, n: nine.filter(g => g.rashi === s).length })).sort((a, b) => b.n - a.n)
    janmaRashi = filled[0]?.s ?? arudha
    bi.push({ id: 'jr-k', tone: 'neutral', text: L(`No aspector of Arudha: strongest kendra sign ${S(janmaRashi, lang)} as birth-sign lean.`, `आरूढ़ पर दृष्टा नहीं: बलवान केंद्र राशि ${S(janmaRashi, lang)} जन्म राशि झुकाव।`) })
  }
  const setting = nine.filter(g => house(g) >= 7)
  const rem = (setting.length * 3) % 27
  const rem1 = rem === 0 ? 27 : rem
  const base = mob === 'movable' ? 0 : mob === 'fixed' ? 9 : 18
  const janmaNak = (base + rem1 - 1) % 27
  bi.push({
    id: 'jn',
    tone: 'neutral',
    text: L(
      `Setting planets ${setting.length} × 3 → remainder ${rem1}; count from ${mob === 'movable' ? 'Ashvini' : mob === 'fixed' ? 'Magha' : 'Mula'} → ${NK(janmaNak, lang)}.`,
      `अस्त ग्रह ${setting.length} × 3 → शेष ${rem1}; ${mob === 'movable' ? 'अश्विनी' : mob === 'fixed' ? 'मघा' : 'मूल'} से गिनती → ${NK(janmaNak, lang)}।`,
    ),
  })
  let bodyNak: number | null = null
  if (c.bodyTouch) {
    const row = BODY_NAK.find(b => b.id === c.bodyTouch)
    if (row) {
      bodyNak = row.nak
      bi.push({ id: 'body', tone: 'neutral', text: L(`Body touch (${P(row.label, lang)}): birth nak lean ${NK(row.nak, lang)}.`, `अंग स्पर्श (${P(row.label, lang)}): जन्म नक्षत्र झुकाव ${NK(row.nak, lang)}।`) })
    }
  }

  // ── Method / policy ──
  const mt = group('method', t('Method to achieve the objective', 'उद्देश्य सिद्धि की नीति'))
  const poolHouses = [1, 3, 4, 6, 7, 10, 11]
  const pool = nine.filter(g => poolHouses.includes(house(g)))
  const top = strongest(pool.length ? pool : nine)
  let policy: string | null = null
  let methodPlanet: GrahaId | null = null
  if (top) {
    methodPlanet = top.id
    const hit = POLICY.find(p => p.planets.includes(top.id))
    if (hit) {
      policy = `${P(hit.name, lang)} — ${P(hit.method, lang)}`
      mt.push({
        id: 'pol',
        tone: 'neutral',
        text: L(
          `Strongest in Lagna/kendra/upachaya: ${N(top.id, lang)} → ${P(hit.name, lang)} (${P(hit.method, lang)}). Prefer that weekday or at least its hora.`,
          `लग्न/केंद्र/उपचय में बलवान: ${N(top.id, lang)} → ${P(hit.name, lang)} (${P(hit.method, lang)})। उसी वार या कम से कम उसकी होरा चुनें।`,
        ),
      })
    }
  }
  if (!mt.length) mt.push({ id: 'open', tone: 'neutral', text: L('No clear policy planet in Lagna/kendra/upachaya.', 'लग्न/केंद्र/उपचय में स्पष्ट नीति ग्रह नहीं।') })

  return {
    groups,
    travel: { lean: travelLean, score: travelScore, willGo },
    rumour: { verdict: rumourVerdict },
    prison: { lean: prisonLean, mode },
    rain: { lean: rainLean },
    birth: { arudha, janmaRashi, janmaNak, bodyNak },
    method: { planet: methodPlanet, policy },
    conference: { lean: conferenceLean },
    deva: { wrath, blackMagic },
    grave,
  }
}

// ── Reference sections ────────────────────────────────────────

export interface MiscSection { id: string; title: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface RawSection { id: string; title: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: RawSection[] = [
  {
    id: 'scope', title: t('What this panel covers', 'यह पैनल क्या पढ़ता है'),
    points: [
      t('House-topic snapshot (what from where), misc combos, Deva prashna, travel, conference, rumour, imprisonment, rain, birth nak/rashi, and saam–daam–dand–bhed.', 'भाव–विषय स्नैपशॉट, विविध योग, देव प्रश्न, यात्रा, सम्मेलन, अफवाह, बंदी, वर्षा, जन्म नक्षत्र/राशि, और साम–दाम–दंड–भेद।'),
      t('Analysis is live on the cast chart. Optional inputs: travel direction, rumour tone, body touch.', 'विश्लेषण बनाई कुंडली पर जीवंत है। वैकल्पिक इनपुट: यात्रा दिशा, अफवाह स्वर, अंग स्पर्श।'),
    ],
  },
  {
    id: 'houses', title: t('House-topic snapshot', 'भाव–विषय स्नैपशॉट'),
    points: HOUSE_TOPIC_ROWS.slice(0, 8).map(r =>
      t(`${r.topic.en}: Lagna ${r.h1.en}; 4H ${r.h4.en}; 7H ${r.h7.en}; 10H ${r.h10.en}.`, `${r.topic.hi}: लग्न ${r.h1.hi}; 4 ${r.h4.hi}; 7 ${r.h7.hi}; 10 ${r.h10.hi}।`),
    ).concat([t('Full table is in the Houses tab.', 'पूरी तालिका भाव टैब में है।')]),
  },
  {
    id: 'combos', title: t('Miscellaneous combinations', 'विविध योग'),
    points: MISC_COMBOS.map(c => t(`${c.title.en}: ${c.text.en}`, `${c.title.hi}: ${c.text.hi}`)),
  },
  {
    id: 'deva', title: t('Deva prashna', 'देव प्रश्न'),
    points: [
      t('Benefics on a house strengthen temple significations; malefics weaken them. Badhak + 4th → sthana-devata; badhak/6th on 2/11 → fund misuse.', 'शुभ भाव को पुष्ट करें; पाप दुर्बल। बाधक+चतुर्थ → स्थान देवता; बाधक/षष्ठ 2/11 पर → निधि दुरुपयोग।'),
      t('Black magic: Mars in kendra/Lagna, 6L in Lagna, Ketu in 1/4/10, Mandi+Mars/Saturn patterns, Mars in badhak with 6L on Lagna.', 'अभिचार: मंगल केंद्र/लग्न, षष्ठेश लग्न, केतु 1/4/10, मंदी+मंगल/शनि, बाधक में मंगल व षष्ठेश लग्न पर।'),
      t('Planet×house results (idol broken, lamp oil, food, theft, priests) fire live in Analysis; full house meanings in the Deva tab.', 'ग्रह×भाव फल (मूर्ति क्षति, दीप तेल, भोजन, चोरी, पुजारी) विश्लेषण में जीवंत; भाव अर्थ देव टैब में।'),
      ...DEVA_HOUSES.slice(0, 6).map(d => t(`${d.h}H: ${d.text.en}`, `${d.h} भाव: ${d.text.hi}`)),
    ],
  },
  {
    id: 'travel', title: t('Travel', 'यात्रा'),
    points: [
      t('Prefer movable + shirshodaya + urdhvamukh Lagna; avoid adhomukh, rikta, Moon in 4th, 6L in Lagna, malefic 7th, Gemini/Pisces unless direction matches.', 'चर + शीर्षोदय + ऊर्ध्वमुख लग्न श्रेष्ठ; अधोमुख, रिक्त, चतुर्थ चंद्र, षष्ठेश लग्न, पाप सप्तम, मिथुन/मीन (दिशा मेल बिना) त्यागें।'),
      t('Will-travel: malefic 12th from LL/Moon, afflicted 4th, movable majority, 4↔12 / 8↔9; no-travel: fixed Lagna/4th, benefics in 12th from LL, upachaya benefics.', 'यात्रा होगी: लग्नेश/चंद्र से 12 पाप, पीड़ित चतुर्थ, चर बहुमत, 4↔12 / 8↔9; नहीं: स्थिर लग्न/चतुर्थ, लग्नेश से 12 शुभ, उपचय शुभ।'),
      t('Match weekday, tithi group, dikshula, Yogini, Venus east/west rise, ayana; avoid Vishti and 25th/27th from birth nak; weigh day/night nak thirds.', 'वार, तिथि, दिक्शूल, योगिनी, शुक्र उदय, अयन मिलाएँ; विष्टि और जन्म से 25/27वाँ त्यागें; दिन/रात्रि नक्षत्र तृतीयांश तौलें।'),
    ],
  },
  {
    id: 'conference', title: t('Conference', 'सम्मेलन'),
    points: [
      t('Shirshodaya hopes; dual/fixed stall change; LL in 8th, papa kartari, retro Jupiter and gain-desire Moon hinder lasting consensus.', 'शीर्षोदय आशा; द्वि/स्थिर परिवर्तन रोकें; लग्नेश अष्टम, पाप कर्तरी, वक्री गुरु और लाभ-इच्छु चंद्र स्थायी सहमति रोकें।'),
    ],
  },
  {
    id: 'rumour', title: t('Rumour / suspicion', 'अफवाह / संदेह'),
    points: [
      t('Fixed Lagna → suspicion correct. Retro LL → ignore. Benefic vs malefic influence flips favourable vs harmful rumours. Kendras decide correctness.', 'स्थिर लग्न → संदेह सही। वक्री लग्नेश → अनदेखा। शुभ/पाप प्रभाव अनुकूल/प्रतिकूल अफवाह पलटें। केंद्र शुद्धता तय करें।'),
    ],
  },
  {
    id: 'prison', title: t('Imprisonment', 'बंदी'),
    points: [
      t('Equal hemming (2–12, 5–9, 3–11, 4–10, 6–8); malefic kartari; LL+6L+Saturn; sarpa dreshkona; Saturn on Lagna. Mode from Lagna + malefics in 2/5/9/12.', 'समान घेरा; पाप कर्तरी; लग्नेश+षष्ठेश+शनि; सर्प द्रेष्काण; शनि लग्न पर। रीति लग्न + 2/5/9/12 पाप से।'),
    ],
  },
  {
    id: 'rain', title: t('Rain', 'वर्षा'),
    points: [
      t('Moon/Venus in watery kendras (bright fortnight) with benefic aspects: good rains; malefic aspects: poor; mixed: average. Ve–Me / Me–Ju / Ju–Ve: rain; Ma–Sa: wind only.', 'शुक्ल में जल केंद्र चंद्र/शुक्र शुभ दृष्टि: अच्छी वर्षा; पाप: कम; मिश्र: औसत। शुक्र–बुध/बुध–गुरु/गुरु–शुक्र: वर्षा; मंगल–शनि: केवल पवन।'),
    ],
  },
  {
    id: 'birth', title: t('Birth nakshatra and rashi', 'जन्म नक्षत्र और राशि'),
    points: [
      t('Arudha = birth Lagna pointer. Strongest aspector\'s owned sign (odd/even) = birth Moon sign; else strongest kendra sign.', 'आरूढ़ = जन्म लग्न संकेत। बलवान दृष्टा की स्वराशि (विषम/सम) = जन्म चंद्र राशि; अन्यथा बलवान केंद्र राशि।'),
      t('Birth nak: (setting planets × 3) mod 27, counted from Ashvini/Magha/Mula by Lagna mobility. Body-touch table is in the Birth tab.', 'जन्म नक्षत्र: (अस्त ग्रह × 3) शेष 27, लग्न गति से अश्विनी/मघा/मूल से। अंग-स्पर्श तालिका जन्म टैब में।'),
    ],
  },
  {
    id: 'method', title: t('Saam–daam–dand–bhed', 'साम–दाम–दंड–भेद'),
    points: [
      t('Strongest planet in Lagna, kendras or upachayas: Ju/Ve → saam; Moon → daam; Su/Ma → dand; Me/Sa/Ra → bhed. Act on that weekday or hora.', 'लग्न/केंद्र/उपचय में बलवान: गुरु/शुक्र → साम; चंद्र → दाम; सूर्य/मंगल → दंड; बुध/शनि/राहु → भेद। उसी वार या होरा में करें।'),
    ],
  },
]

export function miscSections(lang: EngineLang = 'en'): MiscSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, lang),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, lang), text: P(r.text, lang) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, lang)) } : {}),
  }))
}

export { HOUSE_TOPIC_ROWS, MISC_COMBOS, DEVA_HOUSES, BODY_NAK, POLICY, TRAVEL_WEEKDAY, DIKSHULA, DIR_LABEL }
export { DEVA_PLANET_RULES, TRAVEL_NAK_GOOD, TRAVEL_NAK_VARAHA } from './prashnaMiscExtra'
