// ─────────────────────────────────────────────────────────────
//  src/lib/engine/yoginiLab/index.ts
//  Yogini Dasha lab (power users + admins): applies the class method
//  to one chart — 36-year phase → the yogini's nakshatra → its sign
//  as lagna → the MD / AD planets read from there — and checks an
//  event against Vimshottari from the natal lagna.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, DashaNode, GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { NAKSHATRA_LORDS, NAKSHATRA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, NAKSHATRA_HI, RASHI_HI } from '@/i18n/jyotish'
import { SIGN_LORD } from '@/lib/engine/nakshatraSystem'
import { VIMSHOTTARI_YEARS } from '@/lib/engine/dasha/vimshottari'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { bi, type Bi } from '@/lib/engine/remedyWorkbench/knowledge'
import { ORD, PLANET_NAME, aspectsSign, houseOf, toDate, ymd } from '@/lib/engine/remedyWorkbench/util'
import {
  DATA_NOTES, EVENT_KINDS, EVENT_RULES, EXAMPLES, FRIENDSHIP, HOUSE_MEANING, HOUSE_RULES, METHOD, RULES,
  YOGINI_BY_PLANET, YOGINI_KB, type EventKind, type YoginiId, type YoginiKb, type YoginiNature,
} from '@/lib/engine/yoginiLab/knowledge'

export { EVENT_KINDS }
export type { EventKind, YoginiId, YoginiNature }

const NAK = 360 / 27
const YEAR_MS = 365.25 * 86_400_000
const CYCLE = 36

export interface PlanetRead {
  id: string
  planet: string
  sign: string
  house: number
  aspects: number[]
  owns: number[]
  text: string
}

export interface LagnaPick {
  phase: number
  nakshatra: string
  nakshatraNo: number
  /** Lagna sign used at this moment. */
  rashi: number
  sign: string
  /** Both signs when the nakshatra spans two, with the date the dasha crosses into the second. */
  signs: string[]
  switchDate: string | null
}

export interface DashaRead {
  lord: string
  planet: string
  yogini: string | null
  start: string
  end: string
  read: PlanetRead
}

export interface YoginiMoment {
  date: string
  age: number
  lagna: LagnaPick
  md: DashaRead
  ad: DashaRead | null
  houses: number[]
  vim: { lagna: string; md: DashaRead; ad: DashaRead | null; houses: number[] } | null
}

export interface SystemMatch { matched: boolean; reasons: string[] }

export interface YoginiEventCheck extends YoginiMoment {
  kind: EventKind
  expected: string
  yogini: SystemMatch
  vimshottari: SystemMatch
  verdict: 'both' | 'one' | 'none'
  verdictText: string
}

export interface TimelineSegment {
  /** Stable key for picking this segment in the UI. */
  id: string
  from: string
  to: string
  ageFrom: number
  ageTo: number
  current: boolean
  phase: number
  nakshatra: string
  nakshatraNo: number
  /** Lagna for this stretch of the dasha. */
  rashi: number
  sign: string
  /** Houses the mahadasha planet touches from that lagna (sits, aspects, rules). */
  houses: number[]
  /** The chain: yogini → phase by age → its nakshatra → that nakshatra's sign → lagna. */
  why: string
  text: string
}
export interface TimelineAntar { yogini: string; planet: string; start: string; end: string; current: boolean; sign: string; house: number; text: string }
export interface TimelineRow {
  yogini: string
  planet: string
  years: number
  nature: YoginiNature
  start: string
  end: string
  ageFrom: number
  ageTo: number
  current: boolean
  segments: TimelineSegment[]
  antar: TimelineAntar[]
}

export interface YoginiCard {
  id: YoginiId
  name: string
  planet: string
  years: number
  nature: YoginiNature
  rank: number
  theme: string
  summary: string
  nakshatras: { phase: number; name: string; no: number; signs: string }[]
  positive: string[]
  mind: string[]
  negative: string[]
  health: string | null
  risks: string | null
  triggers: string[]
  events: string[]
  ratings: { area: 'career' | 'finance' | 'relationships' | 'spirituality'; stars: number; note: string | null }[]
  classNotes: string[]
  /** Where this yogini's planet sits in the natal chart. */
  natal: string
}

export interface TableRow {
  no: number
  nakshatra: string
  from: string
  to: string
  signs: string
  yogini: string
  planet: string
  years: number
  vimPlanet: string
  vimYears: number
  phase: number
  birth: boolean
}

export interface YoginiLab {
  birth: { nakshatra: string; yogini: string; planet: string; balanceYears: number; text: string }
  now: YoginiMoment | null
  event: YoginiEventCheck | null
  timeline: TimelineRow[]
  yoginis: YoginiCard[]
  table: TableRow[]
  method: string[]
  houseRules: string[]
  rules: string[]
  examples: string[]
  yuddha: string[]
  friendship: { planet: string; friends: string; neutral: string; enemies: string }[]
  dataNotes: string[]
}

/**
 * Chart data the page draws (D1, D9, the yogini dasha tree). Filled by the route from the
 * full chart, so a Free-plan chart in the browser (Vimshottari only) still shows the yogini tree.
 */
export interface YoginiLabView {
  d1: { asc: Rashi; grahas: GrahaData[] }
  d9: { asc: Rashi; grahas: GrahaData[] } | null
  moonNak: number
  yogini: DashaNode[]
}
export type YoginiLabResponse = YoginiLab & { view: YoginiLabView }

export function yoginiLabView(chart: ChartOutput): YoginiLabView {
  const d9 = chart.vargas?.D9
  return {
    d1: { asc: chart.lagnas.ascRashi, grahas: chart.vargas?.D1 ?? chart.grahas },
    d9: d9 ? { asc: (chart.vargaLagnas?.D9 ?? chart.lagnas.ascRashi) as Rashi, grahas: d9 } : null,
    moonNak: chart.grahas.find((g) => g.id === 'Mo')?.nakshatraIndex ?? 0,
    yogini: chart.dashas?.yogini ?? [],
  }
}

export interface YoginiLabOptions {
  lang?: EngineLang
  now?: Date
  /** Event to check: date YYYY-MM-DD and its kind. */
  event?: { date: string; kind: EventKind } | null
}

const dms = (deg: number) => {
  const d = Math.floor(deg + 1e-9)
  const m = Math.floor((deg - d) * 60 + 1e-9)
  const s = Math.round(((deg - d) * 60 - m) * 60)
  return `${d}°${String(m).padStart(2, '0')}'${String(s === 60 ? 59 : s).padStart(2, '0')}"`
}

/** First nakshatra (0-based) of each yogini in dasha order: Mangala → Ardra … Bhramari → Ashwini. */
const firstNak = (idx: number) => (idx + 5) % 8
const yoginiIndexOfNak = (nak: number) => (nak + 3) % 8

export function phaseNakshatra(yoginiIdx: number, phase: number): number {
  return (firstNak(yoginiIdx) + 8 * (phase - 1)) % 27
}

export const phaseForAge = (age: number) => Math.max(1, Math.floor(age / CYCLE) + 1)

/** Sign of a nakshatra at a fraction of the way through it (the dasha moves through it in proportion). */
export function signAt(nak: number, fraction: number): number {
  const lon = nak * NAK + Math.min(Math.max(fraction, 0), 0.999999) * NAK
  return Math.floor(lon / 30) + 1
}

export function buildYoginiLab(chart: ChartOutput, opts: YoginiLabOptions = {}): YoginiLab {
  const lang: EngineLang = opts.lang ?? 'en'
  const hi = lang === 'hi'
  const now = opts.now ?? new Date()
  const t = (x: Bi) => (hi ? x.hi : x.en)
  const gName = (id: string) => (hi ? GRAHA_HI[id as GrahaId] ?? id : PLANET_NAME[id] ?? id)
  const signName = (r: number) => (hi ? RASHI_HI[r as Rashi] : RASHI_NAMES[r as Rashi])
  const nakName = (i: number) => (hi ? NAKSHATRA_HI[i] : NAKSHATRA_NAMES[i]) ?? ''
  const ord = (n: number) => ORD(n, hi)
  const list = (xs: number[]) => xs.map(ord).join(', ')
  const yName = (kb: YoginiKb) => t(kb.name)

  const birthMs = (chart.meta.julianDay - 2440587.5) * 86_400_000
  const asc = chart.lagnas.ascRashi
  const rashiOf = new Map<string, number>(chart.grahas.map((g) => [g.id, g.rashi]))
  const lonOf = new Map<string, number>(chart.grahas.map((g) => [g.id, g.lonSidereal]))
  const yogini = chart.dashas?.yogini ?? []
  const vim = chart.dashas?.vimshottari ?? []
  const ageAt = (ms: number) => (ms - birthMs) / YEAR_MS
  const iso = (ms: number) => ymd(new Date(ms))

  // ── Reading one planet from a lagna ──
  const readPlanet = (id: string, lagna: number): PlanetRead => {
    const rashi = rashiOf.get(id) ?? lagna
    const house = houseOf(rashi, lagna)
    const aspects: number[] = []
    for (let s = 1; s <= 12; s++) if (aspectsSign(id, rashi, s)) aspects.push(houseOf(s, lagna))
    aspects.sort((a, b) => a - b)
    const owns: number[] = []
    for (let s = 1; s <= 12; s++) if (SIGN_LORD[s as Rashi] === id) owns.push(houseOf(s, lagna))
    owns.sort((a, b) => a - b)
    let text = fill(t(bi('{p} in the {h} ({m}), aspecting the {a}', '{p} {h} भाव ({m}) में, दृष्टि {a} पर')), {
      p: gName(id), h: ord(house), m: t(HOUSE_MEANING[house]!), a: list(aspects),
    })
    if (owns.length) text += fill(t(bi('; rules the {o}', '; {o} भाव का स्वामी')), { o: list(owns) })
    if (id === 'Ra' || id === 'Ke') {
      const disp = SIGN_LORD[rashi as Rashi]
      if (disp) text += fill(t(bi('; its dispositor {d} in the {h}', '; राशि स्वामी {d} {h} भाव में')), { d: gName(disp), h: ord(houseOf(rashiOf.get(disp) ?? lagna, lagna)) })
    }
    return { id, planet: gName(id), sign: signName(rashi), house, aspects, owns, text: `${text}.` }
  }
  const activated = (...reads: (PlanetRead | null)[]) => {
    const s = new Set<number>()
    for (const r of reads) if (r) [r.house, ...r.aspects, ...r.owns].forEach((h) => s.add(h))
    return [...s].sort((a, b) => a - b)
  }

  const nodeAt = (nodes: DashaNode[] | undefined, ms: number): DashaNode | null => {
    for (const n of nodes ?? []) {
      const s = toDate(n.start)?.getTime(), e = toDate(n.end)?.getTime()
      if (s != null && e != null && s <= ms && ms < e) return n
    }
    return null
  }
  const span = (n: DashaNode) => [toDate(n.start)?.getTime() ?? 0, toDate(n.end)?.getTime() ?? 0] as const

  // ── The yogini lagna at a moment inside a mahadasha ──
  const lagnaAt = (md: DashaNode, ms: number): LagnaPick => {
    const kb = YOGINI_BY_PLANET[md.lord]!
    const idx = YOGINI_KB.indexOf(kb)
    const phase = phaseForAge(ageAt(ms))
    const nak = phaseNakshatra(idx, phase)
    const [s, e] = span(md)
    const frac = e > s ? (ms - s) / (e - s) : 0
    const rashi = signAt(nak, frac)
    const first = signAt(nak, 0), last = signAt(nak, 0.999999)
    let switchDate: string | null = null
    if (first !== last) {
      const cut = (last - 1) * 30 - nak * NAK
      switchDate = iso(s + (cut / NAK) * (e - s))
    }
    return {
      phase, nakshatra: nakName(nak), nakshatraNo: nak + 1, rashi, sign: signName(rashi),
      signs: first === last ? [signName(first)] : [signName(first), signName(last)], switchDate,
    }
  }

  const dashaRead = (n: DashaNode, lagna: number, withYogini: boolean): DashaRead => {
    const [s, e] = span(n)
    const kb = YOGINI_BY_PLANET[n.lord]
    return { lord: n.lord, planet: gName(n.lord), yogini: withYogini && kb ? yName(kb) : null, start: iso(s), end: iso(e), read: readPlanet(n.lord, lagna) }
  }

  const momentAt = (ms: number): YoginiMoment | null => {
    const md = nodeAt(yogini, ms)
    if (!md || !YOGINI_BY_PLANET[md.lord]) return null
    const ad = nodeAt(md.children, ms)
    const lagna = lagnaAt(md, ms)
    const mdR = dashaRead(md, lagna.rashi, true)
    const adR = ad ? dashaRead(ad, lagna.rashi, true) : null
    const vmd = nodeAt(vim, ms)
    const vad = vmd ? nodeAt(vmd.children, ms) : null
    const vMdR = vmd ? dashaRead(vmd, asc, false) : null
    const vAdR = vad ? dashaRead(vad, asc, false) : null
    return {
      date: iso(ms),
      age: Math.round(ageAt(ms) * 10) / 10,
      lagna,
      md: mdR,
      ad: adR,
      houses: activated(mdR.read, adR?.read ?? null),
      vim: vMdR ? { lagna: signName(asc), md: vMdR, ad: vAdR, houses: activated(vMdR.read, vAdR?.read ?? null) } : null,
    }
  }

  // ── Event check ──
  const matchSystem = (kind: EventKind, mdR: DashaRead, adR: DashaRead | null): SystemMatch => {
    const rule = EVENT_RULES[kind]
    const reasons: string[] = []
    const touches = (h: number) => [mdR, adR].filter(Boolean).flatMap((d) => {
      const r = d!.read
      const how: string[] = []
      if (r.house === h) how.push(fill(t(bi('{p} sits in it', '{p} उसमें बैठा')), { p: r.planet }))
      if (r.aspects.includes(h)) how.push(fill(t(bi('{p} aspects it', '{p} की दृष्टि')), { p: r.planet }))
      if (r.owns.includes(h)) how.push(fill(t(bi('{p} rules it', '{p} स्वामी')), { p: r.planet }))
      return how
    })
    const hit = rule.need.map((h) => ({ h, how: touches(h) }))
    for (const x of hit) {
      reasons.push(x.how.length
        ? fill(t(bi('{h} ({m}): {w}', '{h} ({m}): {w}')), { h: ord(x.h), m: t(HOUSE_MEANING[x.h]!), w: x.how.join(', ') })
        : fill(t(bi('{h} ({m}): not touched', '{h} ({m}): अछूता')), { h: ord(x.h), m: t(HOUSE_MEANING[x.h]!) }))
    }
    for (const h of rule.help) {
      const how = touches(h)
      if (how.length) reasons.push(fill(t(bi('Also the {h}: {w}', 'साथ में {h}: {w}')), { h: ord(h), w: how.join(', ') }))
    }
    const karakas = [mdR.lord, adR?.lord].filter((p): p is string => Boolean(p) && rule.karakas.includes(p!))
    if (karakas.length) reasons.push(fill(t(bi('Karaka of this event running: {p}', 'इस घटना का कारक चल रहा: {p}')), { p: [...new Set(karakas)].map(gName).join(', ') }))
    const matched = rule.all ? hit.every((x) => x.how.length) : hit.some((x) => x.how.length)
    return { matched, reasons }
  }

  let event: YoginiEventCheck | null = null
  if (opts.event) {
    const ms = Date.parse(`${opts.event.date}T12:00:00Z`)
    const m = Number.isNaN(ms) ? null : momentAt(ms)
    if (m) {
      const kind = opts.event.kind
      const rule = EVENT_RULES[kind]
      const y = matchSystem(kind, m.md, m.ad)
      const v = m.vim ? matchSystem(kind, m.vim.md, m.vim.ad) : { matched: false, reasons: [t(bi('No Vimshottari period on this date.', 'इस तिथि पर विंशोत्तरी अवधि नहीं।'))] }
      const verdict = y.matched && v.matched ? 'both' : y.matched || v.matched ? 'one' : 'none'
      event = {
        ...m,
        kind,
        expected: fill(t(bi(rule.all ? 'Needs all of: {n}' : 'Needs one of: {n}', rule.all ? 'सब चाहिए: {n}' : 'इनमें से एक: {n}')), { n: list(rule.need) }),
        yogini: y,
        vimshottari: v,
        verdict,
        verdictText: t(verdict === 'both'
          ? bi('Matches in both systems: the event fits this birth time. Confirm with transit next.', 'दोनों पद्धतियों में मिलता है: घटना इस जन्म समय से बैठती है। आगे गोचर से पुष्टि करें।')
          : verdict === 'one'
            ? bi('Matches in one system only: per the class rule the birth time is suspect — check other events, and rectify by minutes (D6 for twins). Do not go below MD–AD to force it.', 'केवल एक पद्धति में मिलता है: कक्षा के नियम से जन्म समय संदिग्ध — दूसरी घटनाएं देखें, और मिनटों में शोधन करें (जुड़वां के लिए D6)। मिलाने के लिए MD–AD से नीचे न जाएं।')
            : bi('Matches in neither system: check the event date, the software\'s start / end dates, and the birth time.', 'किसी पद्धति में नहीं मिलता: घटना की तिथि, सॉफ्टवेयर की आरंभ / समाप्ति तिथि, और जन्म समय जांचें।')),
      }
    }
  }

  // ── Life timeline ──
  const timeline: TimelineRow[] = []
  const nowMs = now.getTime()
  let after = 0
  for (const md of yogini) {
    const kb = YOGINI_BY_PLANET[md.lord]
    if (!kb) continue
    const [s, e] = span(md)
    if (e <= birthMs) continue
    if (ageAt(s) >= 108) break
    const from = Math.max(s, birthMs)
    // Break the MD where the phase changes (age 36 / 72 / 108) or the lagna crosses into the next sign.
    const cuts = new Set<number>([from, e])
    for (let k = 1; k <= 3; k++) { const c = birthMs + k * CYCLE * YEAR_MS; if (c > from && c < e) cuts.add(c) }
    for (let ph = phaseForAge(ageAt(from)); ph <= phaseForAge(ageAt(e - 1)); ph++) {
      const nak = phaseNakshatra(YOGINI_KB.indexOf(kb), ph)
      const first = signAt(nak, 0), last = signAt(nak, 0.999999)
      if (first !== last) { const c = s + (((last - 1) * 30 - nak * NAK) / NAK) * (e - s); if (c > from && c < e) cuts.add(c) }
    }
    const pts = [...cuts].sort((a, b) => a - b)
    const segments: TimelineSegment[] = []
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!, b = pts[i + 1]!
      const l = lagnaAt(md, (a + b) / 2)
      const read = readPlanet(md.lord, l.rashi)
      const ageBand = t(l.phase === 1 ? bi('age under 36', '36 वर्ष से कम आयु') : l.phase === 2 ? bi('age 36–72', 'आयु 36–72') : l.phase === 3 ? bi('age 72–108', 'आयु 72–108') : bi('age over 108', '108 वर्ष से अधिक आयु'))
      let why = fill(t(bi('{y} ({p}), {band} → phase {ph} → its nakshatra {n} (no. {no}) → {n} lies in {s} → {s} lagna.', '{y} ({p}), {band} → {ph} चरण → उसका नक्षत्र {n} (क्रमांक {no}) → {n} {s} में → {s} लग्न।')), {
        y: yName(kb), p: gName(md.lord), band: ageBand, ph: l.phase, n: l.nakshatra, no: l.nakshatraNo, s: l.sign,
      })
      if (l.signs.length > 1) why += ' ' + fill(t(bi('{n} spans {a} and {b}; this part of the dasha falls in {s}.', '{n} {a} और {b} में फैला है; दशा का यह भाग {s} में पड़ता है।')), { n: l.nakshatra, a: l.signs[0]!, b: l.signs[1]!, s: l.sign })
      segments.push({
        id: `${iso(s)}|${iso(a)}`,
        from: iso(a), to: iso(b),
        ageFrom: Math.round(Math.max(0, ageAt(a)) * 10) / 10, ageTo: Math.round(ageAt(b) * 10) / 10,
        current: a <= nowMs && nowMs < b,
        phase: l.phase, nakshatra: l.nakshatra, nakshatraNo: l.nakshatraNo, rashi: l.rashi, sign: l.sign,
        houses: activated(read), why,
        text: fill(t(bi('Phase {ph}: {n} → {s} lagna. {r}', '{ph} चरण: {n} → {s} लग्न। {r}')), { ph: l.phase, n: l.nakshatra, s: l.sign, r: read.text }),
      })
    }
    const antar: TimelineAntar[] = (md.children ?? []).flatMap((ad) => {
      const [as, ae] = span(ad)
      const akb = YOGINI_BY_PLANET[ad.lord]
      if (ae <= birthMs || !akb) return []
      const l = lagnaAt(md, (Math.max(as, birthMs) + ae) / 2)
      const r = readPlanet(ad.lord, l.rashi)
      return [{ yogini: yName(akb), planet: gName(ad.lord), start: iso(as), end: iso(ae), current: as <= nowMs && nowMs < ae, sign: l.sign, house: r.house, text: r.text }]
    })
    timeline.push({
      yogini: yName(kb), planet: gName(md.lord), years: kb.years, nature: kb.nature,
      start: iso(s), end: iso(e), ageFrom: Math.round(Math.max(0, ageAt(s)) * 10) / 10, ageTo: Math.round(ageAt(e) * 10) / 10,
      current: s <= nowMs && nowMs < e, segments, antar,
    })
    if (s > nowMs && ++after >= 3) break
  }

  // ── Birth ──
  const moon = chart.grahas.find((g) => g.id === 'Mo')
  const birthNak = moon?.nakshatraIndex ?? 0
  const birthKb = YOGINI_KB[yoginiIndexOfNak(birthNak)]!
  const firstMd = yogini[0]
  const balanceYears = firstMd ? Math.round(((span(firstMd)[1] - birthMs) / YEAR_MS) * 100) / 100 : 0

  // ── Yogini cards ──
  const yoginis: YoginiCard[] = YOGINI_KB.map((kb, idx) => {
    const naks: number[] = []
    for (let n = firstNak(idx); n < 27; n += 8) naks.push(n)
    const r = rashiOf.get(kb.planet)
    return {
      id: kb.id, name: yName(kb), planet: gName(kb.planet), years: kb.years, nature: kb.nature, rank: kb.rank,
      theme: t(kb.theme), summary: t(kb.summary),
      nakshatras: naks.map((n, i) => {
        const a = signAt(n, 0), b = signAt(n, 0.999999)
        return { phase: i + 1, name: nakName(n), no: n + 1, signs: a === b ? signName(a) : `${signName(a)} / ${signName(b)}` }
      }),
      positive: kb.positive.map(t), mind: kb.mind.map(t), negative: kb.negative.map(t),
      health: kb.health ? t(kb.health) : null, risks: kb.risks ? t(kb.risks) : null,
      triggers: kb.triggers.map(t), events: kb.events.map(t),
      ratings: (['career', 'finance', 'relationships', 'spirituality'] as const).map((area) => ({ area, stars: kb.ratings[area].stars, note: kb.ratings[area].note ? t(kb.ratings[area].note!) : null })),
      classNotes: kb.classNotes.map(t),
      natal: r ? fill(t(bi('{p} in {s}, the {h} from the lagna.', '{p} {s} में, लग्न से {h} भाव।')), { p: gName(kb.planet), s: signName(r), h: ord(houseOf(r, asc)) }) : '',
    }
  })

  // ── 27-nakshatra table ──
  const table: TableRow[] = Array.from({ length: 27 }, (_, n) => {
    const kb = YOGINI_KB[yoginiIndexOfNak(n)]!
    const a = signAt(n, 0), b = signAt(n, 0.999999)
    const vimLord = NAKSHATRA_LORDS[n]!
    return {
      no: n + 1, nakshatra: nakName(n), from: dms((n * NAK) % 30), to: dms(((n + 1) * NAK) % 30 || 30),
      signs: a === b ? signName(a) : `${signName(a)} / ${signName(b)}`,
      yogini: yName(kb), planet: gName(kb.planet), years: kb.years,
      vimPlanet: gName(vimLord), vimYears: VIMSHOTTARI_YEARS[vimLord] ?? 0,
      phase: Math.floor(n / 8) + 1, birth: n === birthNak,
    }
  })

  // ── Graha yuddha in this chart (class rule) ──
  const yuddha: string[] = []
  const warIds = ['Su', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
  for (let i = 0; i < warIds.length; i++) {
    for (let j = i + 1; j < warIds.length; j++) {
      const a = warIds[i]!, b = warIds[j]!
      const la = lonOf.get(a), lb = lonOf.get(b)
      if (la == null || lb == null) continue
      const d = Math.abs(((la - lb + 540) % 360) - 180)
      if (d > 1) continue
      const pair = [a, b].sort((x, y) => (lonOf.get(x)! % 30) - (lonOf.get(y)! % 30))
      let verdict: string
      if (pair.includes('Su') && pair.includes('Ma')) verdict = t(bi('Sun and Mars: neither loses — they eat each other\'s energy.', 'सूर्य और मंगल: कोई नहीं हारता — दोनों एक-दूसरे की ऊर्जा खाते हैं।'))
      else if (pair.includes('Ma')) verdict = t(bi('Mars, the commander, mostly wins.', 'सेनापति मंगल अधिकतर जीतता है।'))
      else verdict = fill(t(bi('{p}, with the lower degree, wins.', 'कम अंश वाला {p} जीतता है।')), { p: gName(pair[0]!) })
      yuddha.push(fill(t(bi('{a} and {b} within {d}° — at war. {v}', '{a} और {b} {d}° के भीतर — युद्ध में। {v}')), { a: gName(a), b: gName(b), d: d.toFixed(2), v: verdict }))
    }
  }

  return {
    birth: {
      nakshatra: nakName(birthNak), yogini: yName(birthKb), planet: gName(birthKb.planet), balanceYears,
      text: fill(t(bi('Moon in {n}: life starts in {y} ({p}), with {b} years of it left at birth.', 'चंद्र {n} में: जीवन {y} ({p}) से शुरू, जन्म के समय उसके {b} वर्ष शेष।')), { n: nakName(birthNak), y: yName(birthKb), p: gName(birthKb.planet), b: balanceYears }),
    },
    now: momentAt(nowMs),
    event,
    timeline,
    yoginis,
    table,
    method: METHOD.map(t),
    houseRules: HOUSE_RULES.map(t),
    rules: RULES.map(t),
    examples: EXAMPLES.map(t),
    yuddha,
    friendship: FRIENDSHIP.map((f) => ({ planet: gName(f.planet), friends: f.friends.map(gName).join(', '), neutral: f.neutral.map(gName).join(', '), enemies: f.enemies.length ? f.enemies.map(gName).join(', ') : '—' })),
    dataNotes: DATA_NOTES.map(t),
  }
}

