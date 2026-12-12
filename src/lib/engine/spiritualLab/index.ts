// ─────────────────────────────────────────────────────────────
//  src/lib/engine/spiritualLab/index.ts
//  Spiritual (Adhyatma Jyotish) lab (power users + admins).
//  buildSpiritualLab(chart) reads a chart the way the classes teach:
//  the four trikonas drawn as one yantra → the planetary ladder
//  (lagna, Sun, Moon, Ketu, Saturn, Mercury, Jupiter, Venus, Mars,
//  Rahu) → Moon, Ketu and Rahu in depth → the 9th house and the ishta
//  → dasha periods read for their spiritual theme, Sade Sati, the
//  age-sixty second cycle and the "revisit" homework.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { AyanamshaMode, ChartOutput, DashaNode, GrahaData, GrahaId, NodeMode, Rashi } from '@/types/astrology'
import { NODE_IDS, PLANET_IDS, dateToJD, getPlanetPosition, ketuLongitude } from '@/lib/engine/ephemeris'
import type { EngineLang } from '@/lib/engine/lang'
import { houseOf, toDate, ymd } from '@/lib/engine/remedyWorkbench/util'
import { buildCtx, type MedCtx } from '@/lib/engine/medicalLab/ctx'
import {
  AVATAR, DASHA_THEME, HOMEWORK, HOUSE_THEME, KETU_SIGN, LADDER, LAGNA_END, MOON_COMBO, MOON_ELEMENT, MOON_QUESTION, MOON_STALL,
  RAHU_EIGHTH, SIGN_ELEMENT, ELEMENT_NAME, TRIKONA, TRIKONA_ORDER,
  bi, type Bi, type Element, type LadderId, type MoonComboId, type Nine, type TrikonaId,
} from '@/lib/engine/spiritualLab/knowledge'
import { buildSpiritualLibrary, type LibrarySection } from '@/lib/engine/spiritualLab/notesLibrary'
export type { LibrarySection, NoteBlock } from '@/lib/engine/spiritualLab/notesLibrary'
export type { Element, TrikonaId }

export type Tone = 'pass' | 'warn' | 'fail' | 'info'

// ── Response types ──

export interface Finding { text: string; tone: Tone }
export interface Check { id: string; label: string; tone: Tone; text: string }

export interface YantraHouse { house: number; sign: number; signName: string; door: string; lord: string; planets: { id: GrahaId; name: string }[] }
export interface YantraTrikona { id: TrikonaId; name: string; goal: string; text: string; houses: YantraHouse[]; count: number; score: number }
export interface Yantra { trikonas: YantraTrikona[]; strongest: TrikonaId; text: string; doorNote: string }

export interface LadderStep { id: LadderId; name: string; role: string; text: string; place: string; read: string }

export interface MoonReport {
  signName: string
  nakshatra: string
  element: Element
  elementName: string
  elementText: string
  question: string
  stall: string | null
  sky: 'clear' | 'mixed' | 'clouded'
  skyText: string
  skyReasons: string[]
  combos: { id: MoonComboId; name: string; ordinary: string; spiritual: string }[]
  karma: string
  caveat: string
}

export type NodeVerdict = 'strong' | 'weak' | 'mixed' | 'neutral'
export interface KetuReport { signName: string; house: number; signText: string; houseText: string; verdict: NodeVerdict; verdictText: string; reasons: Finding[] }
export interface RahuReport { signName: string; house: number; houseText: string; verdict: NodeVerdict; verdictText: string; reasons: Finding[]; eighth: string | null; questions: string[] }

export interface NinthReport { signName: string; lord: string; lordPlace: string; occupants: string[]; text: string; findings: Finding[] }
export interface IshtaPick { from: number; planet: GrahaId; planetName: string; avatar: string; full: boolean; why: string }
export interface IshtaReport { picks: IshtaPick[]; marsDeities: string | null; text: string; caveat: string }

export interface TimelineRow {
  lordId: GrahaId
  lord: string
  start: string
  end: string
  ageFrom: number
  ageTo: number
  theme: string
  flag: string | null
  current: boolean
  past: boolean
}
export interface Highlight { md: string; ad: string; start: string; end: string; text: string }

export interface PeriodRef { level: string; lord: string; start: string; end: string }
export interface RevisitItem { id: 'Ra' | 'Sa' | 'Ke'; title: string; question: string; periods: PeriodRef[] }

export interface SadeSatiWindow { start: string; end: string; current: boolean }
export interface SadeSati { active: boolean; phase: 'rising' | 'peak' | 'setting' | null; text: string; windows: SadeSatiWindow[] }

export interface TransitRow { id: GrahaId; name: string; signName: string; fromLagna: number; fromMoon: number; note: string }
export interface Moment { periods: { level: string; lordId: GrahaId; lord: string; start: string; end: string; theme: string }[]; sadeSati: SadeSati; transits: TransitRow[]; text: string }

export interface SecondCycle { saturn: string | null; saturnAge: number | null; jupiter: string | null; jupiterAge: number | null; text: string }

export interface SpiritualLab {
  generatedAt: string
  asOf: string
  lang: EngineLang
  overview: { lagna: string; moon: string; ketu: string; rahu: string; strongest: string; ishta: string; headline: string[] }
  yantra: Yantra
  ladder: LadderStep[]
  moon: MoonReport
  ketu: KetuReport
  rahu: RahuReport
  checks: Check[]
  ninth: NinthReport
  ishta: IshtaReport
  lagnaEnd: { elementName: string; text: string }
  timeline: TimelineRow[]
  highlights: Highlight[]
  moment: Moment
  revisit: RevisitItem[]
  secondCycle: SecondCycle
  homework: string[]
  /** Notes library: every class teaching, tables, mind maps and the anonymised cases. */
  library: LibrarySection[]
}

export interface SpiritualLabView {
  charts: { id: 'D1' | 'D9' | 'D20'; asc: Rashi; grahas: GrahaData[] }[]
  moonNak: number
  vimshottari: DashaNode[]
  grahas: GrahaData[]
  ascRashi: Rashi
  currentMd: GrahaId | null
}

export interface SpiritualLabOptions {
  lang?: EngineLang
  now?: Date
  asOf?: Date | null
}

// ── Small helpers ──

const DIGNITY: Record<string, Bi> = {
  exalted: bi('exalted', 'उच्च'), moolatrikona: bi('moolatrikona', 'मूलत्रिकोण'), own: bi('own sign', 'स्वराशि'),
  great_friend: bi('great friend', 'अधिमित्र'), friend: bi('friend', 'मित्र'), neutral: bi('neutral', 'सम'),
  enemy: bi('enemy', 'शत्रु'), great_enemy: bi('great enemy', 'अधिशत्रु'), debilitated: bi('debilitated', 'नीच'),
}
const LEVEL: Bi[] = [bi('Mahadasha', 'महादशा'), bi('Antardasha', 'अंतर्दशा'), bi('Pratyantar', 'प्रत्यंतर')]
const YEAR_MS = 365.2425 * 86_400_000
const nakOf = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / (360 / 27)) % 27
const r1 = (n: number) => Math.round(n * 10) / 10
const trikonaOf = (h: number): TrikonaId => TRIKONA_ORDER.find((id) => TRIKONA[id].houses.includes(h)) ?? 'dharma'

interface SCtx extends MedCtx {
  at: Date
  birth: Date
  md: DashaNode | null
  ad: DashaNode | null
  pd: DashaNode | null
  ayan: AyanamshaMode
  nodeMode: NodeMode
}

const curNode = (nodes: DashaNode[] | undefined, at: Date) =>
  (nodes ?? []).find((n) => { const s = toDate(n.start), e = toDate(n.end); return s && e && s <= at && at < e }) ?? null

function buildSCtx(chart: ChartOutput, lang: EngineLang, at: Date): SCtx {
  const c = buildCtx(chart, lang)
  const md = curNode(chart.dashas?.vimshottari, at)
  const ad = curNode(md?.children, at)
  const pd = curNode(ad?.children, at)
  const birth = new Date((chart.meta.julianDay - 2440587.5) * 86_400_000)
  return {
    ...c, at, birth, md, ad, pd,
    ayan: (chart.meta.settings?.ayanamsha ?? 'lahiri') as AyanamshaMode,
    nodeMode: (chart.meta.settings?.nodeMode ?? 'true') as NodeMode,
  }
}

function transitLon(jd: number, id: GrahaId, ayan: AyanamshaMode, nodeMode: NodeMode): number {
  if (id === 'Ke') return ketuLongitude(getPlanetPosition(jd, NODE_IDS[nodeMode] ?? NODE_IDS.true, true, false, false, ayan).longitude)
  const pid = id === 'Ra' ? NODE_IDS[nodeMode] ?? NODE_IDS.true : PLANET_IDS[id as Exclude<GrahaId, 'Ke'>]
  return getPlanetPosition(jd, pid, true, false, false, ayan).longitude
}

const transitSign = (c: SCtx, id: GrahaId, at: Date): number | null => {
  try { return Math.floor(transitLon(dateToJD(at), id, c.ayan, c.nodeMode) / 30) + 1 } catch { return null }
}

const ageAt = (c: SCtx, d: Date | null) => (d ? r1((d.getTime() - c.birth.getTime()) / YEAR_MS) : 0)

function place(c: SCtx, id: string): string {
  const p = c.g(id)
  if (!p) return '—'
  const bits = [c.signName(p.rashi), c.f(bi('{h} house', '{h} भाव'), { h: c.ord(c.house(id)) }), c.nakName(p.nakshatraIndex)]
  const dig = DIGNITY[p.dignity]
  if (dig && !['Ra', 'Ke'].includes(id) && p.dignity !== 'neutral') bits.push(c.t(dig))
  if (p.isRetro && !['Ra', 'Ke'].includes(id)) bits.push(c.t(bi('retrograde', 'वक्री')))
  return bits.join(' · ')
}

// ── The yantra: four trikonas ──

function buildYantra(c: SCtx): Yantra {
  const deg = ((c.ascLon % 30) + 30) % 30
  const trikonas = TRIKONA_ORDER.map((id): YantraTrikona => {
    const T = TRIKONA[id]
    const houses = T.houses.map((h): YantraHouse => {
      const sign = c.signOfHouse(h)
      return {
        house: h, sign, signName: c.signName(sign), door: c.nakName(nakOf((sign - 1) * 30 + deg)), lord: c.gName(c.lordOf(h)),
        planets: c.occ(h).map((p) => ({ id: p, name: c.gName(p) })),
      }
    })
    let score = 0
    for (const h of T.houses) for (const p of c.occ(h)) score += 1 + (c.strong(p) ? 0.5 : 0) - (c.weak(p) ? 0.5 : 0)
    for (const h of T.houses) if (T.houses.includes(c.house(c.lordOf(h)))) score += 0.5
    return { id, name: c.t(T.name), goal: c.t(T.goal), text: c.t(T.text), houses, count: houses.reduce((n, x) => n + x.planets.length, 0), score: r1(score) }
  })
  const best = [...trikonas].sort((a, b) => b.score - a.score)[0]!
  return {
    trikonas,
    strongest: best.id,
    text: c.f(bi('Most weight sits in the {t} ({g}): {n} planets, weighed by strength and by lords placed inside it. The road runs most through this triangle.', 'सबसे अधिक भार {t} ({g}) में है: {n} ग्रह, उनके बल और भीतर बैठे स्वामियों के अनुसार। रास्ता सबसे ज्यादा इसी त्रिकोण से जाता है।'), { t: best.name, g: best.goal, n: best.count }),
    doorNote: c.t(bi('Door nakshatra: the lagna degree carried into each sign — the lab\'s way of seating nakshatras at the yantra\'s doors. The class reads the yantra by energy; this is only its outline.', 'द्वार नक्षत्र: लग्न का अंश हर राशि में ले जाकर — यंत्र के द्वारों पर नक्षत्र बैठाने का इस लैब का तरीका। कक्षा यंत्र को ऊर्जा से पढ़ती है; यह केवल उसकी रूपरेखा है।')),
  }
}

// ── The ladder ──

function buildLadder(c: SCtx, moon: MoonReport, ketu: KetuReport, rahu: RahuReport): LadderStep[] {
  return LADDER.map((s): LadderStep => {
    const name = s.id === 'La' ? c.t(bi('Lagna', 'लग्न')) : c.gName(s.id)
    const placeText = s.id === 'La' ? `${c.signName(c.asc)} · ${c.nakName(nakOf(c.ascLon))}` : place(c, s.id)
    let read = ''
    switch (s.id) {
      case 'La': read = c.f(bi('{e} lagna. {t}', '{e} लग्न। {t}'), { e: c.t(ELEMENT_NAME[SIGN_ELEMENT[c.asc]!]), t: c.t(LAGNA_END[SIGN_ELEMENT[c.asc]!]) }); break
      case 'Mo': read = c.f(bi('The soul\'s question: {q}', 'आत्मा का प्रश्न: {q}'), { q: moon.question }); break
      case 'Ke': read = `${ketu.signText} ${ketu.verdictText}`; break
      case 'Ra': read = `${rahu.houseText} ${rahu.verdictText}`; break
      case 'Ju': read = c.t(c.g('Ju')?.isRetro || c.weak('Ju') || c.afflicted('Ju')
        ? bi('Weak, retrograde or afflicted: the work of meaning may already be done.', 'कमजोर, वक्री या पीड़ित: अर्थ का काम शायद पूरा हो चुका।')
        : c.strong('Ju') ? bi('Strong: strong meaning and identity — keep the principles flexible, or they become the bondage.', 'बलवान: मजबूत अर्थ और पहचान — सिद्धांत लचीले रखो, वरना वही बंधन बनेंगे।')
          : bi('An ordinary Jupiter: it creates the need for a guru rather than giving one.', 'साधारण गुरु: गुरु देने के बजाय गुरु की आवश्यकता बनाता है।')); break
      default: {
        const h = c.house(s.id)
        read = c.f(bi('Works through the {h} house — {t}.', '{h} भाव से काम करता है — {t}।'), { h: c.ord(h), t: c.t(HOUSE_THEME[h]!) })
      }
    }
    return { id: s.id, name, role: c.t(s.role), text: c.t(s.text), place: placeText, read }
  })
}

// ── Moon ──

function buildMoon(c: SCtx): MoonReport {
  const sign = c.rashi('Mo')
  const el = SIGN_ELEMENT[sign]!
  const reasons: string[] = []
  let clouds = 0
  const add = (n: number, x: Bi, v: Record<string, string | number> = {}) => { clouds += n; reasons.push(c.f(x, v)) }
  if (!c.waxing) add(1, bi('waning Moon', 'कृष्ण पक्ष का चंद्र'))
  if (c.moonWeak) add(1, bi('weak in light (near new Moon) or debilitated', 'प्रकाश में कमजोर (अमावस्या के पास) या नीच'))
  for (const m of ['Sa', 'Ra', 'Ke', 'Ma', 'Su']) if (c.conj('Mo', m)) add(1, bi('with {p}', '{p} के साथ'), { p: c.gName(m) })
  for (const m of ['Sa', 'Ma', 'Ra', 'Ke']) if (!c.conj('Mo', m) && c.aspects(m, sign)) add(0.5, bi('aspected by {p}', '{p} की दृष्टि'), { p: c.gName(m) })
  if ([6, 8, 12].includes(c.house('Mo'))) add(1, bi('in the {h} house', '{h} भाव में'), { h: c.ord(c.house('Mo')) })
  if (c.jupiterOn(sign)) { clouds -= 1; reasons.push(c.t(bi('Jupiter on the Moon clears the sky', 'चंद्र पर गुरु आकाश साफ करता है'))) }
  const sky: MoonReport['sky'] = clouds <= 1 ? 'clear' : clouds <= 3 ? 'mixed' : 'clouded'
  const SKY: Record<MoonReport['sky'], Bi> = {
    clear: bi('A clear sky: few clouds in the chart combinations around the Moon.', 'निर्मल आकाश: चंद्र के आसपास के योगों में कम बादल।'),
    mixed: bi('A sky with some clouds: emotional karma is still being worked through.', 'कुछ बादलों वाला आकाश: भावनात्मक कर्म अभी चल रहे हैं।'),
    clouded: bi('A sky full of clouds — lightning, storms and rain: much karma still sits in the Moon. The same combinations in a purified Moon become a portal.', 'बादलों से भरा आकाश — बिजली, तूफान, बारिश: चंद्र में अभी बहुत कर्म है। यही योग शुद्ध चंद्र में द्वार बनते हैं।'),
  }
  const ids: MoonComboId[] = ['Sa', 'Ra', 'Ke', 'Su', 'Ma']
  const combos = ids.filter((id) => c.conj('Mo', id)).map((id) => ({ id, name: c.t(MOON_COMBO[id].name), ordinary: c.t(MOON_COMBO[id].ordinary), spiritual: c.t(MOON_COMBO[id].spiritual) }))
  const withMoon = c.inSign(sign).filter((p) => p !== 'Mo')
  const stall = MOON_STALL[sign]
  return {
    signName: c.signName(sign),
    nakshatra: c.nakName(c.g('Mo')?.nakshatraIndex ?? 0),
    element: el,
    elementName: c.t(ELEMENT_NAME[el]),
    elementText: c.t(MOON_ELEMENT[el]),
    question: c.t(MOON_QUESTION[sign]!),
    stall: stall ? c.t(stall) : null,
    sky,
    skyText: c.t(SKY[sky]),
    skyReasons: reasons,
    combos,
    karma: withMoon.length
      ? c.f(bi('{p} sit with the Moon: karma is still left in it, and where karma is left, pain is left — however good or bad the planet.', '{p} चंद्र के साथ बैठे हैं: उसमें अभी कर्म बचा है, और जहां कर्म बचा है वहां पीड़ा बची है — ग्रह कितना भी अच्छा या बुरा हो।'), { p: withMoon.map(c.gName).join(', ') })
      : c.t(bi('No planet sits with the Moon: less karma is held in it.', 'चंद्र के साथ कोई ग्रह नहीं: उसमें कम कर्म बंधा है।')),
    caveat: c.t(bi('This is inspection — chart combinations. How pure the Moon really is, is read by introspection, from its energy: 20 people with this Moon will show 20 different fears.', 'यह निरीक्षण है — कुंडली के योग। चंद्र वास्तव में कितना निर्मल है यह आत्मनिरीक्षण से, उसकी ऊर्जा से पढ़ा जाता है: इसी चंद्र वाले 20 लोगों में 20 अलग डर दिखेंगे।')),
  }
}

// ── Ketu and Rahu ──

function verdictOf(strong: number, weak: number): NodeVerdict {
  if (strong && weak) return 'mixed'
  if (strong) return 'strong'
  if (weak) return 'weak'
  return 'neutral'
}

function buildKetu(c: SCtx): KetuReport {
  const h = c.house('Ke'), s = c.rashi('Ke')
  const reasons: Finding[] = []
  let st = 0, wk = 0
  const pos = (x: Bi, v: Record<string, string | number> = {}) => { st++; reasons.push({ tone: 'pass', text: c.f(x, v) }) }
  const neg = (x: Bi, v: Record<string, string | number> = {}) => { wk++; reasons.push({ tone: 'warn', text: c.f(x, v) }) }
  if ([3, 7, 11].includes(h)) neg(bi('In a kama house (the {h}): caught between desires, neither leaving them nor owning them.', 'काम भाव ({h}) में: इच्छाओं के बीच फंसा, न छोड़ पाता है न अपना पाता है।'), { h: c.ord(h) })
  if (s === 4 && !c.conj('Ke', 'Mo')) neg(bi('In Cancer without the Moon: nothing to eclipse — an empty sword.', 'कर्क में चंद्र के बिना: ग्रहण करने को कुछ नहीं — खाली तलवार।'))
  if (s === 5 && !c.conj('Ke', 'Su')) neg(bi('In Leo without the Sun: nothing to eclipse — an empty sword.', 'सिंह में सूर्य के बिना: ग्रहण करने को कुछ नहीं — खाली तलवार।'))
  const lum = (['Su', 'Mo'] as const).filter((x) => c.linked('Ke', x))
  if (lum.length) pos(bi('Joined to or facing {p}: it can cut the memories and the purpose that keep you from the door.', '{p} से जुड़ा या सामने: वह उन स्मृतियों और उद्देश्य को काट सकता है जो द्वार से दूर रखते हैं।'), { p: lum.map(c.gName).join(', ') })
  if ([1, 8, 12].includes(h)) pos(bi('In the {h} house: for such people this life is a formality — they wait to go and do not fear it.', '{h} भाव में: ऐसे लोगों के लिए यह जीवन औपचारिकता है — जाने की प्रतीक्षा, डर नहीं।'), { h: c.ord(h) })
  if (s === 12) pos(bi('In Pisces: towards sahaj (natural) moksha.', 'मीन में: सहज मोक्ष की ओर।'))
  if (c.conj('Ke', 'Ma')) reasons.push({ tone: 'warn', text: c.t(bi('With Mars: Ketu knows the past karma and Mars burns it — but in bad company it can cut one off from family and society. Watch its road.', 'मंगल के साथ: केतु पिछला कर्म जानता है और मंगल जलाता है — पर गलत संगति में परिवार और समाज से काट सकता है। इसका रास्ता देखें।')) })
  const verdict = verdictOf(st, wk)
  const VT: Record<NodeVerdict, Bi> = {
    strong: bi('A strong Ketu: it remembers you were a seeker before; what it detaches from, you do not look back at.', 'बलवान केतु: उसे याद है कि आप पहले साधक रहे; जिससे विरक्त करता है उसे पलटकर नहीं देखते।'),
    weak: bi('A Ketu low on platform: its test may throw you back into the world before it separates you.', 'मंच विहीन केतु: अलग करने से पहले उसकी परीक्षा आपको संसार में वापस डाल सकती है।'),
    mixed: bi('Ketu has both support and drag: read which way its periods turn.', 'केतु को सहारा भी और खिंचाव भी: देखें उसकी अवधि किस ओर मुड़ती है।'),
    neutral: bi('An ordinary Ketu: it works through its house and sign.', 'साधारण केतु: अपने भाव और राशि से काम करता है।'),
  }
  return {
    signName: c.signName(s), house: h, signText: c.t(KETU_SIGN[s]!),
    houseText: c.f(bi('Already done in a past life: {t}. Do not cling to this house — Ketu takes away here only what is of no use.', 'पिछले जन्म में पूरा हो चुका: {t}। इस भाव से चिपको मत — केतु यहां वही छुड़वाता है जो काम का नहीं।'), { t: c.t(HOUSE_THEME[h]!) }),
    verdict, verdictText: c.t(VT[verdict]), reasons,
  }
}

function buildRahu(c: SCtx): RahuReport {
  const h = c.house('Ra'), s = c.rashi('Ra')
  const tri = trikonaOf(h)
  const reasons: Finding[] = []
  let verdict: NodeVerdict = 'neutral'
  const helpers = (['Ju', 'Ma'] as const).filter((x) => c.linked('Ra', x))
  if (tri === 'kama') { verdict = 'strong'; reasons.push({ tone: 'pass', text: c.f(bi('In a kama house (the {h}): Rahu is strongest here.', 'काम भाव ({h}) में: राहु यहां सबसे बलवान।'), { h: c.ord(h) }) }) }
  else if (tri === 'artha') { verdict = 'strong'; reasons.push({ tone: 'pass', text: c.f(bi('In an artha house (the {h}): good for Rahu.', 'अर्थ भाव ({h}) में: राहु के लिए अच्छा।'), { h: c.ord(h) }) }) }
  else if (tri === 'moksha') {
    if (helpers.length) { verdict = 'strong'; reasons.push({ tone: 'pass', text: c.f(bi('In a moksha house (the {h}), supported by {p}: it can pour its spiritual energy.', 'मोक्ष भाव ({h}) में, {p} का सहारा: अपनी आध्यात्मिक ऊर्जा दे सकता है।'), { h: c.ord(h), p: helpers.map(c.gName).join(', ') }) }) }
    else { verdict = 'mixed'; reasons.push({ tone: 'warn', text: c.f(bi('In a moksha house (the {h}) without Jupiter or Mars to support it: conditional.', 'मोक्ष भाव ({h}) में बिना गुरु या मंगल के सहारे: सशर्त।'), { h: c.ord(h) }) }) }
  } else reasons.push({ tone: 'info', text: c.f(bi('In a dharma house (the {h}): the class did not grade Rahu here.', 'धर्म भाव ({h}) में: कक्षा ने यहां राहु का ग्रेड नहीं बताया।'), { h: c.ord(h) }) })
  if (c.conj('Ra', 'Ma')) reasons.push({ tone: 'warn', text: c.t(bi('With Mars: its periods can press on the mind enough to be mistaken for possession.', 'मंगल के साथ: इसकी अवधि मन पर इतना दबाव डाल सकती है कि उसे भूत बाधा समझ लिया जाए।')) })
  if (c.conj('Ra', 'Ve')) reasons.push({ tone: 'info', text: c.t(bi('With Venus: memorable events, remembered with time and date.', 'शुक्र के साथ: यादगार प्रसंग, समय और तारीख सहित याद रहने वाले।')) })
  const VT: Record<NodeVerdict, Bi> = {
    strong: bi('A strong Rahu: a yogi\'s chart usually has one — it gives experience, and breaks the illusion of "I am a seeker".', 'बलवान राहु: योगी की कुंडली में प्रायः होता है — अनुभव देता है, और "मैं साधक हूं" का भ्रम तोड़ता है।'),
    mixed: bi('A conditional Rahu: watch it, do not suppress it.', 'सशर्त राहु: इसे देखो, दबाओ मत।'),
    weak: bi('Rahu loses energy here; it is distracted rather than weak.', 'राहु यहां ऊर्जा खोता है; कमजोर कम, भटका ज्यादा।'),
    neutral: bi('Read Rahu by its house and the three questions.', 'राहु को उसके भाव और तीन प्रश्नों से पढ़ें।'),
  }
  const eighth = h === 8 && RAHU_EIGHTH[s] ? c.t(RAHU_EIGHTH[s]!) : null
  const theme = c.t(HOUSE_THEME[h]!)
  return {
    signName: c.signName(s), house: h,
    houseText: c.f(bi('Incomplete memory from past lives: {t}. It pulls you back here until it is watched, not suppressed.', 'पिछले जन्मों की अधूरी स्मृति: {t}। जब तक देखा न जाए, दबाया नहीं, यह यहीं खींचता है।'), { t: theme }),
    verdict, verdictText: c.t(VT[verdict]), reasons, eighth,
    questions: [
      c.f(bi('Which experience of {t} does this Rahu want completed?', '{t} का कौन सा अनुभव यह राहु पूरा करना चाहता है?'), { t: theme }),
      c.t(bi('Which identity can the person not leave?', 'व्यक्ति किस पहचान से मुक्त नहीं हो पा रहा?')),
      c.t(bi('Which emptiness do they want to fill?', 'वे किस खालीपन को भरना चाहते हैं?')),
    ],
  }
}

// ── Checks the class gave as rules ──

function buildChecks(c: SCtx, ketu: KetuReport, rahu: RahuReport): Check[] {
  const out: Check[] = []
  const add = (id: string, label: Bi, tone: Tone, text: Bi, v: Record<string, string | number> = {}) => out.push({ id, label: c.t(label), tone, text: c.f(text, v) })
  const el = (id: string) => SIGN_ELEMENT[c.rashi(id)]

  // Sun – Moon – Ketu in mutual trine
  if (c.g('Su') && c.g('Mo') && c.g('Ke') && el('Su') === el('Mo') && el('Mo') === el('Ke')) {
    const sunWeak = c.weak('Su') || c.conj('Su', 'Ra') || c.conj('Su', 'Ke')
    const moonSens = el('Mo') === 'water' || c.moonWeak
    const ketuStrong = ketu.verdict === 'strong'
    const missing = [!sunWeak && c.t(bi('the Sun is not weak or eclipsed', 'सूर्य कमजोर या ग्रहित नहीं')), !moonSens && c.t(bi('the Moon is not especially sensitive', 'चंद्र विशेष संवेदनशील नहीं')), !ketuStrong && c.t(bi('Ketu is not clearly strong', 'केतु स्पष्ट बलवान नहीं'))].filter(Boolean) as string[]
    if (!missing.length) add('moksha-trikona', bi('Sun–Moon–Ketu trikona: moksha yoga', 'सूर्य–चंद्र–केतु त्रिकोण: मोक्ष योग'), 'pass', bi('Sun, Moon and Ketu share one element with a weak Sun, a sensitive Moon and a strong Ketu: a soul not born for this world — it comes for its last karma or for God\'s work.', 'सूर्य, चंद्र और केतु एक ही तत्व में, कमजोर सूर्य, संवेदनशील चंद्र और बलवान केतु के साथ: ऐसी आत्मा इस संसार के लिए नहीं जन्मी — अपना अंतिम कर्म या ईश्वर का कर्म करने आई है।'))
    else add('moksha-trikona', bi('Sun–Moon–Ketu trikona (partial)', 'सूर्य–चंद्र–केतु त्रिकोण (आंशिक)'), 'info', bi('The three share one element, but {m}. The full yoga needs all three conditions.', 'तीनों एक तत्व में हैं, पर {m}। पूरे योग के लिए तीनों शर्तें चाहिए।'), { m: missing.join('; ') })
  }

  // Jupiter
  const ju = c.g('Ju')
  if (ju) {
    if (ju.isRetro || c.weak('Ju') || c.afflicted('Ju')) add('jupiter-done', bi('Jupiter: meaning may be complete', 'गुरु: अर्थ का काम पूरा हो सकता है'), 'pass', bi('A weak, retrograde or afflicted Jupiter — as in saints and freed souls: release needs emptiness, not meaning.', 'कमजोर, वक्री या पीड़ित गुरु — जैसा संतों और मुक्त आत्माओं में: मुक्ति को अर्थ नहीं, रिक्तता चाहिए।'))
    else if (c.strong('Ju')) add('jupiter-strong', bi('Strong Jupiter: moksha further away', 'बलवान गुरु: मोक्ष दूर'), 'warn', bi('Strong philosophy and ethics give a strong identity, and that identity becomes the bondage before you notice. Keep the principles under your control, not yourself under theirs.', 'मजबूत दर्शन और नैतिकता मजबूत पहचान देते हैं, और वही पहचान बिना पता चले बंधन बनती है। सिद्धांत आपके नियंत्रण में हों, आप उनके नहीं।'))
    if (ju.isRetro && c.house('Ju') === 9) add('jupiter-9-retro', bi('Retrograde Jupiter in the 9th', '9वें भाव में वक्री गुरु'), 'info', bi('As in a class case: a bodily guru can block the karma here — expect a subtle guru, a sadguru and a mental diksha.', 'कक्षा के एक केस की तरह: यहां दैहिक गुरु कर्म में बाधा बन सकता है — सूक्ष्म गुरु, सद्गुरु और मानसिक दीक्षा की अपेक्षा करें।'))
    if (c.linked('Ju', 'Su')) add('jupiter-sun', bi('Jupiter on the Sun', 'सूर्य पर गुरु'), 'pass', bi('Jupiter joins or aspects the Sun: in a class case this built a temple, even a small one.', 'गुरु सूर्य के साथ या उसे देखता है: कक्षा के एक केस में इसी ने मंदिर बनवाया, छोटा ही सही।'))
  }

  // Saturn and Rahu together: the saint pattern
  const saStrong = c.strong('Sa') || (c.ratio('Sa') ?? 0) >= 1
  if (saStrong && rahu.verdict === 'strong') add('saturn-rahu', bi('Saturn and Rahu both carry weight', 'शनि और राहु दोनों में बल'), 'pass', bi('A saint\'s chart usually has both: without Saturn no discipline, without Rahu the illusion does not break.', 'संत की कुंडली में प्रायः दोनों: शनि बिना अनुशासन नहीं, राहु बिना भ्रम नहीं टूटता।'))

  // Mars
  const ma = c.g('Ma')
  if (ma) {
    const why: string[] = []
    if (['fire', 'water'].includes(el('Ma')!)) why.push(c.f(bi('a {e} sign', '{e} राशि'), { e: c.t(ELEMENT_NAME[el('Ma')!]) }))
    const links = (['Sa', 'Ke', 'Ra', 'Mo'] as const).filter((x) => c.linked('Ma', x))
    if (links.length) why.push(c.f(bi('linked to {p}', '{p} से संबंध'), { p: links.map(c.gName).join(', ') }))
    if ([6, 8, 12].includes(c.house('Ma'))) why.push(c.f(bi('the {h} house', '{h} भाव'), { h: c.ord(c.house('Ma')) }))
    if (why.length) add('mars-path', bi('Mars leads to adhyatma', 'मंगल अध्यात्म की ओर'), 'pass', bi('Mars in {w}: it leads to adhyatma in some form — the strength for tapas, vrat and long japa.', 'मंगल {w} में: किसी न किसी रूप में अध्यात्म की ओर ले जाता है — तप, व्रत और लंबे जप की शक्ति।'), { w: why.join('; ') })
    if (ma.rashi === 5) {
      const plus = [c.conj('Ma', 'Su') && c.t(bi('the Sun with it — king and commander together', 'साथ में सूर्य — राजा और सेनापति साथ')), c.jupiterOn(5) && c.t(bi('Jupiter\'s aspect — gold on top, guiding what to burn', 'गुरु की दृष्टि — सोने पे सुहागा, बताती है क्या जलाना है'))].filter(Boolean) as string[]
      add('mars-leo', bi('Mars in Leo', 'सिंह में मंगल'), 'pass', bi('The best Mars in adhyatma: it kills the public "I" itself, and silence becomes the identity.{p}', 'अध्यात्म में सबसे अच्छा मंगल: सार्वजनिक "मैं" को ही मारता है, और मौन पहचान बनता है।{p}'), { p: plus.length ? ` ${plus.join('; ')}.` : '' })
    }
    const maStrong = c.strong('Ma') || (c.ratio('Ma') ?? 0) >= 1.25
    if (maStrong && c.weak('Mo')) add('moon-mars', bi('Weak Moon, strong Mars', 'कमजोर चंद्र, बलवान मंगल'), 'warn', bi('The fire can burn the holder: impatience, sadhana left midway. Placement decides — Mars in a burning place with the Moon in a spiritual place is still a good yoga.', 'अग्नि धारक को जला सकती है: अधीरता, साधना बीच में छोड़ना। स्थिति निर्णय करती है — जलाने वाली जगह मंगल और आध्यात्मिक जगह चंद्र फिर भी अच्छा योग है।'))
    if (maStrong && c.weak('Me') && c.weak('Ve') && c.weak('Sa')) add('mars-ugra', bi('Mars ahead of Mercury, Venus and Saturn', 'बुध, शुक्र और शनि से आगे मंगल'), 'warn', bi('A strong Mars before Mercury, Venus and Saturn have done their work can make a fierce (ugra) seeker: anger, fanaticism, punishing others and oneself.', 'बुध, शुक्र और शनि के काम से पहले प्रबल मंगल उग्र साधक बना सकता है: क्रोध, कट्टरता, दूसरों और स्वयं को दंड।'))
    if (c.linked('Ma', 'Ve')) add('mars-venus', bi('Mars–Venus', 'मंगल–शुक्र'), 'info', bi('Often read at its worst; in adhyatma it gives good results — read which Mars and which Venus.', 'अक्सर सबसे बुरे अर्थ में पढ़ा जाता है; अध्यात्म में अच्छा फल देता है — पढ़ें कैसा मंगल और कैसा शुक्र।'))
    if (c.linked('Ma', 'Ke')) add('mars-ketu', bi('Ketu–Mars: "Ketu is like Mars"', 'केतु–मंगल: "कुजवत केतु"'), 'info', bi('Ketu knows the past-life karma and Mars burns it. Such a seeker tends to rush the sadhana; position decides where the fire goes.', 'केतु पूर्व जन्म का कर्म जानता है और मंगल उसे जलाता है। ऐसा साधक साधना में जल्दबाजी करता है; स्थिति तय करती है कि अग्नि कहां जाती है।'))
    if (c.linked('Ma', 'Me')) add('mercury-mars', bi('Mercury–Mars', 'बुध–मंगल'), 'info', bi('Mercury carries the ego of the intellect; Mars joining it needs care. Position decides.', 'बुध में बुद्धि का अहं है; मंगल का साथ सावधानी मांगता है। स्थिति निर्णय करती है।'))
    const others = (['Su', 'Mo', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as const).filter((x) => c.g(x) && c.linked('Ma', x))
    if (!others.length) add('mars-alone', bi('Mars alone', 'अकेला मंगल'), 'warn', bi('No planet joins or aspects Mars. Mars left without support can turn destructive — the ground of what people call black or white magic. It needs a guide for what to burn.', 'कोई ग्रह मंगल के साथ नहीं या उसे नहीं देखता। बिना सहारे का मंगल विनाशक हो सकता है — जिसे लोग काला या सफेद जादू कहते हैं उसकी जमीन। उसे मार्गदर्शक चाहिए कि क्या जलाना है।'))
  }

  // Jupiter–Rahu: defamed without reason
  if (c.linked('Ju', 'Ra')) add('jupiter-rahu', bi('Jupiter–Rahu', 'गुरु–राहु'), 'info', bi('Guru–Rahu is defamed without reason. In adhyatma read its position before judging: meaning and illusion meet here, and either can teach.', 'गुरु–राहु को बेवजह बदनाम किया गया है। अध्यात्म में निर्णय से पहले इसकी स्थिति पढ़ें: यहां अर्थ और भ्रम मिलते हैं, और दोनों सिखा सकते हैं।'))

  // Born in a Rahu dasha
  const first = (c.chart.dashas?.vimshottari ?? []).find((n) => { const s = toDate(n.start), e = toDate(n.end); return s && e && s <= c.birth && c.birth < e })
  if (first?.lord === 'Ra') add('born-rahu', bi('Born in a Rahu dasha', 'राहु की दशा में जन्म'), 'info', bi('Service begins at birth, through the parents: around the birth the family starts some good work for others, and it runs while the child grows towards twelve. Ask the family.', 'सेवा जन्म से ही, माता-पिता के द्वारा शुरू होती है: जन्म के आसपास परिवार दूसरों के लिए कोई भला काम शुरू करता है, जो बच्चे के बारह वर्ष तक चलता है। परिवार से पूछें।'))
  return out
}

// ── 9th house and ishta ──

function buildNinth(c: SCtx): NinthReport {
  const s = c.signOfHouse(9), L = c.lordOf(9)
  const occ = c.occ(9)
  const findings: Finding[] = occ.map((p) => ({
    tone: 'pass' as Tone,
    text: ['Ra', 'Ke', 'Sa'].includes(p)
      ? c.f(bi('{p} in the 9th also brings blessings, on its own frequency.', '9वें में {p} भी अपनी आवृत्ति पर आशीर्वाद लाता है।'), { p: c.gName(p) })
      : c.f(bi('{p} in the 9th: its own spiritual power flows as blessing.', '9वें में {p}: उसकी अपनी आध्यात्मिक शक्ति आशीर्वाद बनकर बहती है।'), { p: c.gName(p) }),
  }))
  if (c.jupiterOn(s) && c.house('Ju') !== 9) findings.push({ tone: 'pass', text: c.t(bi('Jupiter aspects the 9th: the guru\'s house is watched over.', 'गुरु की 9वें पर दृष्टि: गुरुओं के भाव पर कृपा।')) })
  if ([6, 8, 12].includes(c.house(L))) findings.push({ tone: 'info', text: c.f(bi('The 9th lord sits in the {h}: the blessing runs through {t}.', 'भाग्येश {h} भाव में: आशीर्वाद {t} से होकर बहता है।'), { h: c.ord(c.house(L)), t: c.t(HOUSE_THEME[c.house(L)]!) }) })
  return {
    signName: c.signName(s), lord: c.gName(L), lordPlace: place(c, L), occupants: occ.map(c.gName),
    text: c.t(bi('First see how many blessings a chart carries — from the 9th house. Whatever sits there, even a "bad" yoga, can bring blessings: read on which frequency, and whether it can run at all.', 'सबसे पहले देखें कि कुंडली पर कितने आशीर्वाद हैं — नवम भाव से। वहां जो भी बैठा हो, "बुरा" योग भी, आशीर्वाद ला सकता है: पढ़ें किस आवृत्ति पर, और चल भी पा रहा है या नहीं।')),
    findings,
  }
}

function buildIshta(c: SCtx): IshtaReport {
  const pickFrom = (h: number): IshtaPick => {
    const occ = c.occ(h)
    const ranked = [...occ].sort((a, b) => (c.strong(b) ? 1 : 0) - (c.strong(a) ? 1 : 0) || (c.weak(a) ? 1 : 0) - (c.weak(b) ? 1 : 0))
    const planet = (ranked[0] ?? c.lordOf(h)) as GrahaId
    const av = AVATAR[planet as Nine]
    const why = ranked.length
      ? c.f(bi('{p} sits in the {h}', '{p} {h} भाव में बैठा'), { p: c.gName(planet), h: c.ord(h) })
      : c.f(bi('the {h} is empty; its lord {p} sits in the {x}', '{h} भाव खाली; उसका स्वामी {p} {x} भाव में'), { h: c.ord(h), p: c.gName(planet), x: c.ord(c.house(planet)) })
    return { from: h, planet, planetName: c.gName(planet), avatar: c.t(av.name), full: av.full, why }
  }
  const picks = [pickFrom(5), pickFrom(9)]
  const marsDeities = picks.some((p) => p.planet === 'Ma') ? c.t(bi('Mars deities: Hanuman, Bhairava, Kartikeya / Murugan.', 'मंगल के देव: हनुमान, भैरव, कार्तिकेय / मुरुगन।')) : null
  return {
    picks, marsDeities,
    text: c.f(bi('For the ishta, the class reads the 5th first, then the 9th. Here: {a} ({p}) from the 5th, {b} ({q}) from the 9th.', 'इष्ट के लिए कक्षा पहले पंचम, फिर नवम पढ़ती है। यहां: पंचम से {a} ({p}), नवम से {b} ({q})।'), { a: picks[0]!.avatar, p: picks[0]!.planetName, b: picks[1]!.avatar, q: picks[1]!.planetName }),
    caveat: c.t(bi('Avatars follow BPHS. The form of the deity changes with where and how the planet sits — and love for a deity should come from within, not from seeing others.', 'अवतार बीपीएचएस के अनुसार। ग्रह कहां और कैसे बैठा है उससे देव का स्वरूप बदलता है — और देव से प्रीति भीतर से आनी चाहिए, दूसरों को देखकर नहीं।')),
  }
}

// ── Dasha and time ──

function buildTimeline(c: SCtx): { rows: TimelineRow[]; highlights: Highlight[] } {
  const rows: TimelineRow[] = []
  const highlights: Highlight[] = []
  for (const n of c.chart.dashas?.vimshottari ?? []) {
    const s = toDate(n.start), e = toDate(n.end)
    if (!s || !e) continue
    if (ageAt(c, s) > 100) continue
    const flag = n.lord === 'Ra' || n.lord === 'Ve'
      ? c.t(bi('Rahu and Venus dashas give spirituality in some form.', 'राहु और शुक्र की दशा किसी न किसी रूप में अध्यात्म देती है।'))
      : n.lord === 'Ke' ? c.t(bi('Expect changes of place; silence is its mantra.', 'स्थान परिवर्तन की अपेक्षा; मौन इसका मंत्र।'))
        : n.lord === 'Sa' ? c.t(bi('Time seems to stop; the witness is born.', 'समय रुका सा लगता है; साक्षी जन्म लेता है।')) : null
    rows.push({
      lordId: n.lord as GrahaId, lord: c.gName(n.lord), start: ymd(s), end: ymd(e), ageFrom: Math.max(0, ageAt(c, s)), ageTo: ageAt(c, e),
      theme: c.t(DASHA_THEME[n.lord as Nine]), flag, current: s <= c.at && c.at < e, past: e <= c.at,
    })
    for (const a of n.children ?? []) {
      const pair = `${n.lord}-${a.lord}`
      if (pair !== 'Ra-Ve' && pair !== 'Ve-Ra') continue
      const as = toDate(a.start), ae = toDate(a.end)
      if (!as || !ae || ae <= c.birth) continue
      highlights.push({ md: c.gName(n.lord), ad: c.gName(a.lord), start: ymd(as), end: ymd(ae), text: c.t(bi('Rahu–Venus: memorable events, remembered with time and date; with a spiritual Venus, experiences at holy places never forgotten.', 'राहु–शुक्र: समय और तारीख सहित याद रहने वाले प्रसंग; आध्यात्मिक शुक्र हो तो तीर्थों के कभी न भूलने वाले अनुभव।')) })
    }
  }
  return { rows, highlights }
}

/** Sade Sati windows (Saturn in the 12th, 1st or 2nd from the natal Moon), scanned monthly. */
function sadeSatiWindows(c: SCtx): { start: Date; end: Date }[] | null {
  const moon = c.rashi('Mo')
  const out: { start: Date; end: Date }[] = []
  const stop = new Date(Math.max(c.at.getTime(), c.birth.getTime()) + 30 * YEAR_MS)
  let open: Date | null = null
  let last: Date | null = null
  for (let t = c.birth.getTime(); t <= stop.getTime(); t += 30 * 86_400_000) {
    const d = new Date(t)
    const s = transitSign(c, 'Sa', d)
    if (s == null) return null
    const inSS = [12, 1, 2].includes(houseOf(s, moon))
    if (inSS) { if (!open) open = d; last = d }
    else if (open && last && t - last.getTime() > 400 * 86_400_000) { out.push({ start: open, end: last }); open = null; last = null }
  }
  if (open && last) out.push({ start: open, end: last })
  return out
}

function buildSadeSati(c: SCtx): SadeSati {
  const s = transitSign(c, 'Sa', c.at)
  const wins = sadeSatiWindows(c) ?? []
  const windows = wins.map((w) => ({ start: ymd(w.start), end: ymd(w.end), current: w.start <= c.at && c.at <= new Date(w.end.getTime() + 31 * 86_400_000) }))
  if (s == null) return { active: false, phase: null, text: c.t(bi('Transits unavailable.', 'गोचर उपलब्ध नहीं।')), windows }
  const h = houseOf(s, c.rashi('Mo'))
  const phase = h === 12 ? 'rising' : h === 1 ? 'peak' : h === 2 ? 'setting' : null
  const PH: Record<'rising' | 'peak' | 'setting', Bi> = {
    rising: bi('Sade Sati is rising (Saturn in the 12th from the Moon).', 'साढ़ेसाती का आरंभ (चंद्र से 12वें में शनि)।'),
    peak: bi('Sade Sati is at its peak (Saturn over the Moon).', 'साढ़ेसाती का शिखर (चंद्र पर शनि)।'),
    setting: bi('Sade Sati is setting (Saturn in the 2nd from the Moon).', 'साढ़ेसाती का अंतिम चरण (चंद्र से 2रे में शनि)।'),
  }
  const text = phase
    ? `${c.t(PH[phase])} ${c.t(bi('What leaves you now is needed for your protection later.', 'अभी जो छूटता है वह आगे आपकी रक्षा के लिए जरूरी है।'))}`
    : c.t(bi('Not in Sade Sati now.', 'अभी साढ़ेसाती नहीं।'))
  return { active: !!phase, phase, text, windows }
}

function buildMoment(c: SCtx): Moment {
  const nodes = [c.md, c.ad, c.pd].filter(Boolean) as DashaNode[]
  const periods = nodes.map((n, i) => ({ level: c.t(LEVEL[i]!), lordId: n.lord as GrahaId, lord: c.gName(n.lord), start: ymd(toDate(n.start)), end: ymd(toDate(n.end)), theme: c.t(DASHA_THEME[n.lord as Nine]) }))
  const sadeSati = buildSadeSati(c)
  const moon = c.rashi('Mo')
  const transits: TransitRow[] = []
  for (const id of ['Sa', 'Ju', 'Ra', 'Ke'] as GrahaId[]) {
    const s = transitSign(c, id, c.at)
    if (s == null) continue
    const fl = houseOf(s, c.asc), fm = houseOf(s, moon)
    const notes: string[] = []
    if (fm === 1) notes.push(c.t(bi('over the natal Moon', 'जन्म चंद्र पर')))
    if (fl === 1) notes.push(c.t(bi('over the lagna', 'लग्न पर')))
    if (s === c.rashi('Ke') && id !== 'Ke') notes.push(c.t(bi('over natal Ketu', 'जन्म केतु पर')))
    if (s === c.rashi('Ra') && id !== 'Ra') notes.push(c.t(bi('over natal Rahu', 'जन्म राहु पर')))
    if (fl === 9) notes.push(c.t(bi('through the 9th (blessings)', '9वें से (आशीर्वाद)')))
    if ([8, 12].includes(fl)) notes.push(c.f(bi('through the {h} (moksha trikona)', '{h} से (मोक्ष त्रिकोण)'), { h: c.ord(fl) }))
    transits.push({ id, name: c.gName(id), signName: c.signName(s), fromLagna: fl, fromMoon: fm, note: notes.join('; ') })
  }
  const text = periods.length
    ? c.f(bi('{m} with {a}: {t}', '{m} में {a}: {t}'), { m: periods[0]!.lord, a: periods[1]?.lord ?? '—', t: periods[1]?.theme ?? periods[0]!.theme })
    : c.t(bi('No running dasha found.', 'चालू दशा नहीं मिली।'))
  return { periods, sadeSati, transits, text }
}

function buildRevisit(c: SCtx): RevisitItem[] {
  const Q: Record<'Ra' | 'Sa' | 'Ke', { title: Bi; q: Bi }> = {
    Ra: { title: bi('Revisit your Rahu periods', 'अपनी राहु अवधियां दोबारा देखें'), q: bi('Is the experience of that period still with you today? What did it give that you never wanted, never even dreamt of?', 'क्या उस अवधि का अनुभव आज भी आपके साथ है? उसने क्या दिया जो आपने कभी चाहा ही नहीं, सपने में भी नहीं?') },
    Sa: { title: bi('Revisit your Saturn periods and Sade Sati', 'अपनी शनि अवधियां और साढ़ेसाती दोबारा देखें'), q: bi('What left you then that protects you now?', 'तब क्या छूटा जो आज आपकी रक्षा करता है?') },
    Ke: { title: bi('Revisit your Ketu periods', 'अपनी केतु अवधियां दोबारा देखें'), q: bi('What did it take away that you now see was of no use? How many times did your place change?', 'उसने क्या छुड़वाया जो अब दिखता है कि काम का नहीं था? कितनी बार स्थान बदला?') },
  }
  return (['Ra', 'Sa', 'Ke'] as const).map((id): RevisitItem => {
    const periods: (PeriodRef & { t: number })[] = []
    for (const md of c.chart.dashas?.vimshottari ?? []) {
      const ms = toDate(md.start), me = toDate(md.end)
      if (md.lord === id && ms && me && ms <= c.at && me > c.birth) periods.push({ level: c.t(LEVEL[0]!), lord: c.gName(id), start: ymd(ms), end: ymd(me), t: ms.getTime() })
      for (const ad of md.children ?? []) {
        const as = toDate(ad.start), ae = toDate(ad.end)
        if (ad.lord !== id || !as || !ae || as > c.at || ae <= c.birth) continue
        periods.push({ level: c.f(bi('{a} in {m}', '{m} में {a}'), { a: c.t(LEVEL[1]!), m: c.gName(md.lord) }), lord: c.gName(id), start: ymd(as), end: ymd(ae), t: as.getTime() })
      }
    }
    if (id === 'Sa') {
      for (const w of sadeSatiWindows(c) ?? []) if (w.start <= c.at) periods.push({ level: c.t(bi('Sade Sati', 'साढ़ेसाती')), lord: c.gName('Sa'), start: ymd(w.start), end: ymd(w.end), t: w.start.getTime() })
    }
    periods.sort((a, b) => b.t - a.t)
    return { id, title: c.t(Q[id].title), question: c.t(Q[id].q), periods: periods.slice(0, 5).map(({ t: _t, ...p }) => p) }
  })
}

/** Around sixty Saturn and Jupiter come back to their birth signs: the second cycle. */
function buildSecondCycle(c: SCtx): SecondCycle {
  const find = (id: GrahaId, fromAge: number, toAge: number): Date | null => {
    const natal = c.rashi(id)
    for (let t = c.birth.getTime() + fromAge * YEAR_MS; t <= c.birth.getTime() + toAge * YEAR_MS; t += 15 * 86_400_000) {
      const d = new Date(t)
      const s = transitSign(c, id, d)
      if (s == null) return null
      if (s === natal) return d
    }
    return null
  }
  const sa = find('Sa', 54, 63), ju = find('Ju', 57, 62)
  const past = [sa, ju].every((d) => d && d <= c.at)
  return {
    saturn: sa ? ymd(sa) : null, saturnAge: sa ? ageAt(c, sa) : null,
    jupiter: ju ? ymd(ju) : null, jupiterAge: ju ? ageAt(c, ju) : null,
    text: c.t(past
      ? bi('The second cycle has begun: Saturn and Jupiter have come back to their birth signs. The intellect turns — "sathiya gaya" — and life starts again on another level.', 'दूसरा चक्र शुरू हो चुका: शनि और गुरु अपनी जन्म राशि में लौट आए। बुद्धि पलटती है — "सठिया गया" — और जीवन दूसरे स्तर पर फिर शुरू होता है।')
      : bi('Around these dates Saturn and Jupiter return to their birth signs: the intellect turns and the second cycle of life begins.', 'इन तारीखों के आसपास शनि और गुरु अपनी जन्म राशि में लौटते हैं: बुद्धि पलटती है और जीवन का दूसरा चक्र शुरू होता है।')),
  }
}

// ── Build ──

export function buildSpiritualLab(chart: ChartOutput, opts: SpiritualLabOptions = {}): SpiritualLab {
  const lang = opts.lang ?? 'en'
  const now = opts.now ?? new Date()
  const at = opts.asOf ?? now
  const c = buildSCtx(chart, lang, at)

  const yantra = buildYantra(c)
  const moon = buildMoon(c)
  const ketu = buildKetu(c)
  const rahu = buildRahu(c)
  const checks = buildChecks(c, ketu, rahu)
  const ishta = buildIshta(c)
  const { rows: timeline, highlights } = buildTimeline(c)
  const moment = buildMoment(c)
  const lagnaEl = SIGN_ELEMENT[c.asc]!
  const best = yantra.trikonas.find((x) => x.id === yantra.strongest)!

  const headline: string[] = [
    yantra.text,
    c.f(bi('The Moon in {s} asks: {q}', '{s} का चंद्र पूछता है: {q}'), { s: moon.signName, q: moon.question }),
    moon.skyText,
    c.f(bi('Ketu in {s}: {t}', '{s} में केतु: {t}'), { s: ketu.signName, t: ketu.signText }),
    rahu.houseText,
  ]
  const mk = checks.find((x) => x.id === 'moksha-trikona' && x.tone === 'pass')
  if (mk) headline.push(mk.text)
  headline.push(ishta.text)
  if (moment.periods.length) headline.push(c.f(bi('Now: {t}', 'अभी: {t}'), { t: moment.text }))
  if (moment.sadeSati.active) headline.push(moment.sadeSati.text)

  return {
    generatedAt: now.toISOString(),
    asOf: ymd(at),
    lang,
    overview: {
      lagna: `${c.signName(c.asc)} · ${c.nakName(nakOf(c.ascLon))}`,
      moon: `${moon.signName} · ${moon.nakshatra}`,
      ketu: `${ketu.signName} · ${c.f(bi('{h} house', '{h} भाव'), { h: c.ord(ketu.house) })}`,
      rahu: `${rahu.signName} · ${c.f(bi('{h} house', '{h} भाव'), { h: c.ord(rahu.house) })}`,
      strongest: best.name,
      ishta: ishta.picks.map((p) => p.avatar).join(' · '),
      headline,
    },
    yantra,
    ladder: buildLadder(c, moon, ketu, rahu),
    moon,
    ketu,
    rahu,
    checks,
    ninth: buildNinth(c),
    ishta,
    lagnaEnd: { elementName: c.t(ELEMENT_NAME[lagnaEl]), text: c.t(LAGNA_END[lagnaEl]) },
    timeline,
    highlights,
    moment,
    revisit: buildRevisit(c),
    secondCycle: buildSecondCycle(c),
    homework: HOMEWORK.map(c.t),
    library: buildSpiritualLibrary(c),
  }
}

const prune = (nodes: DashaNode[] | undefined, depth: number): DashaNode[] =>
  (nodes ?? []).map((n) => ({ ...n, children: depth > 1 ? prune(n.children, depth - 1) : [] }))

export function spiritualLabView(chart: ChartOutput, at: Date = new Date()): SpiritualLabView {
  const ids = ['D1', 'D9', 'D20'] as const
  const charts: SpiritualLabView['charts'] = []
  for (const id of ids) {
    const grahas = id === 'D1' ? chart.vargas?.D1 ?? chart.grahas : chart.vargas?.[id]
    if (!grahas?.length) continue
    charts.push({ id, asc: (id === 'D1' ? chart.lagnas.ascRashi : chart.vargaLagnas?.[id] ?? chart.lagnas.ascRashi) as Rashi, grahas })
  }
  return {
    charts,
    moonNak: chart.grahas.find((g) => g.id === 'Mo')?.nakshatraIndex ?? 0,
    vimshottari: prune(chart.dashas?.vimshottari, 3),
    grahas: chart.grahas,
    ascRashi: chart.lagnas.ascRashi,
    currentMd: (curNode(chart.dashas?.vimshottari, at)?.lord ?? null) as GrahaId | null,
  }
}

/** What /api/study/spiritual returns. */
export type SpiritualLabResponse = SpiritualLab & { view: SpiritualLabView }

