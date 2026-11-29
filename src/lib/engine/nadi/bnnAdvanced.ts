// ─────────────────────────────────────────────────────────────
//  src/lib/engine/nadi/bnnAdvanced.ts
//  Bhrigu Nandi Nadi, advanced layer on top of readBnn():
//  life topics with their natal promise and event windows,
//  profession fields, BNN transits, signs read as their natural
//  house, sign symbols, the body map and the home directions.
//  Pure: no React, DB or ephemeris imports.
// ─────────────────────────────────────────────────────────────

import type { Rashi } from '@/types/astrology'
import {
  BNN_LORD,
  bnnDirection,
  bnnDirectionLabel,
  bnnHouseOf,
  bnnKarakaWords,
  bnnPairLine,
  bnnRelation,
  bnnSignFrom,
  type BnnDirection,
  type BnnGraha,
  type BnnPeriod,
  type BnnPlacementInput,
  type BnnReading,
  type BnnTone,
} from '@/lib/engine/nadi/bnn'
import { nFill, nG, nJoin, nLang, nR, nSay, type EngineLang } from '@/lib/engine/nadi/text'

export type BnnTopicId =
  | 'marriage' | 'career' | 'wealth' | 'property' | 'education' | 'children'
  | 'foreign' | 'health' | 'accident' | 'father' | 'mother' | 'spiritual'

export interface BnnWindow {
  fromAge: number
  toAge: number
  from: string
  to: string
  sign: Rashi
  /** Major and minor agree, or Saturn agrees with the minor. */
  confirmed: boolean
  now: boolean
  upcoming: boolean
  past: boolean
  planets: BnnGraha[]
  text: string
}

export interface BnnTopicReading {
  id: BnnTopicId
  title: string
  tone: BnnTone
  promise: 'strong' | 'present' | 'weak'
  lines: string[]
  fields: string[]
  windows: BnnWindow[]
  next: BnnWindow | null
}

export interface BnnTransitRow {
  planet: 'Ju' | 'Sa' | 'Ra' | 'Ke'
  sign: Rashi
  degree: number
  meets: BnnGraha[]
  combination: BnnGraha[]
  tone: BnnTone
  serious: boolean
  lines: string[]
}

export interface BnnSignRow {
  planet: BnnGraha
  sign: Rashi
  house: number
  lines: string[]
  bodyAtRisk: string | null
}

export interface BnnHomeRow {
  direction: BnnDirection
  planets: BnnGraha[]
  text: string
}

export interface BnnSymbolRow {
  sign: Rashi
  text: string
}

const ALL: readonly BnnGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const HARD = new Set<BnnGraha>(['Sa', 'Ra', 'Ke', 'Ma'])

function names(ids: readonly BnnGraha[], lang: EngineLang): string {
  return nJoin(ids.map((id) => nG(id, lang)), lang)
}

// ── Professions ──────────────────────────────────────────────

const FIELD_EN: Record<BnnGraha, string> = {
  Su: 'government, administration, medicine',
  Mo: 'travel, liquids, hospitality, public dealing',
  Ma: 'engineering, machinery, police, army, land, surgery',
  Me: 'trade, accounts, writing, communication',
  Ju: 'teaching, law, advisory work, finance, religion',
  Ve: 'arts, luxury goods, fashion, vehicles, banking',
  Sa: 'labour, construction, iron, oil, service',
  Ra: 'technology, foreign companies, large organisations, chemicals',
  Ke: 'research, spiritual work, coding, precise technical work',
}
const FIELD_HI: Record<BnnGraha, string> = {
  Su: 'सरकार, प्रशासन, चिकित्सा',
  Mo: 'यात्रा, तरल पदार्थ, आतिथ्य, जनसंपर्क',
  Ma: 'इंजीनियरिंग, मशीनें, पुलिस, सेना, भूमि, शल्य',
  Me: 'व्यापार, हिसाब, लेखन, संचार',
  Ju: 'अध्यापन, कानून, सलाह, वित्त, धर्म',
  Ve: 'कला, विलास वस्तुएँ, फैशन, वाहन, बैंकिंग',
  Sa: 'श्रम, निर्माण, लोहा, तेल, सेवा',
  Ra: 'तकनीक, विदेशी कंपनियाँ, बड़े संगठन, रसायन',
  Ke: 'शोध, आध्यात्मिक कार्य, कोडिंग, सूक्ष्म तकनीकी काम',
}

export function bnnFields(id: BnnGraha, lang?: EngineLang): string {
  return nLang(lang) === 'hi' ? FIELD_HI[id] : FIELD_EN[id]
}

// ── Signs as natural houses ──────────────────────────────────

const HOUSE_EN: Record<number, string> = {
  1: 'the self, body and personality',
  2: 'family, money, food and speech',
  3: 'siblings, courage, short travel and writing',
  4: 'mother, home, land, vehicles and peace of mind',
  5: 'children, intelligence, past merit and speculation',
  6: 'debts, disease, enemies, service and maternal uncles',
  7: 'spouse, partnership, trade and travel abroad',
  8: 'longevity, sudden events, hidden matters and in-laws’ wealth',
  9: 'father, dharma, the guru, pilgrimage, higher learning and brothers- and sisters-in-law',
  10: 'work, status, karma and the public role',
  11: 'gains, elder siblings, friends and wishes fulfilled',
  12: 'losses, expenses, foreign lands, sleep and moksha',
}
const HOUSE_HI: Record<number, string> = {
  1: 'स्वयं, शरीर और व्यक्तित्व',
  2: 'परिवार, धन, भोजन और वाणी',
  3: 'भाई-बहन, साहस, छोटी यात्रा और लेखन',
  4: 'माता, घर, भूमि, वाहन और मन की शांति',
  5: 'संतान, बुद्धि, पूर्व पुण्य और सट्टा',
  6: 'ऋण, रोग, शत्रु, सेवा और मामा',
  7: 'जीवनसाथी, साझेदारी, व्यापार और विदेश यात्रा',
  8: 'आयु, अचानक घटनाएँ, छिपे विषय और ससुराल का धन',
  9: 'पिता, धर्म, गुरु, तीर्थ, उच्च शिक्षा और साले-साली या देवर-ननद',
  10: 'काम, पद, कर्म और सार्वजनिक भूमिका',
  11: 'लाभ, बड़े भाई-बहन, मित्र और इच्छा पूर्ति',
  12: 'हानि, खर्च, विदेश, नींद और मोक्ष',
}

const BODY_EN: Record<number, string> = {
  1: 'head and brain', 2: 'face, eyes and throat', 3: 'shoulders, arms and ears', 4: 'chest and lungs',
  5: 'heart and stomach', 6: 'intestines and waist', 7: 'lower abdomen and kidneys', 8: 'private parts and the excretory system',
  9: 'hips and thighs', 10: 'knees and joints', 11: 'calves, ankles and circulation', 12: 'feet, sleep and the left eye',
}
const BODY_HI: Record<number, string> = {
  1: 'सिर और मस्तिष्क', 2: 'चेहरा, आँखें और गला', 3: 'कंधे, बाँहें और कान', 4: 'छाती और फेफड़े',
  5: 'हृदय और पेट', 6: 'आँतें और कमर', 7: 'पेट का निचला भाग और गुर्दे', 8: 'गुप्तांग और मल-मूत्र तंत्र',
  9: 'कूल्हे और जाँघें', 10: 'घुटने और जोड़', 11: 'पिंडलियाँ, टखने और रक्त संचार', 12: 'पैर, नींद और बाईं आँख',
}

const SYMBOL_EN: Record<number, string> = {
  1: 'The ram: charges head first, starts things, quick to anger.',
  2: 'The bull: holds on, stores, enjoys food and comfort.',
  3: 'The pair: two minds, two jobs, talk and trade.',
  4: 'The crab: guards the home, moves sideways, deeply attached.',
  5: 'The lion: rules, wants to be seen, proud.',
  6: 'The maiden with grain: counts, sorts, serves and worries.',
  7: 'The scales: weighs, bargains, seeks a partner and balance.',
  8: 'The scorpion: hidden, intense, stings when pressed.',
  9: 'The horse-archer: half beast, half human. Aims high, travels, and when afflicted turns rigid in belief.',
  10: 'The sea-goat: climbs slowly, carries duty, practical.',
  11: 'The water-bearer: serves many, networks, unusual ideas.',
  12: 'Two fishes swimming in a circle: matters repeat. The same point comes up again and again.',
}
const SYMBOL_HI: Record<number, string> = {
  1: 'मेढ़ा: सिर आगे करके बढ़ता है, शुरुआत करता है, जल्दी क्रोधित होता है।',
  2: 'बैल: पकड़े रखता है, संचय करता है, भोजन और सुख का आनंद लेता है।',
  3: 'जोड़ा: दो मन, दो काम, बातचीत और व्यापार।',
  4: 'केकड़ा: घर की रक्षा करता है, तिरछा चलता है, गहरा लगाव रखता है।',
  5: 'सिंह: शासन करता है, दिखना चाहता है, स्वाभिमानी।',
  6: 'अन्न लिए कन्या: गिनती करती है, छाँटती है, सेवा करती है और चिंता करती है।',
  7: 'तराजू: तौलता है, मोलभाव करता है, साथी और संतुलन खोजता है।',
  8: 'बिच्छू: छिपा, तीव्र, दबाने पर डंक मारता है।',
  9: 'घुड़सवार धनुर्धर: आधा पशु, आधा मनुष्य। ऊँचा निशाना, यात्रा, और पीड़ित होने पर विश्वास में कठोर।',
  10: 'मगर: धीरे चढ़ता है, कर्तव्य ढोता है, व्यावहारिक।',
  11: 'घड़ा उठाए व्यक्ति: बहुतों की सेवा, संपर्क, अनोखे विचार।',
  12: 'गोल घूमती दो मछलियाँ: विषय दोहराते हैं। एक ही बात बार-बार उठती है।',
}

const HOME_EN: Record<BnnDirection, string> = {
  east: 'the entrance and morning light',
  south: 'money, jewellery, family pictures and food',
  west: 'storage, vessels and the place of exchange',
  north: 'water, prayer and the private rooms',
}
const HOME_HI: Record<BnnDirection, string> = {
  east: 'प्रवेश और सुबह की रोशनी',
  south: 'धन, आभूषण, परिवार की तस्वीरें और भोजन',
  west: 'भंडार, बर्तन और लेन-देन की जगह',
  north: 'जल, पूजा और निजी कमरे',
}

// ── Topics ───────────────────────────────────────────────────

interface TopicDef {
  id: BnnTopicId
  en: string
  hi: string
  ages: [number, number]
  tone: BnnTone
  focus: (ctx: Ctx) => BnnGraha[]
  hit: (set: ReadonlySet<BnnGraha>, who: 'Ju' | 'Sa', ctx: Ctx, sign: Rashi) => boolean
}

interface Ctx {
  spouse: BnnGraha
  natalJu: Rashi | null
}

const has = (set: ReadonlySet<BnnGraha>, ...ids: BnnGraha[]) => ids.every((id) => set.has(id))
const any = (set: ReadonlySet<BnnGraha>, ...ids: BnnGraha[]) => ids.some((id) => set.has(id))

const TOPICS: readonly TopicDef[] = [
  { id: 'marriage', en: 'Marriage', hi: 'विवाह', ages: [18, 45], tone: 'good', focus: (c) => [c.spouse, 'Ju'],
    hit: (s, who, c) => (who === 'Ju' ? s.has(c.spouse) : any(s, c.spouse, 'Ju')) },
  { id: 'career', en: 'Career start and rise', hi: 'करियर की शुरुआत और उन्नति', ages: [16, 62], tone: 'good', focus: () => ['Sa', 'Ju'],
    hit: (s, who) => (who === 'Ju' ? s.has('Sa') : s.has('Ju')) },
  { id: 'wealth', en: 'Money', hi: 'धन', ages: [16, 90], tone: 'good', focus: () => ['Ve', 'Ju'],
    hit: (s) => s.has('Ve') && !s.has('Ke') },
  { id: 'property', en: 'Property and vehicles', hi: 'संपत्ति और वाहन', ages: [22, 80], tone: 'good', focus: () => ['Ve', 'Ma', 'Me'],
    hit: (s, _w, _c, sign) => (s.has('Ve') && any(s, 'Ma', 'Me', 'Sa')) || ((BNN_LORD[sign] === 'Ve' || BNN_LORD[sign] === 'Ma') && any(s, 'Ve', 'Ma')) },
  { id: 'education', en: 'Education', hi: 'शिक्षा', ages: [4, 28], tone: 'good', focus: () => ['Me', 'Ju'],
    hit: (s, who) => (who === 'Ju' ? s.has('Me') : any(s, 'Me', 'Ju')) },
  { id: 'children', en: 'Children', hi: 'संतान', ages: [20, 45], tone: 'good', focus: (c) => ['Ju', c.spouse],
    hit: (s, who, c, sign) => who === 'Ju' && c.natalJu != null && [1, 5, 9].includes(bnnHouseOf(c.natalJu, sign)) && any(s, c.spouse, 'Mo', 'Su') },
  { id: 'foreign', en: 'Foreign links and travel', hi: 'विदेश और यात्रा', ages: [14, 75], tone: 'mixed', focus: () => ['Ra', 'Mo'],
    hit: (s, _w, _c, sign) => s.has('Ra') && (any(s, 'Mo', 'Sa', 'Ve') || [4, 8, 12].includes(sign)) },
  { id: 'health', en: 'Health pressure', hi: 'स्वास्थ्य पर दबाव', ages: [0, 96], tone: 'hard', focus: () => ['Ma', 'Ju', 'Mo'],
    hit: (s, who) => (who === 'Ju' && s.has('Ra')) || (s.has('Ma') && any(s, 'Sa', 'Ke', 'Ra')) },
  { id: 'accident', en: 'Accident and injury risk', hi: 'दुर्घटना और चोट का डर', ages: [0, 96], tone: 'hard', focus: () => ['Ma', 'Ra'],
    hit: (s) => has(s, 'Ma', 'Ra') },
  { id: 'father', en: 'Father', hi: 'पिता', ages: [0, 70], tone: 'mixed', focus: () => ['Su'],
    hit: (s) => s.has('Su') && any(s, 'Sa', 'Ra', 'Ke', 'Ve') },
  { id: 'mother', en: 'Mother', hi: 'माता', ages: [0, 70], tone: 'mixed', focus: () => ['Mo'],
    hit: (s) => s.has('Mo') && any(s, 'Ra', 'Ke', 'Sa') },
  { id: 'spiritual', en: 'Spiritual turn', hi: 'आध्यात्मिक मोड़', ages: [12, 96], tone: 'mixed', focus: () => ['Ke', 'Ju'],
    hit: (s) => s.has('Ke') },
]

function setOf(p: BnnPeriod, self: BnnGraha, withLord = false): Set<BnnGraha> {
  const set = new Set<BnnGraha>([...p.meets, ...p.combination])
  // A major step also wakes the lord of the sign it stands in.
  if (withLord) set.add(BNN_LORD[p.sign])
  set.delete(self)
  return set
}

function covering(periods: readonly BnnPeriod[], age: number): BnnPeriod | undefined {
  return periods.find((m) => age >= m.fromAge && age < m.toAge)
}

export function readBnnTopics(reading: BnnReading, input: { gender?: string; lang?: EngineLang }): BnnTopicReading[] {
  const lang = nLang(input.lang)
  const female = input.gender === 'female'
  const ctx: Ctx = {
    spouse: female ? 'Ma' : 'Ve',
    natalJu: reading.planets.find((p) => p.id === 'Ju')?.rashi ?? null,
  }
  const juMajors = reading.progressions.find((t) => t.planet === 'Ju')?.majors ?? []
  const saMajors = reading.progressions.find((t) => t.planet === 'Sa')?.majors ?? []
  const nowAge = reading.currentAge
  const planet = (id: BnnGraha) => reading.planets.find((p) => p.id === id)

  return TOPICS.map((def) => {
    const focus = def.focus(ctx)
    const lines: string[] = []
    let score = 0
    for (const id of focus) {
      const p = planet(id)
      if (!p) continue
      const word = p.strength === 'strong' ? nSay(lang, 'strong', 'बलवान') : p.strength === 'weak' ? nSay(lang, 'weak', 'निर्बल') : nSay(lang, 'mixed', 'मिश्रित')
      lines.push(nFill(lang, '{p} ({k}) is {word} in {sign}.', '{p} ({k}) {sign} में {word} है।', { p: nG(id, lang), k: bnnKarakaWords(id, lang), word, sign: nR(p.rashi, lang) }))
      score += p.strength === 'strong' ? 1 : p.strength === 'weak' ? -1 : 0
      if (p.hemmed === 'enemies') { score -= 1; lines.push(nFill(lang, '{p} is hemmed between enemies.', '{p} शत्रुओं के बीच घिरा है।', { p: nG(id, lang) })) }
      if (p.alone) lines.push(nFill(lang, '{p} stands alone and waits for a progression to bring support.', '{p} अकेला है और सहारे के लिए प्रगति की प्रतीक्षा करता है।', { p: nG(id, lang) }))
    }
    // The link between the focus planets in the birth chart.
    if (focus.length >= 2) {
      const [a, b] = focus as [BnnGraha, BnnGraha]
      const pa = planet(a)
      if (pa && (pa.combination.includes(b) || pa.retroCombination.includes(b))) {
        const line = bnnPairLine(a, b, lang)
        lines.push(line.text)
        score += line.tone === 'good' ? 1 : line.tone === 'hard' ? -1 : 0
      }
    }
    const fields: string[] = []
    if (def.id === 'career') {
      const sa = planet('Sa')
      if (sa) {
        const partners = [...new Set([...sa.combination, ...sa.retroCombination])]
        fields.push(bnnFields('Sa', lang))
        for (const id of partners) fields.push(`${nG(id, lang)}: ${bnnFields(id, lang)}`)
        fields.push(nFill(lang, 'Sign lord {l}: {f}', 'राशि स्वामी {l}: {f}', { l: nG(BNN_LORD[sa.rashi], lang), f: bnnFields(BNN_LORD[sa.rashi], lang) }))
        if (partners.includes('Ke')) lines.push(nSay(lang, 'Ketu with Saturn: work stops and restarts. Changes of line are likely.', 'शनि के साथ केतु: काम रुकता और फिर शुरू होता है। काम की दिशा बदलने की संभावना।'))
      }
    }
    if (def.id === 'marriage') {
      const sp = planet(ctx.spouse)
      if (sp) {
        const seventh = reading.planets.filter((p) => bnnHouseOf(sp.rashi, p.rashi) === 7 && p.id !== ctx.spouse).map((p) => p.id)
        if (seventh.length) lines.push(nFill(lang, 'Seventh from {s}: {names}.', '{s} से सातवें: {names}।', { s: nG(ctx.spouse, lang), names: names(seventh, lang) }))
        fields.push(nFill(lang, 'Spouse’s work, from {s}: {f}', '{s} से जीवनसाथी का काम: {f}', { s: nG(ctx.spouse, lang), f: bnnFields(ctx.spouse, lang) }))
        for (const id of sp.combination.slice(0, 4)) fields.push(`${nG(id, lang)}: ${bnnFields(id, lang)}`)
        if (ctx.spouse === 'Ve' && sp.rashi === 4) { score -= 1; lines.push(nSay(lang, 'Venus in Cancer: Mars is debilitated here, so married life meets strain.', 'कर्क में शुक्र: यहाँ मंगल नीच होता है, इसलिए वैवाहिक जीवन में तनाव आता है।')) }
        const ve = planet('Ve')
        if (ve && (ve.combination.includes('Ma'))) lines.push(nSay(lang, 'Venus and Mars combine: attraction is strong and friction comes with it.', 'शुक्र और मंगल जुड़े हैं: आकर्षण तीव्र और साथ में खिंचाव।'))
      }
    }
    if (def.id === 'health') {
      const ma = planet('Ma')
      if (ma && ma.combination.some((id) => id === 'Sa' || id === 'Ra')) { score -= 1 }
    }

    // Windows: the Jupiter minor that repeats what the major or Saturn promises.
    const windows: BnnWindow[] = []
    for (const y of reading.jupiterYears) {
      if (y.fromAge < def.ages[0] || y.fromAge > def.ages[1]) continue
      const minorSet = setOf(y, 'Ju')
      if (!def.hit(minorSet, 'Ju', ctx, y.sign)) continue
      const major = covering(juMajors, y.fromAge)
      const sat = covering(saMajors, y.fromAge)
      const majorHit = major ? def.hit(setOf(major, 'Ju', true), 'Ju', ctx, major.sign) : false
      const satHit = sat ? def.hit(setOf(sat, 'Sa', true), 'Sa', ctx, sat.sign) : false
      const viaLord = major != null && !def.hit(setOf(major, 'Ju'), 'Ju', ctx, major.sign) && majorHit
      const confirmed = majorHit || satHit
      const planets = [...minorSet].filter((id) => def.focus(ctx).includes(id) || HARD.has(id) || id === 'Ve').sort((a, b) => ALL.indexOf(a) - ALL.indexOf(b))
      windows.push({
        fromAge: y.fromAge,
        toAge: y.toAge,
        from: y.from,
        to: y.to,
        sign: y.sign,
        confirmed,
        now: y.now,
        upcoming: nowAge != null && y.fromAge >= nowAge,
        past: nowAge != null && y.toAge <= nowAge,
        planets,
        text: confirmed
          ? nFill(lang,
            'Jupiter in {sign} repeats the promise of the {which}: {names}.',
            '{sign} में गुरु {which} के वादे को दोहराता है: {names}।',
            { sign: nR(y.sign, lang), which: majorHit ? (viaLord ? nFill(lang, 'Jupiter major step in {s}, ruled by {l}', '{l} की राशि {s} वाले बड़े चरण', { s: nR(major!.sign, lang), l: nG(BNN_LORD[major!.sign], lang) }) : nSay(lang, 'Jupiter major step', 'बड़े चरण')) : nSay(lang, 'Saturn step', 'शनि के चरण'), names: names(planets, lang) })
          : nFill(lang, 'Jupiter in {sign} touches it ({names}), without support from the larger step.', '{sign} में गुरु इसे छूता है ({names}), पर बड़े चरण का साथ नहीं।', { sign: nR(y.sign, lang), names: names(planets, lang) }),
      })
    }
    const confirmedAhead = windows.filter((w) => w.confirmed && (w.now || w.upcoming))
    const next = windows.find((w) => w.now && w.confirmed)
      ?? confirmedAhead[0]
      ?? windows.find((w) => w.now)
      ?? windows.find((w) => w.upcoming)
      ?? null
    const pastConfirmed = windows.filter((w) => w.confirmed && w.past)
    if (pastConfirmed.length) {
      lines.push(nFill(lang,
        'Already passed, confirmed: ages {ages}. Check these against what happened.',
        'बीत चुकी पुष्ट खिड़कियाँ: आयु {ages}। इन्हें हुई घटनाओं से मिलाएँ।',
        { ages: pastConfirmed.slice(0, 6).map((w) => `${w.fromAge}–${w.toAge}`).join(', ') }))
    }
    const promise: BnnTopicReading['promise'] = score >= 1 ? 'strong' : score <= -1 ? 'weak' : 'present'
    const tone: BnnTone = def.tone === 'hard' ? 'hard' : promise === 'strong' ? 'good' : promise === 'weak' ? 'hard' : 'mixed'
    if (windows.length === 0) {
      lines.push(nSay(lang, 'No Jupiter year in the usual age range repeats this combination. Read it from the larger steps.', 'सामान्य आयु सीमा में कोई गुरु वर्ष यह योग नहीं दोहराता। इसे बड़े चरणों से पढ़ें।'))
    }
    return {
      id: def.id,
      title: nSay(lang, def.en, def.hi),
      tone,
      promise,
      lines,
      fields,
      windows: windows.slice(0, 60),
      next,
    }
  })
}

// ── Transits ─────────────────────────────────────────────────

export function readBnnTransits(
  natal: readonly BnnPlacementInput[],
  sky: readonly BnnPlacementInput[],
  lang?: EngineLang,
): BnnTransitRow[] {
  const L = nLang(lang)
  const born = natal.filter((g) => (ALL as readonly string[]).includes(g.id)) as (BnnPlacementInput & { id: BnnGraha })[]
  const natalSign = (id: BnnGraha) => born.find((g) => g.id === id)?.rashi
  const rows: BnnTransitRow[] = []
  for (const id of ['Ju', 'Sa', 'Ra', 'Ke'] as const) {
    const t = sky.find((g) => g.id === id)
    if (!t) continue
    const meets = born.filter((g) => g.rashi === t.rashi).map((g) => g.id)
    const combination = born.filter((g) => [1, 5, 9, 7].includes(bnnHouseOf(t.rashi, g.rashi))).map((g) => g.id)
      .filter((g) => !((id === 'Ra' || id === 'Ke') && (g === 'Ra' || g === 'Ke')))
    const lines: string[] = []
    let serious = false
    const tones: BnnTone[] = []
    lines.push(meets.length
      ? nFill(L, '{p} transits {sign} over natal {names}.', '{p} {sign} में जन्म के {names} के ऊपर से गोचर कर रहा है।', { p: nG(id, L), sign: nR(t.rashi, L), names: names(meets, L) })
      : nFill(L, '{p} transits {sign}.', '{p} {sign} में गोचर कर रहा है।', { p: nG(id, L), sign: nR(t.rashi, L) }))
    const own = natalSign(id)
    if (own != null && [1, 5, 9].includes(bnnHouseOf(t.rashi, own))) {
      lines.push(own === t.rashi
        ? nFill(L, '{p} returns to its birth sign: its own karakas ({k}) restart a cycle.', '{p} अपनी जन्म राशि में लौटता है: इसके अपने कारकत्व ({k}) नया चक्र शुरू करते हैं।', { p: nG(id, L), k: bnnKarakaWords(id, L) })
        : nFill(L, '{p} stands in a trine to its birth sign: its own karakas ({k}) are active.', '{p} अपनी जन्म राशि से त्रिकोण में है: इसके अपने कारकत्व ({k}) सक्रिय हैं।', { p: nG(id, L), k: bnnKarakaWords(id, L) }))
    }
    for (const g of combination) {
      if (g === id) continue
      const line = bnnPairLine(id, g, L)
      tones.push(line.tone)
      lines.push(line.text)
    }
    if (id === 'Ra' || id === 'Ke') {
      const ju = natalSign('Ju')
      const sa = natalSign('Sa')
      const onJu = ju != null && [1, 5, 9].includes(bnnHouseOf(t.rashi, ju))
      const onSa = sa != null && [1, 5, 9].includes(bnnHouseOf(t.rashi, sa))
      if (onJu && onSa) {
        serious = true
        lines.push(nFill(L, '{p} falls on natal Jupiter and Saturn together: life and karma are both pressed. Take this period seriously for health.', '{p} जन्म के गुरु और शनि दोनों पर पड़ता है: जीवन और कर्म दोनों दबते हैं। इस अवधि में स्वास्थ्य को गंभीरता से लें।', { p: nG(id, L) }))
      } else if (onJu) {
        lines.push(nFill(L, '{p} falls on natal Jupiter: confusion and pressure on the native.', '{p} जन्म के गुरु पर पड़ता है: जातक पर उलझन और दबाव।', { p: nG(id, L) }))
        tones.push('hard')
      } else if (onSa) {
        lines.push(nFill(L, '{p} falls on natal Saturn: a break or sudden change in work.', '{p} जन्म के शनि पर पड़ता है: काम में रुकावट या अचानक बदलाव।', { p: nG(id, L) }))
        tones.push('hard')
      }
    }
    if (id === 'Sa') {
      const ra = natalSign('Ra')
      if (ra != null && [1, 5, 9].includes(bnnHouseOf(t.rashi, ra))) {
        lines.push(nSay(L, 'Saturn falls on natal Rahu: a hard transit. Where the birth chart promises trouble, it shows now.', 'शनि जन्म के राहु पर पड़ता है: कठिन गोचर। जहाँ जन्म कुंडली कष्ट का वादा करती है, वह अब दिखता है।'))
        tones.push('hard')
      }
      for (const g of meets) if (g !== 'Sa') lines.push(nFill(L, 'Work and karma press on {k}.', '{k} पर काम और कर्म का दबाव।', { k: bnnKarakaWords(g, L) }))
    }
    if (id === 'Ju') {
      for (const g of meets) {
        if (g !== 'Ju' && bnnRelation('Ju', g) !== 'enemy') lines.push(nFill(L, 'Jupiter wakes {k}.', 'गुरु {k} को जगाता है।', { k: bnnKarakaWords(g, L) }))
      }
    }
    const hard = tones.filter((x) => x === 'hard').length
    const good = tones.filter((x) => x === 'good').length
    rows.push({
      planet: id,
      sign: t.rashi,
      degree: Math.round(t.degree * 10) / 10,
      meets,
      combination,
      tone: serious || hard > good ? 'hard' : good > hard ? 'good' : 'mixed',
      serious,
      lines,
    })
  }
  return rows
}

// ── Signs, body and home ─────────────────────────────────────

export function readBnnSigns(reading: BnnReading, lang?: EngineLang): { planets: BnnSignRow[]; symbols: BnnSymbolRow[]; home: BnnHomeRow[] } {
  const L = nLang(lang)
  const planets: BnnSignRow[] = reading.planets.map((p) => {
    const house = p.rashi as number
    const lines = [
      nFill(L,
        '{p} ({k}) sits in {sign}, the natural {n}: karma tied to {m}.',
        '{p} ({k}) {sign} में है, जो स्वभाव से {n} भाव है: {m} से जुड़ा कर्म।',
        { p: nG(p.id, L), k: bnnKarakaWords(p.id, L), sign: nR(p.rashi, L), n: L === 'hi' ? `${house}वाँ` : `${house}${house === 1 ? 'st' : house === 2 ? 'nd' : house === 3 ? 'rd' : 'th'} house`, m: L === 'hi' ? HOUSE_HI[house] : HOUSE_EN[house] }),
    ]
    const lordSign = reading.planets.find((x) => x.id === BNN_LORD[p.rashi])?.rashi
    if (lordSign && BNN_LORD[p.rashi] !== p.id) {
      lines.push(nFill(L,
        'Its sign lord {l} sits in {sign}, so these matters also run through {m}.',
        'इसका राशि स्वामी {l} {sign} में है, इसलिए ये विषय {m} से भी गुज़रते हैं।',
        { l: nG(BNN_LORD[p.rashi], L), sign: nR(lordSign, L), m: L === 'hi' ? HOUSE_HI[lordSign] : HOUSE_EN[lordSign] }))
    }
    const afflicted = p.hemmed === 'enemies'
      || (p.combination.some((id) => id === 'Ra' || id === 'Ke' || id === 'Sa') && p.strength === 'weak')
      || (reading.planets.some((x) => x.id !== p.id && x.rashi === p.rashi && (x.id === 'Ra' || x.id === 'Ke' || x.id === 'Sa' || x.id === 'Ma')) && p.id !== 'Ra' && p.id !== 'Ke')
    const bodyAtRisk = afflicted ? (L === 'hi' ? BODY_HI[house]! : BODY_EN[house]!) : null
    if (bodyAtRisk) {
      lines.push(nFill(L, 'Afflicted here: watch the {b}, most of all when a progression or transit wakes this sign.', 'यहाँ पीड़ित: {b} का ध्यान रखें, विशेषकर जब प्रगति या गोचर इस राशि को जगाए।', { b: bodyAtRisk }))
    }
    return { planet: p.id, sign: p.rashi, house, lines, bodyAtRisk }
  })
  const used = [...new Set(reading.planets.map((p) => p.rashi))].sort((a, b) => a - b)
  const symbols: BnnSymbolRow[] = used.map((sign) => ({
    sign,
    text: nFill(L, '{sign}: {t}', '{sign}: {t}', { sign: nR(sign, L), t: L === 'hi' ? SYMBOL_HI[sign]! : SYMBOL_EN[sign]! }),
  }))
  const home: BnnHomeRow[] = (['east', 'south', 'west', 'north'] as const).map((direction) => {
    const ids = reading.directions.find((d) => d.id === direction)?.planets ?? []
    const text = ids.length
      ? nFill(L, 'The {d} side of the home holds {h}. {names} colour it: {k}.', 'घर का {d} भाग {h} रखता है। {names} इसे रंग देते हैं: {k}।', {
        d: bnnDirectionLabel(direction, L), h: L === 'hi' ? HOME_HI[direction] : HOME_EN[direction], names: names(ids, L),
        k: ids.map((id) => bnnKarakaWords(id, L)).join('; '),
      })
      : nFill(L, 'The {d} side of the home holds {h}. No planet colours it.', 'घर का {d} भाग {h} रखता है। कोई ग्रह इसे रंग नहीं देता।', { d: bnnDirectionLabel(direction, L), h: L === 'hi' ? HOME_HI[direction] : HOME_EN[direction] })
    return { direction, planets: ids, text }
  })
  return { planets, symbols, home }
}

export { bnnDirection, bnnSignFrom }
