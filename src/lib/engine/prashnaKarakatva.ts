// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaKarakatva.ts
//  Praśna kārakatva rules from the class (spirit/entity case, theft and
//  lost items, business investment), applied to a cast chart:
//   • general readings: deeptāṃśa (bright-degree) ithasala, Ketu/Rahu
//     prominence, Mars–Ketu, Jupiter between Mars and Ketu, Saturn on the
//     4th/12th, an active 3rd house, ancestral nakshatras,
//   • the place (4th house) and the Arudha: element, mobility, aspects,
//     occupants, direction, recovery, D9 material,
//   • entity: real or illusion, paternal or maternal side, gender, age, purpose,
//   • investment: firm/attractive offer against an 8th-house trap.
//  Each clue states the rule it fired on. Pure.
// ─────────────────────────────────────────────────────────────

import { NAKSHATRA_LORDS, type GrahaData, type GrahaId, type Rashi } from '@/types/astrology'
import { GRAHA_HI, NAKSHATRA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { naturalRelationship } from './dignity'
import { GRAHA_LABEL, SIGN_TABLE, signName } from './satpanchasikaFacts'
import { getPlanetDwelling, getPlanetHomePlaces } from './prashnaPlanetEssentials'
import { directionLabel, getRashiClassifications, getRashiProfile, signOf, type Direction } from './prashnaRashiEssentials'
import { TAJIKA_SIGN_LORD } from './tajikaBala'
import { DEEPTAMSA, tajikaLink } from './tajika'

type T = { en: string; hi: string }
export type KarakatvaTone = 'good' | 'mixed' | 'bad' | 'info'
export interface KarakatvaClue { id: string; tone: KarakatvaTone; title: string; detail: string }

export interface KarakatvaInput {
  ascRashi: Rashi
  grahas: GrahaData[]
  /** Arudha lagna (AL). */
  arudha?: Rashi
  d9?: { ascRashi: Rashi }
}

const SEVEN: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
const NAK_EN = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati']
const MAGHA = 9, CHITRA = 13, UTTARA_BHADRA = 25

const houseOf = (asc: Rashi, r: Rashi) => ((r - asc + 12) % 12) + 1
const signAt = (asc: Rashi, h: number) => (((asc - 1 + h - 1) % 12) + 1) as Rashi
const count = (from: Rashi, to: Rashi) => ((to - from + 12) % 12) + 1
const nakOf = (g: GrahaData) => Math.floor((((g.totalDegree % 360) + 360) % 360) / (360 / 27)) % 27
const nakLord = (g: GrahaData) => NAKSHATRA_LORDS[nakOf(g)] as GrahaId

// ── Significations used by the rules ───────────────────────

/** A planet as a place, from Prashna Essentials (home places from class, else classical dwellings). */
const placeOf = (id: GrahaId, L: EngineLang) => {
  const home = getPlanetHomePlaces(id, L)
  return (home.length ? home.slice(0, 3) : getPlanetDwelling(id, L).slice(0, 2)).join('; ')
}
const hasPlace = (id: GrahaId) => getPlanetHomePlaces(id).length > 0 || getPlanetDwelling(id).length > 0
/** The element's location note from the Essentials rashi classification. */
const elementNote = (r: Rashi, L: EngineLang) =>
  getRashiClassifications(L).find(c => c.id === 'element')?.groups.find(g => g.signs.some(x => signOf(x) === r))?.note ?? ''
const PLANET_DIR: Partial<Record<GrahaId, Direction>> = { Su: 'E', Ve: 'SE', Ma: 'S', Ra: 'SW', Sa: 'W', Mo: 'NW', Me: 'N', Ju: 'NE' }
const VEC: Record<Direction, [number, number]> = { N: [0, 1], NE: [1, 1], E: [1, 0], SE: [1, -1], S: [0, -1], SW: [-1, -1], W: [-1, 0], NW: [-1, 1] }
/** Two directions combined into one of eight; opposite ones keep the first. */
function combineDir(a: Direction, b: Direction): Direction {
  const x = Math.sign(VEC[a][0] + VEC[b][0]), y = Math.sign(VEC[a][1] + VEC[b][1])
  if (x === 0 && y === 0) return a
  return (Object.keys(VEC) as Direction[]).find(k => VEC[k][0] === x && VEC[k][1] === y) ?? a
}
const AGE: Partial<Record<GrahaId, T>> = {
  Me: { en: 'young', hi: 'युवा' }, Ma: { en: 'young adult', hi: 'युवा वयस्क' }, Mo: { en: 'middle-aged', hi: 'मध्यम आयु' }, Ve: { en: 'middle-aged', hi: 'मध्यम आयु' },
  Su: { en: 'middle to old age', hi: 'मध्यम से वृद्ध आयु' }, Ju: { en: 'middle to old age', hi: 'मध्यम से वृद्ध आयु' }, Sa: { en: 'old', hi: 'वृद्ध' },
}

// ── Chart helpers ──────────────────────────────────────────

function chartTools(c: KarakatvaInput, L: EngineLang) {
  const G = Object.fromEntries(c.grahas.map(g => [g.id, g])) as Record<string, GrahaData>
  const say = (en: string, hi: string) => (L === 'hi' ? hi : en)
  const p = (x: T) => (L === 'hi' ? x.hi : x.en)
  const gn = (id: GrahaId) => (L === 'hi' ? GRAHA_HI[id] ?? id : GRAHA_LABEL[id] ?? id)
  const sn = (r: Rashi) => (L === 'hi' ? RASHI_HI[r] : signName(r))
  const nn = (i: number) => (L === 'hi' ? NAKSHATRA_HI[i] ?? NAK_EN[i] : NAK_EN[i])
  const lordOf = (h: number) => G[TAJIKA_SIGN_LORD[signAt(c.ascRashi, h)]]
  const inHouse = (h: number) => c.grahas.filter(g => g.rashi === signAt(c.ascRashi, h) && hasPlace(g.id))
  const aspects = (g: GrahaData, sign: Rashi) => g.rashi !== sign && hasParasharaAspect(g.rashi, g.id, sign)
  const aspectsOn = (sign: Rashi) => c.grahas.filter(g => SEVEN.includes(g.id) && aspects(g, sign))
  const hn = (h: number) => say(`${h}${h === 1 ? 'st' : h === 2 ? 'nd' : h === 3 ? 'rd' : 'th'}`, `${h}वें`)
  const names = (gs: GrahaData[]) => gs.map(g => gn(g.id)).join(', ')
  return { G, say, p, gn, sn, nn, lordOf, inHouse, aspects, aspectsOn, hn, names }
}

/** Both nodes' ties to the Moon, the lagna lord and a third planet (by sign or nakshatra lord). */
function nodeTies(c: KarakatvaInput, node: 'Ra' | 'Ke', others: GrahaData[]): number {
  const n = c.grahas.find(g => g.id === node)
  if (!n) return 0
  return others.filter(o => o && o.id !== node && (o.rashi === n.rashi || nakLord(o) === node)).length
}

// ── General readings ───────────────────────────────────────

/**
 * Class rule for ithasala: a planet near its own deeptāṃśa degree (within 3°)
 * and moving toward it (direct below it, retrograde above it). Two or more
 * such planets are in ithasala; one moving away is in ishrafa.
 */
export function brightDegrees(c: KarakatvaInput) {
  const out: Array<{ id: GrahaId; degree: number; point: number; off: number; approaching: boolean }> = []
  for (const id of SEVEN) {
    const g = c.grahas.find(x => x.id === id)
    const point = DEEPTAMSA[id]
    if (!g || point == null) continue
    const off = g.degree - point
    if (Math.abs(off) > 3) continue
    const approaching = Math.abs(off) < 0.25 || (g.speed >= 0 ? off < 0 : off > 0)
    out.push({ id, degree: Math.round(g.degree * 100) / 100, point, off: Math.round(off * 100) / 100, approaching })
  }
  return out
}

function generalClues(c: KarakatvaInput, L: EngineLang): KarakatvaClue[] {
  const { G, say, gn, nn, lordOf, inHouse, hn, names } = chartTools(c, L)
  const out: KarakatvaClue[] = []
  const lagnaLord = lordOf(1)
  const mo = G.Mo, ma = G.Ma, ju = G.Ju, ke = G.Ke, sa = G.Sa

  const bright = brightDegrees(c)
  const app = bright.filter(b => b.approaching), away = bright.filter(b => !b.approaching)
  const fmt = (b: typeof bright[number]) => `${gn(b.id)} ${b.degree}° (${b.point}°${G[b.id].isRetro ? say(', retro', ', वक्री') : ''})`
  if (app.length >= 2) out.push({ id: 'bright-ithasala', tone: 'good',
    title: say(`Ithasala by bright degree: ${names(app.map(b => G[b.id]))}`, `दीप्तांश से इत्थशाल: ${names(app.map(b => G[b.id]))}`),
    detail: say(`${app.map(fmt).join(' · ')}. Each is within 3° of its deeptamsha and moving toward it, so they connect: the matter they rule comes together.`, `${app.map(fmt).join(' · ')}। हर ग्रह अपने दीप्तांश से 3° के भीतर और उसकी ओर जा रहा है, इसलिए वे जुड़ते हैं: उनके विषय मिलते हैं।`) })
  if (away.length) out.push({ id: 'bright-ishrafa', tone: 'mixed',
    title: say(`Moving away from the bright degree: ${names(away.map(b => G[b.id]))}`, `दीप्तांश से दूर जा रहे: ${names(away.map(b => G[b.id]))}`),
    detail: say(`${away.map(fmt).join(' · ')}. Separating from its point: ishrafa, no ithasala from these.`, `${away.map(fmt).join(' · ')}। अपने बिंदु से अलग हो रहा: ईसराफ़, इनसे इत्थशाल नहीं।`) })

  if (mo && ke) {
    const moonSignLord = G[TAJIKA_SIGN_LORD[mo.rashi]]
    const why: string[] = []
    if (nakLord(mo) === 'Ke') why.push(say(`Moon in ${nn(nakOf(mo))}, a Ketu nakshatra`, `चंद्र ${nn(nakOf(mo))} में, केतु का नक्षत्र`))
    if (moonSignLord && moonSignLord.id !== 'Mo' && moonSignLord.rashi === ke.rashi) why.push(say(`the Moon's sign lord ${gn(moonSignLord.id)} sits with Ketu`, `चंद्र का राशीश ${gn(moonSignLord.id)} केतु के साथ`))
    if (moonSignLord && moonSignLord.id !== 'Mo' && nakLord(moonSignLord) === 'Ke') why.push(say(`${gn(moonSignLord.id)} is in a Ketu nakshatra`, `${gn(moonSignLord.id)} केतु के नक्षत्र में`))
    if (why.length) out.push({ id: 'moon-ketu', tone: 'info',
      title: say('The mind is tied to Ketu', 'मन केतु से जुड़ा'),
      detail: say(`${why.join('; ')}. Ketu gives strong inner experiences, not illusion; ancestors (pitris); sudden cuts and separation. Read it deeply.`, `${why.join('; ')}। केतु प्रबल आंतरिक अनुभव देता है, भ्रम नहीं; पितर; अचानक कटाव और अलगाव। गहराई से पढ़ें।`) })
  }
  if (lagnaLord && nakLord(lagnaLord) === 'Ra') out.push({ id: 'lagna-lord-rahu', tone: 'mixed',
    title: say(`Lagna lord ${gn(lagnaLord.id)} in a Rahu nakshatra (${nn(nakOf(lagnaLord))})`, `लग्नेश ${gn(lagnaLord.id)} राहु के नक्षत्र (${nn(nakOf(lagnaLord))}) में`),
    detail: say('Rahu colours the querent\'s view: uncertainty, sudden thoughts, out-of-the-box experiences; the querent may doubt it as an illusion.', 'राहु प्रश्नकर्ता की दृष्टि रंगता है: अनिश्चितता, अचानक विचार, असामान्य अनुभव; प्रश्नकर्ता इसे भ्रम मान सकता है।') })

  if (ma && ke && ma.rashi === ke.rashi && Math.abs(ma.degree - ke.degree) <= 5) out.push({ id: 'mars-ketu', tone: 'bad',
    title: say(`Mars and Ketu ${Math.round(Math.abs(ma.degree - ke.degree) * 10) / 10}° apart (${hn(houseOf(c.ascRashi, ma.rashi))} house)`, `मंगल और केतु ${Math.round(Math.abs(ma.degree - ke.degree) * 10) / 10}° दूर (${hn(houseOf(c.ascRashi, ma.rashi))} भाव)`),
    detail: say('Action meets the sudden: a shock or startle, a sudden change of place, discomfort, fear without a reason, a sudden mental or physical reaction.', 'क्रिया और अचानक: चौंकना या आघात, अचानक स्थान बदलना, असुविधा, अकारण भय, अचानक मानसिक या शारीरिक प्रतिक्रिया।') })
  if (ju && ma && ke && ju.rashi === ma.rashi && ju.rashi === ke.rashi
    && Math.min(ma.degree, ke.degree) <= ju.degree && ju.degree <= Math.max(ma.degree, ke.degree)) out.push({ id: 'jupiter-between', tone: 'good',
    title: say('Jupiter between Mars and Ketu', 'मंगल और केतु के बीच गुरु'),
    detail: say('Protected: the event was felt but not seen directly. Alone in that place, Jupiter would have shown it openly.', 'रक्षा: घटना अनुभव हुई पर सीधे दिखी नहीं। अकेला होता तो गुरु इसे खुलकर दिखाता।') })
  else if (ju && ke && ju.rashi === ke.rashi) out.push({ id: 'jupiter-ketu', tone: 'mixed',
    title: say('Jupiter with Ketu', 'गुरु केतु के साथ'),
    detail: say(`Fear and uncertainty first, then stability.${nakOf(ju) === MAGHA ? ' In Magha: guidance from the ancestors.' : ''}`, `पहले भय और अनिश्चितता, फिर स्थिरता।${nakOf(ju) === MAGHA ? ' मघा में: पितरों से मार्गदर्शन।' : ''}`) })
  if (ju && mo && count(ju.rashi, mo.rashi) === 9) out.push({ id: 'jupiter-moon-9', tone: 'good',
    title: say('Jupiter\'s 9th aspect on the Moon', 'चंद्र पर गुरु की नवम दृष्टि'),
    detail: say('Dharma and the divine reach the mind: after the fear, the mind settles and becomes stable.', 'धर्म और दैवी कृपा मन तक: भय के बाद मन शांत और स्थिर होता है।') })

  if (sa) {
    if (count(sa.rashi, signAt(c.ascRashi, 12)) === 3) out.push({ id: 'saturn-12', tone: 'bad',
      title: say('Saturn\'s 3rd aspect on the 12th', 'द्वादश पर शनि की तृतीय दृष्टि'), detail: say('Sleep is disturbed.', 'नींद बिगड़ती है।') })
    const four = signAt(c.ascRashi, 4)
    if (sa.rashi !== four && hasParasharaAspect(sa.rashi, 'Sa', four)) out.push({ id: 'saturn-4', tone: 'info',
      title: say('Saturn aspects the 4th', 'चतुर्थ पर शनि की दृष्टि'), detail: say('An elder (often the eldest woman of the house) uses the place; old things are kept there.', 'उस स्थान का उपयोग कोई बुज़ुर्ग (प्रायः घर की वृद्ध स्त्री) करता है; वहाँ पुरानी चीज़ें रखी हैं।') })
  }
  const third = inHouse(3)
  if (third.length >= 2) out.push({ id: 'third-active', tone: 'info',
    title: say(`3rd house active: ${names(third)}`, `तृतीय भाव सक्रिय: ${names(third)}`),
    detail: say('A sudden reaction; inner courage and will; sounds and hints; nearby movement; short travel or a change of place.', 'अचानक प्रतिक्रिया; आंतरिक साहस और इच्छाशक्ति; ध्वनि और संकेत; आसपास की हलचल; छोटी यात्रा या स्थान-परिवर्तन।') })

  const anc = c.grahas.filter(g => ['Mo', 'Ju', 'Ke', 'Sa', lagnaLord?.id, lordOf(7)?.id].includes(g.id) && (nakOf(g) === MAGHA || nakOf(g) === UTTARA_BHADRA))
  if (anc.length) out.push({ id: 'ancestral-nak', tone: 'info',
    title: say(`Ancestral nakshatra: ${anc.map(g => `${gn(g.id)} in ${nn(nakOf(g))}`).join(', ')}`, `पितृ नक्षत्र: ${anc.map(g => `${gn(g.id)} ${nn(nakOf(g))} में`).join(', ')}`),
    detail: say('Magha: ancestors, lineage, tradition, authority, past samskaras. Uttara Bhadrapada: ancestral responsibilities.', 'मघा: पितर, वंश, परंपरा, अधिकार, पूर्व संस्कार। उत्तरभाद्रपद: पैतृक ज़िम्मेदारियाँ।') })
  if (c.ascRashi === 3) out.push({ id: 'gemini-lagna', tone: 'info',
    title: say('Gemini lagna', 'मिथुन लग्न'), detail: say('Thought, communication, sensitivity; awake late at night and moving about.', 'विचार, संवाद, संवेदनशीलता; रात देर तक जागना और घूमना।') })
  return out
}

// ── Place: the 4th house ───────────────────────────────────

function placeClues(c: KarakatvaInput, L: EngineLang): KarakatvaClue[] {
  const { G, say, p, gn, sn, nn, lordOf, inHouse, aspectsOn, names } = chartTools(c, L)
  const out: KarakatvaClue[] = []
  const four = signAt(c.ascRashi, 4)
  const occ = inHouse(4)
  const asp = aspectsOn(four)
  const lord = lordOf(4)
  const parts = [
    ...occ.map(g => `${gn(g.id)}: ${placeOf(g.id, L)}${g.id === 'Ve' && nakOf(g) === CHITRA ? say(' (in Chitra: finely worked, antique metal pieces)', ' (चित्रा में: बारीक कारीगरी वाली, प्राचीन धातु की वस्तुएँ)') : ''}`),
    ...(occ.length === 0 && lord ? [`${gn(lord.id)} (${say('4th lord', 'चतुर्थेश')}): ${placeOf(lord.id, L)}`] : []),
  ]
  const mars4 = occ.some(g => g.id === 'Ma')
  out.push({ id: 'place-4th', tone: 'info',
    title: say(`The place (4th house, ${sn(four)})${occ.length ? `: ${names(occ)}` : ''}`, `स्थान (चतुर्थ भाव, ${sn(four)})${occ.length ? `: ${names(occ)}` : ''}`),
    detail: `${parts.join(' · ')}${mars4 ? say(' · Mars in the 4th: the kitchen.', ' · चतुर्थ में मंगल: रसोई।') : ''}${asp.length ? say(` · Aspected by ${names(asp)}.`, ` · ${names(asp)} की दृष्टि।`) : ''}${lord ? say(` · 4th lord ${gn(lord.id)} in ${sn(lord.rashi)} (${nn(nakOf(lord))}).`, ` · चतुर्थेश ${gn(lord.id)} ${sn(lord.rashi)} (${nn(nakOf(lord))}) में।`) : ''}` })
  if (occ.some(g => g.id === 'Ve') && G.Sa && asp.some(g => g.id === 'Sa')) out.push({ id: 'place-venus-saturn', tone: 'info',
    title: say('Venus in the 4th under Saturn\'s aspect', 'चतुर्थ में शुक्र पर शनि की दृष्टि'),
    detail: say('Clothes and comforts of an elder (the older woman of the house) lie in that place.', 'उस स्थान पर किसी बुज़ुर्ग (घर की वृद्ध स्त्री) के कपड़े और सुख-सामान।') })
  return out
}

// ── Lost or stolen item: the Arudha ────────────────────────

export function arudhaClues(c: KarakatvaInput, L: EngineLang = 'en'): KarakatvaClue[] {
  const { say, p, gn, sn, lordOf, aspectsOn, aspects, names } = chartTools(c, L)
  const out: KarakatvaClue[] = []
  const al = c.arudha
  if (al) {
    const mob = SIGN_TABLE[al].mobility
    const el = (al - 1) % 4
    out.push({ id: 'al-element', tone: 'info',
      title: say(`Arudha in ${sn(al)}: where`, `आरूढ़ ${sn(al)} में: कहाँ`),
      detail: elementNote(al, L) })
    out.push({ id: 'al-mobility', tone: mob === 'movable' ? 'bad' : mob === 'fixed' ? 'good' : 'mixed',
      title: say(`Arudha in a ${mob} sign`, `आरूढ़ ${mob === 'movable' ? 'चर' : mob === 'fixed' ? 'स्थिर' : 'द्विस्वभाव'} राशि में`),
      detail: mob === 'movable' ? say('The item has already gone from where it was.', 'वस्तु अपनी जगह से जा चुकी है।')
        : mob === 'fixed' ? say('The item is still where it was put.', 'वस्तु अब भी वहीं है जहाँ रखी थी।')
        : say('The item has been moved once.', 'वस्तु एक बार हटाई गई है।') })
    const inAl = c.grahas.filter(g => g.rashi === al && hasPlace(g.id))
    if (inAl.length) out.push({ id: 'al-planets', tone: 'info',
      title: say(`In the Arudha: ${names(inAl)}`, `आरूढ़ में: ${names(inAl)}`),
      detail: inAl.map(g => `${gn(g.id)}: ${placeOf(g.id, L)}`).join(' · ') })
    const asp = aspectsOn(al)
    const has = (id: GrahaId) => asp.some(g => g.id === id)
    const pos: string[] = []
    if (has('Ve')) pos.push(say('Venus: in water', 'शुक्र: पानी में'))
    const ground = asp.filter(g => ['Su', 'Ma', 'Me', 'Mo'].includes(g.id))
    if (ground.length) pos.push(say(`${names(ground)}: on the ground${has('Mo') ? ' (the Moon\'s aspect turns water to land)' : ''}`, `${names(ground)}: ज़मीन पर${has('Mo') ? ' (चंद्र की दृष्टि जल को भूमि बनाती है)' : ''}`))
    if (has('Sa')) pos.push(say('Saturn: in an open place or at a height', 'शनि: खुली जगह या ऊँचाई पर'))
    if (has('Ju') && el === 2) pos.push(say('Jupiter on an air sign: high up, an upper shelf, put away and forgotten', 'वायु राशि पर गुरु: ऊँचाई पर, ऊपरी शेल्फ़, रखकर भूली हुई'))
    out.push({ id: 'al-aspects', tone: 'info',
      title: say('Aspects on the Arudha: position', 'आरूढ़ पर दृष्टि: स्थिति'),
      detail: pos.length ? pos.join(' · ') : say('No planet aspects it: kept hidden inside a container or utensil.', 'किसी ग्रह की दृष्टि नहीं: किसी पात्र या बर्तन में छिपाकर रखी।') })

    const signDir = getRashiProfile(al).arudhaDirection
    const strongest = inAl.find(g => PLANET_DIR[g.id])
    const dir = strongest ? combineDir(signDir, PLANET_DIR[strongest.id]!) : signDir
    const four = lordOf(4)
    const confirm = four && PLANET_DIR[four.id]
    const agrees = confirm && (confirm === dir || combineDir(dir, confirm) === dir || combineDir(confirm, dir) === confirm)
    out.push({ id: 'al-direction', tone: agrees ? 'good' : 'info',
      title: say(`Direction: ${directionLabel(dir)}`, `दिशा: ${directionLabel(dir, 'hi')}`),
      detail: say(`Arudha sign ${sn(al)} points ${directionLabel(signDir)}${strongest ? `, ${gn(strongest.id)} in it points ${directionLabel(PLANET_DIR[strongest.id]!)}` : ''}.${confirm ? ` The 4th lord ${gn(four.id)} gives ${directionLabel(confirm)}: ${agrees ? 'it confirms' : 'check both'}.` : ''}`,
        `आरूढ़ राशि ${sn(al)} ${directionLabel(signDir, 'hi')} दिखाती है${strongest ? `, उसमें ${gn(strongest.id)} ${directionLabel(PLANET_DIR[strongest.id]!, 'hi')}` : ''}।${confirm ? ` चतुर्थेश ${gn(four.id)} ${directionLabel(confirm, 'hi')} देता है: ${agrees ? 'पुष्टि होती है' : 'दोनों देखें'}।` : ''}`) })
  }

  // Recovery: 2nd lord in the 8th or in ithasala with the 8th lord, plus a benefic tie to the 11th lord.
  const l2 = lordOf(2), l8 = lordOf(8), l11 = lordOf(11)
  if (l2 && l8 && l11) {
    const to8 = houseOf(c.ascRashi, l2.rashi) === 8 || (l2.id !== l8.id && tajikaLink(l2, l8).type === 'ithasala')
    const to11 = l2.id === l11.id || l2.rashi === l11.rashi || tajikaLink(l2, l11).type === 'ithasala'
      || ((aspects(l11, l2.rashi) || aspects(l2, l11.rashi)) && naturalRelationship(l2.id, l11.id) !== 'enemy')
    if (to8) out.push({ id: 'recovery-rule', tone: to11 ? 'good' : 'bad',
      title: say(`2nd lord ${gn(l2.id)} tied to the 8th${to11 ? ' and to the 11th lord' : ''}`, `द्वितीयेश ${gn(l2.id)} अष्टम से जुड़ा${to11 ? ' और लाभेश से भी' : ''}`),
      detail: to11 ? say(`The item is lost but can come back (11th lord ${gn(l11.id)}).`, `वस्तु खोई है पर वापस मिल सकती है (लाभेश ${gn(l11.id)})।`)
        : say(`The item has gone into the 8th; with no tie to the 11th lord ${gn(l11.id)}, recovery is doubtful.`, `वस्तु अष्टम में गई; लाभेश ${gn(l11.id)} से संबंध नहीं, वापसी संदिग्ध।`) })
  }
  if (c.d9) {
    const mob = SIGN_TABLE[c.d9.ascRashi].mobility
    const kind: Record<typeof mob, T> = {
      movable: { en: 'dhatu: metal or mineral', hi: 'धातु: धातु या खनिज' },
      fixed: { en: 'mula: plant-based (wood, cloth, paper)', hi: 'मूल: वनस्पति से (लकड़ी, कपड़ा, कागज़)' },
      dual: { en: 'jiva: of living origin (leather, bone, an animal)', hi: 'जीव: जीव से बना (चमड़ा, हड्डी, पशु)' },
    }
    out.push({ id: 'd9-material', tone: 'info', title: say(`D9 lagna ${sn(c.d9.ascRashi)}: material`, `D9 लग्न ${sn(c.d9.ascRashi)}: पदार्थ`), detail: p(kind[mob]) })
  }
  return out
}

// ── Entity / spirit question ───────────────────────────────

function entityClues(c: KarakatvaInput, L: EngineLang, general: KarakatvaClue[]): KarakatvaClue[] {
  const { G, say, gn, sn, nn, lordOf, inHouse, aspects } = chartTools(c, L)
  const out: KarakatvaClue[] = []
  const lagnaLord = lordOf(1), l7 = lordOf(7), l8 = lordOf(8)
  const has = (id: string) => general.some(x => x.id === id)

  // Real or illusion.
  const eight = signAt(c.ascRashi, 8)
  const eighthIn = !!l8 && ([1, 4, 12].some(h => houseOf(c.ascRashi, l8.rashi) === h || aspects(l8, signAt(c.ascRashi, h)))
    || [G.Mo, lagnaLord].some(g => g && g.rashi === eight) || inHouse(8).length > 0)
  const score = [has('moon-ketu'), eighthIn, has('third-active'), has('mars-ketu')].filter(Boolean).length
  const rahuOnly = has('lagna-lord-rahu') && !has('moon-ketu')
  out.push({ id: 'entity-real', tone: score >= 2 ? 'bad' : rahuOnly ? 'mixed' : 'info',
    title: score >= 2 ? say('The experience was real: an entity came', 'अनुभव सच्चा था: कोई सत्ता आई') : rahuOnly ? say('Leans to illusion (Rahu)', 'भ्रम की ओर (राहु)') : say('Not clearly shown', 'स्पष्ट नहीं'),
    detail: say(`Checks met: ${score} of 4 (Ketu on the mind, the 8th house involved, an active 3rd, Mars–Ketu).${eighthIn && l8 ? ` 8th lord ${gn(l8.id)} in ${sn(l8.rashi)}: hidden things and spirits are in play.` : ''}`,
      `पूरी जाँचें: 4 में से ${score} (मन पर केतु, अष्टम भाव शामिल, सक्रिय तृतीय, मंगल–केतु)।${eighthIn && l8 ? ` अष्टमेश ${gn(l8.id)} ${sn(l8.rashi)} में: छिपी बातें और आत्माएँ सक्रिय।` : ''}`) })

  // Side of the family.
  const ref = [G.Mo, lagnaLord, l7].filter(Boolean)
  const ke = nodeTies(c, 'Ke', ref), ra = nodeTies(c, 'Ra', ref)
  if (ke || ra) out.push({ id: 'entity-side', tone: 'info',
    title: ke >= ra ? say('Maternal side (Ketu)', 'मातृ-पक्ष (केतु)') : say('Paternal side (Rahu)', 'पितृ-पक्ष (राहु)'),
    detail: say(`Ketu ties: ${ke}, Rahu ties: ${ra} (to the Moon, lagna lord and 7th lord). Rahu is the paternal family, Ketu the maternal.`, `केतु संबंध: ${ke}, राहु संबंध: ${ra} (चंद्र, लग्नेश और सप्तमेश से)। राहु पितृ-पक्ष, केतु मातृ-पक्ष।`) })

  if (l7) {
    // Gender: the 7th lord's sign gives it only when the 7th lord is comfortable in its nakshatra.
    const nl = nakLord(l7)
    const comfortable = nl === l7.id || (nl !== 'Ra' && nl !== 'Ke' && naturalRelationship(l7.id, nl) !== 'enemy')
    const odd = l7.rashi % 2 === 1
    const feminine = ['Me', 'Ve'].includes(TAJIKA_SIGN_LORD[c.ascRashi]) || has('moon-ketu') || ke > ra
    const gender = comfortable ? (odd ? 'm' : 'f') : feminine ? 'f' : odd ? 'm' : 'f'
    out.push({ id: 'entity-gender', tone: 'info',
      title: gender === 'f' ? say('Female', 'स्त्री') : say('Male', 'पुरुष'),
      detail: comfortable
        ? say(`7th lord ${gn(l7.id)} is comfortable in ${nn(nakOf(l7))}, so its ${odd ? 'odd (male)' : 'even (female)'} sign ${sn(l7.rashi)} decides.`, `सप्तमेश ${gn(l7.id)} ${nn(nakOf(l7))} में सहज है, इसलिए उसकी ${odd ? 'विषम (पुरुष)' : 'सम (स्त्री)'} राशि ${sn(l7.rashi)} निर्णय करती है।`)
        : say(`7th lord ${gn(l7.id)} is uncomfortable in ${nn(nakOf(l7))} (${gn(nl)}), so it cannot give its own sign's gender; ${feminine ? 'the lagna (Mercury/Venus) and Ketu lean female' : 'the sign decides'}.`, `सप्तमेश ${gn(l7.id)} ${nn(nakOf(l7))} (${gn(nl)}) में असहज है, इसलिए अपनी राशि का लिंग नहीं दे सकता; ${feminine ? 'लग्न (बुध/शुक्र) और केतु स्त्री की ओर' : 'राशि निर्णय करती है'}।`) })
    if (AGE[l7.id]) out.push({ id: 'entity-age', tone: 'info',
      title: say(`Age: ${AGE[l7.id]!.en}`, `आयु: ${AGE[l7.id]!.hi}`),
      detail: say(`From the 7th lord ${gn(l7.id)} in ${nn(nakOf(l7))}.`, `सप्तमेश ${gn(l7.id)} (${nn(nakOf(l7))}) से।`) })
  }

  // Purpose.
  const ju = G.Ju
  const guide = !!ju && (ju.rashi === G.Ke?.rashi || (l7 && ju.id === l7.id) || has('jupiter-moon-9'))
  const l2 = lordOf(2)
  const wealth = [G.Mo, l2].filter(g => g && [2, 11].includes(houseOf(c.ascRashi, g.rashi)))
  if (guide) out.push({ id: 'entity-purpose', tone: 'good',
    title: say('It came to guide', 'मार्गदर्शन करने आई'),
    detail: say(`Jupiter is tied to the 7th lord, Ketu or the Moon: an ancestor came to communicate and guide.${wealth.length ? ` ${wealth.map(g => gn(g!.id)).join(', ')} in the 2nd/11th: the guidance is about money, family finances or position, and where it will come from.` : ''}`,
      `गुरु सप्तमेश, केतु या चंद्र से जुड़ा: कोई पितर बात करने और मार्गदर्शन देने आए।${wealth.length ? ` ${wealth.map(g => gn(g!.id)).join(', ')} द्वितीय/एकादश में: मार्गदर्शन धन, पारिवारिक वित्त या पद के बारे में, और वह कहाँ से आएगा।` : ''}`) })
  return out
}

// ── Investment / business offer ────────────────────────────

function investmentClues(c: KarakatvaInput, L: EngineLang): KarakatvaClue[] {
  const { G, say, gn, sn, lordOf, inHouse, aspects } = chartTools(c, L)
  const out: KarakatvaClue[] = []
  const info = SIGN_TABLE[c.ascRashi]
  if (info.mobility === 'fixed') out.push({ id: 'offer-firm', tone: 'info', title: say('Fixed lagna', 'स्थिर लग्न'), detail: say('The offer is strong and made firmly.', 'प्रस्ताव मज़बूत है और दृढ़ता से दिया गया।') })
  if (info.rising === 'head') out.push({ id: 'offer-attractive', tone: 'mixed', title: say('Shirshodaya lagna', 'शीर्षोदय लग्न'), detail: say('The opportunity looks good and lucrative to the querent.', 'प्रश्नकर्ता को अवसर अच्छा और लाभदायक दिखता है।') })

  const lagnaLord = lordOf(1), l8 = lordOf(8), l7 = lordOf(7)
  const eight = signAt(c.ascRashi, 8)
  const why: string[] = []
  if (lagnaLord && (lagnaLord.rashi === eight || lagnaLord.rashi === 8)) why.push(say(`lagna lord ${gn(lagnaLord.id)} in ${sn(lagnaLord.rashi)}`, `लग्नेश ${gn(lagnaLord.id)} ${sn(lagnaLord.rashi)} में`))
  if (l8 && l8.id !== lagnaLord?.id && houseOf(c.ascRashi, l8.rashi) === 1) why.push(say(`8th lord ${gn(l8.id)} in the lagna${l8.isRetro ? ', retrograde' : ''}`, `अष्टमेश ${gn(l8.id)} लग्न में${l8.isRetro ? ', वक्री' : ''}`))
  if (c.ascRashi === 8) why.push(say('Scorpio rising', 'वृश्चिक लग्न'))
  const in8 = inHouse(8)
  if (in8.length) why.push(say(`${in8.map(g => gn(g.id)).join(', ')} in the 8th`, `${in8.map(g => gn(g.id)).join(', ')} अष्टम में`))
  const trap = why.length >= 2
  if (why.length) out.push({ id: 'eighth-trap', tone: trap ? 'bad' : 'mixed',
    title: trap ? say('The 8th house dominates: a trap', 'अष्टम भाव प्रबल: जाल') : say('The 8th house is touched', 'अष्टम भाव छुआ गया'),
    detail: say(`${why.join('; ')}. ${trap ? 'Money put in goes into the pit; the entanglement is long-term and is realised only late.' : 'Watch for hidden terms.'}`, `${why.join('; ')}। ${trap ? 'लगाया गया पैसा गड्ढे में जाता है; उलझाव लंबा है और देर से समझ आता है।' : 'छिपी शर्तों पर ध्यान दें।'}`) })

  const sa = G.Sa
  if (sa && aspects(sa, signAt(c.ascRashi, 2))) out.push({ id: 'stuck-money', tone: trap ? 'bad' : 'mixed',
    title: say('Saturn aspects the 2nd', 'द्वितीय पर शनि की दृष्टि'),
    detail: trap ? say('The hope that stuck money comes out by putting more in; with the 8th so strong, it will not.', 'और पैसा लगाकर फँसा पैसा निकलने की आशा; अष्टम इतना प्रबल है, नहीं निकलेगा।')
      : say('Stuck or delayed money may come out, slowly.', 'फँसा या रुका पैसा धीरे-धीरे निकल सकता है।') })
  if (l7 && (l7.isRetro || l7.dignity === 'debilitated' || [6, 8, 12].includes(houseOf(c.ascRashi, l7.rashi)))) out.push({ id: 'offerer-unstable', tone: 'bad',
    title: say(`7th lord ${gn(l7.id)} weak`, `सप्तमेश ${gn(l7.id)} कमज़ोर`),
    detail: say('The person making the offer is not stable and may back out later.', 'प्रस्ताव देने वाला स्थिर नहीं है और बाद में पीछे हट सकता है।') })
  if (lagnaLord && houseOf(c.ascRashi, lagnaLord.rashi) === 4) out.push({ id: 'support-home', tone: 'info',
    title: say('Lagna lord in the 4th', 'लग्नेश चतुर्थ में'), detail: say('Support will come only from one\'s own home and family.', 'सहारा केवल अपने घर और परिवार से मिलेगा।') })
  out.push({ id: 'investment-verdict', tone: trap ? 'bad' : 'mixed',
    title: trap ? say('Do not invest', 'निवेश न करें') : say('No 8th-house trap shown', 'अष्टम का जाल नहीं दिखता'),
    detail: trap ? say('The offer looks lucrative, but the 8th house rules the chart: it ends in loss.', 'प्रस्ताव लाभदायक दिखता है, पर कुंडली पर अष्टम का राज है: अंत हानि में।')
      : say('Weigh the 2nd, 11th and the 7th lord before deciding.', 'निर्णय से पहले द्वितीय, एकादश और सप्तमेश देखें।') })
  return out
}

// ── Entry point ────────────────────────────────────────────

export type KarakatvaKind = 'entity' | 'lost' | 'investment' | 'other'

/** Class kārakatva rules read on the chart for this kind of question. */
export function readKarakatva(c: KarakatvaInput, kind: KarakatvaKind, L: EngineLang = 'en'): KarakatvaClue[] {
  const general = generalClues(c, L)
  if (kind === 'entity') return [...entityClues(c, L, general), ...general, ...placeClues(c, L)]
  if (kind === 'lost') return [...arudhaClues(c, L), ...placeClues(c, L), ...general]
  if (kind === 'investment') return [...investmentClues(c, L), ...general]
  return general
}
