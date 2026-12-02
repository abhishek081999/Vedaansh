// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaTajikaGuide.ts
//  How to read the Tajika yogas of a praśna chart, as taught in class:
//  what each yoga means, what to check next, and chart-specific pointers
//  (lordship of the planet that cuts, the channel a helper planet opens,
//  the Moon's strength and timing to a sign change). Also the saham
//  checks and the general rules of praśna from the same lessons.
//  Pure, no React/DB/Redis.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { TAJIKA_SIGN_LORD } from './tajikaBala'
import { checkTajikaAspect, exactWaitText, type TajikaYogaHit, type TajikaYogaId } from './tajika'
import type { SahamId } from './tajikaSahams'

const say = (L: EngineLang, en: string, hi: string) => (L === 'hi' ? hi : en)

const NAME_EN: Record<string, string> = { Su: 'Sun', Mo: 'Moon', Ma: 'Mars', Me: 'Mercury', Ju: 'Jupiter', Ve: 'Venus', Sa: 'Saturn', Ra: 'Rahu', Ke: 'Ketu' }
const gN = (id: GrahaId, L: EngineLang) => (L === 'hi' ? GRAHA_HI[id] ?? id : NAME_EN[id] ?? id)
const ORD_HI = ['', 'पहले', 'दूसरे', 'तीसरे', 'चौथे', 'पाँचवें', 'छठे', 'सातवें', 'आठवें', 'नौवें', 'दसवें', 'ग्यारहवें', 'बारहवें']
const ordEn = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`
const list = (xs: string[], L: EngineLang) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${say(L, 'and', 'और')} ${xs[xs.length - 1]}`

// ── What each yoga means ───────────────────────────────────────

export interface TajikaGuideEntry {
  id: TajikaYogaId
  name: string
  /** One line: what the yoga says about the matter. */
  means: string
  /** What to look at before judging. */
  check: string[]
  /** Where the class reading differs from the convention the engine detects. */
  classNote?: string
}

export function tajikaYogaGuide(L: EngineLang = 'en'): TajikaGuideEntry[] {
  const s = (en: string, hi: string) => say(L, en, hi)
  return [
    { id: 'ithasala', name: s('Ithasala', 'इत्थशाल'),
      means: s('A faster and a slower planet in Tajika aspect, the faster one behind and applying, inside the mean deeptāṃśa (orb of light). A good time to start; the process is active and the result is on its way.',
        'तेज़ और धीमा ग्रह ताजिक दृष्टि में, तेज़ ग्रह पीछे और निकट आता हुआ, औसत दीप्तांश के भीतर। आरंभ के लिए अच्छा समय; प्रक्रिया चालू है और फल आने वाला है।'),
      check: [
        s('Days, weeks or a month, depending on the question: the gap in degrees and the relative speed give the timing.', 'प्रश्न के अनुसार दिन, सप्ताह या महीना: अंशों की दूरी और सापेक्ष गति से समय।'),
        s('Never judge on ithasala alone. Check what spoils it (Manaū, Radda) or slows it (Duphāli-kuttha).', 'केवल इत्थशाल से निर्णय न करें। देखें कि क्या इसे बिगाड़ता है (मणऊ, रद्द) या धीमा करता है (दुफालि-कुत्थ)।'),
        s('In praśna the orb is called deeptāṃśa, not uccāṃśa.', 'प्रश्न में इस सीमा को दीप्तांश कहते हैं, उच्चांश नहीं।'),
      ] },
    { id: 'ishrafa', name: s('Ishrafa', 'ईसराफ़'),
      means: s('The aspect has perfected and the faster planet is moving away. The chance has passed.', 'दृष्टि पूरी हो चुकी और तेज़ ग्रह दूर जा रहा है। अवसर बीत चुका है।'),
      check: [s('What was lost may already be gone; ask what the separating planet rules.', 'जो गया वह शायद जा चुका; देखें कि अलग होता ग्रह किस भाव का स्वामी है।')] },
    { id: 'bhavishyat-ithasala', name: s('Bhaviṣyat ithasala', 'भविष्यत् इत्थशाल'),
      means: s('No ithasala today, but the faster planet forms one as soon as it changes sign (the next sign, or the previous one if it is retrograde). The result comes later.', 'आज इत्थशाल नहीं, पर तेज़ ग्रह राशि बदलते ही (अगली राशि में, या वक्री हो तो पिछली में) बनाएगा। फल बाद में।'),
      check: [s('Time it by the days the faster planet needs to cross the sign.', 'तेज़ ग्रह को राशि पार करने में लगने वाले दिनों से समय।')] },
    { id: 'manau', name: s('Manaū', 'मणऊ'),
      means: s('Ithasala of the lagna lord and the kāryeśa, cut by a malefic. Either many obstacles, or the work does not happen at all.', 'लग्नेश और कार्येश का इत्थशाल, पापग्रह से कटा हुआ। या तो बहुत बाधाएँ, या कार्य होगा ही नहीं।'),
      check: [
        s('Which signs the cutting planet rules and where they fall (Mars: Aries and Scorpio). That shows the source of the trouble.', 'काटने वाला ग्रह किन राशियों का स्वामी है और वे कहाँ हैं (मंगल: मेष और वृश्चिक)। उससे बाधा का स्रोत।'),
        s('Where the cutting planet sits, and which planet it troubles.', 'काटने वाला ग्रह कहाँ बैठा है और किस ग्रह को कष्ट देता है।'),
        s('A benefic aspect on the afflicted planet: obstacles come but the work is done at last. What should take 2 days takes 20, and every day feels like it is not happening.', 'पीड़ित ग्रह पर शुभ दृष्टि: बाधाएँ आती हैं पर अंत में कार्य होता है। जो 2 दिन में होना था वह 20 दिन में, और हर दिन लगेगा कि नहीं हो रहा।'),
      ],
      classNote: s('Class: the affliction falls on the faster planet of the ithasala, from Rahu, Saturn, Mars, Ketu or even a waning Moon. The engine detects the narrower Nīlakaṇṭha form: Mars or Saturn in hostile aspect to a significator, inside its orb.',
        'कक्षा: पीड़ा इत्थशाल के तेज़ ग्रह पर, राहु, शनि, मंगल, केतु या घटते चंद्र से भी। यंत्र नीलकंठ का सीमित रूप पहचानता है: मंगल या शनि की कारक पर शत्रु दृष्टि, दीप्तांश के भीतर।') },
    { id: 'duphali-kuttha', name: s('Duphāli-kuttha', 'दुफालि-कुत्थ'),
      means: s('Ithasala where the slower planet is far stronger than the faster one. A strong fast planet means speed; a strong slow planet means stability. The result is late but favourable and permanent.', 'इत्थशाल जिसमें धीमा ग्रह तेज़ से कहीं बलवान। बलवान तेज़ ग्रह गति देता है; बलवान धीमा ग्रह स्थिरता। फल देर से, पर अनुकूल और स्थायी।'),
      check: [s('Strength means bala: the slow planet with benefics, in a good sign and a good house.', 'बल से अर्थ: धीमा ग्रह शुभ ग्रहों के साथ, अच्छी राशि और अच्छे भाव में।'),
        s('It cancels only the speed of the ithasala, not its promise.', 'यह इत्थशाल की गति ही काटता है, उसका वचन नहीं।')] },
    { id: 'dutthottha-davira', name: s('Dutthottha-davīra', 'दुत्थोत्थ-दवीर'),
      means: s('Both planets of the ithasala are weak, but one of them forms ithasala with a strong third planet. A third person carries the matter.', 'इत्थशाल के दोनों ग्रह दुर्बल, पर उनमें से एक किसी बलवान तीसरे ग्रह से इत्थशाल करता है। कोई तीसरा व्यक्ति विषय को आगे ले जाता है।'),
      check: [
        s('The third planet’s house and lordship show who helps and how: the 11th, networking or a recommendation; the 6th, colleagues, a loan, a competitive exam, or serving the person you need; the 8th, a hidden route, even a bribe.', 'तीसरे ग्रह का भाव और स्वामित्व बताता है कि कौन और कैसे सहायता करेगा: 11वाँ, संपर्क या सिफ़ारिश; 6ठा, सहकर्मी, ऋण, प्रतियोगी परीक्षा, या जिससे काम लेना है उसकी सेवा; 8वाँ, छिपा मार्ग, घूस भी।'),
        s('It is not rare and needs no exalted planets.', 'यह दुर्लभ नहीं, और उच्च ग्रहों की आवश्यकता नहीं।'),
      ] },
    { id: 'tambira', name: s('Tambīra', 'तंबीर'),
      means: s('No ithasala now; it forms after a sign change. The chart itself shows when, whether in 2, 3 or 6 months, and the result is delayed until then.', 'अभी इत्थशाल नहीं; राशि बदलने के बाद बनेगा। कब, 2, 3 या 6 महीने में, कुंडली ही बताती है, और फल तब तक टलता है।'),
      check: [s('Count the days to the sign change and look at the planet the significator will reach.', 'राशि परिवर्तन तक के दिन गिनें और देखें कारक किस ग्रह तक पहुँचेगा।')],
      classNote: s('Class: both planets change sign before the ithasala forms (as against Bhaviṣyat ithasala, where one planet’s move is enough). The engine flags one significator reaching a strong planet in the next sign.',
        'कक्षा: इत्थशाल बनने से पहले दोनों ग्रह राशि बदलते हैं (भविष्यत् इत्थशाल में एक ग्रह का बदलना पर्याप्त)। यंत्र एक कारक के अगली राशि में बलवान ग्रह तक पहुँचने को दिखाता है।') },
    { id: 'yamaya', name: s('Yamaya', 'यमया'),
      means: s('The two planets have no mutual aspect, but a third planet relates to both. The work is stuck, and then someone comes and helps: two people who do not know each other both know a third.', 'दोनों ग्रहों में परस्पर दृष्टि नहीं, पर तीसरा ग्रह दोनों से जुड़ा है। काम अटका है, फिर कोई आकर मदद करता है: दो लोग एक-दूसरे को नहीं जानते, पर दोनों किसी तीसरे को जानते हैं।'),
      check: [
        s('Check the third planet’s strength. Weak, and the help ends at an introduction; strong, and it goes on to an offer letter or an appointment.', 'तीसरे ग्रह का बल देखें। दुर्बल हो तो सहायता परिचय तक ही; बलवान हो तो नियुक्ति-पत्र या भेंट तक।'),
        s('It is not a cancelling yoga.', 'यह काटने वाला योग नहीं।'),
      ],
      classNote: s('Class: the third planet may sit in the sign of one and aspect the other, or, with three special aspects (Jupiter, Mars, Saturn), see both. The engine detects the Nīlakaṇṭha form: both apply to a slower third planet.',
        'कक्षा: तीसरा ग्रह एक की राशि में बैठे और दूसरे को देखे, या तीन विशेष दृष्टियों वाला (गुरु, मंगल, शनि) दोनों को देखे। यंत्र नीलकंठ का रूप पहचानता है: दोनों धीमे तीसरे ग्रह की ओर बढ़ते हैं।') },
    { id: 'nakta', name: s('Nakta', 'नक्त'),
      means: s('The two are not joined, but a faster planet applies to both and carries the light between them: fulfilment through a go-between.', 'दोनों नहीं जुड़े, पर एक तेज़ ग्रह दोनों की ओर बढ़कर प्रकाश ले जाता है: मध्यस्थ से पूर्ति।'),
      check: [s('As with Yamaya, the go-between’s strength decides how far the help goes.', 'यमया की तरह, मध्यस्थ का बल तय करता है कि सहायता कितनी दूर जाती है।')] },
    { id: 'radda', name: s('Radda', 'रद्द'),
      means: s('Ithasala of the lagna lord and the kāryeśa, but one of them is retrograde, combust, debilitated or in the 6th, 8th or 12th. You can start everything, but it does not take the shape you want.', 'लग्नेश और कार्येश का इत्थशाल, पर उनमें से एक वक्री, अस्त, नीच या 6, 8, 12 में। सब आरंभ हो जाता है, पर मनचाहा आकार नहीं लेता।'),
      check: [s('Not a direct cancellation, but trouble. Even a quick ithasala of a fast planet turns into Radda when that planet is retrograde or combust.', 'सीधा निरस्तीकरण नहीं, पर कठिनाई। तेज़ ग्रह का शीघ्र इत्थशाल भी उसके वक्री या अस्त होने पर रद्द बन जाता है।')],
      classNote: s('The engine marks combust or retrograde; debility and the 6th, 8th, 12th show up as Durupha or in “This text”.', 'यंत्र अस्त या वक्री दिखाता है; नीच और 6, 8, 12 दुरुफ में या “यह ग्रंथ” में दिखते हैं।') },
    { id: 'kamboola', name: s('Kamboola', 'कंबूल'),
      means: s('The Moon (or the lagna lord) takes part in the ithasala. The most favourable condition: the work is cleared.', 'चंद्र (या लग्नेश) इत्थशाल में भाग लेता है। सबसे अनुकूल स्थिति: कार्य पूरा होता है।'),
      check: [
        s('The Moon must carry strength: waxing is best; it is bright from Śukla aṣṭamī to Kṛṣṇa aṣṭamī.', 'चंद्र में बल हो: शुक्ल पक्ष श्रेष्ठ; शुक्ल अष्टमी से कृष्ण अष्टमी तक चंद्र प्रकाशवान।'),
        s('A Moon in the last degrees of its sign is favourable yet drags the matter out.', 'राशि के अंतिम अंशों में चंद्र अनुकूल होकर भी विषय को घसीटता है।'),
        s('If the yoga is about to form, the Moon needs at most about 2¼ days a sign: the answer comes in 3 to 5 days.', 'यदि योग बनने वाला है, तो चंद्र को एक राशि में अधिकतम लगभग सवा दो दिन: उत्तर 3 से 5 दिन में।'),
        s('No malefic aspect on the Moon.', 'चंद्र पर पाप दृष्टि न हो।'),
      ] },
    { id: 'gairi-kamboola', name: s('Gairi-kamboola', 'गैरि-कंबूल'),
      means: s('The Moon joins no planet now but will join a strong one from the next sign. Help comes, a little late.', 'चंद्र अभी किसी से नहीं जुड़ा, अगली राशि से बलवान ग्रह से जुड़ेगा। सहायता थोड़ी देर से।'), check: [] },
    { id: 'khallasara', name: s('Khallāsara', 'खल्लासर'),
      means: s('The Moon is void of course: no support for the ithasala, which yields little.', 'चंद्र शून्य मार्ग में: इत्थशाल को सहारा नहीं, फल थोड़ा।'), check: [] },
    { id: 'durupha', name: s('Durupha', 'दुरुफ'),
      means: s('Both planets of the ithasala are weak; it lacks the strength to deliver unless a strong third planet steps in (Dutthottha-davīra).', 'इत्थशाल के दोनों ग्रह दुर्बल; फल देने का बल नहीं, जब तक कोई बलवान तीसरा ग्रह न आए (दुत्थोत्थ-दवीर)।'), check: [] },
    { id: 'kuttha', name: s('Kuttha', 'कुत्थ'),
      means: s('Both planets sound, at least one strong, both in kendras or paṇapharas: the ithasala can deliver.', 'दोनों ग्रह ठीक, कम से कम एक बलवान, दोनों केंद्र या पणफर में: इत्थशाल फल दे सकता है।'), check: [] },
    { id: 'ikkabala', name: s('Ikkabāla', 'इक्कबाल'),
      means: s('Every planet in a kendra or paṇaphara: the chart has the strength to act.', 'हर ग्रह केंद्र या पणफर में: कुंडली में कार्य करने का बल।'), check: [] },
    { id: 'induvara', name: s('Induvāra', 'इन्दुवार'),
      means: s('Every planet in a falling house (3, 6, 9, 12): the chart lacks the strength to act.', 'हर ग्रह आपोक्लिम (3, 6, 9, 12) में: कुंडली में कार्य करने का बल नहीं।'), check: [] },
  ]
}

// ── Chart-specific pointers for a detected yoga ───────────────

export interface TajikaGuideChart {
  grahas: Record<string, GrahaData>
  ascRashi: Rashi
  band?(id: GrahaId): 'strong' | 'middling' | 'weak'
}

const BENEFICS: GrahaId[] = ['Ju', 'Ve']
const houseOf = (c: TajikaGuideChart, id: GrahaId) => ((c.grahas[id].rashi - c.ascRashi + 12) % 12) + 1
const signHouse = (c: TajikaGuideChart, r: number) => ((r - c.ascRashi + 12) % 12) + 1
/** Houses (from the lagna) of the signs a planet rules. */
export const ruledHouses = (c: TajikaGuideChart, id: GrahaId) =>
  Object.entries(TAJIKA_SIGN_LORD).filter(([, lord]) => lord === id).map(([r]) => signHouse(c, Number(r))).sort((a, b) => a - b)

/** Days for a direct planet to reach the end of its sign at its current speed. */
export const daysToSignEnd = (g: GrahaData) => (g.speed > 0 ? Math.ceil((30 - g.degree) / g.speed) : null)

/** Elongation of the Moon from the Sun, 0–360. */
const elongation = (c: TajikaGuideChart) => {
  const mo = c.grahas.Mo, su = c.grahas.Su
  if (!mo || !su) return null
  const lon = (g: GrahaData) => g.lonSidereal ?? g.totalDegree ?? (g.rashi - 1) * 30 + g.degree
  return (((lon(mo) - lon(su)) % 360) + 360) % 360
}

/** The channel through which a helper in a given house brings the matter. */
const CHANNEL: Record<number, [string, string]> = {
  1: ['your own effort', 'स्वयं के प्रयास'],
  2: ['family or money', 'परिवार या धन'],
  3: ['siblings, neighbours or a message', 'भाई-बहन, पड़ोसी या संदेश'],
  4: ['home, mother or property', 'घर, माता या संपत्ति'],
  5: ['a mentor, an adviser or old goodwill', 'मार्गदर्शक, सलाहकार या पुरानी सद्भावना'],
  6: ['colleagues, a loan, a competitive exam, or serving the person you need', 'सहकर्मी, ऋण, प्रतियोगी परीक्षा, या जिससे काम लेना है उसकी सेवा'],
  7: ['a partner or the other side', 'साझेदार या दूसरा पक्ष'],
  8: ['a hidden route, even a bribe', 'छिपा मार्ग, घूस भी'],
  9: ['a father figure, a guru or a senior', 'पिता-तुल्य, गुरु या वरिष्ठ'],
  10: ['a boss, authority or the government', 'अधिकारी, सत्ता या सरकार'],
  11: ['your network: friends and recommendations', 'आपका संपर्क-जाल: मित्र और सिफ़ारिश'],
  12: ['someone abroad or far away', 'विदेश या दूर का कोई'],
}

function helperPoints(c: TajikaGuideChart, id: GrahaId, L: EngineLang): string[] {
  const h = houseOf(c, id)
  const rules = ruledHouses(c, id)
  const band = c.band?.(id)
  const bandTxt = band ? say(L, { strong: 'strong', middling: 'middling', weak: 'weak' }[band], { strong: 'बलवान', middling: 'मध्यम', weak: 'दुर्बल' }[band]) : null
  const out = [say(L,
    `${gN(id, L)} sits in the ${ordEn(h)} and rules the ${list(rules.map(ordEn), L)}: help through ${CHANNEL[h][0]}${rules.filter(x => x !== h).length ? `, or ${rules.filter(x => x !== h).map(x => CHANNEL[x][0]).join(', or ')}` : ''}.`,
    `${gN(id, L)} ${ORD_HI[h]} भाव में, ${list(rules.map(x => ORD_HI[x]), L)} का स्वामी: सहायता ${CHANNEL[h][1]} से${rules.filter(x => x !== h).length ? `, या ${rules.filter(x => x !== h).map(x => CHANNEL[x][1]).join(', या ')} से` : ''}।`)]
  if (bandTxt) out.push(band === 'weak'
    ? say(L, `${gN(id, L)} is ${bandTxt}: the help may stop at an introduction.`, `${gN(id, L)} ${bandTxt} है: सहायता परिचय तक ही रुक सकती है।`)
    : say(L, `${gN(id, L)} is ${bandTxt}, so the help can carry through.`, `${gN(id, L)} ${bandTxt} है, इसलिए सहायता पूरी हो सकती है।`))
  return out
}

/** Planets in Tajika aspect (any non-neutral sign relation, or the same sign). */
const aspectedBy = (c: TajikaGuideChart, target: GrahaId, from: GrahaId[]) =>
  from.filter(id => id !== target && c.grahas[id] && checkTajikaAspect(c.grahas[id].rashi, c.grahas[target].rashi) !== 'neutral')

/** Chart-specific pointers for one detected yoga, following the class method. */
export function readTajikaHit(hit: TajikaYogaHit, c: TajikaGuideChart, L: EngineLang = 'en'): string[] {
  const G = c.grahas
  const [p, q, r, s] = hit.planets as [GrahaId, GrahaId, GrahaId?, GrahaId?]
  const out: string[] = []
  switch (hit.id) {
    case 'ithasala': {
      const l = hit.link!
      if (l.perfected) out.push(say(L, 'Already exact: perfected now, the matter is current.', 'पहले ही सटीक: अभी पूर्ण, विषय वर्तमान है।'))
      else if (l.daysAtCurrentSpeed != null) {
        const wait = exactWaitText(l.daysExact ?? l.daysAtCurrentSpeed, L)
        out.push(say(L, `Exact in ${wait} at current speeds.`, `वर्तमान गति से ${wait} में पूर्ण।`))
      }
      const fast = G[l.fast]
      const elong = elongation(c)
      const malefics = (['Ma', 'Sa', 'Ra', 'Ke'] as GrahaId[]).filter(m => m !== l.fast && m !== l.slow && G[m] && G[m].rashi === fast.rashi)
      if (l.fast !== 'Mo' && G.Mo && elong != null && elong > 180 && G.Mo.rashi === fast.rashi) malefics.push('Mo')
      if (malefics.length) out.push(say(L,
        `Class check: ${list(malefics.map(m => gN(m, L)), L)} with the faster ${gN(l.fast, L)}. A malefic on the fast planet works like Manaū: expect obstacles.`,
        `कक्षा जाँच: तेज़ ${gN(l.fast, L)} के साथ ${list(malefics.map(m => gN(m, L)), L)}। तेज़ ग्रह पर पापग्रह मणऊ जैसा: बाधाएँ अपेक्षित।`))
      break
    }
    case 'bhavishyat-ithasala': {
      const g = G[p]
      if (g && g.speed < 0) {
        const d = Math.ceil(g.degree / -g.speed)
        out.push(say(L, `${gN(p, L)} is retrograde and moves back into the previous sign in about ${d} days; the link forms after that.`, `${gN(p, L)} वक्री है और लगभग ${d} दिन में पिछली राशि में लौटता है; उसके बाद संबंध बनता है।`))
        break
      }
      const d = daysToSignEnd(g)
      if (d != null) out.push(say(L, `${gN(p, L)} leaves its sign in about ${d} days; the link forms after that.`, `${gN(p, L)} लगभग ${d} दिन में राशि छोड़ता है; उसके बाद संबंध बनता है।`))
      break
    }
    case 'manau': {
      const cut = r!
      const rules = ruledHouses(c, cut)
      out.push(say(L,
        `${gN(cut, L)} cuts from the ${ordEn(houseOf(c, cut))} and rules the ${list(rules.map(ordEn), L)}: the obstacle comes from those matters.`,
        `${gN(cut, L)} ${ORD_HI[houseOf(c, cut)]} भाव से काटता है और ${list(rules.map(x => ORD_HI[x]), L)} का स्वामी है: बाधा इन्हीं विषयों से।`))
      const target = [p, q].find(id => checkTajikaAspect(G[cut].rashi, G[id].rashi) === 'hostile') ?? p
      const help = aspectedBy(c, target, BENEFICS)
      out.push(help.length
        ? say(L, `${list(help.map(b => gN(b, L)), L)} also aspects ${gN(target, L)}: obstacles, but the work is done in the end, slowly.`, `${list(help.map(b => gN(b, L)), L)} की भी ${gN(target, L)} पर दृष्टि: बाधाएँ, पर अंत में कार्य धीरे-धीरे होता है।`)
        : say(L, `No benefic aspects ${gN(target, L)}: the work may not happen at all.`, `${gN(target, L)} पर कोई शुभ दृष्टि नहीं: कार्य शायद हो ही न।`))
      break
    }
    case 'duphali-kuttha':
      out.push(say(L, `Strong ${gN(q, L)}, the slower planet, sets the pace: late, but stable and lasting.`, `बलवान धीमा ${gN(q, L)} गति तय करता है: देर से, पर स्थिर और स्थायी।`))
      break
    case 'dutthottha-davira':
    case 'yamaya':
    case 'nakta':
      if (r) out.push(...helperPoints(c, r, L))
      break
    case 'tambira': {
      const sig = [p, q].find(id => G[id] && daysToSignEnd(G[id]) != null && G[id].degree > 20) ?? p
      const d = daysToSignEnd(G[sig])
      if (d != null) out.push(say(L, `${gN(sig, L)} changes sign in about ${d} days and then reaches ${gN(r!, L)}.`, `${gN(sig, L)} लगभग ${d} दिन में राशि बदलकर ${gN(r!, L)} तक पहुँचता है।`))
      if (r) out.push(...helperPoints(c, r, L))
      break
    }
    case 'radda': {
      const sp = r!
      const h = houseOf(c, sp)
      out.push(say(L,
        `${gN(sp, L)} is ${hit.cause === 'combust' ? 'combust' : 'retrograde'}${[6, 8, 12].includes(h) ? ` and in the ${ordEn(h)}` : ''}: the matter starts but does not take the shape you want.`,
        `${gN(sp, L)} ${hit.cause === 'combust' ? 'अस्त' : 'वक्री'} है${[6, 8, 12].includes(h) ? ` और ${ORD_HI[h]} भाव में` : ''}: विषय आरंभ होता है पर मनचाहा आकार नहीं लेता।`))
      break
    }
    case 'kamboola':
    case 'gairi-kamboola':
    case 'khallasara': {
      const mo = G.Mo
      const elong = elongation(c)
      if (mo && elong != null) {
        const tithi = Math.floor(elong / 12) + 1
        const bright = elong >= 84 && elong <= 276
        out.push(say(L,
          `Moon in ${elong < 180 ? 'Śukla' : 'Kṛṣṇa'} paksha, tithi ${tithi > 15 ? tithi - 15 : tithi}: ${bright ? 'bright, so it has strength' : elong < 180 ? 'young, still gathering strength' : 'dim, so its support is weak'}.`,
          `चंद्र ${elong < 180 ? 'शुक्ल' : 'कृष्ण'} पक्ष, तिथि ${tithi > 15 ? tithi - 15 : tithi}: ${bright ? 'प्रकाशवान, इसलिए बलवान' : elong < 180 ? 'नया, बल अभी बढ़ रहा' : 'क्षीण, इसलिए सहारा दुर्बल'}।`))
        if (mo.degree >= 27) out.push(say(L, `The Moon is at ${mo.degree.toFixed(1)}°, in the last degrees: favourable but it drags the matter out.`, `चंद्र ${mo.degree.toFixed(1)}° पर, अंतिम अंशों में: अनुकूल पर विषय को घसीटता है।`))
        const d = daysToSignEnd(mo)
        if (d != null && hit.id === 'gairi-kamboola') out.push(say(L, `The Moon changes sign in about ${d} day${d === 1 ? '' : 's'}${s ? `, then joins ${gN(s, L)}` : ''}.`, `चंद्र लगभग ${d} दिन में राशि बदलता है${s ? `, फिर ${gN(s, L)} से जुड़ता है` : ''}।`))
        const bad = (['Ma', 'Sa', 'Ra', 'Ke'] as GrahaId[]).filter(m => G[m] && (G[m].rashi === mo.rashi || (m !== 'Ra' && m !== 'Ke' && checkTajikaAspect(G[m].rashi, mo.rashi) === 'hostile')))
        if (bad.length && hit.id === 'kamboola') out.push(say(L, `${list(bad.map(m => gN(m, L)), L)} afflicts the Moon: weigh the Kamboola down.`, `${list(bad.map(m => gN(m, L)), L)} चंद्र को पीड़ित करता है: कंबूल का फल घटाएँ।`))
      }
      break
    }
  }
  return out
}

// ── Sahams: what to check for each ────────────────────────────

const SAHAM_CHECK: Partial<Record<SahamId, [string, string]>> = {
  punya: ['Generally favourable: support for the matter.', 'सामान्यतः अनुकूल: विषय को सहारा।'],
  vidya: ['A mentor, a role model, or a lesson that completes the work. Check Jupiter, Mercury, the 4th and 5th.', 'मार्गदर्शक, आदर्श व्यक्ति, या कोई सीख जो काम पूरा करे। गुरु, बुध, 4 और 5 देखें।'],
  yasas: ['Success with fame. Check the Sun, the 10th and the 11th.', 'यश के साथ सफलता। सूर्य, 10 और 11 देखें।'],
  pitri: ['Support from the government or any authority, even your boss. Check the Sun, Saturn, the 9th and 10th.', 'सरकार या किसी अधिकारी, यहाँ तक कि बॉस से सहारा। सूर्य, शनि, 9 और 10 देखें।'],
  rajya: ['Authority and position. Check the Sun, the 10th and its lord.', 'अधिकार और पद। सूर्य, 10 और उसका स्वामी देखें।'],
  matri: ['Mother’s support and comfort. Check the Moon, Venus and the 4th.', 'माता का सहारा और सुख। चंद्र, शुक्र और 4 देखें।'],
  putra: ['Children. Check the 5th, its lord, Jupiter and the Moon.', 'संतान। 5, उसका स्वामी, गुरु और चंद्र देखें।'],
  prasava: ['Childbirth. Check the 5th, its lord, Jupiter and the Moon.', 'प्रसव। 5, उसका स्वामी, गुरु और चंद्र देखें।'],
  roga: ['Illness. Check the 6th, its lord, and the nature of the question.', 'रोग। 6, उसका स्वामी, और प्रश्न का स्वरूप देखें।'],
  karma: ['Work, business or a job. Check the 10th and its lord.', 'कर्म, व्यापार या नौकरी। 10 और उसका स्वामी देखें।'],
  mrityu: ['A serious matter: check the marakas, the 2nd, 7th, 8th, 12th and 6th. A date can be worked out, but it is never to be told.', 'गंभीर विषय: मारक देखें, 2, 7, 8, 12 और 6। तिथि निकाली जा सकती है, पर कभी बतानी नहीं।'],
  artha: ['Money. Check the 2nd, 11th, 6th and 10th, and the 5th for a large hope.', 'धन। 2, 11, 6 और 10 देखें, बड़ी आशा हो तो 5 भी।'],
  labha: ['Gain. Check the 11th and its lord.', 'लाभ। 11 और उसका स्वामी देखें।'],
  vivaha: ['Marriage. Check the 7th, the 5th, the Moon and Venus.', 'विवाह। 7, 5, चंद्र और शुक्र देखें।'],
  preeti: ['Affection and romance. Check the 5th and 7th lords, the Moon and Venus.', 'प्रेम और स्नेह। 5 और 7 के स्वामी, चंद्र और शुक्र देखें।'],
  bandhana: ['Confinement or jail. Check the 12th, 6th and 8th.', 'बंधन या कारावास। 12, 6 और 8 देखें।'],
  karyasiddhi: ['Success of the work. Check the lagna lord and the kāryeśa.', 'कार्य सिद्धि। लग्नेश और कार्येश देखें।'],
  paradesa: ['Foreign travel. Check the 12th and 9th.', 'विदेश यात्रा। 12 और 9 देखें।'],
  shatru: ['Enemies. Check the 6th and its lord.', 'शत्रु। 6 और उसका स्वामी देखें।'],
  kali: ['Quarrels. Check the 6th and 7th.', 'कलह। 6 और 7 देखें।'],
}

/** What to check for a saham, as taught in class. */
export function sahamCheck(id: SahamId, L: EngineLang = 'en'): string | null {
  const x = SAHAM_CHECK[id]
  return x ? say(L, x[0], x[1]) : null
}

// ── Rules of praśna from the same lessons ─────────────────────

export interface GuideSection { id: string; title: string; points: string[] }

export function prashnaClassRules(L: EngineLang = 'en'): GuideSection[] {
  const s = (en: string, hi: string) => say(L, en, hi)
  return [
    { id: 'method', title: s('Order of judgement', 'निर्णय का क्रम'), points: [
      s('Understand the structure and background of the question first: the mind of the querist and the psychology of the question.', 'पहले प्रश्न का ढाँचा और पृष्ठभूमि समझें: प्रश्नकर्ता का मन और प्रश्न का मनोविज्ञान।'),
      s('Then the lagna, the lagna lord, the Moon, and last the kāryeśa.', 'फिर लग्न, लग्नेश, चंद्र, और अंत में कार्येश।'),
      s('The kāryeśa is the lord of the matter, not always the 10th lord.', 'कार्येश विषय का स्वामी है, सदा दशमेश नहीं।'),
      s('The lagna lord shows the person asking; the Moon shows the mind of both the querist and the question.', 'लग्नेश पूछने वाले को दिखाता है; चंद्र प्रश्नकर्ता और प्रश्न दोनों के मन को।'),
      s('The Moon matters most in praśna. Linked to the lagna or its lord, good; linked to the kāryeśa too, very strong.', 'प्रश्न में चंद्र सबसे महत्त्वपूर्ण। लग्न या लग्नेश से जुड़ा, शुभ; कार्येश से भी जुड़ा, अत्यंत प्रबल।'),
      s('D1 shows nearly everything; keep D9 at the back of the mind to confirm. The dasha at the moment usually repeats the same planets.', 'D1 लगभग सब दिखाता है; पुष्टि के लिए D9 मन में रखें। उस क्षण की दशा प्रायः वही ग्रह दोहराती है।'),
      s('One chart can answer two different questions; the kāryeśa changes, and so does the reading.', 'एक ही कुंडली दो अलग प्रश्नों का उत्तर दे सकती है; कार्येश बदलता है, और फल भी।'),
    ] },
    { id: 'casting', title: s('When to cast', 'कुंडली कब बनाएँ'), points: [
      s('Cast only when the question is fully formed and spoken. A thought in the mind is conception; the chart is for the birth. A chart cast early loses its energy even if it looks the same.', 'कुंडली तभी बनाएँ जब प्रश्न पूरा बनकर बोला जाए। मन का विचार गर्भ है; कुंडली जन्म की है। पहले बनाई कुंडली वैसी दिखकर भी अपनी ऊर्जा खो देती है।'),
      s('For your own questions this is looser.', 'अपने प्रश्नों के लिए यह नियम ढीला है।'),
      s('If someone asked a week ago and you said you would look, cast for the time they asked, not for now.', 'किसी ने एक सप्ताह पहले पूछा और आपने कहा था देखकर बताऊँगा, तो पूछने के समय की कुंडली बनाएँ, अभी की नहीं।'),
    ] },
    { id: 'sahams', title: s('Using sahams', 'सहम का प्रयोग'), points: [
      s('A saham is a mathematical point. Puṇya by day is Moon − Sun + Lagna; by night (after sunset) Sun − Moon + Lagna.', 'सहम एक गणितीय बिंदु है। दिन में पुण्य = चंद्र − सूर्य + लग्न; रात में (सूर्यास्त के बाद) सूर्य − चंद्र + लग्न।'),
      s('See the house the saham falls in and its sign lord: where the lord sits and where its other sign falls.', 'देखें सहम किस भाव में है और उसका राशि-स्वामी: स्वामी कहाँ है और उसकी दूसरी राशि कहाँ।'),
      s('Never predict from a saham alone; it supports what the houses, lords and planets already show.', 'केवल सहम से फल न कहें; यह भाव, स्वामी और ग्रहों के संकेत का समर्थन करता है।'),
    ] },
    { id: 'remedy', title: s('Remedies', 'उपाय'), points: [
      s('In praśna, avoid giving remedies.', 'प्रश्न में उपाय देने से बचें।'),
      s('Only when the troubling planet is about to change sign, reach a favourable degree or position within about two days, may you suggest a small remedy of that planet for a set number of days.', 'केवल जब कष्ट देने वाला ग्रह लगभग दो दिन में राशि बदलने, अनुकूल अंश या स्थिति में आने वाला हो, तब उस ग्रह का छोटा उपाय कुछ निश्चित दिनों के लिए बता सकते हैं।'),
      s('Serving someone, or a 6th-house route, is karma shown by the chart, not a remedy.', 'किसी की सेवा, या छठे भाव का मार्ग, कुंडली में दिखा कर्म है, उपाय नहीं।'),
    ] },
    { id: 'theft', title: s('Lost and stolen things', 'खोई और चोरी हुई वस्तु'), points: [
      s('Mars shows the thief and Saturn often joins in. Questions of fake news or malicious acts are judged the same way: find the culprit.', 'मंगल चोर दिखाता है, शनि प्रायः साथ। झूठे संदेश या द्वेषपूर्ण कार्य के प्रश्न भी ऐसे ही: अपराधी खोजें।'),
      s('A dual-sign lagna: someone known but not family, and the thing has not gone very far. A movable sign: gone far, or someone not close.', 'द्विस्वभाव लग्न: परिचित पर परिवार का नहीं, और वस्तु बहुत दूर नहीं गई। चर राशि: दूर चली गई, या कोई निकट का नहीं।'),
      s('Read D1 first, then D9. An even sign points to a woman.', 'पहले D1, फिर D9 देखें। सम राशि स्त्री की ओर संकेत।'),
      s('Iron cupboards are Saturn, wooden furniture Jupiter.', 'लोहे की अलमारी शनि, लकड़ी का फ़र्नीचर गुरु।'),
      s('A Moon in the 10th is not well regarded in praśna; with an afflicted lagna, what is gone is gone.', 'प्रश्न में दसवें भाव का चंद्र अच्छा नहीं माना जाता; पीड़ित लग्न के साथ, जो गया सो गया।'),
    ] },
  ]
}

