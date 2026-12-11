// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaKarma.ts
//  Karma and evil spirits (docs/research/prashna-karma-extract.md).
//  Reads the cast chart for: past evil/good karmas, dridha vs adridha,
//  past vs present houses, badhak and its kinds (dharma, drishti, sarpa,
//  preta), Mandi pointers, kshudrabhichara hide-place, parent/brahmin
//  curses, afterlife lean, and classical remedy pointers. Every rule is
//  a pointer; the summary tiles are tallies. Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { calcArudha } from './arudhas'
import { chatraLagna } from './prashnaArudhaEssentials'
import { lagnaHora } from './prashnaChildren'
import { mobilityOf } from './prashnaPrinciples'
import { navamshaSign } from './prashnaTheft'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type KarmaTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface KarmaItem { id: string; text: string; tone?: KarmaTone }
export type KarmaGroupId =
  | 'evilPast' | 'firmness' | 'goodPast' | 'pastPresent' | 'badhak'
  | 'dharma' | 'drishti' | 'sarpa' | 'preta' | 'hide' | 'curses' | 'afterlife' | 'remedies'
export interface KarmaGroup { id: KarmaGroupId; title: string; items: KarmaItem[] }

export interface KarmaChart {
  ascRashi: Rashi
  ascDegree: number
  grahas: GrahaData[]
  d9?: Partial<Record<GrahaId, Rashi>>
  /** Sidereal Mandi / Gulika longitude. */
  mandiLon?: number
}

export interface KarmaReading {
  groups: KarmaGroup[]
  pastKarma: 'evil' | 'good' | 'mixed' | 'unclear'
  firmness: 'dridha' | 'adridha' | 'mixed' | 'unclear'
  badha: 'present' | 'none' | 'unclear'
  badhaKind: 'dharma' | 'drishti' | 'sarpa' | 'preta' | 'mixed' | 'none'
  removal: 'easy' | 'hard' | 'impossible' | 'open'
  afterlife: 'heaven' | 'hell' | 'open'
  grave: number
}

const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const lordOf = (r: Rashi): GrahaId => SIGN_LORD[r - 1]
const houseFrom = (from: Rashi, sign: Rashi) => ((sign - from + 12) % 12) + 1
const nth = (from: Rashi, n: number): Rashi => (((from - 1 + n - 1) % 12 + 12) % 12 + 1) as Rashi
const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const BEN_CORE = new Set<GrahaId>(['Ju', 'Ve', 'Me', 'Mo'])
const KENDRA = [1, 4, 7, 10]
const TRIKONA = [1, 5, 9]
const DUSTHA = [6, 8, 12]
const WATER = new Set<Rashi>([4, 8, 12])
/** Badhak house for each rising Lagna. */
const BADHAK_H: Record<Rashi, number> = { 1: 11, 2: 9, 3: 7, 4: 11, 5: 9, 6: 7, 7: 11, 8: 9, 9: 7, 10: 11, 11: 9, 12: 7 }

const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
const list = (ids: GrahaId[], lang: EngineLang) => ids.map(g => N(g, lang)).join(', ')
const signOf = (lon: number): Rashi => ((Math.floor((((lon % 360) + 360) % 360) / 30) % 12) + 1) as Rashi
const degOf = (lon: number) => (((lon % 360) + 360) % 360) % 30
const planetHora = (g: GrahaData) => lagnaHora(g.rashi, g.degree)

export function readKarma(c: KarmaChart, lang: EngineLang = 'en'): KarmaReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const asc = c.ascRashi
  const ascLon = ((c.ascDegree % 360) + 360) % 360
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const house = (g: GrahaData) => houseFrom(asc, g.rashi)
  const su = G.get('Su'), mo = G.get('Mo'), ma = G.get('Ma'), ju = G.get('Ju'), ve = G.get('Ve'), sa = G.get('Sa'), ra = G.get('Ra'), ke = G.get('Ke')
  const elong = su && mo ? Math.min(Math.abs(mo.lonSidereal - su.lonSidereal), 360 - Math.abs(mo.lonSidereal - su.lonSidereal)) : 180
  const isMal = (x: GrahaData): boolean => MALEFIC.has(x.id) || (x.id === 'Me' && nine.some(y => y.rashi === x.rashi && MALEFIC.has(y.id))) || (x.id === 'Mo' && elong < 12)
  const isBen = (x: GrahaData) => !isMal(x)
  const lordH = (h: number) => lordOf(nth(asc, h))
  const gl = (h: number) => G.get(lordH(h))
  const aspects = (g: GrahaData, sign: Rashi) => hasParasharaAspect(g.rashi, g.id, sign)
  const pac = (a: GrahaData, b: GrahaData) => a.id !== b.id && (a.rashi === b.rashi || aspects(a, b.rashi) || aspects(b, a.rashi))
  const related = (a?: GrahaData | null, b?: GrahaData | null) => !!a && !!b && a.id !== b.id && pac(a, b)
  const inH = (h: number) => nine.filter(g => house(g) === h)
  const signH = (h: number) => nth(asc, h)
  const papaKartari = (s: Rashi) => nine.some(x => isMal(x) && x.rashi === nth(s, 12)) && nine.some(x => isMal(x) && x.rashi === nth(s, 2))
  const shubhKartari = (s: Rashi) => nine.some(x => isBen(x) && x.rashi === nth(s, 12)) && nine.some(x => isBen(x) && x.rashi === nth(s, 2))
  const ll = gl(1), l4 = gl(4), l5 = gl(5), l6 = gl(6), l7 = gl(7), l9 = gl(9), l12 = gl(12)

  const arudha = calcArudha(asc, nine.map(g => ({ id: g.id, rashi: g.rashi })))
  const chatra = su ? chatraLagna({ sunRashi: su.rashi, udayaRashi: asc, arudhaRashi: arudha }).chatra : null
  const arudhaLord = G.get(lordOf(arudha))

  const mandiSign = c.mandiLon != null ? signOf(c.mandiLon) : null
  const mandiDeg = c.mandiLon != null ? degOf(c.mandiLon) : null
  const mandiHouse = mandiSign != null ? houseFrom(asc, mandiSign) : null
  const mandiD9 = c.mandiLon != null ? navamshaSign(c.mandiLon) : null
  const groups: KarmaGroup[] = []
  const group = (id: KarmaGroupId, title: T) => { const g: KarmaGroup = { id, title: P(title, lang), items: [] }; groups.push(g); return g.items }
  let evil = 0, good = 0, dridhaN = 0, adridhaN = 0, grave = 0
  const kinds = { dharma: 0, drishti: 0, sarpa: 0, preta: 0 }

  // ── Evil past karmas ──
  const ep = group('evilPast', t('Evil past karmas', 'अशुभ पूर्व कर्म'))
  const evilHits: GrahaData[] = []
  const markEvil = (g: GrahaData, id: string, en: string, h: string, w = 1) => {
    ep.push({ id, tone: 'bad', text: L(en, h) }); evil += w; if (!evilHits.some(x => x.id === g.id && x.rashi === g.rashi)) evilHits.push(g)
  }
  const frames: Array<{ id: string; from: Rashi; label: T }> = [
    { id: 'lagna', from: asc, label: t('Lagna', 'लग्न') },
    { id: 'arudha', from: arudha, label: t('Arudha', 'आरूढ़') },
    ...(mo ? [{ id: 'moon', from: mo.rashi, label: t('Moon', 'चंद्र') }] : []),
    ...(chatra ? [{ id: 'chatra', from: chatra, label: t('Chatra', 'छत्र') }] : []),
  ]
  for (const fr of frames) {
    const hOf = (g: GrahaData) => houseFrom(fr.from, g.rashi)
    const benDust = nine.filter(g => isBen(g) && DUSTHA.includes(hOf(g)))
    const malKT = nine.filter(g => isMal(g) && (KENDRA.includes(hOf(g)) || TRIKONA.includes(hOf(g))))
    if (benDust.length && malKT.length) {
      ep.push({
        id: `evil-${fr.id}`,
        tone: 'bad',
        text: L(
          `From ${P(fr.label, lang)}: benefics in 6/8/12 (${list(benDust.map(x => x.id), lang)}) and malefics in kendras/trikonas (${list(malKT.map(x => x.id), lang)}): evil past karmas.`,
          `${P(fr.label, lang)} से: 6/8/12 में शुभ (${list(benDust.map(x => x.id), lang)}) और केंद्र/त्रिकोण में पाप (${list(malKT.map(x => x.id), lang)}): अशुभ पूर्व कर्म।`,
        ),
      })
      evil += fr.id === 'lagna' ? 2 : 1
      for (const g of [...benDust, ...malKT]) if (!evilHits.some(x => x.id === g.id)) evilHits.push(g)
    }
  }
  for (const [h, kind, kindHi] of [[2, 'vachik (speech)', 'वाचिक (वाणी)'], [5, 'manasik (mind)', 'मानसिक (मन)'], [10, 'kayik (body)', 'कायिक (शरीर)']] as const) {
    const mals = inH(h).filter(isMal)
    if (mals.length) markEvil(mals[0], `mal-${h}`, `Malefic in the ${h}th (${list(mals.map(x => x.id), lang)}): evil ${kind} karmas.`, `${h}वें में पाप (${list(mals.map(x => x.id), lang)}): अशुभ ${kindHi} कर्म।`)
    const lord = gl(h)
    if (lord && isBen(lord) && DUSTHA.includes(house(lord))) {
      markEvil(lord, `lord-${h}-dust`, `Benefic ${h}th lord ${N(lord.id, lang)} in ${house(lord)}: evil ${kind} through lordship.`, `शुभ ${h}वें स्वामी ${N(lord.id, lang)} ${house(lord)}वें में: स्वामित्व से अशुभ ${kindHi}।`)
    }
  }
  if (!ep.length) ep.push({ id: 'none', tone: 'good', text: L('No clear evil-past-karma pattern from Lagna, Arudha, Moon or Chatra.', 'लग्न, आरूढ़, चंद्र या छत्र से स्पष्ट अशुभ पूर्व-कर्म योग नहीं।') })

  // ── Firmness ──
  const fi = group('firmness', t('Dridha or adridha', 'दृढ़ या अदृढ़'))
  for (const g of evilHits) {
    const inMoonSign = g.rashi === 4
    const inSunSign = g.rashi === 5
    const hora = planetHora(g)
    if (inMoonSign || hora === 'Mo') {
      fi.push({ id: `dri-${g.id}`, tone: 'bad', text: L(`${N(g.id, lang)} (evil indicator) in the Moon's ${inMoonSign ? 'sign' : 'hora'}: leans to dridha (firm) karmas.`, `${N(g.id, lang)} (अशुभ संकेतक) चंद्र की ${inMoonSign ? 'राशि' : 'होरा'} में: दृढ़ कर्म की ओर।`) })
      dridhaN++
    } else if (inSunSign || hora === 'Su') {
      fi.push({ id: `adr-${g.id}`, tone: 'mixed', text: L(`${N(g.id, lang)} (evil indicator) in the Sun's ${inSunSign ? 'sign' : 'hora'}: leans to adridha (softenable) karmas.`, `${N(g.id, lang)} (अशुभ संकेतक) सूर्य की ${inSunSign ? 'राशि' : 'होरा'} में: अदृढ़ (सुलभ) कर्म की ओर।`) })
      adridhaN++
    }
  }
  const moonHoraN = nine.filter(g => planetHora(g) === 'Mo').length
  const sunHoraN = nine.filter(g => planetHora(g) === 'Su').length
  if (moonHoraN > sunHoraN) { fi.push({ id: 'hora-maj-mo', tone: 'bad', text: L(`Majority of planets in the Moon's hora (${moonHoraN} vs ${sunHoraN}): generally dridha karmas.`, `अधिकांश ग्रह चंद्र होरा में (${moonHoraN} बनाम ${sunHoraN}): सामान्यतः दृढ़ कर्म।`) }); dridhaN++ }
  else if (sunHoraN > moonHoraN) { fi.push({ id: 'hora-maj-su', tone: 'mixed', text: L(`Majority of planets in the Sun's hora (${sunHoraN} vs ${moonHoraN}): generally adridha karmas.`, `अधिकांश ग्रह सूर्य होरा में (${sunHoraN} बनाम ${moonHoraN}): सामान्यतः अदृढ़ कर्म।`) }); adridhaN++ }
  if (!fi.length) fi.push({ id: 'none', tone: 'neutral', text: L('No firmness pointer from the evil indicators.', 'अशुभ संकेतकों से दृढ़/अदृढ़ संकेत नहीं।') })

  // ── Good past karmas ──
  const gp = group('goodPast', t('Good past karmas', 'शुभ पूर्व कर्म'))
  const benKT = nine.filter(g => isBen(g) && (KENDRA.includes(house(g)) || TRIKONA.includes(house(g))))
  const malDust = nine.filter(g => isMal(g) && DUSTHA.includes(house(g)))
  if (benKT.length && malDust.length) {
    gp.push({ id: 'good-lagna', tone: 'good', text: L(`Benefics in kendras/trikonas (${list(benKT.map(x => x.id), lang)}) and malefics in 6/8/12 (${list(malDust.map(x => x.id), lang)}): good past karmas.`, `केंद्र/त्रिकोण में शुभ (${list(benKT.map(x => x.id), lang)}) और 6/8/12 में पाप (${list(malDust.map(x => x.id), lang)}): शुभ पूर्व कर्म।`) })
    good += 2
  }
  for (const [h, kind, kindHi] of [[2, 'vachik', 'वाचिक'], [5, 'manasik', 'मानसिक'], [10, 'kayik', 'कायिक']] as const) {
    const lord = gl(h)
    if (lord && isBen(lord) && (KENDRA.includes(house(lord)) || TRIKONA.includes(house(lord)))) {
      gp.push({ id: `good-lord-${h}`, tone: 'good', text: L(`Benefic ${h}th lord ${N(lord.id, lang)} in a kendra/trikona: good ${kind} karmas.`, `शुभ ${h}वें स्वामी ${N(lord.id, lang)} केंद्र/त्रिकोण में: शुभ ${kindHi} कर्म।`) })
      good++
    }
  }
  if (!gp.length) gp.push({ id: 'none', tone: 'neutral', text: L('No clear good-past-karma pattern.', 'स्पष्ट शुभ पूर्व-कर्म योग नहीं।') })

  // ── Past vs present ──
  const pp = group('pastPresent', t('Past and present on this chart', 'इस कुंडली पर भूत और वर्तमान'))
  const mal5 = inH(5).filter(isMal), ben5 = inH(5).filter(isBen)
  const mal9 = inH(9).filter(isMal), ben9 = inH(9).filter(isBen)
  pp.push({ id: 'houses', tone: 'neutral', text: L('On the prashna alone: the 5th shows past karmas, the 9th present (some reverse this).', 'केवल प्रश्न पर: पंचम पूर्व कर्म, नवम वर्तमान (कुछ इसे उल्टा मानें)।') })
  if (mal5.length) { pp.push({ id: 'past-mal', tone: 'bad', text: L(`Malefics in the 5th (${list(mal5.map(x => x.id), lang)}): past karmas under pressure.`, `पंचम में पाप (${list(mal5.map(x => x.id), lang)}): पूर्व कर्म दबाव में।`) }); evil++ }
  if (ben5.length && !mal5.length) { pp.push({ id: 'past-ben', tone: 'good', text: L(`Benefics in the 5th (${list(ben5.map(x => x.id), lang)}): past punya supported.`, `पंचम में शुभ (${list(ben5.map(x => x.id), lang)}): पूर्व पुण्य समर्थित।`) }); good++ }
  if (mal9.length) { pp.push({ id: 'pres-mal', tone: 'bad', text: L(`Malefics in the 9th (${list(mal9.map(x => x.id), lang)}): present karmas strained.`, `नवम में पाप (${list(mal9.map(x => x.id), lang)}): वर्तमान कर्म तनावपूर्ण।`) }); evil++ }
  if (ben9.length && !mal9.length) { pp.push({ id: 'pres-ben', tone: 'good', text: L(`Benefics in the 9th (${list(ben9.map(x => x.id), lang)}): present karmas supportive.`, `नवम में शुभ (${list(ben9.map(x => x.id), lang)}): वर्तमान कर्म सहायक।`) }); good++ }
  if (l5 && isMal(l5) && DUSTHA.includes(house(l5))) pp.push({ id: 'l5-dust', tone: 'bad', text: L(`5th lord ${N(l5.id, lang)} in ${house(l5)}: past punya under strain.`, `पंचमेश ${N(l5.id, lang)} ${house(l5)}वें में: पूर्व पुण्य दबाव में।`) })
  if (l9 && isMal(l9) && DUSTHA.includes(house(l9))) pp.push({ id: 'l9-dust', tone: 'mixed', text: L(`9th lord ${N(l9.id, lang)} in ${house(l9)}: present path is obstructed.`, `नवमेश ${N(l9.id, lang)} ${house(l9)}वें में: वर्तमान मार्ग बाधित।`) })
  pp.push({ id: 'birth-note', tone: 'neutral', text: L('With a birth chart: good natal dasha + unfavourable prashna softens results, and the reverse; tally both before speaking.', 'जन्म कुंडली सहित: शुभ दशा + प्रतिकूल प्रश्न फल हल्का करे, और उल्टा; बोलने से पहले दोनों मिलाएँ।') })

  // ── Badhak ──
  const bh = group('badhak', t('Badhak (obstacle house)', 'बाधक (बाधा भाव)'))
  const badH = BADHAK_H[asc]
  const badSign = signH(badH)
  const badLordId = lordOf(badSign)
  const badLord = G.get(badLordId)
  const inBad = inH(badH)
  const aspectBad = nine.filter(g => aspects(g, badSign) && house(g) !== badH)
  bh.push({ id: 'table', tone: 'neutral', text: L(`For ${S(asc, lang)} Lagna: badhak is the ${badH}th (${S(badSign, lang)}), lord ${N(badLordId, lang)}.`, `${S(asc, lang)} लग्न हेतु: बाधक ${badH}वाँ (${S(badSign, lang)}), स्वामी ${N(badLordId, lang)}।`) })
  bh.push({ id: 'intensity', tone: 'neutral', text: L('Intensity order: badhak lord, then planets in the badhak house, then those that aspect it.', 'तीव्रता क्रम: बाधकेश, फिर बाधक भाव के ग्रह, फिर दृष्टि देने वाले।') })
  if (badLord) bh.push({ id: 'lord-place', tone: badLord && DUSTHA.includes(house(badLord)) ? 'bad' : 'neutral', text: L(`Badhak lord ${N(badLord.id, lang)} in the ${house(badLord)}th.`, `बाधकेश ${N(badLord.id, lang)} ${house(badLord)}वें में।`) })
  if (inBad.length) bh.push({ id: 'occupants', tone: inBad.some(isMal) ? 'bad' : 'mixed', text: L(`In the badhak house: ${list(inBad.map(x => x.id), lang)}.`, `बाधक भाव में: ${list(inBad.map(x => x.id), lang)}।`) })
  if (aspectBad.length) bh.push({ id: 'aspectors', tone: 'mixed', text: L(`Aspecting the badhak: ${list(aspectBad.map(x => x.id), lang)}.`, `बाधक पर दृष्टि: ${list(aspectBad.map(x => x.id), lang)}।`) })

  let removal: KarmaReading['removal'] = 'open'
  if (badLord) {
    const m = mobilityOf(badLord.rashi)
    removal = m === 'movable' ? 'easy' : m === 'dual' ? 'hard' : 'impossible'
    bh.push({
      id: 'removal',
      tone: removal === 'easy' ? 'good' : removal === 'hard' ? 'mixed' : 'bad',
      text: L(
        `Badhak lord in a ${m} sign: removal of the badha is ${removal === 'easy' ? 'easy' : removal === 'hard' ? 'difficult' : 'not indicated'}.`,
        `बाधकेश ${m === 'movable' ? 'चर' : m === 'dual' ? 'द्विस्वभाव' : 'स्थिर'} राशि में: बाधा निवृत्ति ${removal === 'easy' ? 'सरल' : removal === 'hard' ? 'कठिन' : 'संकेतित नहीं'}।`,
      ),
    })
  }

  // ── Dharma badha ──
  const dh = group('dharma', t('Dharma badha (divine wrath)', 'धर्म बाधा (दैवी कोप)'))
  if (badLord && DUSTHA.includes(house(badLord))) {
    dh.push({ id: 'lord-dust', tone: 'bad', text: L(`Badhak lord ${N(badLord.id, lang)} in ${house(badLord)}: divine wrath from the deity linked to that planet.`, `बाधकेश ${N(badLord.id, lang)} ${house(badLord)}वें में: उस ग्रह से जुड़े देवता का दैवी कोप।`) })
    kinds.dharma++; grave++
    const twelfthFromBad = nth(badLord.rashi, 12)
    if (inH(houseFrom(asc, twelfthFromBad)).some(isMal) || nine.some(g => isMal(g) && g.rashi === twelfthFromBad)) {
      dh.push({ id: 'idol', tone: 'bad', text: L('Malefic in the 12th from the badhak planet (or the Sun): displeasure from damage or neglect of the deity\'s idol.', 'बाधक ग्रह (या सूर्य) से 12वें में पाप: मूर्ति की हानि या उपेक्षा से अप्रसन्नता।') })
      grave++
    }
    if ([ma, sa, ra].some(x => x && related(x, badLord)) || (mandiSign != null && (mandiSign === badLord.rashi || aspects(badLord, mandiSign)))) {
      dh.push({ id: 'temple', tone: 'bad', text: L('Mandi, Rahu, Saturn or Mars with the badhak planet: further strain around the shrine (contamination, discord).', 'बाधक ग्रह के साथ मांदी, राहु, शनि या मंगल: मंदिर/स्थान पर और तनाव (अपवित्रता, कलह)।') })
    }
  }
  if ((l4 && house(l4) === badH) || (badLord && house(badLord) === 4) || (l4 && badLord && related(l4, badLord))) {
    dh.push({ id: '4-link', tone: 'bad', text: L('Badhak linked with the 4th or its lord: wrath tied to the deity of the 4th lord.', 'बाधक चौथे या चतुर्थेश से जुड़ा: चतुर्थेश के देवता से जुड़ा कोप।') })
    kinds.dharma++
  }
  if (!dh.length) dh.push({ id: 'none', tone: 'good', text: L('No dharma-badha combination.', 'धर्म-बाधा योग नहीं।') })

  // ── Drishti badha ──
  const dr = group('drishti', t('Drishti badha', 'दृष्टि बाधा'))
  if (badLord && (aspects(badLord, asc) || (ll && (aspects(badLord, ll.rashi) || pac(badLord, ll))) || aspects(badLord, arudha) || (arudhaLord && (aspects(badLord, arudhaLord.rashi) || pac(badLord, arudhaLord))))) {
    dr.push({ id: 'aspect-lagna', tone: 'bad', text: L('Badhak lord aspects Lagna, Lagna lord, Arudha or Arudha lord: drishti badha.', 'बाधकेश लग्न, लग्नेश, आरूढ़ या आरूढ़ेश पर दृष्टि: दृष्टि बाधा।') })
    kinds.drishti++
  }
  if (l7 && (house(l7) === badH || (badLord && (pac(l7, badLord) || aspects(l7, badLord.rashi) || aspects(badLord, l7.rashi))))) {
    dr.push({ id: '7-link', tone: 'bad', text: L('7th lord in the badhak house, or tied to the badhak lord: drishti badha.', 'सप्तमेश बाधक भाव में, या बाधकेश से जुड़ा: दृष्टि बाधा।') })
    kinds.drishti++
  }
  if (!dr.length) dr.push({ id: 'none', tone: 'good', text: L('No drishti-badha combination.', 'दृष्टि-बाधा योग नहीं।') })

  // ── Sarpa ──
  const sp = group('sarpa', t('Sarpa badha', 'सर्प बाधा'))
  if ((asc === 3 || asc === 6) && ju && DUSTHA.includes(house(ju)) && badLordId === 'Ju') {
    sp.push({ id: 'ju-dust', tone: 'bad', text: L(`Gemini/Virgo with Jupiter (badhak) in ${house(ju)}: wrath of serpents.`, `मिथुन/कन्या, गुरु (बाधक) ${house(ju)}वें में: सर्पों का कोप।`) })
    kinds.sarpa++; grave++
    if (ra && (pac(ra, ju) || aspects(ra, ju.rashi) || aspects(ju, ra.rashi))) {
      sp.push({ id: 'ra-ju', tone: 'bad', text: L('Rahu joins or aspects Jupiter: serpent wrath is stronger.', 'राहु गुरु से युति या दृष्टि: सर्प कोप प्रबल।') })
      grave++
    }
  }
  if (!sp.length) sp.push({ id: 'none', tone: 'good', text: L('No sarpa-badha combination.', 'सर्प-बाधा योग नहीं।') })

  // ── Preta ──
  const pr = group('preta', t('Preta badha (spirits, black magic)', 'प्रेत बाधा (प्रेत, अभिचार)'))
  const pretaLink =
    (!!ll && (house(ll) === 6 || (l6 && related(ll, l6)) || [ma, sa, ke].some(x => x && related(ll, x))))
    || [ma, sa, ke].some(x => x && (house(x) === 1 || aspects(x, asc)))
    || (!!arudhaLord && (houseFrom(asc, arudhaLord.rashi) === 6 || (l6 && related(arudhaLord, l6)) || [ma, sa, ke].some(x => x && related(arudhaLord, x))))
    || [ma, sa, ke].some(x => x && (x.rashi === arudha || aspects(x, arudha)))
  const mandiHot = mandiHouse != null && (mandiHouse === badH || DUSTHA.includes(mandiHouse) || TRIKONA.includes(mandiHouse))
  if (mandiHot) {
    pr.push({ id: 'mandi-place', tone: 'bad', text: L(`Mandi in the ${mandiHouse}th (badhak / dusthana / trikona): preta badha is indicated.`, `मांदी ${mandiHouse}वें में (बाधक / दुःस्थान / त्रिकोण): प्रेत बाधा संकेतित।`) })
    kinds.preta++; grave++
  } else if (pretaLink) {
    pr.push({ id: 'link', tone: 'mixed', text: L('Lagna / Arudha tied to the 6th, Mars, Saturn or Ketu: watch for preta badha; Mandi would confirm.', 'लग्न / आरूढ़ छठे, मंगल, शनि या केतु से जुड़े: प्रेत बाधा देखें; मांदी पुष्टि करे।') })
    kinds.preta++
  }
  if (mandiSign != null && mandiD9 != null) {
    const withMa = ma && (ma.rashi === mandiSign || aspects(ma, mandiSign) || mandiD9 === ma.rashi || (c.d9?.Ma === mandiD9))
    const withSa = sa && (sa.rashi === mandiSign || aspects(sa, mandiSign))
    const withRa = ra && (ra.rashi === mandiSign || aspects(ra, mandiSign))
    if (withMa || mandiD9 === 1 || mandiD9 === 8) pr.push({ id: 'death-ma', tone: 'bad', text: L('Mandi in Mars\' sign or navamsha: unnatural death in a past life is read.', 'मांदी मंगल की राशि या नवांश में: पूर्व जन्म में अकाल मृत्यु पढ़ी जाए।') })
    if (withSa) pr.push({ id: 'death-sa', tone: 'bad', text: L('Mandi with Saturn: death amid poverty and suffering.', 'मांदी शनि सहित: दरिद्रता और कष्ट में मृत्यु।') })
    if (withRa) pr.push({ id: 'death-ra', tone: 'bad', text: L('Mandi with Rahu: death by poison or snake-bite.', 'मांदी राहु सहित: विष या सर्पदंश से मृत्यु।') })
    if (WATER.has(mandiSign)) pr.push({ id: 'death-water', tone: 'bad', text: L('Mandi in a watery sign: death by drowning.', 'मांदी जल राशि में: डूबने से मृत्यु।') })
    const mandiMal = nine.some(g => isMal(g) && (g.rashi === mandiSign || aspects(g, mandiSign)))
    const mandiBen = nine.some(g => BEN_CORE.has(g.id) && isBen(g) && (g.rashi === mandiSign || aspects(g, mandiSign)))
    if (mandiMal && !mandiBen) pr.push({ id: 'unnatural', tone: 'bad', text: L('Mandi under malefics: unnatural death.', 'मांदी पाप प्रभाव में: अकाल मृत्यु।') })
    else if (mandiBen && !mandiMal) pr.push({ id: 'natural', tone: 'mixed', text: L('Mandi under benefics: natural death in the past life.', 'मांदी शुभ प्रभाव में: पूर्व जन्म में स्वाभाविक मृत्यु।') })
    const sexOdd = mandiSign % 2 === 1
    pr.push({ id: 'sex', tone: 'neutral', text: L(`Mandi in an ${sexOdd ? 'odd' : 'even'} sign: ${sexOdd ? 'male' : 'female'} in that past life (navamsha ${mandiD9 % 2 === 1 ? 'odd' : 'even'}).`, `मांदी ${sexOdd ? 'विषम' : 'सम'} राशि में: उस पूर्व जन्म में ${sexOdd ? 'पुरुष' : 'स्त्री'} (नवांश ${mandiD9 % 2 === 1 ? 'विषम' : 'सम'})।`) })
    const mobM = mobilityOf(mandiSign)
    pr.push({ id: 'when', tone: 'neutral', text: L(`Mandi in a ${mobM} sign: death ${mobM === 'movable' ? 'long ago' : mobM === 'fixed' ? 'recently' : 'in between'}.`, `मांदी ${mobM === 'movable' ? 'चर' : mobM === 'fixed' ? 'स्थिर' : 'द्विस्वभाव'} राशि में: मृत्यु ${mobM === 'movable' ? 'बहुत पहले' : mobM === 'fixed' ? 'हाल ही में' : 'मध्य काल में'}।`) })
    if (mandiHouse === 4 || (l4 && l4.rashi === mandiSign)) pr.push({ id: 'family', tone: 'mixed', text: L('Mandi in the 4th or with the 4th lord: preta tied to the family or household.', 'मांदी चौथे में या चतुर्थेश सहित: परिवार/गृह से जुड़ा प्रेत।') })
    if (mandiDeg != null) {
      const age = mandiDeg < 10 ? L('infant / child', 'शिशु / बाल') : mandiDeg < 20 ? L('youth / mid-life', 'युवा / मध्यावस्था') : L('advanced age', 'वृद्धावस्था')
      pr.push({ id: 'age', tone: 'neutral', text: L(`Mandi at ${mandiDeg.toFixed(1)}°: age at death leans ${age}.`, `मांदी ${mandiDeg.toFixed(1)}° पर: मृत्यु आयु ${age} की ओर।`) })
    }
    const casteLord = lordOf(mandiSign)
    const caste = (['Ju', 'Ve'] as GrahaId[]).includes(casteLord) ? t('brahmin', 'ब्राह्मण')
      : (['Su', 'Ma'] as GrahaId[]).includes(casteLord) ? t('kshatriya', 'क्षत्रिय')
        : (['Mo', 'Me'] as GrahaId[]).includes(casteLord) ? t('vaishya', 'वैश्य')
          : t('shudra', 'शूद्र')
    pr.push({ id: 'caste', tone: 'neutral', text: L(`From Mandi's sign lord ${N(casteLord, lang)}: past-life station read as ${P(caste, lang)}.`, `मांदी राशि स्वामी ${N(casteLord, lang)} से: पूर्व जन्म स्थिति ${P(caste, lang)} पढ़ी जाए।`) })
  } else if (!pr.length) {
    pr.push({ id: 'no-mandi', tone: 'neutral', text: L('Mandi not available on this chart; preta detail rules are skipped.', 'इस कुंडली पर मांदी उपलब्ध नहीं; प्रेत विवरण नियम छोड़े गए।') })
  }
  if (badLord && isBen(badLord) && (kinds.preta || mandiHot)) {
    pr.push({ id: 'maha', tone: 'mixed', text: L('Badhak lord is a benefic: mahabhichara (stronger ritual harm) is the chapter\'s label.', 'बाधकेश शुभ: अध्याय इसे महाभिचार कहे।') })
  } else if (kinds.preta || mandiHot) {
    pr.push({ id: 'kshudra', tone: 'mixed', text: L('Hidden articles near the home are read as kshudrabhichara when Mandi confirms preta badha.', 'गृह के निकट छिपी वस्तुएँ क्षुद्राभिचार पढ़ी जाएँ जब मांदी प्रेत बाधा पुष्टि करे।') })
  }
  if (!pr.filter(i => i.id !== 'no-mandi').length && !kinds.preta) {
    if (!pr.length) pr.push({ id: 'none', tone: 'good', text: L('No preta-badha combination.', 'प्रेत-बाधा योग नहीं।') })
  }

  // ── Hide place ──
  const hd = group('hide', t('Where articles may be hidden', 'वस्तुएँ कहाँ छिपी हों'))
  if (mandiSign != null && mandiHouse != null && sa) {
    const mandiFrom = (from: Rashi) => houseFrom(from, mandiSign)
    const kendraFromAL = KENDRA.includes(mandiFrom(asc)) || KENDRA.includes(mandiFrom(arudha)) || (mo && KENDRA.includes(mandiFrom(mo.rashi)))
    const saOn = sa.rashi === mandiSign || aspects(sa, mandiSign)
    if (kendraFromAL && saOn) hd.push({ id: 'in-house', tone: 'mixed', text: L('Mandi in a kendra from Lagna, Arudha or Moon under Saturn: within the house.', 'लग्न/आरूढ़/चंद्र से केंद्र में मांदी शनि प्रभाव में: घर के भीतर।') })
    if (mandiHouse === 4) hd.push({ id: 'h4', tone: 'mixed', text: L(WATER.has(mandiSign) ? 'Mandi in the 4th in a watery sign: in a well or tank.' : 'Mandi in the 4th: buried underground.', WATER.has(mandiSign) ? 'चौथे जल राशि में मांदी: कुएँ या तालाब में।' : 'चौथे में मांदी: भूमि में गाड़ी हुई।') })
    if (sa && ra && (sa.rashi === mandiSign || aspects(sa, mandiSign)) && (ra.rashi === mandiSign || aspects(ra, mandiSign))) {
      hd.push({ id: 'snake', tone: 'mixed', text: L('Mandi with Saturn and Rahu: near a snake park or anthill.', 'मांदी शनि और राहु सहित: सर्प स्थल या वाम्मी के निकट।') })
    }
    if ((sa && (sa.rashi === mandiSign || aspects(sa, mandiSign))) || (su && (su.rashi === mandiSign || aspects(su, mandiSign)))) {
      if (!hd.some(i => i.id === 'snake')) hd.push({ id: 'tree', tone: 'mixed', text: L('Mandi with Saturn or the Sun: on a tree.', 'मांदी शनि या सूर्य सहित: वृक्ष पर।') })
    }
    if (ma && (ma.rashi === mandiSign || aspects(ma, mandiSign))) hd.push({ id: 'open', tone: 'mixed', text: L('Mandi with Mars: in an open area.', 'मांदी मंगल सहित: खुले क्षेत्र में।') })
    if (ju && (ju.rashi === mandiSign || aspects(ju, mandiSign))) hd.push({ id: 'home', tone: 'mixed', text: L('Mandi with Jupiter: in the house.', 'मांदी गुरु सहित: घर में।') })
    if (ve && (ve.rashi === mandiSign || aspects(ve, mandiSign))) hd.push({ id: 'room', tone: 'mixed', text: L('Mandi with Venus: in a bedroom or living room.', 'मांदी शुक्र सहित: शयन या बैठक कक्ष में।') })
    hd.push({ id: 'dir', tone: 'neutral', text: L('Refine place from Mandi\'s sign nature and the direction of the navamsha lord of the planet with Mandi; clear by ritual and purify the spot.', 'स्थान मांदी राशि स्वभाव और मांदी-युक्त ग्रह के नवांशेश की दिशा से सूक्ष्म करें; विधि से हटाएँ और स्थान शुद्ध करें।') })
  }
  if (!hd.length) hd.push({ id: 'none', tone: 'neutral', text: L(mandiSign == null ? 'Mandi not available; hide-place rules skipped.' : 'No hide-place combination.', mandiSign == null ? 'मांदी उपलब्ध नहीं; छिपाने-स्थान नियम छोड़े।' : 'छिपाने-स्थान योग नहीं।') })

  // ── Curses ──
  const cu = group('curses', t('Curses (shrapa)', 'शाप'))
  const suD9 = c.d9?.Su ?? (su ? navamshaSign(su.lonSidereal) : null)
  const moD9 = c.d9?.Mo ?? (mo ? navamshaSign(mo.lonSidereal) : null)
  if (su && house(su) === badH && (lordOf(su.rashi) === 'Ma' || (suD9 != null && lordOf(suD9) === 'Ma'))) {
    cu.push({ id: 'pitra', tone: 'bad', text: L('Sun in the badhak in Mars\' sign or navamsha: pitra shrapa (father\'s curse).', 'बाधक में सूर्य मंगल की राशि या नवांश में: पितृ शाप।') }); grave++
  }
  if (nine.some(g => isMal(g) && g.rashi === 5)) {
    cu.push({ id: 'pitra-leo', tone: 'bad', text: L('A malefic in Leo: pitra shrapa is also read.', 'सिंह में पाप: पितृ शाप भी पढ़ा जाए।') })
  }
  if (mo && house(mo) === badH && (lordOf(mo.rashi) === 'Ma' || (moD9 != null && lordOf(moD9) === 'Ma'))) {
    cu.push({ id: 'matra', tone: 'bad', text: L('Moon in the badhak in Mars\' sign or navamsha: matra shrapa (mother\'s curse).', 'बाधक में चंद्र मंगल की राशि या नवांश में: मातृ शाप।') }); grave++
  }
  if (nine.some(g => isMal(g) && g.rashi === 4)) {
    cu.push({ id: 'matra-can', tone: 'bad', text: L('A malefic in Cancer: matra shrapa is also read.', 'कर्क में पाप: मातृ शाप भी पढ़ा जाए।') })
  }
  if (ju && house(ju) === badH) {
    cu.push({ id: 'brahmin', tone: 'bad', text: L('Jupiter in the badhak: shrapa of brahmins.', 'बाधक में गुरु: ब्राह्मणों का शाप।') }); grave++
  }
  if (ma && house(ma) === badH) {
    cu.push({ id: 'severe', tone: 'bad', text: L('Mars in the badhak: the curse is read as very severe.', 'बाधक में मंगल: शाप अत्यंत गंभीर पढ़ा जाए।') }); grave++
  }
  if (!cu.length) cu.push({ id: 'none', tone: 'good', text: L('No parent or brahmin curse combination.', 'माता-पिता या ब्राह्मण शाप योग नहीं।') })
  else cu.push({ id: 'care', tone: 'neutral', text: L('Counsel: care for living parents; for the departed, due shraddha with reverence; never announce a curse alone.', 'परामर्श: जीवित माता-पिता की सेवा; दिवंगत हेतु श्रद्धापूर्वक श्राद्ध; अकेले शाप की घोषणा न करें।') })

  // ── Afterlife ──
  const af = group('afterlife', t('Hell or heaven after death', 'मृत्यु के बाद नरक या स्वर्ग'))
  let afterlife: KarmaReading['afterlife'] = 'open'
  const h12 = signH(12)
  const mal12 = inH(12).filter(isMal), ben12 = inH(12).filter(isBen)
  if ((mal12.length || (l12 && isMal(l12))) && l12 && papaKartari(l12.rashi)) {
    af.push({ id: 'hell', tone: 'bad', text: L('12th afflicted and 12th lord in papa-kartari: the chapter leans to hell to exhaust evil karmas.', 'द्वादश पीड़ित और द्वादशेश पाप-कर्तरी में: अध्याय अशुभ कर्म क्षय हेतु नरक की ओर झुके।') })
    afterlife = 'hell'; grave++
  } else if ((ben12.length || (l12 && isBen(l12))) && l12 && shubhKartari(l12.rashi)) {
    af.push({ id: 'heaven', tone: 'good', text: L('12th and 12th lord with benefics and shubha-kartari: leans to heaven.', 'द्वादश और द्वादशेश शुभ सहित, शुभ-कर्तरी: स्वर्ग की ओर।') })
    afterlife = 'heaven'
  } else {
    af.push({ id: 'open', tone: 'neutral', text: L('Read 5th and 9th with the 12th and its lord for afterlife lean; no sharp yoga here.', 'परलोक झुकाव हेतु पंचम–नवम के साथ द्वादश और द्वादशेश पढ़ें; यहाँ तीक्ष्ण योग नहीं।') })
  }

  // ── Remedies ──
  const rm = group('remedies', t('Remedy pointers', 'उपाय संकेत'))
  const houseRemedy: Record<number, T> = {
    1: t('Give one\'s own image (pratibimba) in charity', 'प्रतिबिम्ब दान'),
    2: t('Appropriate mantras of the deity', 'देवता के उपयुक्त मंत्र'),
    3: t('Worship of the deity', 'देवता की उपासना'),
    4: t('Building a temple, rest-house or similar service', 'मंदिर, धर्मशाला आदि सेवा'),
    5: t('Charity by feeding', 'भोजन दान'),
    6: t('Traditional sacrificial offerings (bali) as counselled locally', 'स्थानीय परंपरा अनुसार बलि/हविष'),
    7: t('Dance / natya before the deity', 'देवता के सम्मुख नृत्य'),
    8: t('Traditional sacrificial offerings (bali) as counselled locally', 'स्थानीय परंपरा अनुसार बलि/हविष'),
    9: t('Worship and invocation of God', 'ईश्वर की उपासना और आह्वान'),
    10: t('Offering linked to ivory in the classical list (use a lawful substitute)', 'शास्त्रोक्त गजदंत-दान (विधि सम्मत विकल्प लें)'),
    11: t('Religious austerities', 'धार्मिक तप'),
    12: t('No special remedy required for this house placement', 'इस भाव स्थिति हेतु विशेष उपाय आवश्यक नहीं'),
  }
  if (badLord) {
    const h = house(badLord)
    rm.push({ id: 'by-house', tone: 'neutral', text: L(`Badhak planet in the ${h}th: ${P(houseRemedy[h], lang)}.`, `बाधक ग्रह ${h}वें में: ${P(houseRemedy[h], lang)}।`) })
  }
  const planetRemedy: Partial<Record<GrahaId, T>> = {
    Su: t('Worship of the deity', 'देवता की उपासना'),
    Mo: t('Distribution of water, rice, milk, kheer', 'जल, चावल, दूध, खीर वितरण'),
    Ma: t('Sacrificial offerings as per tradition', 'परंपरा अनुसार हविष/बलि'),
    Me: t('Dance or natya', 'नृत्य'),
    Ju: t('Food offerings to brahmins or the poor', 'ब्राह्मणों या दरिद्रों को अन्न'),
    Ve: t('Food offerings to the many', 'जनसामान्य को अन्न'),
    Sa: t('Offerings to the underserved', 'वंचितों को दान'),
  }
  if (badLord && planetRemedy[badLord.id]) {
    rm.push({ id: 'by-planet', tone: 'neutral', text: L(`For badhak planet ${N(badLord.id, lang)}: ${P(planetRemedy[badLord.id]!, lang)}.`, `बाधक ग्रह ${N(badLord.id, lang)} हेतु: ${P(planetRemedy[badLord.id]!, lang)}।`) })
  }
  rm.push({ id: 'sattwa', tone: 'good', text: L('Best general counsel: sattvik thought, action and food; compassion; blessings of elders and teachers.', 'सर्वोत्तम सामान्य परामर्श: सात्त्विक विचार, कर्म और आहार; करुणा; गुरु-जनों का आशीर्वाद।') })
  rm.push({ id: 'frame', tone: 'neutral', text: L(
    `From Lagna: charities for curses of hatred. From Arudha: feed brahmins. From the Moon: charity to the needy (black magic / enemy harm). From Chatra: worship of the deity of the planet.`,
    `लग्न से: द्वेष-शाप हेतु दान। आरूढ़ से: ब्राह्मण भोजन। चंद्र से: जरूरतमंदों को दान (अभिचार / शत्रु हानि)। छत्र से: ग्रह-देवता की उपासना।`,
  ) })
  if (dridhaN > adridhaN + 1) rm.push({ id: 'dridha-note', tone: 'bad', text: L('With dridha manasik lean, propitiation seldom softens the result; speak carefully.', 'दृढ़ मानसिक झुकाव पर उपाय प्रायः फल न नरम करे; सावधानी से बोलें।') })

  const pastKarma: KarmaReading['pastKarma'] =
    evil >= good + 2 ? 'evil' : good >= evil + 2 ? 'good' : (evil > 0 && good > 0) || Math.abs(evil - good) <= 1 && (evil + good) > 0 ? 'mixed' : 'unclear'
  const firmness: KarmaReading['firmness'] =
    dridhaN >= adridhaN + 2 ? 'dridha' : adridhaN >= dridhaN + 2 ? 'adridha' : (dridhaN + adridhaN) > 0 ? 'mixed' : 'unclear'
  const kindEntries = (Object.entries(kinds) as Array<[keyof typeof kinds, number]>).filter(([, n]) => n > 0)
  const badha: KarmaReading['badha'] = kindEntries.length ? 'present' : (inBad.length || (badLord && DUSTHA.includes(house(badLord)))) ? 'unclear' : 'none'
  const badhaKind: KarmaReading['badhaKind'] =
    kindEntries.length === 0 ? 'none'
      : kindEntries.length > 1 ? 'mixed'
        : kindEntries[0][0]

  return { groups, pastKarma, firmness, badha, badhaKind, removal, afterlife, grave }
}

// ── Reference ─────────────────────────────────────────────────

export interface KarmaSection { id: string; title: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface RawSection { id: string; title: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: RawSection[] = [
  {
    id: 'types', title: t('Kinds of karma', 'कर्म के भेद'),
    points: [
      t('Sanchita: store from prior lives. Prarabdha: the portion due now (the birth chart). Kriyamana: what is being made now under free will.', 'संचित: पूर्व जन्मों का भंडार। प्रारब्ध: अभी भोग्य अंश (जन्म कुंडली)। क्रियमाण: स्वतंत्र इच्छा से अब बन रहा।'),
      t('Kayik (body), vachik (speech), manasik (mind). Manasik alone or mixed tends to dridha; kayik or vachik alone often adridha and softenable.', 'कायिक (शरीर), वाचिक (वाणी), मानसिक (मन)। अकेला या मिश्रित मानसिक दृढ़ की ओर; अकेला कायिक/वाचिक प्रायः अदृढ़ और सुलभ।'),
      t('Done in ignorance → adridha; done with design → dridha. Descendants may share burdens through their own karmic link to the lineage.', 'अज्ञान से → अदृढ़; पूर्वचिंतित → दृढ़। वंशज अपने कर्म-बंध से पूर्वजों का भार साझा कर सकते हैं।'),
    ],
  },
  {
    id: 'identify', title: t('Spotting past karmas', 'पूर्व कर्म पहचान'),
    points: [
      t('Evil: benefics in 6/8/12 and malefics in kendras/trikonas — from Lagna, Arudha, Moon or Chatra. Malefic in 2/5/10 = evil vachik/manasik/kayik.', 'अशुभ: 6/8/12 में शुभ और केंद्र/त्रिकोण में पाप — लग्न, आरूढ़, चंद्र या छत्र से। 2/5/10 में पाप = अशुभ वाचिक/मानसिक/कायिक।'),
      t('Good: reverse — benefics in kendras/trikonas, malefics in 6/8/12; benefic 2/5/10 lords there = good speech/mind/body deeds.', 'शुभ: उल्टा — केंद्र/त्रिकोण में शुभ, 6/8/12 में पाप; वहाँ शुभ 2/5/10 स्वामी = शुभ वाणी/मन/शरीर कर्म।'),
      t('Evil indicator in Moon sign/hora → dridha; in Sun sign/hora → adridha. Majority in Moon\'s hora generally firm.', 'अशुभ संकेतक चंद्र राशि/होरा में → दृढ़; सूर्य राशि/होरा में → अदृढ़। चंद्र होरा बहुमत प्रायः दृढ़।'),
    ],
  },
  {
    id: 'badha', title: t('Badha kinds', 'बाधा के प्रकार'),
    rows: [
      { term: t('Dharma', 'धर्म'), text: t('Badhak lord in 6/8/12: deity\'s wrath; malefic 12th from badhak/Sun: idol harm; Mandi/Ra/Sa/Ma worsen shrine discord.', 'बाधकेश 6/8/12 में: देवता कोप; बाधक/सूर्य से 12वें पाप: मूर्ति हानि; मांदी/राहु/शनि/मंगल मंदिर कलह बढ़ाएँ।') },
      { term: t('Drishti', 'दृष्टि'), text: t('Badhak lord aspects Lagna/LL/Arudha/AL; or 7th lord in badhak / tied to badhak lord.', 'बाधकेश लग्न/लग्नेश/आरूढ़/आरूढ़ेश दृष्ट; या सप्तमेश बाधक में / बाधकेश से जुड़ा।') },
      { term: t('Sarpa', 'सर्प'), text: t('Gemini/Virgo, Jupiter badhak in 6/8/12; stronger with Rahu.', 'मिथुन/कन्या, बाधक गुरु 6/8/12 में; राहु सहित प्रबल।') },
      { term: t('Preta', 'प्रेत'), text: t('Lagna/Arudha with 6th, Mars, Saturn or Ketu; Mandi in badhak/6/8/12/trikona confirms. Includes pishacha and black magic.', 'लग्न/आरूढ़ छठे, मंगल, शनि या केतु सहित; बाधक/6/8/12/त्रिकोण में मांदी पुष्टि। पिशाच और अभिचार शामिल।') },
    ],
  },
  {
    id: 'mandi', title: t('Mandi and hide-place', 'मांदी और छिपाने का स्थान'),
    points: [
      t('Mars link: unnatural death; Saturn: poverty; Rahu: poison/snake; watery sign: drowning; benefics: natural; malefics: unnatural.', 'मंगल: अकाल मृत्यु; शनि: दरिद्रता; राहु: विष/सर्प; जल राशि: डूबना; शुभ: स्वाभाविक; पाप: अकाल।'),
      t('Odd/even: male/female; movable/fixed: long ago/recent; 4th: household; degrees: age; sign lord: past station.', 'विषम/सम: पुरुष/स्त्री; चर/स्थिर: बहुत पहले/हाल; चौथा: गृह; अंश: आयु; राशि स्वामी: पूर्व स्थिति।'),
      t('Hide table: kendra+Saturn → in house; 4th → buried / watery well; Sa+Ra → anthill/snake park; Sa/Su → tree; Ma → open; Ju → house; Ve → bedroom.', 'छिपाना: केंद्र+शनि → घर में; चौथा → गाड़ी / जल कुआँ; शनि+राहु → वाम्मी/सर्प; शनि/सूर्य → वृक्ष; मंगल → खुला; गुरु → घर; शुक्र → शयनकक्ष।'),
    ],
  },
]

export function karmaSections(lang: EngineLang = 'en'): KarmaSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, lang),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, lang), text: P(r.text, lang) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, lang)) } : {}),
  }))
}
