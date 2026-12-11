// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaProfession.ts
//  Profession / business / employment praśna (docs/research/
//  prashna-profession-extract.md). Reads the cast chart for: type of
//  work by the 10th, getting a job, favourable employment, tenure,
//  place, obstacles and denial, loss and reinstatement, promotion,
//  transfer, change of job, and multiple income. Every rule is a
//  pointer; the verdicts are tallies. Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { TAJIKA_SEVEN, tajikaLink } from './tajika'
import { mookStrength } from './prashnaMook'
import { mobilityOf } from './prashnaPrinciples'
import { directionOf, directionLabel, type Direction } from './prashnaMarriage'
import { naturalRelationship } from './dignity'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type ProfessionTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface ProfessionItem { id: string; text: string; tone?: ProfessionTone }
export type ProfessionGroupId =
  | 'type' | 'getting' | 'favourable' | 'tenure' | 'place' | 'obstacles'
  | 'loss' | 'promotion' | 'transfer' | 'change' | 'income'
export interface ProfessionGroup { id: ProfessionGroupId; title: string; items: ProfessionItem[] }

export interface ProfessionChart {
  ascRashi: Rashi
  ascDegree: number
  grahas: GrahaData[]
  d9?: Partial<Record<GrahaId, Rashi>>
  d10?: Partial<Record<GrahaId, Rashi>>
  d10Asc?: Rashi
}

export type ProfessionElement = 'fiery' | 'earthy' | 'airy' | 'watery'

export interface ProfessionReading {
  groups: ProfessionGroup[]
  getting: { verdict: 'likely' | 'doubtful' | 'unlikely'; for: number; against: number }
  tenure: 'permanent' | 'temporary' | 'semi' | 'unclear'
  place: { kind: 'local' | 'elsewhere' | 'near' | 'far' | 'unclear'; direction?: Direction; postingChange: boolean }
  promotion: 'quick' | 'delayed' | 'denied' | 'open'
  transfer: 'likely' | 'cancelled' | 'none' | 'mixed'
  change: 'stick' | 'switch' | 'open'
  status: 'high' | 'ordinary' | 'unclear'
  grave: number
  typeElement: ProfessionElement
  typeHint: string
}

const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const lordOf = (r: Rashi): GrahaId => SIGN_LORD[r - 1]
const houseFrom = (from: Rashi, sign: Rashi) => ((sign - from + 12) % 12) + 1
const nth = (from: Rashi, n: number): Rashi => (((from - 1 + n - 1) % 12 + 12) % 12 + 1) as Rashi
const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const KENDRA = [1, 4, 7, 10]
const TRIKONA = [1, 5, 9]
const GOOD_HOUSE = [1, 2, 4, 5, 7, 9, 10, 11]
const DUSTHANA = [6, 8, 12]
const DEBIL: Partial<Record<GrahaId, Rashi>> = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1 }
const EXALT: Partial<Record<GrahaId, Rashi>> = { Su: 1, Mo: 2, Ma: 10, Me: 6, Ju: 4, Ve: 12, Sa: 7 }
const SLOW = new Set<GrahaId>(['Ju', 'Sa'])
const FIERY = new Set<Rashi>([1, 5, 9] as Rashi[])
const EARTHY = new Set<Rashi>([2, 6, 10] as Rashi[])
const AIRY = new Set<Rashi>([3, 7, 11] as Rashi[])

const TYPE_HINT: Record<ProfessionElement, T> = {
  fiery: t('surgeons, engineers, fire, heat, energy, technical work, innovation', 'शल्य चिकित्सक, अभियंता, अग्नि, ऊष्मा, ऊर्जा, तकनीकी कार्य, नवाचार'),
  earthy: t('agriculture, mining, geology, labour, road and rail transport', 'कृषि, खनन, भूविज्ञान, श्रम, सड़क और रेल परिवहन'),
  airy: t('writing, arts, accounts, documents, law, management, learning', 'लेखन, कला, लेखा, दस्तावेज, विधि, प्रबंधन, विद्या'),
  watery: t('liquids, navy, fishing, chemistry, diving, petroleum', 'द्रव, नौसेना, मत्स्य, रसायन, गोताखोरी, पेट्रोलियम'),
}

const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
const list = (ids: GrahaId[], lang: EngineLang) => ids.map(g => N(g, lang)).join(', ')
const elementOf = (r: Rashi): ProfessionElement => (FIERY.has(r) ? 'fiery' : EARTHY.has(r) ? 'earthy' : AIRY.has(r) ? 'airy' : 'watery')

export function readProfession(c: ProfessionChart, lang: EngineLang = 'en'): ProfessionReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const asc = c.ascRashi
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const house = (g: GrahaData) => houseFrom(asc, g.rashi)
  const su = G.get('Su'), mo = G.get('Mo'), ju = G.get('Ju'), sa = G.get('Sa'), ra = G.get('Ra')
  const elong = su && mo ? Math.min(Math.abs(mo.lonSidereal - su.lonSidereal), 360 - Math.abs(mo.lonSidereal - su.lonSidereal)) : 180
  const isMal = (x: GrahaData): boolean => MALEFIC.has(x.id) || (x.id === 'Me' && nine.some(y => y.rashi === x.rashi && MALEFIC.has(y.id))) || (x.id === 'Mo' && elong < 12)
  const isBen = (x: GrahaData) => !isMal(x)
  const lordH = (h: number) => lordOf(nth(asc, h))
  const gl = (h: number) => G.get(lordH(h))
  const strength = (g: GrahaData) => mookStrength(g, asc, c.d9?.[g.id])
  const aspects = (g: GrahaData, sign: Rashi) => hasParasharaAspect(g.rashi, g.id, sign)
  const onSign = (sign: Rashi, except?: GrahaId) => nine.filter(x => x.id !== except && (x.rashi === sign || aspects(x, sign)))
  const pac = (a: GrahaData, b: GrahaData) => a.id !== b.id && (a.rashi === b.rashi || aspects(a, b.rashi) || aspects(b, a.rashi))
  const link = (a?: GrahaData, b?: GrahaData) => (a && b && a.id !== b.id && TAJIKA_SEVEN.includes(a.id) && TAJIKA_SEVEN.includes(b.id) ? tajikaLink(a, b) : null)
  const ith = (a?: GrahaData, b?: GrahaData) => link(a, b)?.type === 'ithasala'
  const ish = (a?: GrahaData, b?: GrahaData) => link(a, b)?.type === 'ishrafa'
  const exchange = (a?: GrahaData, b?: GrahaData) => !!a && !!b && a.id !== b.id && lordOf(a.rashi) === b.id && lordOf(b.rashi) === a.id
  const related = (a?: GrahaData, b?: GrahaData) => !!a && !!b && a.id !== b.id && (pac(a, b) || exchange(a, b) || (link(a, b)?.type ?? 'none') !== 'none')
  const malOn = (g: GrahaData) => onSign(g.rashi, g.id).filter(isMal)
  const inH = (h: number) => nine.filter(g => house(g) === h)
  const signH = (h: number) => nth(asc, h)
  const weak = (g: GrahaData) => DEBIL[g.id] === g.rashi || g.isCombust || DUSTHANA.includes(house(g)) || strength(g) < 0
  const exalted = (g: GrahaData) => EXALT[g.id] === g.rashi
  const ownOrExalt = (g: GrahaData) => exalted(g) || lordOf(g.rashi) === g.id
  const dustTie = (a?: GrahaData, b?: GrahaData) => !!a && !!b && (DUSTHANA.includes(house(a)) || DUSTHANA.includes(house(b)) || [6, 8, 12].some(h => related(a, gl(h)) || related(b, gl(h))))
  const slower = (a: GrahaData, b: GrahaData) => (Math.abs(a.speed) <= Math.abs(b.speed) ? a : b)
  const kamboola = (a?: GrahaData, b?: GrahaData) => !!a && !!b && !!mo && (ith(mo, a) || pac(mo, a)) && (ith(mo, b) || pac(mo, b))
  const ll = gl(1), l2 = gl(2), l3 = gl(3), l4 = gl(4), l6 = gl(6), l7 = gl(7), l8 = gl(8), l9 = gl(9), l10 = gl(10), l11 = gl(11), l12 = gl(12)
  const mob = mobilityOf(asc)
  const tenth = signH(10)
  const typeElement = elementOf(tenth)
  const typeHint = P(TYPE_HINT[typeElement], lang)

  const groups: ProfessionGroup[] = []
  const group = (id: ProfessionGroupId, title: T) => { const g: ProfessionGroup = { id, title: P(title, lang), items: [] }; groups.push(g); return g.items }
  let pro = 0, con = 0, grave = 0, honour = 0
  type Bucket = 'g' | 'n' | 'x'
  const mk = (items: ProfessionItem[]) => (id: string, tone: ProfessionTone, en: string, h: string, b: Bucket = 'g', w = 1) => {
    items.push({ id, tone, text: L(en, h) })
    if (b === 'g') { if (tone === 'good') pro += w; else if (tone === 'bad') con += w }
    if (b === 'x') grave++
  }

  // ── 1. Type ──
  const ty = group('type', t('Type of profession', 'व्यवसाय का प्रकार'))
  ty.push({
    id: 'element', tone: 'neutral',
    text: L(
      `10th house ${S(tenth, lang)} is ${typeElement}: ${typeHint}. Read with the 10th lord, its aspects and the dashamsha.`,
      `दशम भाव ${S(tenth, lang)} ${typeElement === 'fiery' ? 'अग्नि' : typeElement === 'earthy' ? 'पृथ्वी' : typeElement === 'airy' ? 'वायु' : 'जल'} तत्व का है: ${typeHint}। दशमेश, दृष्टि और दशमांश के साथ पढ़ें।`,
    ),
  })
  if (l10) ty.push({ id: 'l10', tone: strength(l10) >= 0 ? 'good' : 'mixed', text: L(`10th lord ${N(l10.id, lang)} in the ${house(l10)}th${ownOrExalt(l10) ? ', own or exalted' : ''}.`, `दशमेश ${N(l10.id, lang)} ${house(l10)}वें में${ownOrExalt(l10) ? ', स्वराशि या उच्च' : ''}।`) })

  // ── 2. Getting employment ──
  const gt = group('getting', t('Getting employment', 'नौकरी मिलना'))
  const gp = mk(gt)
  if (mob === 'fixed') gp('lagna-fixed', 'good', `Fixed Lagna ${S(asc, lang)}: favourable for getting an appointment.`, `स्थिर लग्न ${S(asc, lang)}: नियुक्ति हेतु अनुकूल।`, 'g', 2)
  else if (mob === 'movable') gp('lagna-movable', 'mixed', `Movable Lagna ${S(asc, lang)}: changeable for appointment; better for transfer.`, `चर लग्न ${S(asc, lang)}: नियुक्ति हेतु परिवर्तनशील; स्थानांतरण हेतु बेहतर।`)
  else gp('lagna-dual', 'mixed', `Dual Lagna ${S(asc, lang)}: mixed for appointment.`, `द्विस्वभाव लग्न ${S(asc, lang)}: नियुक्ति हेतु मिश्रित।`)
  if (ll && l10 && related(ll, l10)) gp('ll-l10', 'good', `Lagna lord ${N(ll.id, lang)} linked with 10th lord ${N(l10.id, lang)}: early employment.`, `लग्नेश ${N(ll.id, lang)} दशमेश ${N(l10.id, lang)} से जुड़ा: शीघ्र नौकरी।`, 'g', 2)
  if (ll && l10 && su && (related(su, ll) || related(su, l10) || [house(ll), house(l10)].includes(house(su)))) {
    gp('sun-joins', 'good', `The Sun joins the Lagna lord–10th lord combination: service under authority is likely.`, 'सूर्य लग्नेश–दशमेश योग में जुड़ता है: अधिकार अधीन सेवा संभावित।', 'g', 2)
  }
  const fateEffort = nine.filter(x => [9, 10, 11].includes(house(x)) || [l9, l10, l11].some(l => l && related(x, l)))
  if (mo && (fateEffort.some(x => x.id === 'Mo') || [9, 10, 11].includes(house(mo)) || [l9, l10, l11].some(l => l && related(mo, l)))) {
    gp('moon-911', 'good', 'The Moon is tied to the 9th, 10th or 11th: early fulfillment, and a respectable post.', 'चंद्र नवम, दशम या एकादश से जुड़ा: शीघ्र पूर्ति, और सम्मानित पद।', 'g', 2)
    honour += 2
  } else if (ll && ([9, 10, 11].includes(house(ll)) || [l9, l10, l11].some(l => l && related(ll, l)))) {
    gp('ll-911', 'good', `Lagna lord ${N(ll.id, lang)} tied to 9/10/11: early employment; without the Moon the status may be ordinary.`, `लग्नेश ${N(ll.id, lang)} 9/10/11 से जुड़ा: शीघ्र नौकरी; चंद्र बिना पद साधारण हो सकता है।`)
  }
  const benKT = nine.filter(x => isBen(x) && [...KENDRA, ...TRIKONA.filter(h => h !== 1)].includes(house(x)))
  if (benKT.length) gp('ben-kt', 'good', `Benefics in kendras or trikonas (${list(benKT.map(x => x.id), lang)}).`, `केंद्र या त्रिकोण में शुभ ग्रह (${list(benKT.map(x => x.id), lang)})।`)
  const ben11 = inH(11).filter(x => isBen(x) && strength(x) >= 0)
  if (ben11.length) gp('ben-11', 'good', `Strong benefic in the 11th (${list(ben11.map(x => x.id), lang)}): early employment for gains.`, `एकादश में बली शुभ (${list(ben11.map(x => x.id), lang)}): लाभ हेतु शीघ्र नौकरी।`, 'g', 2)
  if (ll && [l3, l10, l11].filter(x => x && related(ll, x)).length >= 2) gp('exam', 'good', 'Lagna lord linked with the 3rd, 10th and 11th lords: success in a written examination.', 'लग्नेश तृतीय, दशम और एकादशेश से जुड़ा: लिखित परीक्षा में सफलता।')
  if (ll && [l2, l10, l11].filter(x => x && related(ll, x)).length >= 2) gp('interview', 'good', 'Lagna lord linked with the 2nd, 10th and 11th lords: success in an interview.', 'लग्नेश द्वितीय, दशम और एकादशेश से जुड़ा: साक्षात्कार में सफलता।')
  if (su && c.d9?.[su.id] != null) {
    const d9s = c.d9[su.id]!, d9h = houseFrom(asc, d9s)
    const d9ok = !DUSTHANA.includes(d9h) && naturalRelationship('Su', lordOf(d9s)) !== 'enemy'
    const d10s = c.d10?.[su.id], d10ok = d10s == null ? true : !DUSTHANA.includes(houseFrom(c.d10Asc ?? asc, d10s)) && naturalRelationship('Su', lordOf(d10s)) !== 'enemy'
    if (d9ok && d10ok) gp('sun-vargas', 'good', 'The Sun is well placed in navamsha and dashamsha: employment is secured.', 'सूर्य नवांश और दशमांश में सुस्थित: नौकरी सुनिश्चित।')
    else gp('sun-vargas-bad', 'bad', 'The Sun is poorly placed in navamsha or dashamsha: failure of the bid.', 'सूर्य नवांश या दशमांश में दुर्बल: प्रयास विफल।', 'g', 2)
  }

  // ── 3. Favourable employment ──
  const fv = group('favourable', t('Favourable employment', 'अनुकूल नौकरी'))
  const fp = mk(fv)
  let status: ProfessionReading['status'] = 'unclear'
  if (ll && l10) {
    const lk = link(ll, l10)
    const goodHouse = [1, 10, ...GOOD_HOUSE].includes(house(ll)) && GOOD_HOUSE.includes(house(l10))
    const clean = !malOn(ll).length && !malOn(l10).length
    if ((lk?.type === 'ithasala' && lk.aspect === 'friendly') || (goodHouse && (ownOrExalt(ll) || ownOrExalt(l10)) && clean)) {
      fp('desired', 'good', 'Lagna lord and 10th lord in a favourable yoga without malefic pressure: the desired employment.', 'लग्नेश और दशमेश शुभ योग में, पाप दबाव बिना: इच्छित नौकरी।', 'g', 2)
    }
  }
  if (mo && ((ll && (ith(mo, ll) || pac(mo, ll))) || (l10 && (ith(mo, l10) || pac(mo, l10))))) {
    fp('honour', 'good', 'The Moon is linked with the Lagna lord or 10th lord: honourable high status.', 'चंद्र लग्नेश या दशमेश से जुड़ा: सम्मानित उच्च पद।', 'g', 2)
    honour += 2
  }
  if (honour >= 2) status = 'high'
  else if (pro > 0 && honour === 0) status = 'ordinary'

  // ── 4. Tenure ──
  const tn = group('tenure', t('Permanent or temporary', 'स्थायी या अस्थायी'))
  let tenure: ProfessionReading['tenure'] = 'unclear'
  let perm = 0, temp = 0
  if (ll && l10 && related(ll, l10) && !ish(ll, l10)) { tn.push({ id: 'll-l10-perm', tone: 'good', text: L('Lagna lord with the 10th lord: a permanent job.', 'लग्नेश दशमेश के साथ: स्थायी नौकरी।') }); perm++ }
  if (sa && KENDRA.includes(house(sa))) { tn.push({ id: 'sa-kendra', tone: 'good', text: L('Saturn in a kendra: permanent employment.', 'केंद्र में शनि: स्थायी नौकरी।') }); perm++ }
  if (ll && l2 && l11 && related(ll, l2) && related(ll, l11)) { tn.push({ id: 'll-2-11', tone: 'good', text: L('Lagna lord linked with the 2nd and 11th lords: permanent job with steady income.', 'लग्नेश द्वितीय और एकादशेश से जुड़ा: नियमित आय वाली स्थायी नौकरी।') }); perm++ }
  if (ll && l10 && nine.some(x => SLOW.has(x.id) && KENDRA.includes(house(x)) && (related(x, ll) || related(x, l10)))) {
    tn.push({ id: 'slow-kendra', tone: 'good', text: L('Lagna lord and 10th lord with a slow planet in a kendra: permanent job.', 'लग्नेश और दशमेश केंद्र में मंद ग्रह सहित: स्थायी नौकरी।') }); perm++
  }
  if (ll && l10 && ish(ll, l10)) { tn.push({ id: 'ishraf', tone: 'mixed', text: L('Ishrafa between Lagna lord and 10th lord: temporary employment.', 'लग्नेश और दशमेश में ईशराफ: अस्थायी नौकरी।') }); temp++ }
  if (ll && l10 && weak(ll) && weak(l10)) {
    if (mo && (related(mo, ll) || related(mo, l10))) {
      tn.push({ id: 'semi', tone: 'mixed', text: L('Weak Lagna lord and 10th lord with the Moon: semi-permanent — temporary yet likely to continue.', 'निर्बल लग्नेश और दशमेश चंद्र सहित: अर्ध-स्थायी — अस्थायी किंतु जारी रहने योग्य।') })
      tenure = 'semi'
    } else {
      tn.push({ id: 'temp-weak', tone: 'bad', text: L('Weak, combust or debilitated Lagna lord and 10th lord: temporary employment.', 'निर्बल, अस्त या नीच लग्नेश और दशमेश: अस्थायी नौकरी।') }); temp++
    }
  }
  if (tenure === 'unclear') tenure = perm > temp ? 'permanent' : temp > perm ? 'temporary' : perm || temp ? (perm === temp ? 'semi' : 'unclear') : 'unclear'
  if (!tn.length) tn.push({ id: 'none', tone: 'neutral', text: L('No clear permanent or temporary yoga.', 'स्पष्ट स्थायी या अस्थायी योग नहीं।') })

  // ── 5. Place ──
  const pl = group('place', t('Place of employment', 'नौकरी का स्थान'))
  const kendraPlanets = nine.filter(g => KENDRA.includes(house(g)))
  const strongest = kendraPlanets.slice().sort((a, b) => strength(b) - strength(a))[0]
  const dirSign = strongest?.rashi ?? asc
  const direction = directionOf(dirSign)
  let placeKind: ProfessionReading['place']['kind'] = 'unclear'
  let postingChange = false
  pl.push({ id: 'direction', tone: 'neutral', text: L(
    `Direction ${directionLabel(direction, lang)} by ${strongest ? `${N(strongest.id, lang)} in a kendra` : `the rising sign ${S(asc, lang)}`}.`,
    `दिशा ${directionLabel(direction, lang)}, ${strongest ? `केंद्र में ${N(strongest.id, lang)}` : `उदय राशि ${S(asc, lang)}`} से।`,
  ) })
  if (ll && l10 && house(ll) === house(l10) && [1, 10].includes(house(ll))) {
    placeKind = 'local'
    pl.push({ id: 'local', tone: 'good', text: L('Lagna lord and 10th lord together in the Lagna or 10th: employment where the querist lives.', 'लग्नेश और दशमेश लग्न या दशम में साथ: प्रश्नकर्ता जहाँ रहता है वहीं नौकरी।') })
  } else if (ll && l10 && (related(ll, l12) || related(l10, l12) || house(ll) === 12 || house(l10) === 12 || inH(12).some(x => related(x, ll) || related(x, l10)))) {
    placeKind = 'elsewhere'
    pl.push({ id: 'elsewhere', tone: 'mixed', text: L('Lagna lord or 10th lord tied to the 12th: employment at another place.', 'लग्नेश या दशमेश द्वादश से जुड़ा: अन्य स्थान पर नौकरी।') })
  }
  if (ll && l10 && l3 && (related(ll, l3) || related(l10, l3))) { placeKind = placeKind === 'elsewhere' ? 'near' : 'near'; pl.push({ id: 'near', tone: 'neutral', text: L('Tied to the 3rd lord: a nearby place.', 'तृतीयेश से जुड़ा: निकट स्थान।') }) }
  if (ll && l10 && l9 && (related(ll, l9) || related(l10, l9))) { placeKind = 'far'; pl.push({ id: 'far', tone: 'neutral', text: L('Tied to the 9th lord: a far place.', 'नवमेश से जुड़ा: दूर स्थान।') }) }
  if ((ll && nine.some(x => x.isRetro && ith(ll, x))) || (l10 && nine.some(x => x.isRetro && ith(l10, x)))) {
    if (pro > con) { postingChange = true; pl.push({ id: 'posting-change', tone: 'mixed', text: L('Ithsala of Lagna lord or 10th lord with a retrograde planet, with early employment otherwise shown: the posting changes.', 'लग्नेश या दशमेश का वक्री ग्रह से इत्थशाल, अन्यथा शीघ्र नौकरी दिखे तो: पदस्थापन बदलता है।') }) }
  }

  // ── 6. Obstacles / denial ──
  const ob = group('obstacles', t('Obstacles and denial', 'बाधा और निषेध'))
  const op = mk(ob)
  if (dustTie(ll, l10)) op('dust-tie', 'bad', 'Lagna lord and 10th lord tied through dusthanas or their lords: obstacles and tension.', 'लग्नेश और दशमेश दुःस्थान या उनके स्वामियों से जुड़े: बाधा और तनाव।', 'g', 2)
  for (const g of [ll, l10].filter((x): x is GrahaData => !!x)) {
    const disp = G.get(lordOf(g.rashi))
    if (disp && DUSTHANA.includes(house(disp))) op(`disp-${g.id}`, 'bad', `Dispositor of ${N(g.id, lang)} in the ${house(disp)}th: obstacles.`, `${N(g.id, lang)} का राशि स्वामी ${house(disp)}वें में: बाधा।`)
  }
  if (ll && (ll.isCombust || DEBIL[ll.id] === ll.rashi || DUSTHANA.includes(house(ll)) || malOn(ll).length)) {
    op('ll-afflict', 'bad', `Afflicted Lagna lord ${N(ll.id, lang)}: delays, tension, and in severity denial.`, `पीड़ित लग्नेश ${N(ll.id, lang)}: विलंब, तनाव, तीव्रता में निषेध।`, 'g', 2)
  }
  if (l10 && (l10.isCombust || DEBIL[l10.id] === l10.rashi || malOn(l10).length)) {
    op('l10-deny', 'bad', `10th lord ${N(l10.id, lang)} combust, debilitated or under malefics: employment denied.`, `दशमेश ${N(l10.id, lang)} अस्त, नीच या पाप प्रभाव में: नौकरी निषिद्ध।`, 'g', 2)
  }
  if (ll && l10) {
    const slow = slower(ll, l10)
    if (malOn(slow).length || weak(slow)) {
      op('rev-manau', 'bad', `The slower of Lagna lord and 10th lord (${N(slow.id, lang)}) is afflicted: employment is in sight but eludes (reverse of Manau).`, `लग्नेश और दशमेश में मंदतर (${N(slow.id, lang)}) पीड़ित: नौकरी दिखती है किंतु हाथ नहीं लगती (मनौ का उल्टा)।`, 'g', 2)
    }
  }
  const slowIn = inH(1).concat(inH(10)).filter(x => SLOW.has(x.id) || x.isRetro)
  if (slowIn.length || (mo && weak(mo))) {
    op('slow-obstacle', 'bad', `${slowIn.length ? `Slow or retrograde planet in the Lagna or 10th (${list(slowIn.map(x => x.id), lang)})` : 'Weak Moon'}: many obstacles.`, `${slowIn.length ? `लग्न या दशम में मंद या वक्री ग्रह (${list(slowIn.map(x => x.id), lang)})` : 'निर्बल चंद्र'}: अनेक बाधाएँ।`)
  }
  if (ll && l10 && ith(ll, l10) && con > 0) op('ith-after', 'mixed', 'Ithsala of Lagna lord and 10th lord after obstacles: employment comes late.', 'बाधाओं के बाद लग्नेश–दशमेश इत्थशाल: नौकरी विलंब से।')
  else if (ll && l10 && !related(ll, l10) && con >= pro) op('no-link-deny', 'bad', 'No link between Lagna lord and 10th lord with obstacles present: employment denied.', 'बाधाओं के साथ लग्नेश–दशमेश संबंध नहीं: नौकरी निषिद्ध।', 'g', 2)
  if (!ob.length) ob.push({ id: 'none', tone: 'good', text: L('No marked obstacle combination.', 'कोई विशेष बाधा योग नहीं।') })

  // ── 7. Loss ──
  const ls = group('loss', t('Loss of employment', 'नौकरी की हानि'))
  const lp = mk(ls)
  const in4Slow = inH(4).filter(x => SLOW.has(x.id) || x.isRetro)
  if (in4Slow.length && ll && l10 && in4Slow.some(x => related(x, ll) || related(x, l10))) {
    lp('sus-4', 'bad', `Retrograde or slow planet in the 4th with Lagna lord or 10th lord: suspension.`, 'चौथे में वक्री या मंद ग्रह लग्नेश या दशमेश सहित: निलंबन।', 'x', 2)
  }
  if (l10 && DEBIL[l10.id]) {
    const debLord = G.get(lordOf(DEBIL[l10.id]!))
    if (debLord && related(l10, debLord)) {
      lp('sus-debil-lord', 'bad', `10th lord ${N(l10.id, lang)} linked with ${N(debLord.id, lang)}, lord of its debilitation sign: suspension.`, `दशमेश ${N(l10.id, lang)} अपने नीच राशि स्वामी ${N(debLord.id, lang)} से जुड़ा: निलंबन।`, 'x', 2)
      if (l2 && l11 && (related(debLord, l2) || related(debLord, l11) || related(l10, l2) || related(l10, l11))) {
        lp('corruption', 'bad', '2nd or 11th lord joins that yoga: loss on charges of corruption.', 'द्वितीय या एकादशेश उस योग में जुड़ता है: भ्रष्टाचार के आरोप से हानि।', 'x', 2)
      }
      if (kamboola(l10, debLord) || (ju && (aspects(ju, l10.rashi) || pac(ju, l10)))) {
        lp('reinstate', 'good', 'Moon kamboola or Jupiter on the suspension yoga: reinstatement.', 'निलंबन योग पर चंद्र कम्बूल या गुरु: पुनर्स्थापना।')
      }
    }
  }
  const malKT = [...KENDRA, ...TRIKONA].filter(h => inH(h).some(isMal))
  const mal10 = inH(10).filter(isMal)
  if (malKT.length >= 4 && mal10.length && l12 && mal10.some(x => ith(x, l12))) {
    lp('punish-kt', 'bad', 'Malefics in kendras and trikonas, a malefic in the 10th in ithsala with the 12th lord: punishment.', 'केंद्र–त्रिकोण में पाप, दशम में पाप का द्वादशेश से इत्थशाल: दंड।', 'x', 2)
  }
  if (ll && l10 && DUSTHANA.includes(house(ll)) && DUSTHANA.includes(house(l10)) && (malOn(ll).length || malOn(l10).length)) {
    lp('punish-dust', 'bad', 'Lagna lord and 10th lord in dusthanas under malefics: punishment; speak with care.', 'दुःस्थान में पाप प्रभाव सहित लग्नेश और दशमेश: दंड; सावधानी से कहें।', 'x', 2)
  }
  if (in4Slow.length && in4Slow.some(x => malOn(x).length)) lp('reputation', 'bad', 'Slow planet in the 4th under malefic aspect: loss of reputation.', 'चौथे में मंद ग्रह पाप दृष्टि सहित: प्रतिष्ठा हानि।', 'x')
  if (su && house(su) === 7) lp('sun-7', 'mixed', 'Sun in the 7th: opposition by superiors.', 'सातवें में सूर्य: उच्च अधिकारियों का विरोध।')
  if (ju && [lordH(6), lordH(8), lordH(12)].includes(ju.id) && ((ll && (pac(ju, ll) || aspects(ju, ll.rashi))) || (l10 && (pac(ju, l10) || aspects(ju, l10.rashi))))) {
    lp('enquiry', 'bad', 'Jupiter as a dusthana lord afflicting Lagna lord or 10th lord: departmental enquiry.', 'दुःस्थानेश गुरु लग्नेश या दशमेश को पीड़ित करे: विभागीय जाँच।', 'x')
  }
  if (!ls.filter(i => i.id !== 'none').length) ls.push({ id: 'none', tone: 'good', text: L('No loss or suspension combination.', 'हानि या निलंबन का योग नहीं।') })

  // ── 8. Promotion ──
  const pr = group('promotion', t('Promotion', 'पदोन्नति'))
  let promotion: ProfessionReading['promotion'] = 'open'
  if (ll && l10 && mo && [ll, l10, mo].every(x => related(x, ll) || related(x, l10) || related(x, mo) || x === ll || x === l10 || x === mo)) {
    const signs = [ll, l10, mo].map(x => mobilityOf(x.rashi))
    const movable = signs.filter(s => s === 'movable').length
    const fixed = signs.filter(s => s === 'fixed').length
    if (movable >= 2) { promotion = 'quick'; pr.push({ id: 'quick', tone: 'good', text: L('Lagna lord, 10th lord and Moon linked in movable signs: quick promotion.', 'लग्नेश, दशमेश और चंद्र चर राशियों में जुड़े: शीघ्र पदोन्नति।') }) }
    else if (fixed >= 2) { promotion = 'denied'; pr.push({ id: 'denied', tone: 'bad', text: L('That yoga in fixed signs: promotion denied for now.', 'स्थिर राशियों में वह योग: अभी पदोन्नति नहीं।') }) }
    else { promotion = 'delayed'; pr.push({ id: 'delayed', tone: 'mixed', text: L('That yoga in dual signs: promotion delayed; benefics or malefics on Lagna/10th decide the outcome.', 'द्विस्वभाव राशियों में वह योग: पदोन्नति विलंबित; लग्न/दशम पर शुभ या पाप परिणाम तय करें।') }) }
  } else pr.push({ id: 'none', tone: 'neutral', text: L('No clear Lagna lord–10th lord–Moon promotion yoga.', 'स्पष्ट लग्नेश–दशमेश–चंद्र पदोन्नति योग नहीं।') })

  // ── 9. Transfer ──
  const tr = group('transfer', t('Transfer', 'स्थानांतरण'))
  let transfer: ProfessionReading['transfer'] = 'none'
  let trYes = 0, trNo = 0
  if (mob === 'movable') { tr.push({ id: 'mov-lagna', tone: 'good', text: L('Movable Lagna (and 10th): basic rule for transfer.', 'चर लग्न (और दशम): स्थानांतरण का मूल नियम।') }); trYes++ }
  else if (mob === 'fixed') { tr.push({ id: 'fix-status', tone: 'mixed', text: L('Fixed Lagna: status quo — not good for a desired transfer.', 'स्थिर लग्न: यथास्थिति — इच्छित स्थानांतरण हेतु अनुकूल नहीं।') }); trNo++ }
  if (ll && ((l3 && related(ll, l3)) || (l9 && related(ll, l9)))) { tr.push({ id: 'll-39', tone: 'good', text: L('Lagna lord with the 3rd or 9th lord: transfer (near or far).', 'लग्नेश तृतीय या नवमेश सहित: स्थानांतरण (निकट या दूर)।') }); trYes++ }
  if (l9 && (house(l9) === 1 || inH(9).some(x => aspects(x, asc) || (ll && aspects(x, ll.rashi))))) {
    tr.push({ id: 'l9-lagna', tone: 'good', text: L('9th lord in the Lagna, or a planet in the 9th aspecting Lagna/Lagna lord: transfer.', 'लग्न में नवमेश, या नवम का ग्रह लग्न/लग्नेश पर दृष्टि: स्थानांतरण।') }); trYes++
  }
  if (ll && (malOn(ll).length || DUSTHANA.includes(house(ll))) && (inH(4).some(isMal) || (l4 && malOn(l4).length))) {
    tr.push({ id: 'afflict-4', tone: 'mixed', text: L('Afflicted Lagna lord and 4th: problems at the present place push a transfer.', 'पीड़ित लग्नेश और चौथा: वर्तमान स्थान की समस्या स्थानांतरण की ओर धकेले।') }); trYes++
  }
  if ((ll && l10 && [1, 10].includes(house(ll)) && [1, 10].includes(house(l10))) || (mo && house(mo) === 10)) {
    tr.push({ id: 'local-tr', tone: 'neutral', text: L('Lagna lord and 10th lord in Lagna/10th, or Moon in the 10th: a local transfer.', 'लग्न/दशम में लग्नेश–दशमेश, या दशम में चंद्र: स्थानीय स्थानांतरण।') })
  }
  if ((l10 && nine.some(x => x.isRetro && (ith(l10, x) || pac(l10, x)))) || (mo && nine.some(x => x.isRetro && (ith(mo, x) || pac(mo, x))))) {
    tr.push({ id: 'cancel-retro', tone: 'mixed', text: L('10th lord or Moon with a retrograde planet: transfer order cancelled; posting of choice.', 'दशमेश या चंद्र वक्री ग्रह सहित: स्थानांतरण आदेश रद्द; इच्छित पदस्थापन।') }); trNo += 2; transfer = 'cancelled'
  }
  const path39 = [3, 4, 9]
  const slowOnPath = nine.filter(x => SLOW.has(x.id) && (path39.includes(house(x)) || path39.some(h => gl(h) && related(x, gl(h)!))))
  if (slowOnPath.some(x => !x.isRetro)) { tr.push({ id: 'ju-sa-block', tone: 'bad', text: L('Direct Jupiter or Saturn on the 3–4–9 transfer path: no transfer.', 'स्थानांतरण मार्ग 3–4–9 पर प्रत्यक्ष गुरु या शनि: स्थानांतरण नहीं।') }); trNo += 2 }
  if (slowOnPath.some(x => x.isRetro)) { tr.push({ id: 'ju-sa-cancel', tone: 'mixed', text: L('Retrograde Jupiter or Saturn on that path: transfer order cancelled.', 'उस मार्ग पर वक्री गुरु या शनि: स्थानांतरण आदेश रद्द।') }); transfer = 'cancelled'; trNo++ }
  if (su && house(su) === 8) tr.push({ id: 'boss', tone: 'neutral', text: L('Sun in the 8th: the boss is transferred.', 'आठवें में सूर्य: अधिकारी स्थानांतरित।') })
  if (transfer !== 'cancelled') transfer = trYes > trNo + 1 ? 'likely' : trNo > trYes + 1 ? 'none' : trYes || trNo ? 'mixed' : 'none'
  if (tr.length === 0) tr.push({ id: 'none', tone: 'neutral', text: L('No transfer combination.', 'स्थानांतरण का योग नहीं।') })

  // ── 10. Change of employment ──
  const ch = group('change', t('Change of employment', 'नौकरी परिवर्तन'))
  let change: ProfessionReading['change'] = 'open'
  if (ll && ll.isRetro && ((l3 && related(ll, l3)) || (l9 && related(ll, l9)))) {
    ch.push({ id: 'retro-ll-39', tone: 'mixed', text: L('Retrograde Lagna lord with the 3rd or 9th lord: change of position or employment.', 'वक्री लग्नेश तृतीय या नवमेश सहित: पद या नौकरी परिवर्तन।') })
  }
  if ((ll && l8 && ish(ll, l8)) || (l10 && l8 && ish(l10, l8)) || (ll && nine.some(x => isMal(x) && ish(ll, x))) || (l10 && nine.some(x => isMal(x) && ish(l10, x)))) {
    ch.push({ id: 'ish-8', tone: 'mixed', text: L('Ishrafa of Lagna lord or 10th lord with the 8th lord or malefics: discomfort in the present job, paving a switch.', 'लग्नेश या दशमेश का अष्टमेश या पाप से ईशराफ: वर्तमान नौकरी में असुविधा, परिवर्तन का मार्ग।') })
  }
  if (ll && l10) {
    const withBen = nine.some(x => isBen(x) && ith(ll, x) && GOOD_HOUSE.includes(house(ll)))
    const withMal = nine.some(x => (isMal(x) || [l6, l8, l12].includes(x)) && ith(ll, x))
    if (withBen) ch.push({ id: 'new-good', tone: 'good', text: L('Ithsala with benefics in good houses: the new job is favourable.', 'शुभ भावों में शुभ ग्रहों से इत्थशाल: नई नौकरी अनुकूल।') })
    if (withMal) ch.push({ id: 'new-bad', tone: 'bad', text: L('Ithsala with malefics or dusthana lords: the new job brings obstacles.', 'पाप या दुःस्थानेश से इत्थशाल: नई नौकरी में बाधा।') })
  }
  if (ll && l10 && mo && kamboola(ll, l10)) { change = 'stick'; ch.push({ id: 'stick', tone: 'good', text: L('Lagna lord, 10th lord and Moon in kamboola: stick to the present job.', 'लग्नेश, दशमेश और चंद्र कम्बूल में: वर्तमान नौकरी पर बने रहें।') }) }
  else if (l7 && l10 && mo && (kamboola(l7, l10) || (ith(l7, l10) && (ith(mo, l7) || ith(mo, l10) || pac(mo, l7) || pac(mo, l10))))) {
    change = 'switch'; ch.push({ id: 'switch', tone: 'good', text: L('7th lord with 10th lord and Moon: change of job is recommended; the future holds promise.', 'सप्तमेश दशमेश और चंद्र सहित: नौकरी बदलें; भविष्य में संभावना।') })
  }
  if (!ch.length) ch.push({ id: 'none', tone: 'neutral', text: L('No clear change-of-job yoga.', 'स्पष्ट नौकरी-परिवर्तन योग नहीं।') })

  // ── 11. Income ──
  const inc = group('income', t('More than one source of income', 'एक से अधिक आय स्रोत'))
  const on11 = [...inH(11), ...(l11 ? onSign(l11.rashi, l11.id) : [])]
  const uniq = [...new Map(on11.map(x => [x.id, x])).values()]
  if (uniq.length >= 2) {
    const bens = uniq.filter(isBen), mals = uniq.filter(isMal)
    inc.push({ id: 'multi', tone: 'neutral', text: L(`Several planets on the 11th or its lord (${list(uniq.map(x => x.id), lang)}): income from more than one source.`, `एकादश या एकादशेश पर कई ग्रह (${list(uniq.map(x => x.id), lang)}): एक से अधिक स्रोत से आय।`) })
    if (bens.length && !mals.length) inc.push({ id: 'legit', tone: 'good', text: L('Benefic influence: the sources are legitimate.', 'शुभ प्रभाव: स्रोत वैध।') })
    if (mals.length) inc.push({ id: 'quest', tone: 'mixed', text: L('Malefic influence: some sources may be questionable — counsel carefully.', 'पाप प्रभाव: कुछ स्रोत संदिग्ध हो सकते हैं — सावधानी से परामर्श दें।') })
  } else inc.push({ id: 'none', tone: 'neutral', text: L('No multiple-income combination.', 'बहु-आय योग नहीं।') })

  const gettingVerdict: ProfessionReading['getting']['verdict'] = pro >= con + 3 ? 'likely' : con >= pro + 3 ? 'unlikely' : 'doubtful'
  return {
    groups,
    getting: { verdict: gettingVerdict, for: pro, against: con },
    tenure, place: { kind: placeKind, direction, postingChange },
    promotion, transfer, change, status, grave, typeElement, typeHint,
  }
}

// ── Reference ─────────────────────────────────────────────────

export interface ProfessionSection { id: string; title: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface RawSection { id: string; title: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: RawSection[] = [
  {
    id: 'scope', title: t('Using a profession prashna', 'व्यवसाय प्रश्न का प्रयोग'),
    points: [
      t('The 10th house and its lord are the karyesh; the Sun stands for authority and government service, the Moon for effort and status.', 'दशम भाव और उसका स्वामी कार्येश; सूर्य अधिकार और सरकारी सेवा, चंद्र प्रयास और पद के लिए।'),
      t('Employment mixes fate (9), effort (10) and gains (11). Read the dashamsha with the radical chart.', 'नौकरी भाग्य (9), कर्म (10) और लाभ (11) का मिश्रण है। दशमांश को जन्म/प्रश्न कुंडली के साथ पढ़ें।'),
      t('Punishment, corruption and suspension pointers are for counselling only — never announce a crime or a sentence from them alone.', 'दंड, भ्रष्टाचार और निलंबन के संकेत केवल परामर्श हेतु — अकेले उनसे अपराध या सजा की घोषणा न करें।'),
    ],
  },
  {
    id: 'types', title: t('Types of profession', 'व्यवसाय के प्रकार'),
    rows: [
      { term: t('Fiery 10th', 'अग्नि दशम'), text: TYPE_HINT.fiery },
      { term: t('Earthy 10th', 'पृथ्वी दशम'), text: TYPE_HINT.earthy },
      { term: t('Airy 10th', 'वायु दशम'), text: TYPE_HINT.airy },
      { term: t('Watery 10th', 'जल दशम'), text: TYPE_HINT.watery },
    ],
    points: [t('General and indicative only; confirm with the 10th lord, aspects and dashamsha.', 'केवल सामान्य संकेत; दशमेश, दृष्टि और दशमांश से पुष्टि करें।')],
  },
  {
    id: 'getting', title: t('Getting and favourable employment', 'प्राप्ति और अनुकूल नौकरी'),
    points: [
      t('Fixed Lagna favours appointment. Lagna lord with the 10th lord: early job; with the Sun: service under authority.', 'स्थिर लग्न नियुक्ति अनुकूल। लग्नेश दशमेश सहित: शीघ्र नौकरी; सूर्य सहित: अधिकार अधीन सेवा।'),
      t('Moon or Lagna lord tied to 9/10/11: early fulfillment; Moon raises status. Benefics in kendras/trikonas; strong benefic in the 11th.', 'चंद्र या लग्नेश 9/10/11 से जुड़े: शीघ्र पूर्ति; चंद्र पद ऊँचा करे। केंद्र/त्रिकोण में शुभ; एकादश में बली शुभ।'),
      t('Written exam: Lagna lord with 3rd, 10th and 11th lords. Interview: with 2nd, 10th and 11th. Sun well placed in D9/D10 secures the job.', 'लिखित परीक्षा: लग्नेश तृतीय, दशम, एकादशेश सहित। साक्षात्कार: द्वितीय, दशम, एकादशेश सहित। दशमांश/नवांश में सुस्थित सूर्य नौकरी सुरक्षित करे।'),
    ],
  },
  {
    id: 'tenure', title: t('Tenure and place', 'अवधि और स्थान'),
    points: [
      t('Permanent: Lagna lord–10th lord yoga; Saturn in kendra; Lagna lord with 2nd and 11th; slow planet in kendra with them. Temporary: ishrafa; both weak. Semi: weak pair with the Moon.', 'स्थायी: लग्नेश–दशमेश योग; केंद्र में शनि; लग्नेश द्वितीय–एकादशेश सहित; मंद ग्रह केंद्र में उनके साथ। अस्थायी: ईशराफ; दोनों निर्बल। अर्ध: निर्बल जोड़ी चंद्र सहित।'),
      t('Direction from the strongest kendra planet, else the Lagna. Together in 1 or 10: local; with 12: elsewhere; with 3 near, with 9 far. Retro ithsala may change the posting.', 'दिशा सबसे बली केंद्र ग्रह से, अन्यथा लग्न से। 1 या 10 में साथ: स्थानीय; 12 सहित: अन्यत्र; 3 निकट, 9 दूर। वक्री इत्थशाल पदस्थापन बदल सकता है।'),
    ],
  },
  {
    id: 'loss', title: t('Loss, promotion, transfer, change', 'हानि, पदोन्नति, स्थानांतरण, परिवर्तन'),
    points: [
      t('Suspension: retro/slow in the 4th with Lagna/10th lord; 10th lord with its debilitation-sign lord (corruption if 2nd/11th join). Reinstatement: Moon kamboola or Jupiter.', 'निलंबन: चौथे में वक्री/मंद लग्नेश/दशमेश सहित; दशमेश अपने नीचेश सहित (द्वितीय/एकादश जुड़ें तो भ्रष्टाचार)। पुनर्स्थापना: चंद्र कम्बूल या गुरु।'),
      t('Promotion: Lagna lord + 10th lord + Moon — movable quick, fixed denied, dual delayed.', 'पदोन्नति: लग्नेश + दशमेश + चंद्र — चर शीघ्र, स्थिर निषेध, द्विस्वभाव विलंब।'),
      t('Transfer needs a movable Lagna; cancel with retro on 10th/Moon or slow retro on the 3–4–9 path. Change: retro Lagna lord with 3/9; stick if Lagna–10th–Moon kamboola, switch if 7th–10th–Moon.', 'स्थानांतरण हेतु चर लग्न; दशम/चंद्र पर वक्री या 3–4–9 पर वक्री मंद से रद्द। परिवर्तन: वक्री लग्नेश 3/9 सहित; लग्न–दशम–चंद्र कम्बूल हो तो बने रहें, सप्तम–दशम–चंद्र हो तो बदलें।'),
    ],
  },
  {
    id: 'income', title: t('Multiple income', 'बहु आय'),
    points: [
      t('Several planets on the 11th or its lord: more than one source. Benefics: legitimate; malefics: questionable — counsel carefully.', 'एकादश या एकादशेश पर कई ग्रह: एक से अधिक स्रोत। शुभ: वैध; पाप: संदिग्ध — सावधानी से परामर्श।'),
    ],
  },
]

export function professionSections(lang: EngineLang = 'en'): ProfessionSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, lang),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, lang), text: P(r.text, lang) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, lang)) } : {}),
  }))
}
