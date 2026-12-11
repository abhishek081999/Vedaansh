// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaDreshkana.ts
//  Dreshkana swarupa (ch. 18, pp. 429–442): the rising dreshkana pictures
//  the person (or article, or being) whose identity is sought: a thief,
//  a visitor, the other party. The classical images are read liberally
//  for today (a bow and arrow becomes any small weapon), and they bend
//  with the dreshkana lord's placement and the planets on it. In a theft
//  query the picture is checked against the theft reading (sex, the
//  chorgraha, the relation its houses point to), as the chapter's
//  illustration does. Pure; see docs/research/prashna-dreshkana-extract.md.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { mookStrength } from './prashnaMook'
import { readTheft } from './prashnaTheft'
import { DRESHKANAS, KIND_LABEL, type DreshkanaKind, type DreshkanaSwarup } from './prashnaDreshkanaTable'

export { DRESHKANAS, KIND_LABEL } from './prashnaDreshkanaTable'
export type { DreshkanaKind, DreshkanaSwarup } from './prashnaDreshkanaTable'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type DreshkanaTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface DreshkanaItem { id: string; text: string; tone?: DreshkanaTone }
export type DreshkanaGroupId = 'lord' | 'occupants' | 'kinds' | 'theft'
export interface DreshkanaGroup { id: DreshkanaGroupId; title: string; items: DreshkanaItem[] }

/** One dreshkana's picture in the reader's language. */
export interface DreshkanaView {
  id: string
  index: number
  sign: Rashi
  part: 1 | 2 | 3
  /** Degree span within the sign, e.g. 20–30. */
  from: number
  to: number
  /** The dreshkana sign (Parashara: the sign, its 5th, its 9th) and its lord. */
  dSign: Rashi
  lord: GrahaId
  title: string
  sex: 'm' | 'f'
  kinds: DreshkanaKind[]
  /** The eight headings, in order; missing ones are left out. */
  rows: Array<{ id: 'sex' | 'dress' | 'skill' | 'kind' | 'doing' | 'looks' | 'other' | 'now'; label: string; text: string }>
}

export interface DreshkanaChart {
  ascRashi: Rashi
  ascDegree: number
  grahas: GrahaData[]
  d9?: Partial<Record<GrahaId, Rashi>>
  isDay?: boolean
  latitude?: number
}

export interface DreshkanaReading {
  rising: DreshkanaView
  groups: DreshkanaGroup[]
  /** How the lord and occupants bend the picture: 'clear', 'mixed' or 'distorted'. */
  clarity: 'clear' | 'mixed' | 'distorted'
  /** Sex from the theft reading, to set against the dreshkana's. */
  theftSex: 'male' | 'female' | 'both' | 'unclear'
  chorgraha: GrahaId
  agree: boolean | null
}

const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const lordOf = (r: Rashi): GrahaId => SIGN_LORD[r - 1]
const houseFrom = (from: Rashi, sign: Rashi) => ((sign - from + 12) % 12) + 1
const nth = (from: Rashi, n: number): Rashi => (((from - 1 + n - 1) % 12 + 12) % 12 + 1) as Rashi
const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const KENDRA = [1, 4, 7, 10], TRIKONA = [1, 5, 9], DUSTHANA = [6, 8, 12]
const ROMAN = ['I', 'II', 'III']
const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`

const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
const norm = (x: number) => ((x % 360) + 360) % 360

const HEAD: Record<DreshkanaView['rows'][number]['id'], T> = {
  sex: t('Male or female', 'पुरुष या स्त्री'),
  dress: t('Clothes and ornaments', 'वस्त्र और आभूषण'),
  skill: t('Skill and trade', 'कौशल और व्यवसाय'),
  kind: t('Dreshkana type', 'द्रेष्काण प्रकार'),
  doing: t('Doing, or about to do', 'क्या कर रहा है या करने वाला है'),
  looks: t('Appearance', 'रूप'),
  other: t('Other traits', 'अन्य गुण'),
  now: t('Today\'s reading', 'आज के संदर्भ में'),
}

/** The dreshkana (0–35) of a sidereal longitude. */
export function dreshkanaIndex(lon: number): number {
  return Math.floor(norm(lon) / 10) % 36
}

/** One of the 36 pictures, by index 0–35. */
export function dreshkanaView(index: number, lang: EngineLang = 'en'): DreshkanaView {
  const d: DreshkanaSwarup = DRESHKANAS[index]
  const sign = (Math.floor(index / 3) + 1) as Rashi
  const part = ((index % 3) + 1) as 1 | 2 | 3
  const dSign = nth(sign, [1, 5, 9][part - 1])
  const rows: DreshkanaView['rows'] = [
    { id: 'sex', label: P(HEAD.sex, lang), text: d.sex === 'm' ? (lang === 'hi' ? 'पुरुष' : 'Male') : (lang === 'hi' ? 'स्त्री' : 'Female') },
  ]
  const add = (id: DreshkanaView['rows'][number]['id'], x?: T) => { if (x) rows.push({ id, label: P(HEAD[id], lang), text: P(x, lang) }) }
  add('dress', d.dress); add('skill', d.skill)
  rows.push({ id: 'kind', label: P(HEAD.kind, lang), text: d.kinds.map(k => P(KIND_LABEL[k].name, lang)).join(', ') })
  add('doing', d.doing); add('looks', d.looks); add('other', d.other); add('now', d.now)
  return { id: d.id, index, sign, part, from: (part - 1) * 10, to: part * 10, dSign, lord: lordOf(dSign), title: `${S(sign, lang)} ${ROMAN[part - 1]}`, sex: d.sex, kinds: d.kinds, rows }
}

/** Relations a house stands for, counted from the querist (the 9th is also the 3rd from the 7th: the spouse's sibling). */
const RELATION: T[] = [
  t('the querist or someone close to them', 'प्रश्नकर्ता या उसका निकटतम'),
  t('a family member living in the house', 'घर में रहने वाला परिवारजन'),
  t('a younger sibling, a neighbour or a helper', 'छोटा भाई-बहन, पड़ोसी या सहायक'),
  t('the mother, or a relative at home', 'माता या घर का संबंधी'),
  t('a child or a student', 'संतान या शिष्य'),
  t('a servant, an employee, or a maternal relative', 'नौकर, कर्मचारी या मामा पक्ष का संबंधी'),
  t('the spouse, a partner, or an outsider', 'जीवनसाथी, साझेदार या बाहरी व्यक्ति'),
  t('the spouse\'s family', 'जीवनसाथी का परिवार'),
  t('the father, a guide, or the spouse\'s sibling (3rd from the 7th)', 'पिता, गुरु, या जीवनसाथी का भाई-बहन (सातवें से तीसरा)'),
  t('an employer or someone in authority, or the spouse\'s mother (4th from the 7th)', 'मालिक या अधिकारी, या सास (सातवें से चौथा)'),
  t('an elder sibling or a friend', 'बड़ा भाई-बहन या मित्र'),
  t('a stranger, or someone from far away', 'अजनबी या दूर का व्यक्ति'),
]

export function readDreshkana(c: DreshkanaChart, lang: EngineLang = 'en'): DreshkanaReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const asc = c.ascRashi
  const ascLon = norm(c.ascDegree)
  const rising = dreshkanaView(dreshkanaIndex(ascLon), lang)
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const house = (g: GrahaData) => houseFrom(asc, g.rashi)
  const su = G.get('Su'), mo = G.get('Mo')
  const elong = su && mo ? norm(mo.lonSidereal - su.lonSidereal) : 90
  const isMal = (x: GrahaData): boolean => MALEFIC.has(x.id) || (x.id === 'Me' && nine.some(y => y.id !== 'Me' && y.rashi === x.rashi && MALEFIC.has(y.id))) || (x.id === 'Mo' && (elong < 12 || elong > 348))
  const groups: DreshkanaGroup[] = []
  const group = (id: DreshkanaGroupId, title: T) => { const g: DreshkanaGroup = { id, title: P(title, lang), items: [] }; groups.push(g); return g.items }
  let plus = 0, minus = 0

  // ── The dreshkana lord ──
  {
    const it = group('lord', t('The dreshkana lord', 'द्रेष्काण स्वामी'))
    const lg = G.get(rising.lord)
    it.push({ id: 'lord', tone: 'neutral', text: L(`${rising.title} (${rising.from}°–${rising.to}°) rises. Its dreshkana sign is ${S(rising.dSign, lang)}, so its lord is ${N(rising.lord, lang)}.`, `${rising.title} (${rising.from}°–${rising.to}°) उदित है। इसकी द्रेष्काण राशि ${S(rising.dSign, lang)}, अतः स्वामी ${N(rising.lord, lang)}।`) })
    if (lg) {
      const h = house(lg)
      const st = mookStrength(lg, asc, c.d9?.[lg.id])
      const dig = lg.dignity
      const where = KENDRA.includes(h) || TRIKONA.includes(h) ? 'good' : DUSTHANA.includes(h) ? 'bad' : 'mixed'
      if (where === 'good') plus++; else if (where === 'bad') minus++
      it.push({ id: 'lord-house', tone: where, text: L(
        `${N(lg.id, lang)} is in the ${h}${h === 1 ? 'st' : h === 2 ? 'nd' : h === 3 ? 'rd' : 'th'} house (${S(lg.rashi, lang)}): ${where === 'good' ? 'the picture shows plainly and the person is easy to recognise' : where === 'bad' ? 'the picture is blurred or turned to its darker side; the person may hide or be hard to place' : 'the picture holds, but only in part'}.`,
        `${N(lg.id, lang)} ${h}वें भाव (${S(lg.rashi, lang)}) में: ${where === 'good' ? 'चित्र स्पष्ट दिखता है और व्यक्ति आसानी से पहचाना जाता है' : where === 'bad' ? 'चित्र धुंधला या अपने अंधेरे पक्ष की ओर; व्यक्ति छिप सकता है या पहचान कठिन' : 'चित्र आंशिक रूप से ही मिलता है'}।`) })
      if (dig === 'exalted' || dig === 'own' || dig === 'moolatrikona') { plus++; it.push({ id: 'lord-dignity', tone: 'good', text: L(`${N(lg.id, lang)} is ${dig === 'own' ? 'in its own sign' : dig}: the better traits of the picture come forward (looks, standing, skill).`, `${N(lg.id, lang)} ${dig === 'own' ? 'स्वराशि' : dig === 'exalted' ? 'उच्च' : 'मूलत्रिकोण'} में: चित्र के अच्छे गुण (रूप, प्रतिष्ठा, कौशल) आगे आते हैं।`) }) }
      else if (dig === 'debilitated' || dig === 'enemy' || dig === 'great_enemy') { minus++; it.push({ id: 'lord-dignity', tone: 'bad', text: L(`${N(lg.id, lang)} is ${dig === 'debilitated' ? 'debilitated' : 'in an enemy sign'}: the poorer traits come forward (want, shabbiness, bad habits).`, `${N(lg.id, lang)} ${dig === 'debilitated' ? 'नीच' : 'शत्रु राशि'} में: चित्र के कमज़ोर गुण (अभाव, मलिनता, बुरी आदतें) आगे आते हैं।`) }) }
      if (lg.isRetro && lg.id !== 'Ra' && lg.id !== 'Ke') it.push({ id: 'lord-retro', tone: 'mixed', text: L(`${N(lg.id, lang)} is retrograde: the person may come back, repeat the act, or behave against type.`, `${N(lg.id, lang)} वक्री: व्यक्ति लौट सकता है, कार्य दोहरा सकता है, या स्वभाव के विपरीत व्यवहार करे।`) })
      if (lg.isCombust) { minus++; it.push({ id: 'lord-combust', tone: 'bad', text: L(`${N(lg.id, lang)} is combust: the person keeps out of sight; the picture is faint.`, `${N(lg.id, lang)} अस्त: व्यक्ति दृष्टि से बचता है; चित्र धुंधला।`) }) }
      const onLord = nine.filter(x => x.id !== lg.id && (x.rashi === lg.rashi || hasParasharaAspect(x.rashi, x.id, lg.rashi)))
      const ben = onLord.filter(x => !isMal(x)), mal = onLord.filter(isMal)
      if (ben.length) { plus++; it.push({ id: 'lord-ben', tone: 'good', text: L(`${ben.map(x => N(x.id, lang)).join(', ')} join or aspect the lord: the gentler side of the picture.`, `${ben.map(x => N(x.id, lang)).join(', ')} स्वामी से युत या दृष्ट: चित्र का सौम्य पक्ष।`) }) }
      if (mal.length) { minus++; it.push({ id: 'lord-mal', tone: 'bad', text: L(`${mal.map(x => N(x.id, lang)).join(', ')} join or aspect the lord: the harsher side of the picture.`, `${mal.map(x => N(x.id, lang)).join(', ')} स्वामी से युत या दृष्ट: चित्र का कठोर पक्ष।`) }) }
      if (st > 0) it.push({ id: 'lord-strong', tone: 'good', text: L(`${N(lg.id, lang)} is strong overall: trust the picture.`, `${N(lg.id, lang)} समग्र रूप से बली: चित्र पर भरोसा करें।`) })
    }
  }

  // ── Planets in the rising dreshkana ──
  {
    const it = group('occupants', t('Planets in the rising dreshkana', 'उदित द्रेष्काण में ग्रह'))
    const inD = nine.filter(x => dreshkanaIndex(x.lonSidereal) === rising.index)
    for (const x of inD) {
      const bad = isMal(x)
      if (bad) minus++; else plus++
      it.push({ id: `in-${x.id}`, tone: bad ? 'bad' : 'good', text: L(`${N(x.id, lang)} sits in the rising dreshkana: it colours the person with its own nature (${bad ? 'a harder, rougher edge' : 'a softer, more refined touch'}).`, `${N(x.id, lang)} उदित द्रेष्काण में: व्यक्ति पर अपना स्वभाव डालता है (${bad ? 'कठोर, रूखा पक्ष' : 'कोमल, परिष्कृत स्पर्श'})।`) })
    }
    if (!inD.length) it.push({ id: 'none', tone: 'neutral', text: L('No planet in the rising dreshkana: read the picture as it is, bent only by its lord.', 'उदित द्रेष्काण में कोई ग्रह नहीं: चित्र जैसा है वैसा पढ़ें, केवल स्वामी के अनुसार बदलें।') })
  }

  // ── Kinds read today ──
  {
    const it = group('kinds', t('The type, read for today', 'प्रकार, आज के संदर्भ में'))
    for (const k of rising.kinds) it.push({ id: `kind-${k}`, tone: 'neutral', text: `${P(KIND_LABEL[k].name, lang)}: ${P(KIND_LABEL[k].today, lang)}.`.replace(/\.$/, hi ? '।' : '.') })
  }

  // ── Theft cross-check ──
  const th = readTheft({ ascRashi: c.ascRashi, ascDegree: c.ascDegree, grahas: c.grahas, ...(c.d9 ? { d9: c.d9 } : {}), ...(c.isDay != null ? { isDay: c.isDay } : {}), ...(c.latitude != null ? { latitude: c.latitude } : {}) }, lang)
  let agree: boolean | null = null
  {
    const it = group('theft', t('Identity: checked against the theft reading', 'पहचान: चोरी विश्लेषण से मिलान'))
    const dSexT = rising.sex === 'm' ? L('male', 'पुरुष') : L('female', 'स्त्री')
    if (th.sex === 'male' || th.sex === 'female') {
      agree = (th.sex === 'male') === (rising.sex === 'm')
      it.push({ id: 'sex', tone: agree ? 'good' : 'mixed', text: agree
        ? L(`The dreshkana shows a ${th.sex}, and the theft reading's sex count agrees: a firm pointer.`, `द्रेष्काण ${dSexT} दिखाता है और चोरी विश्लेषण की लिंग गणना भी सहमत: दृढ़ संकेत।`)
        : L(`The dreshkana shows a ${rising.sex === 'm' ? 'male' : 'female'}, but the theft reading's sex count points to a ${th.sex}: give more weight to the count, and use the picture for looks and manner.`, `द्रेष्काण ${dSexT} दिखाता है, पर चोरी विश्लेषण की गणना ${th.sex === 'male' ? 'पुरुष' : 'स्त्री'} की ओर: गणना को अधिक महत्व दें, चित्र को रूप और व्यवहार के लिए लें।`) })
    } else it.push({ id: 'sex', tone: 'neutral', text: L(`The theft reading's sex count is not decisive; the dreshkana suggests a ${rising.sex === 'm' ? 'male' : 'female'}.`, `चोरी विश्लेषण की लिंग गणना निर्णायक नहीं; द्रेष्काण ${dSexT} सुझाता है।`) })
    const ch = G.get(th.chorgraha)
    if (ch) {
      const ruled = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(h => lordOf(nth(asc, h)) === ch.id)
      if (ruled.length) it.push({ id: 'relation', tone: 'neutral', text: L(`The chorgraha ${N(ch.id, lang)} rules the ${ruled.map(ord).join(' and ')}: if the person is known to the querist, look at ${ruled.map(h => RELATION[h - 1].en).join('; or ')}.`, `चोरग्रह ${N(ch.id, lang)} ${ruled.join(' और ')} भाव का स्वामी: यदि व्यक्ति परिचित है, तो देखें ${ruled.map(h => RELATION[h - 1].hi).join('; या ')}।`) })
      it.push({ id: 'chora-house', tone: 'neutral', text: L(`The chorgraha sits in the ${house(ch)}${house(ch) === 1 ? 'st' : house(ch) === 2 ? 'nd' : house(ch) === 3 ? 'rd' : 'th'} house: ${RELATION[house(ch) - 1].en} is also possible.`, `चोरग्रह ${house(ch)}वें भाव में: ${RELATION[house(ch) - 1].hi} भी संभव।`) })
    }
    it.push({ id: 'ask', tone: 'neutral', text: L('Describe the picture to the querist and ask who of those present fits it; the chapter\'s case was solved this way, by dress and by where the person was going.', 'प्रश्नकर्ता को चित्र बताएँ और पूछें कि उपस्थित लोगों में कौन इससे मेल खाता है; अध्याय का उदाहरण इसी तरह, वस्त्र और व्यक्ति के गंतव्य से, सुलझा।') })
  }

  const clarity: DreshkanaReading['clarity'] = plus >= minus + 2 ? 'clear' : minus >= plus + 2 ? 'distorted' : 'mixed'
  return { rising, groups, clarity, theftSex: th.sex, chorgraha: th.chorgraha, agree }
}

// ── Reference ─────────────────────────────────────────────────

export interface DreshkanaSection { id: string; title: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface RawSection { id: string; title: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: RawSection[] = [
  {
    id: 'use', title: t('Reading the dreshkana', 'द्रेष्काण कैसे पढ़ें'),
    points: [
      t('The dreshkana rising at the query pictures the person, article or being to be identified. It is not only for thieves: use it for a visitor, the other party, a missing person or the thing asked about.', 'प्रश्न के समय उदित द्रेष्काण उस व्यक्ति, वस्तु या प्राणी का चित्र है जिसकी पहचान करनी है। यह केवल चोर के लिए नहीं: आगंतुक, दूसरे पक्ष, खोए व्यक्ति या पूछी गई वस्तु के लिए भी।'),
      t('Read the old images liberally, not literally: a bow and arrow today is any small weapon or a hand-held blade; a chariot is a vehicle; a king\'s servant is a government employee.', 'पुराने चित्रों को शब्दशः नहीं, उदारता से पढ़ें: धनुष-बाण आज कोई छोटा हथियार या चाकू; रथ कोई वाहन; राजसेवक सरकारी कर्मचारी।'),
      t('The picture bends with the dreshkana lord: its house, dignity, the planets joining or aspecting it, and planets in the dreshkana itself.', 'चित्र द्रेष्काण स्वामी के साथ बदलता है: उसका भाव, बल, उससे युत या दृष्ट ग्रह, और द्रेष्काण में स्थित ग्रह।'),
      t('Each sign has three dreshkanas of 10°. Their lords (Parashara): the sign\'s own lord, then the lord of its 5th, then of its 9th.', 'प्रत्येक राशि में 10° के तीन द्रेष्काण। स्वामी (पराशर): राशि का स्वामी, फिर पाँचवीं राशि का, फिर नौवीं का।'),
    ],
  },
  {
    id: 'headings', title: t('The eight headings', 'आठ शीर्षक'),
    points: [t('Male or female; clothes and ornaments; skill and trade; dreshkana type; what the figure is doing or about to do; appearance; other traits; and a reading for today. The first seven are the classical images (Brihat Jataka and Saravali); the eighth is the author\'s reading for the present.', 'पुरुष या स्त्री; वस्त्र और आभूषण; कौशल और व्यवसाय; द्रेष्काण प्रकार; क्या कर रहा है या करने वाला है; रूप; अन्य गुण; और आज का अर्थ। पहले सात शास्त्रीय चित्र हैं (बृहत् जातक और सारावली); आठवाँ लेखक का आधुनिक अर्थ।')],
  },
  {
    id: 'kinds', title: t('Dreshkana types', 'द्रेष्काण के प्रकार'),
    rows: (Object.keys(KIND_LABEL) as DreshkanaKind[]).map(k => ({ term: KIND_LABEL[k].name, text: KIND_LABEL[k].today })),
  },
  {
    id: 'example', title: t('The chapter\'s case', 'अध्याय का उदाहरण'),
    points: [
      t('Money went missing in a house while several people sat together. Virgo III rose: a woman in a fine shawl and clean clothes, golden-skinned, big-eyed, pious, about to go to a place of worship.', 'एक घर में कई लोगों के बैठे रहते धन गायब हुआ। कन्या का तीसरा द्रेष्काण उदित: सुंदर दुपट्टा और साफ़ वस्त्रों वाली, सुनहरे रंग की, बड़ी आँखों वाली, धार्मिक स्त्री, पूजा स्थल जाने को तैयार।'),
      t('The theft reading had already pointed to a woman (five of eight sex indicators), a visitor to the house, about 45, not fled, the money not coming back. The picture matched the husband\'s sister, well dressed, who had come with offerings from a temple. The chorgraha Venus was the 9th lord: the 3rd from the 7th, the husband\'s sibling.', 'चोरी विश्लेषण पहले ही स्त्री (आठ में पाँच संकेत), घर आने वाली, लगभग 45 वर्ष, भागी नहीं, धन वापस नहीं, की ओर था। चित्र पति की बहन से मिला, जो अच्छे वस्त्रों में मंदिर का प्रसाद देने आई थीं। चोरग्रह शुक्र नवमेश था: सातवें से तीसरा, पति का भाई-बहन।'),
      t('With no recovery shown and family ties at stake, the advice was to let the matter rest.', 'वसूली का योग न होने और पारिवारिक संबंध दाँव पर होने से सलाह दी गई कि मामला छोड़ दें।'),
    ],
  },
]

export function dreshkanaSections(lang: EngineLang = 'en'): DreshkanaSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, lang),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, lang), text: P(r.text, lang) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, lang)) } : {}),
  }))
}
