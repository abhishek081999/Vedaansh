// ─────────────────────────────────────────────────────────────
//  src/lib/engine/marriageLab/partnerAnalytics.ts
//  Partner-tab deep analytics beyond Ashtakoot guns: Tara both
//  ways, nakshatra triangles / magnetic / 6–8 / Rahu–Ketu spark,
//  Venus nak match, Moon–Ketu overlay, nak-lord × Lagna/Venus,
//  Ketu cross-links, multi-perspective Manglik + partner cancel,
//  12th-house intimacy mismatch. Pure. Server only.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { getTaraName } from '@/lib/engine/ashtakoot'
import { getManglikPerspectives } from '@/lib/engine/manglikTeaching'
import { analyzeManglikPair } from '@/lib/engine/milanSuite'
import { houseOf } from '@/lib/engine/remedyWorkbench/util'
import { bi, type Bi } from '@/lib/engine/marriageLab/knowledge'

type Tone = 'pass' | 'warn' | 'fail' | 'info'

export interface PartnerFinding {
  tone: Tone
  text: string
}

export interface PartnerTaraView {
  fromBoy: string
  fromGirl: string
  fromBoyMeaning: string
  fromGirlMeaning: string
  tone: Tone
  note: string
}

export interface PartnerNakshatraView {
  selfNak: string
  partnerNak: string
  triangleSame: boolean
  triangleGroup: string
  triangleLord: string
  triangleNote: string
  magnetic: string | null
  axis68: boolean
  axisNote: string | null
  rahuKetuSpark: boolean
  sparkNote: string | null
  sameVenusNak: boolean
  sameVenusNote: string | null
  moonKetu: { level: 'nak' | 'sign' | 'house' | 'none'; note: string }
  soulmateHint: string | null
  challengingHint: string | null
}

export interface PartnerManglikView {
  selfLabel: string
  partnerLabel: string
  selfCount: number
  partnerCount: number
  pairLabel: string
  pairDetail: string
  partnerCancels: string[]
  tone: Tone
}

export interface PartnerIntimacy12View {
  self: string
  partner: string
  note: string
  tone: Tone
}

export interface PartnerAnalytics {
  tara: PartnerTaraView | null
  nakshatra: PartnerNakshatraView | null
  crossFindings: PartnerFinding[]
  manglik: PartnerManglikView | null
  intimacy12: PartnerIntimacy12View | null
}

type Loc = {
  t: (x: Bi) => string
  f: (x: Bi, v: Record<string, string | number>) => string
  gName: (id: string) => string
  nakName: (i: number) => string
  signName: (r: number) => string
  ord: (n: number) => string
  lang: 'en' | 'hi'
}

const NAK_LORDS: GrahaId[] = ['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me']

const TRIANGLE: { en: string; hi: string; lord: GrahaId }[] = [
  { en: 'Ashwini–Magha–Moola', hi: 'अश्विनी–मघा–मूल', lord: 'Ke' },
  { en: 'Bharani–Purva Phalguni–Purvashadha', hi: 'भरणी–पूर्वा फाल्गुनी–पूर्वाषाढ़ा', lord: 'Ve' },
  { en: 'Krittika–Uttara Phalguni–Uttarashadha', hi: 'कृत्तिका–उत्तरा फाल्गुनी–उत्तराषाढ़ा', lord: 'Su' },
  { en: 'Rohini–Hasta–Shravana', hi: 'रोहिणी–हस्त–श्रवण', lord: 'Mo' },
  { en: 'Mrigashira–Chitra–Dhanishtha', hi: 'मृगशिरा–चित्रा–धनिष्ठा', lord: 'Ma' },
  { en: 'Ardra–Swati–Shatabhisha', hi: 'आर्द्रा–स्वाती–शतभिषा', lord: 'Ra' },
  { en: 'Punarvasu–Vishakha–Purva Bhadrapada', hi: 'पुनर्वसु–विशाखा–पूर्व भाद्रपद', lord: 'Ju' },
  { en: 'Pushya–Anuradha–Uttara Bhadrapada', hi: 'पुष्य–अनुराधा–उत्तर भाद्रपद', lord: 'Sa' },
  { en: 'Ashlesha–Jyeshtha–Revati', hi: 'अश्लेषा–ज्येष्ठा–रेवती', lord: 'Me' },
]

const TARA_LABEL: Record<string, Bi> = {
  Janma: bi('Janma', 'जन्म'),
  Sampat: bi('Sampat', 'संपत्'),
  Vipat: bi('Vipat', 'विपत्'),
  Kshem: bi('Kshem', 'क्षेम'),
  Kshema: bi('Kshema', 'क्षेम'),
  Pratyari: bi('Pratyari', 'प्रत्यरी'),
  Sadhaka: bi('Sadhaka', 'साधक'),
  Sadhak: bi('Sadhak', 'साधक'),
  Vadha: bi('Vadha', 'वध'),
  Mitra: bi('Mitra', 'मित्र'),
  'Ati-Mitra': bi('Ati-Mitra', 'अति-मित्र'),
  'Parama Mitra': bi('Parama Mitra', 'परम मित्र'),
}

const TARA_MEANING: Record<string, Bi> = {
  Janma: bi('Deep emotional bonding', 'गहरा भावनात्मक बंधन'),
  Sampat: bi('Mutual support and growth', 'परस्पर सहारा और वृद्धि'),
  Vipat: bi('Struggle that teaches hard lessons', 'संघर्ष जो कठिन पाठ सिखाता है'),
  Kshem: bi('Protection and welfare in the bond', 'बंधन में रक्षा और कल्याण'),
  Kshema: bi('Protection and welfare in the bond', 'बंधन में रक्षा और कल्याण'),
  Pratyari: bi('Obstacles, rivalry, heavy suffering', 'बाधाएँ, प्रतिद्वंद्विता, भारी कष्ट'),
  Sadhaka: bi('Shared life goals and achievement', 'साझा लक्ष्य और उपलब्धि'),
  Sadhak: bi('Shared life goals and achievement', 'साझा लक्ष्य और उपलब्धि'),
  Vadha: bi('Tough karmic tests; deeply transformative', 'कठिन कर्म परीक्षा; गहरा रूपांतरण'),
  Mitra: bi('Comfort and easy understanding', 'सुख और सहज समझ'),
  'Ati-Mitra': bi('Best-friend ease; deep emotional comfort', 'परम मित्र सहजता; गहरा भावनात्मक आराम'),
  'Parama Mitra': bi('Best-friend ease; deep emotional comfort', 'परम मित्र सहजता; गहरा भावनात्मक आराम'),
}

const CHALLENGING_TARA = new Set(['Vipat', 'Pratyari', 'Vadha'])
const RAHU_NAK = new Set([5, 14, 23]) // 0-based Ardra, Swati, Shatabhisha
const KETU_NAK = new Set([0, 9, 18]) // Ashwini, Magha, Moola
const SOULMATE_NAK = new Set([3, 16, 21]) // Rohini, Anuradha, Shravana
const TOUGH_NAK = new Set([5, 8, 17, 18, 23]) // Ardra, Ashlesha, Jyeshtha, Moola, Shatabhisha
const MAGNETIC: [number, number][] = [
  [3, 4], // Rohini–Mrigashira
  [16, 17], // Anuradha–Jyeshtha
  [11, 21], // Uttara Phalguni–Shravana
  [21, 22], // Shravana–Dhanishtha
  [11, 22], // Uttara Phalguni–Dhanishtha
]

const KETU_PAST: Partial<Record<GrahaId, Bi>> = {
  Ve: bi('Deep romantic / karmic bond from a past life', 'पिछले जन्म का गहरा रोमांटिक / कर्म बंधन'),
  Mo: bi('Intense emotional past-life link', 'तीव्र भावनात्मक पूर्वजन्म कड़ी'),
  Sa: bi('Unfinished duties and karmic obligation', 'अधूरे कर्तव्य और कर्म दायित्व'),
  Ma: bi('Struggle-based past-life pattern', 'संघर्ष वाला पूर्वजन्म पैटर्न'),
  Ju: bi('Guru–shishya (guide) dynamic in hard times', 'कठिन समय में गुरु–शिष्य (मार्गदर्शक) गति'),
  Me: bi('Intellectual or friendship bond from a past life', 'पिछले जन्म की मित्रता या बौद्धिक कड़ी'),
}

function nak1(g: GrahaData | undefined): number | null {
  if (!g) return null
  if (g.nakshatraIndex >= 0) return g.nakshatraIndex + 1
  return Math.floor((((g.totalDegree % 360) + 360) % 360) / (360 / 27)) + 1
}

function nak0(g: GrahaData | undefined): number | null {
  const n = nak1(g)
  return n == null ? null : n - 1
}

function findG(chart: ChartOutput, id: GrahaId): GrahaData | undefined {
  return chart.grahas.find((x) => x.id === id)
}

function nakLord(nak1Based: number): GrahaId {
  return NAK_LORDS[(nak1Based - 1) % 9]!
}

function taraTone(a: string, b: string): Tone {
  const badA = CHALLENGING_TARA.has(a)
  const badB = CHALLENGING_TARA.has(b)
  if (badA && badB) return 'fail'
  if (badA || badB) return 'warn'
  return 'pass'
}

function magneticPair(a0: number, b0: number, loc: Loc): string | null {
  for (const [x, y] of MAGNETIC) {
    if ((a0 === x && b0 === y) || (a0 === y && b0 === x)) {
      return loc.f(bi('Magnetic pull between {a} and {b}.', '{a} और {b} के बीच चुंबकीय खिंचाव।'), {
        a: loc.nakName(x),
        b: loc.nakName(y),
      })
    }
  }
  return null
}

/**
 * Inclusive count from a→b is 6 or 8 (0-based distance 5 or 7).
 * The other way around is count 23 or 21 (distance 22 or 20) — not 22/20 as counts.
 */
function isNak68(a1: number, b1: number): boolean {
  const d = ((b1 - a1 + 27) % 27)
  return d === 5 || d === 7 || d === 20 || d === 22
}

function sameSignOrHouse(
  aPlanet: GrahaData | undefined,
  bPlanet: GrahaData | undefined,
  aAsc: Rashi,
  bAsc: Rashi,
): 'sign' | 'house' | null {
  if (!aPlanet || !bPlanet) return null
  if (aPlanet.rashi === bPlanet.rashi) return 'sign'
  const ah = houseOf(aPlanet.rashi, aAsc)
  const bh = houseOf(bPlanet.rashi, bAsc)
  if (ah === bh) return 'house'
  return null
}

function planetTouchesLagnaOrVenus(
  planet: GrahaData | undefined,
  other: ChartOutput,
): 'lagna' | 'venus' | null {
  if (!planet) return null
  const asc = other.lagnas.ascRashi
  const ve = findG(other, 'Ve')
  if (planet.rashi === asc) return 'lagna'
  if (ve && planet.rashi === ve.rashi) return 'venus'
  return null
}

function manglikPartnerCancels(chart: ChartOutput, loc: Loc): string[] {
  const asc = chart.lagnas.ascRashi
  const out: string[] = []
  const sa = findG(chart, 'Sa')
  const ra = findG(chart, 'Ra')
  const ju = findG(chart, 'Ju')
  if (sa) {
    const h = houseOf(sa.rashi, asc)
    if (h === 1) out.push(loc.t(bi('Saturn in lagna', 'लग्न में शनि')))
    if (h === 6) out.push(loc.t(bi('Saturn in the 6th', 'छठे में शनि')))
    if (h === 7) out.push(loc.t(bi('Saturn in the 7th', 'सातवें में शनि')))
  }
  if (ra && houseOf(ra.rashi, asc) === 6) {
    out.push(loc.t(bi('Rahu in the 6th', 'छठे में राहु')))
  }
  if (ju && houseOf(ju.rashi, asc) === 6) {
    out.push(loc.t(bi('Jupiter in the 6th', 'छठे में गुरु')))
  }
  return out
}

function twelfthStyle(chart: ChartOutput, loc: Loc): string {
  const asc = chart.lagnas.ascRashi
  const in12 = chart.grahas.filter((g) => houseOf(g.rashi, asc) === 12)
  if (!in12.length) return loc.t(bi('No planet in the 12th', 'बारहवें में कोई ग्रह नहीं'))
  const names = in12.map((g) => loc.gName(g.id)).join(', ')
  const hasMa = in12.some((g) => g.id === 'Ma')
  const hasSa = in12.some((g) => g.id === 'Sa')
  if (hasMa) return loc.f(bi('{p} in the 12th — assertive intimacy style', 'बारहवें में {p} — मुखर अंतरंग शैली'), { p: names })
  if (hasSa) return loc.f(bi('{p} in the 12th — reserved / cool intimacy style', 'बारहवें में {p} — संयमित / ठंडी अंतरंग शैली'), { p: names })
  return loc.f(bi('{p} in the 12th', 'बारहवें में {p}'), { p: names })
}

/**
 * Build Partner-tab analytics for two charts (self + partner).
 * Boy/girl order for Tara follows Ashtakoot gender rules when genders are set.
 */
export function buildPartnerAnalytics(
  self: ChartOutput,
  partner: ChartOutput,
  loc: Loc,
  boy: ChartOutput,
  girl: ChartOutput,
): PartnerAnalytics {
  const selfMo = findG(self, 'Mo')
  const partnerMo = findG(partner, 'Mo')
  const boyMo = findG(boy, 'Mo')
  const girlMo = findG(girl, 'Mo')

  // ── Tara (Moon nakshatra, both directions) ──
  let tara: PartnerTaraView | null = null
  const bNak = nak1(boyMo)
  const gNak = nak1(girlMo)
  if (bNak != null && gNak != null) {
    const fromBoyRaw = getTaraName(bNak, gNak)
    const fromGirlRaw = getTaraName(gNak, bNak)
    const fromBoy = loc.t(TARA_LABEL[fromBoyRaw] ?? bi(fromBoyRaw, fromBoyRaw))
    const fromGirl = loc.t(TARA_LABEL[fromGirlRaw] ?? bi(fromGirlRaw, fromGirlRaw))
    const fromBoyMeaning = loc.t(TARA_MEANING[fromBoyRaw] ?? bi(fromBoyRaw, fromBoyRaw))
    const fromGirlMeaning = loc.t(TARA_MEANING[fromGirlRaw] ?? bi(fromGirlRaw, fromGirlRaw))
    const tone = taraTone(fromBoyRaw, fromGirlRaw)
    const note =
      tone === 'fail'
        ? loc.t(bi('Challenging Tara from both sides — weigh other factors carefully.', 'दोनों ओर चुनौतीपूर्ण तारा — अन्य कारकों को सावधानी से तौलें।'))
        : tone === 'warn'
          ? loc.t(bi('One side shows a hard Tara; the other can balance it if the rest of the charts support.', 'एक ओर कठिन तारा; दूसरी ओर बाकी कुंडली सहारा दे तो संतुलन संभव।'))
          : loc.t(bi('Tara from both sides is workable.', 'दोनों ओर तारा व्यावहारिक है।'))
    tara = { fromBoy, fromGirl, fromBoyMeaning, fromGirlMeaning, tone, note }
  }

  // ── Nakshatra patterns ──
  let nakshatra: PartnerNakshatraView | null = null
  const s0 = nak0(selfMo)
  const p0 = nak0(partnerMo)
  if (s0 != null && p0 != null) {
    const tri = (s0 % 9)
    const same = tri === (p0 % 9)
    const group = TRIANGLE[tri]!
    const triangleGroup = loc.lang === 'hi' ? group.hi : group.en
    const triangleLord = loc.gName(group.lord)
    const partnerTri = TRIANGLE[p0 % 9]!
    const partnerTriangleGroup = loc.lang === 'hi' ? partnerTri.hi : partnerTri.en
    const triangleNote = same
      ? loc.f(bi('Same nakshatra triangle ({g}, lord {l}): shared karmic colour.', 'एक ही नक्षत्र त्रिकोण ({g}, स्वामी {l}): साझा कर्म रंग।'), { g: triangleGroup, l: triangleLord })
      : loc.f(bi('Different triangles ({a} vs {b}) — energy match is not automatic from the Moon stars alone.', 'अलग त्रिकोण ({a} बनाम {b}) — केवल चंद्र नक्षत्र से ऊर्जा मेल स्वतः नहीं।'), {
        a: triangleGroup,
        b: partnerTriangleGroup,
      })

    const magnetic = magneticPair(s0, p0, loc)
    const s1 = s0 + 1
    const p1 = p0 + 1
    const axis68 = isNak68(s1, p1)
    const axisNote = axis68
      ? loc.t(bi('Moon nakshatras sit 6–8 from each other: classically read as a heavy / toxic karmic pattern — check houses and dashas before deciding.', 'चंद्र नक्षत्र एक-दूसरे से 6–8: शास्त्रीय रूप से भारी / विषैला कर्म पैटर्न — निर्णय से पहले भाव और दशा देखें।'))
      : null

    const spark = (RAHU_NAK.has(s0) && KETU_NAK.has(p0)) || (KETU_NAK.has(s0) && RAHU_NAK.has(p0))
    const sparkNote = spark
      ? loc.t(bi('Rahu–Ketu Moon nakshatras: sudden attraction / spark; can turn into obsession or sharp transformation.', 'राहु–केतु चंद्र नक्षत्र: अचानक आकर्षण / चिंगारी; आसक्ति या तेज रूपांतरण बन सकता है।'))
      : null

    const selfVe = findG(self, 'Ve')
    const partnerVe = findG(partner, 'Ve')
    const sv = nak0(selfVe)
    const pv = nak0(partnerVe)
    const sameVenusNak = sv != null && pv != null && sv === pv
    const venusRaKeSpark =
      sv != null && pv != null
      && ((RAHU_NAK.has(sv) && KETU_NAK.has(pv)) || (KETU_NAK.has(sv) && RAHU_NAK.has(pv)))
    const sameVenusNote = sameVenusNak
      ? loc.f(bi('Both Venus in {n}: physical / aesthetic attraction is strongly marked.', 'दोनों शुक्र {n} में: शारीरिक / सौंदर्य आकर्षण स्पष्ट।'), { n: loc.nakName(sv!) })
      : venusRaKeSpark
        ? loc.t(bi('Venus in Rahu nakshatra vs Venus in Ketu nakshatra: class spark / sudden pull (timing still needs dasha).', 'शुक्र राहु नक्षत्र बनाम शुक्र केतु नक्षत्र: कक्षा की चिंगारी / अचानक खिंचाव (समय दशा से भी देखें)।'))
        : null

    // Moon–Ketu overlay (house / sign / nak). Rank: none < house < sign < nak.
    const selfKe = findG(self, 'Ke')
    const partnerKe = findG(partner, 'Ke')
    const RANK = { none: 0, house: 1, sign: 2, nak: 3 } as const
    let moonKetuLevel: keyof typeof RANK = 'none'
    let moonKetuNote = loc.t(bi('No clear Moon–Ketu overlay between the charts.', 'कुंडलियों में स्पष्ट चंद्र–केतु अध्यारोपण नहीं।'))
    const raiseOverlay = (
      level: keyof typeof RANK,
      note: string,
    ) => {
      if (RANK[level] <= RANK[moonKetuLevel]) return
      moonKetuLevel = level
      moonKetuNote = note
    }
    const checkOverlay = (
      mo: GrahaData | undefined,
      ke: GrahaData | undefined,
      moAsc: Rashi,
      keAsc: Rashi,
    ) => {
      if (!mo || !ke) return
      const moN = nak0(mo)
      const keN = nak0(ke)
      if (moN != null && keN != null && moN === keN) {
        raiseOverlay('nak', loc.t(bi('Moon and Ketu share a nakshatra across charts — deepest overlay; expect early emotional turbulence, often settling after about three years.', 'कुंडलियों में चंद्र और केतु एक नक्षत्र साझा करते हैं — सबसे गहरा अध्यारोपण; शुरुआती भावनात्मक उथल-पुथल, अक्सर लगभग तीन साल बाद स्थिर।')))
        return
      }
      if (mo.rashi === ke.rashi) {
        raiseOverlay('sign', loc.t(bi('Moon–Ketu overlay by sign: strong emotional–karmic pull; give the bond time.', 'राशि से चंद्र–केतु अध्यारोपण: मजबूत भावनात्मक–कर्म खिंचाव; बंधन को समय दें।')))
        return
      }
      if (houseOf(mo.rashi, moAsc) === houseOf(ke.rashi, keAsc)) {
        raiseOverlay('house', loc.t(bi('Moon–Ketu overlay by house only: temporary emotional connect; class teaching says stability often after ~3 years.', 'केवल भाव से चंद्र–केतु अध्यारोपण: अस्थायी भावनात्मक जुड़ाव; कक्षा कहती है स्थिरता अक्सर ~3 साल बाद।')))
      }
    }
    checkOverlay(selfMo, partnerKe, self.lagnas.ascRashi, partner.lagnas.ascRashi)
    checkOverlay(partnerMo, selfKe, partner.lagnas.ascRashi, self.lagnas.ascRashi)

    const soulBoth = SOULMATE_NAK.has(s0) && SOULMATE_NAK.has(p0)
    const soulOne = SOULMATE_NAK.has(s0) || SOULMATE_NAK.has(p0)
    const soulmateHint = soulBoth
      ? loc.t(bi('Both Moons in Rohini / Anuradha / Shravana — class treats this as a soulmate-leaning pair.', 'दोनों चंद्र रोहिणी / अनुराधा / श्रवण में — कक्षा इसे आत्मीय जोड़ी मानती है।'))
      : soulOne
        ? loc.t(bi('One Moon in Rohini / Anuradha / Shravana — soulmate-leaning star on one side only; not a full match cue.', 'एक चंद्र रोहिणी / अनुराधा / श्रवण में — आत्मीय नक्षत्र केवल एक ओर; पूरा मेल संकेत नहीं।'))
        : null
    const challengingHint =
      TOUGH_NAK.has(s0) || TOUGH_NAK.has(p0)
        ? loc.t(bi('A stormy Moon nakshatra (Ardra, Ashlesha, Jyeshtha, Moola or Shatabhisha) is active — expect intensity; read the full charts.', 'तूफ़ानी चंद्र नक्षत्र (आर्द्रा, अश्लेषा, ज्येष्ठा, मूल या शतभिषा) सक्रिय — तीव्रता अपेक्षित; पूरी कुंडली पढ़ें।'))
        : null

    nakshatra = {
      selfNak: loc.nakName(s0),
      partnerNak: loc.nakName(p0),
      triangleSame: same,
      triangleGroup,
      triangleLord,
      triangleNote,
      magnetic,
      axis68,
      axisNote,
      rahuKetuSpark: spark,
      sparkNote,
      sameVenusNak,
      sameVenusNote,
      moonKetu: { level: moonKetuLevel, note: moonKetuNote },
      soulmateHint,
      challengingHint,
    }
  }

  // ── Cross-chart: nak lord × Lagna/Venus + Ketu + Saturn links ──
  const crossFindings: PartnerFinding[] = []
  const pushCross = (tone: Tone, x: Bi, v: Record<string, string | number> = {}) => {
    crossFindings.push({ tone, text: loc.f(x, v) })
  }

  const selfNak1 = nak1(selfMo)
  const partnerNak1 = nak1(partnerMo)
  if (selfNak1 != null && partnerNak1 != null) {
    const selfLord = nakLord(selfNak1)
    const partnerLord = nakLord(partnerNak1)
    const selfLordG = findG(self, selfLord)
    const partnerLordG = findG(partner, partnerLord)
    const aTouch = planetTouchesLagnaOrVenus(selfLordG, partner)
    const bTouch = planetTouchesLagnaOrVenus(partnerLordG, self)
    if (aTouch && bTouch) {
      pushCross(
        'pass',
        bi('Both ways: {a}\'s Moon-nak lord ({pa}) meets the partner\'s {ta}, and {b}\'s ({pb}) meets yours ({tb}) — strong cross-chart confirmation.', 'दोनों ओर: {a} के चंद्र-नक्षत्र स्वामी ({pa}) साथी के {ta} से मिलते हैं, और {b} के ({pb}) आपके {tb} से — मजबूत क्रॉस-चार्ट पुष्टि।'),
        {
          a: self.meta.name || loc.t(bi('This chart', 'यह कुंडली')),
          b: partner.meta.name || loc.t(bi('Partner', 'साथी')),
          pa: loc.gName(selfLord),
          pb: loc.gName(partnerLord),
          ta: aTouch === 'lagna' ? loc.t(bi('lagna', 'लग्न')) : loc.gName('Ve'),
          tb: bTouch === 'lagna' ? loc.t(bi('lagna', 'लग्न')) : loc.gName('Ve'),
        },
      )
    } else if (aTouch || bTouch) {
      pushCross(
        'info',
        bi('One-way nakshatra-lord link to lagna or Venus — note it, confirm with houses and D9.', 'एक तरफ़ा नक्षत्र-स्वामी कड़ी लग्न या शुक्र से — नोट करें, भाव और नवांश से पुष्टि करें।'),
      )
    }
    if (selfLord === partnerLord) {
      pushCross(
        'pass',
        bi('Same Moon-nakshatra lord ({p}) even if the stars differ — energy colour matches.', 'नक्षत्र भिन्न हों तो भी एक ही चंद्र-नक्षत्र स्वामी ({p}) — ऊर्जा रंग मेल खाता है।'),
        { p: loc.gName(selfLord) },
      )
    }
  }

  for (const [who, other, whoLabel] of [
    [self, partner, bi('This chart', 'यह कुंडली')],
    [partner, self, bi('Partner', 'साथी')],
  ] as const) {
    const ke = findG(who, 'Ke')
    if (!ke) continue
    for (const pid of ['Ve', 'Mo', 'Sa', 'Ma', 'Ju', 'Me'] as GrahaId[]) {
      const otherP = findG(other, pid)
      const how = sameSignOrHouse(ke, otherP, who.lagnas.ascRashi, other.lagnas.ascRashi)
      if (!how) continue
      const meaning = KETU_PAST[pid]
      if (!meaning) continue
      pushCross(
        pid === 'Sa' || pid === 'Ma' ? 'warn' : 'info',
        bi('{w} Ketu links the other\'s {p} by {how}: {m}.', '{w} केतु दूसरे के {p} से {how} जुड़ा: {m}।'),
        {
          w: loc.t(whoLabel),
          p: loc.gName(pid),
          how: how === 'sign' ? loc.t(bi('sign', 'राशि')) : loc.t(bi('house', 'भाव')),
          m: loc.t(meaning),
        },
      )
    }
    // Saturn–Mars / Saturn–Rahu cross
    const sa = findG(who, 'Sa')
    for (const pid of ['Ma', 'Ra'] as GrahaId[]) {
      const otherP = findG(other, pid)
      const how = sameSignOrHouse(sa, otherP, who.lagnas.ascRashi, other.lagnas.ascRashi)
      if (!how) continue
      pushCross(
        'warn',
        bi('{w} Saturn links the other\'s {p} by {how}: obligation / struggle-based karma.', '{w} शनि दूसरे के {p} से {how} जुड़ा: दायित्व / संघर्ष वाला कर्म।'),
        {
          w: loc.t(whoLabel),
          p: loc.gName(pid),
          how: how === 'sign' ? loc.t(bi('sign', 'राशि')) : loc.t(bi('house', 'भाव')),
        },
      )
    }
  }

  // ── Manglik L/Mo/Ve + pair + partner cancel ──
  const selfPersp = getManglikPerspectives(self.grahas, self.lagnas.ascRashi, loc.lang)
  const partnerPersp = getManglikPerspectives(partner.grahas, partner.lagnas.ascRashi, loc.lang)
  const pair = analyzeManglikPair(boy, girl, loc.lang)
  const cancelsForSelf = manglikPartnerCancels(partner, loc)
  const cancelsForPartner = manglikPartnerCancels(self, loc)
  const partnerCancels = [
    ...cancelsForSelf.map((x) => loc.f(bi('In partner\'s chart: {x}', 'साथी की कुंडली में: {x}'), { x })),
    ...cancelsForPartner.map((x) => loc.f(bi('In this chart (for partner\'s Mars): {x}', 'इस कुंडली में (साथी के मंगल के लिए): {x}'), { x })),
  ]
  const manglikTone: Tone =
    pair.tone === 'supportive' ? 'pass' : pair.tone === 'caution' ? 'warn' : 'info'
  const manglik: PartnerManglikView = {
    selfLabel: selfPersp.scopeLabel,
    partnerLabel: partnerPersp.scopeLabel,
    selfCount: selfPersp.activeCount,
    partnerCount: partnerPersp.activeCount,
    pairLabel: pair.label,
    pairDetail: pair.detail,
    partnerCancels,
    // Partner cancels soften; they do not auto-clear a strong Manglik read.
    tone: partnerCancels.length && (selfPersp.activeCount >= 2 || partnerPersp.activeCount >= 2)
      ? (manglikTone === 'fail' ? 'warn' : manglikTone === 'warn' ? 'info' : manglikTone)
      : manglikTone,
  }

  // ── 12th intimacy ──
  const self12 = twelfthStyle(self, loc)
  const partner12 = twelfthStyle(partner, loc)
  const selfHasMa = self.grahas.some((g) => g.id === 'Ma' && houseOf(g.rashi, self.lagnas.ascRashi) === 12)
  const selfHasSa = self.grahas.some((g) => g.id === 'Sa' && houseOf(g.rashi, self.lagnas.ascRashi) === 12)
  const pHasMa = partner.grahas.some((g) => g.id === 'Ma' && houseOf(g.rashi, partner.lagnas.ascRashi) === 12)
  const pHasSa = partner.grahas.some((g) => g.id === 'Sa' && houseOf(g.rashi, partner.lagnas.ascRashi) === 12)
  const mismatchBedroom = (selfHasMa && pHasSa) || (selfHasSa && pHasMa)
  const intimacy12: PartnerIntimacy12View = {
    self: self12,
    partner: partner12,
    note: mismatchBedroom
      ? loc.t(bi('Mars in one 12th vs Saturn in the other: class reads a sharp bedroom-style mismatch (assertive vs reserved).', 'एक के बारहवें में मंगल बनाम दूसरे में शनि: कक्षा तीखा अंतरंग-शैली बेमेल पढ़ती है (मुखर बनाम संयमित)।'))
      : loc.t(bi('Compare 12th-house planets for intimacy style; no Mars–Saturn clash marked here.', 'अंतरंग शैली के लिए बारहवें के ग्रह देखें; यहाँ मंगल–शनि टकराव चिह्नित नहीं।')),
    tone: mismatchBedroom ? 'warn' : 'info',
  }

  return { tara, nakshatra, crossFindings, manglik, intimacy12 }
}
