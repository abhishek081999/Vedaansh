// ─────────────────────────────────────────────────────────────
//  src/lib/engine/remedyWorkbench/gems.ts
//  Gem class of the Remedy Workbench:
//    · which planet's gem this lagna can wear: for life, only in its
//      dasha, or not at all (lordship + placement in D1 only)
//    · metal, finger, day and time, coral shape, japa count
//    · friendly / enemy gems and clashes in what the chart may wear
//    · the wearing method
//  Where the typed class notes and the recording differ, the recording
//  wins; items only in the notes are marked "from the notes".
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { fill } from '@/lib/engine/lang'
import { REMEDY_GRAHAS, bi, type Bi, type RemedyGraha } from '@/lib/engine/remedyWorkbench/knowledge'
import { PLANET_MANTRAS } from '@/lib/engine/remedyWorkbench/texts'
import { ORD, OWNISH, wrap, type ChartCtx } from '@/lib/engine/remedyWorkbench/util'

// ── Types ────────────────────────────────────────────────────

/** wear = may be worn; dasha = only while its own dasha runs; avoid = not for this lagna; node = Rahu / Ketu, only when they trouble. */
export type GemStatus = 'wear' | 'dasha' | 'avoid' | 'node'
export type GemRelation = 'friend' | 'enemy' | 'neutral'

export interface GemRow {
  id: RemedyGraha
  planet: string
  gem: string
  substitute: string | null
  metal: string
  finger: string
  day: string
  time: string
  /** Full japa count for the gem's planet mantra, as given in the gem class. */
  japa: number
  /** Planet mantras to say over the stone (namaskar only where the class gave one). */
  mantra: { namaskar: string | null; beej: string; tantric: string; note: string | null }
  shape: string | null
  house: number
  owns: number[]
  status: GemStatus
  dashaNow: boolean
  why: string[]
}

export interface WorkbenchGems {
  rows: GemRow[]
  clashes: string[]
  notes: string[]
  method: string[]
  matrix: { gems: string[]; cells: GemRelation[][] }
}

// ── Knowledge ────────────────────────────────────────────────

export interface GemKb { gem: Bi; substitute?: Bi; finger: Bi; day: Bi; time: Bi; japa: number }

const MORNING = bi('Morning, before 10 am, in its own hora', 'प्रातः 10 बजे से पहले, उसी की होरा में')
const EVENING = bi('After sunset; best in its own hora with the Moon in its own nakshatra', 'सूर्यास्त के बाद; उसी की होरा और उसी के नक्षत्र में सबसे अच्छा')
const NODE_TIME = bi('After sunset; best with the Moon in its own nakshatra', 'सूर्यास्त के बाद; उसी के नक्षत्र में सबसे अच्छा')
const RING = bi('Ring finger', 'अनामिका')
const LITTLE = bi('Little finger', 'कनिष्ठा')
const MIDDLE = bi('Middle finger', 'मध्यमा')

export const GEM_KB: Record<RemedyGraha, GemKb> = {
  Su: { gem: bi('Ruby (manik)', 'माणिक'), substitute: bi('Red garnet (from the notes; not said in class)', 'लाल गार्नेट (नोट्स से; कक्षा में नहीं)'), finger: RING, day: bi('Sunday', 'रविवार'), time: MORNING, japa: 7000 },
  Mo: { gem: bi('Pearl (moti)', 'मोती'), finger: bi('Little finger (from the notes; the class did not name it)', 'कनिष्ठा (नोट्स से; कक्षा में नहीं बताया)'), day: bi('Monday', 'सोमवार'), time: MORNING, japa: 11000 },
  Ma: { gem: bi('Red coral (moonga)', 'मूंगा'), finger: RING, day: bi('Tuesday', 'मंगलवार'), time: MORNING, japa: 10000 },
  Me: { gem: bi('Emerald (panna)', 'पन्ना'), finger: LITTLE, day: bi('Wednesday', 'बुधवार'), time: MORNING, japa: 8000 },
  Ju: { gem: bi('Yellow sapphire (pukhraj)', 'पुखराज'), substitute: bi('Sunela', 'सुनेला'), finger: bi('Index finger', 'तर्जनी'), day: bi('Thursday', 'गुरुवार'), time: MORNING, japa: 19000 },
  Ve: { gem: bi('Diamond (heera)', 'हीरा'), finger: RING, day: bi('Friday', 'शुक्रवार'), time: MORNING, japa: 11000 },
  Sa: { gem: bi('Blue sapphire (neelam)', 'नीलम'), substitute: bi('Neeli or neela hakeek (the teacher was unsure — check a book)', 'नीली या नीला हकीक (गुरुजी को पक्का नहीं — पुस्तक से देखें)'), finger: MIDDLE, day: bi('Saturday', 'शनिवार'), time: EVENING, japa: 23000 },
  Ra: { gem: bi('Hessonite (gomed)', 'गोमेद'), finger: MIDDLE, day: bi('Wednesday or Saturday', 'बुधवार या शनिवार'), time: NODE_TIME, japa: 18000 },
  Ke: { gem: bi('Cat\'s eye (lahsuniya)', 'लहसुनिया'), finger: LITTLE, day: bi('Wednesday or Saturday', 'बुधवार या शनिवार'), time: NODE_TIME, japa: 7000 },
}

/** Friendly and enemy gems as taught (each gem's own view; the rest are neutral). Rahu and Ketu follow Saturn. */
export const GEM_FRIENDS: Record<RemedyGraha, RemedyGraha[]> = {
  Su: ['Mo', 'Ma', 'Me', 'Ju'],
  Mo: ['Ma', 'Ju'],
  Ma: ['Su', 'Ju'],
  Me: ['Ve', 'Sa'],
  Ju: ['Ma', 'Mo', 'Su'],
  Ve: ['Sa', 'Me'],
  Sa: ['Ve', 'Me'],
  Ra: ['Ve', 'Me', 'Sa'],
  Ke: ['Ve', 'Me', 'Sa'],
}
export const GEM_ENEMIES: Record<RemedyGraha, RemedyGraha[]> = {
  Su: ['Ve', 'Sa', 'Ra', 'Ke'],
  Mo: ['Me', 'Ve', 'Sa', 'Ra', 'Ke'],
  Ma: ['Me', 'Ve', 'Sa', 'Ra', 'Ke'],
  Me: ['Mo', 'Ma'],
  Ju: ['Me', 'Ve', 'Sa', 'Ra', 'Ke'],
  Ve: ['Su', 'Mo', 'Ma'],
  Sa: ['Su', 'Ma', 'Mo', 'Ju'],
  Ra: ['Su', 'Mo', 'Ma', 'Ju'],
  Ke: ['Su', 'Mo', 'Ma', 'Ju'],
}

/** How gem `a` sees gem `b` (row view, as taught). */
export function gemView(a: RemedyGraha, b: RemedyGraha): GemRelation {
  if (GEM_ENEMIES[a].includes(b)) return 'enemy'
  if (GEM_FRIENDS[a].includes(b)) return 'friend'
  return 'neutral'
}

/** Whether two gems may be worn together: an enemy on either side is a clash. */
export function gemPair(a: RemedyGraha, b: RemedyGraha): GemRelation {
  const x = gemView(a, b), y = gemView(b, a)
  if (x === 'enemy' || y === 'enemy') return 'enemy'
  if (x === 'friend' || y === 'friend') return 'friend'
  return 'neutral'
}

export const GEM_METHOD: Bi[] = [
  bi('Purify first: abhishek of the ring with Ganga jal and cow milk.', 'पहले शुद्धि: अंगूठी का गंगाजल और गाय के दूध से अभिषेक।'),
  bi('Looking at the stone, say the planet\'s namaskar mantra, then its beej (or tantric) mantra. Full count is ideal (see the table), spread over days or done by a pandit; at least 108 on the day itself. Eleven times, as some pandits say, does nothing.', 'नग को देखते हुए ग्रह का नमस्कार मंत्र, फिर बीज (या तांत्रिक) मंत्र। पूरी संख्या आदर्श (तालिका देखें), कई दिनों में या पंडित से; उस दिन कम से कम 108। कुछ पंडितों का 11 बार पर्याप्त नहीं।'),
  bi('Wear it on the planet\'s day in its own hora: Sun to Venus before 10 am; Neelam, Gomed and Lahsuniya after sunset, best when their own nakshatra and hora meet.', 'ग्रह के दिन उसी की होरा में पहनें: सूर्य से शुक्र तक 10 बजे से पहले; नीलम, गोमेद और लहसुनिया सूर्यास्त के बाद, उन्हीं का नक्षत्र और होरा मिले तो सबसे अच्छा।'),
  bi('Every stone must touch the skin — an open back setting.', 'हर नग त्वचा को छूना चाहिए — पीछे से खुली जड़ाई।'),
  bi('Right hand first; the left only when the right is full.', 'पहले दायां हाथ; बायां तभी जब दायां भर जाए।'),
  bi('Check the stone: webs (jaale) inside, and inner cracks that cutting can leave in pukhraj and neelam.', 'नग जांचें: भीतर जाले, और कटाई से पुखराज-नीलम में आई भीतरी दरार।'),
  bi('Size goes by body weight. Diamond is worn in cents, not carats.', 'वजन शरीर के भार के अनुसार। हीरा कैरेट में नहीं, सेंट में।'),
  bi('Coral comes oval or triangular, never round; its shape is the only one that changes the effect. Other stones may be any shape.', 'मूंगा अंडाकार या त्रिकोण में आता है, गोल नहीं; केवल इसका आकार असर बदलता है। बाकी नग किसी भी आकार में।'),
  bi('Wear it as long as the work or the dasha needs it. Daan alongside is optional.', 'जब तक काम या दशा को जरूरत हो तब तक पहनें। साथ में दान वैकल्पिक है।'),
  bi('From the notes: 2–3 carats is the usual minimum; a better small stone beats a poor large one; natural, untreated stones only (many pearls today are farmed).', 'नोट्स से: सामान्यतः कम से कम 2–3 कैरेट; अच्छा छोटा नग खराब बड़े से बेहतर; केवल प्राकृतिक, बिना उपचार के नग (आजकल बहुत से मोती खेती के हैं)।'),
  bi('From the notes: ashtadhatu is an alloy of eight metals — gold, silver, copper, iron, lead, tin, zinc and mercury (sometimes replaced).', 'नोट्स से: अष्टधातु आठ धातुओं का मिश्रण — सोना, चांदी, तांबा, लोहा, सीसा, रांगा, जस्ता और पारा (कभी बदला जाता है)।'),
]

export const GEM_NOTES: Bi[] = [
  bi('Read gems from D1 only; D9 and D10 do not change the choice.', 'रत्न केवल D1 से देखें; D9 और D10 चुनाव नहीं बदलते।'),
  bi('"Weak Sun, wear ruby" is a generic idea. Gems act most clearly on health; for other aims the teacher has seen it work for few people.', '"सूर्य कमजोर तो माणिक" एक सामान्य धारणा है। रत्न स्वास्थ्य में सबसे स्पष्ट असर करते हैं; अन्य कामों में गुरुजी ने कम लोगों पर असर देखा।'),
  bi('A good planet still has a shadow side: even a well-placed or exalted planet can give an illness one cannot recover from. Find where the problem comes from before choosing a stone.', 'अच्छे ग्रह का भी छाया पक्ष होता है: सुस्थित या उच्च ग्रह भी ऐसा रोग दे सकता है जिससे उबरना कठिन हो। नग चुनने से पहले देखें कि समस्या कहां से आ रही है।'),
  bi('The 6th only activates an illness through its dasha; the diagnosis can come from any house and any planet.', '6ठा भाव दशा के माध्यम से रोग को केवल सक्रिय करता है; निदान किसी भी भाव और किसी भी ग्रह से बन सकता है।'),
  bi('Rahu and Ketu gems: only when they are giving trouble, in their dasha. Ketu\'s period is often hard, but not always.', 'राहु-केतु के नग: केवल जब वे कष्ट दे रहे हों, उनकी दशा में। केतु की दशा अक्सर कठिन होती है, पर हमेशा नहीं।'),
]

// ── Builder ──────────────────────────────────────────────────

const TRIKONA = [1, 5, 9]
const BAD_LORDSHIP = [6, 8, 12]
const WEAK_HOUSE = new Set([3, 6, 8, 12])

export function buildGemDesk(ctx: ChartCtx): WorkbenchGems {
  const { t, hi, grahas, gName, house, lordOf, md, ad } = ctx
  const ownsOf = (id: RemedyGraha) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(h => lordOf(h) === id)
  const isGood = (id: RemedyGraha) => ownsOf(id).some(h => TRIKONA.includes(h))
  const isBad = (id: RemedyGraha) => !isGood(id) && ownsOf(id).some(h => BAD_LORDSHIP.includes(h))
  const running = new Set([md?.lord, ad?.lord].filter(Boolean) as string[])
  const ju = grahas.get('Ju')

  const rows: GemRow[] = REMEDY_GRAHAS.map(id => {
    const kb = GEM_KB[id]
    const g = grahas.get(id)
    const h = g ? house(id) : 0
    const owns = ownsOf(id)
    const dashaNow = running.has(id)
    const why: string[] = []
    let status: GemStatus

    if (id === 'Ra' || id === 'Ke') {
      status = dashaNow ? 'dasha' : 'node'
      why.push(dashaNow
        ? fill(t(bi('{p}\'s period is running: wear it only if {p} is giving trouble now.', '{p} की दशा चल रही है: केवल तभी पहनें जब {p} अभी कष्ट दे रहा हो।')), { p: gName(id) })
        : fill(t(bi('Not in {p}\'s period: no need now.', '{p} की दशा नहीं: अभी आवश्यकता नहीं।')), { p: gName(id) }))
    } else {
      const eighthFromOwn = owns.filter(o => wrap(h - o + 1) === 8)
      const weak: string[] = []
      if (WEAK_HOUSE.has(h)) weak.push(fill(t(bi('sits in the {h}', '{h} भाव में स्थित')), { h: ORD(h, hi) }))
      if (eighthFromOwn.length) weak.push(fill(t(bi('sits 8th from its own {h}', 'अपने {h} भाव से 8वें में')), { h: eighthFromOwn.map(o => ORD(o, hi)).join(', ') }))
      if (g?.dignity === 'debilitated') weak.push(t(bi('debilitated', 'नीच का')))
      const ownsText = owns.map(o => ORD(o, hi)).join(', ')

      if (isGood(id)) {
        if (weak.length) {
          status = 'dasha'
          why.push(fill(t(bi('Lord of {o} (a trikona) but {w}: only during its own dasha.', '{o} भाव का स्वामी (त्रिकोण) पर {w}: केवल उसकी अपनी दशा में।')), { o: ownsText, w: weak.join('; ') }))
        } else {
          status = 'wear'
          why.push(fill(t(bi('Lord of {o} (a trikona) and well placed in the {h}.', '{o} भाव का स्वामी (त्रिकोण) और {h} भाव में सुस्थित।')), { o: ownsText, h: ORD(h, hi) }))
        }
      } else if (isBad(id)) {
        status = 'avoid'
        why.push(fill(t(bi('Lord of {o} for this lagna: the gem would strengthen the disease / enemy / loss houses.', 'इस लग्न के लिए {o} भाव का स्वामी: रत्न रोग / शत्रु / व्यय भावों को बल देगा।')), { o: ownsText }))
      } else {
        status = 'dasha'
        why.push(fill(t(bi('Lord of {o}: neither a trikona nor a 6/8/12 lord — only in its dasha, after checking the yoga.', '{o} भाव का स्वामी: न त्रिकोण न 6/8/12 — केवल उसकी दशा में, योग जांचकर।')), { o: ownsText }))
        if (weak.length) why.push(fill(t(bi('Also {w}.', 'साथ ही {w}।')), { w: weak.join('; ') }))
      }
      if (g?.dignity === 'exalted') why.push(t(bi('Exalted: do not assume it cannot harm.', 'उच्च का: यह न मानें कि हानि नहीं देगा।')))
    }
    if (dashaNow && status === 'dasha') why.push(t(bi('Its dasha is running now.', 'इसकी दशा अभी चल रही है।')))

    // Metal
    let metal: Bi
    if (id === 'Su') metal = bi('Gold', 'सोना')
    else if (id === 'Mo') metal = bi('Silver', 'चांदी')
    else if (id === 'Ma') metal = bi('Gold or ashtadhatu', 'सोना या अष्टधातु')
    else if (id === 'Ju') metal = bi('Gold', 'सोना')
    else if (id === 'Ve') metal = bi('Yellow gold — not silver; white gold or platinum only for fashion, not as a remedy', 'पीला सोना — चांदी नहीं; सफेद सोना या प्लैटिनम केवल शौक के लिए, उपाय के लिए नहीं')
    else if (id === 'Ra' || id === 'Ke') metal = bi('Ashtadhatu', 'अष्टधातु')
    else if (id === 'Me') {
      const strong = ju && (OWNISH.has(ju.dignity) || ju.dignity === 'friend' || ju.dignity === 'great_friend')
      metal = strong
        ? bi('Gold (Jupiter is in good dignity here); silver also works', 'सोना (यहां गुरु अच्छी स्थिति में); चांदी भी चलेगी')
        : bi('Silver (Jupiter is not in good dignity here, so gold may not suit)', 'चांदी (यहां गुरु अच्छी स्थिति में नहीं, इसलिए सोना शायद न जंचे)')
    } else {
      const opposed = (isGood('Ju') && isBad('Sa')) || (isBad('Ju') && isGood('Sa'))
      metal = opposed
        ? bi('Silver or ashtadhatu — not gold: Jupiter and Saturn work against each other for this lagna', 'चांदी या अष्टधातु — सोना नहीं: इस लग्न में गुरु और शनि एक-दूसरे के विरोधी')
        : bi('Silver, gold or ashtadhatu', 'चांदी, सोना या अष्टधातु')
    }

    // Coral shape: triangular only when Mars both owns and sits in a trikona.
    let shape: string | null = null
    if (id === 'Ma') {
      const tri = owns.some(o => TRIKONA.includes(o)) && TRIKONA.includes(h)
      shape = tri
        ? t(bi('Triangular — Mars owns a trikona and sits in one', 'त्रिकोण — मंगल त्रिकोण का स्वामी और त्रिकोण में स्थित'))
        : t(bi('Oval — triangular only when Mars owns a trikona and also sits in one', 'अंडाकार — त्रिकोण तभी जब मंगल त्रिकोण का स्वामी होकर त्रिकोण में बैठे'))
    }

    return {
      id,
      planet: gName(id),
      gem: t(kb.gem),
      substitute: kb.substitute ? t(kb.substitute) : null,
      metal: t(metal),
      finger: t(kb.finger),
      day: t(kb.day),
      time: t(kb.time),
      japa: kb.japa,
      mantra: {
        namaskar: PLANET_MANTRAS[id].namaskar ?? null,
        beej: PLANET_MANTRAS[id].beej,
        tantric: PLANET_MANTRAS[id].tantric,
        note: PLANET_MANTRAS[id].note ? t(PLANET_MANTRAS[id].note!) : null,
      },
      shape,
      house: h,
      owns,
      status,
      dashaNow,
      why,
    }
  })

  // Clashes among what this chart may wear now.
  const usable = rows.filter(r => r.status === 'wear' || (r.status === 'dasha' && r.dashaNow))
  const clashes: string[] = []
  for (let i = 0; i < usable.length; i++) {
    for (let j = i + 1; j < usable.length; j++) {
      const a = usable[i]!, b = usable[j]!
      if (gemPair(a.id, b.id) === 'enemy') {
        clashes.push(fill(t(bi('{a} and {b} are enemy gems — do not wear them together.', '{a} और {b} शत्रु रत्न हैं — साथ न पहनें।')), { a: a.gem, b: b.gem }))
      }
    }
  }

  const notes = GEM_NOTES.map(t)
  const ids = new Set(usable.map(r => r.id))
  if (ids.has('Sa') || ids.has('Me')) {
    notes.unshift(t(bi('Panna and neelam go together: with neelam, add panna; with panna, neelam suits well.', 'पन्ना और नीलम साथ चलते हैं: नीलम के साथ पन्ना जोड़ें; पन्ना के साथ नीलम अच्छा चलता है।')))
  }
  const asc = ctx.asc
  if (asc === 4 || asc === 8) notes.push(t(bi('From the notes: for a Cancer or Scorpio lagna, coral and pearl go well together.', 'नोट्स से: कर्क या वृश्चिक लग्न में मूंगा और मोती साथ अच्छे।')))
  if (asc === 7) notes.push(t(bi('From the notes: for a Libra lagna, panna with diamond — during their mahadasha.', 'नोट्स से: तुला लग्न में पन्ना के साथ हीरा — उनकी महादशा में।')))
  if (asc === 10) notes.push(t(bi('From the notes: for a Capricorn lagna, panna with diamond — Venus is the yogakaraka.', 'नोट्स से: मकर लग्न में पन्ना के साथ हीरा — शुक्र योगकारक।')))
  const exalted = [...grahas.entries()].filter(([, g]) => g.dignity === 'exalted').map(([id]) => gName(id))
  if (exalted.length) {
    notes.push(fill(t(bi('Exalted here: {p}. Today exalted planets often give more negative results — an exalted Jupiter in Cancer wrecked one person\'s health in class.', 'यहां उच्च: {p}। आज के समय उच्च ग्रह अक्सर अधिक नकारात्मक फल दे रहे हैं — कक्षा में कर्क के उच्च गुरु ने एक व्यक्ति का स्वास्थ्य बिगाड़ दिया था।')), { p: exalted.join(', ') }))
  }

  return {
    rows,
    clashes,
    notes,
    method: GEM_METHOD.map(t),
    matrix: {
      gems: REMEDY_GRAHAS.map(id => t(GEM_KB[id].gem)),
      cells: REMEDY_GRAHAS.map(a => REMEDY_GRAHAS.map(b => (a === b ? 'neutral' : gemView(a, b)))),
    },
  }
}
