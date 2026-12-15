// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaTajikaGuide.ts
//  How to read the Tajika yogas of a praśna chart, as taught in class:
//  what each yoga means, what to check next, and chart-specific pointers
//  (lordship of the planet that cuts, the channel a helper planet opens,
//  the Moon's strength and timing to a sign change). Also the saham
//  checks and the general rules of praśna from the same lessons.
//  Pure, no React/DB/Redis.
// ─────────────────────────────────────────────────────────────

import { RASHI_NAMES, type GrahaData, type GrahaId, type Rashi } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { TAJIKA_SIGN_LORD } from './tajikaBala'
import { DEEPTAMSA, checkTajikaAspect, exactWaitText, tajikaLink, type TajikaYogaHit, type TajikaYogaId } from './tajika'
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
      check: [
        s('What was lost may already be gone; ask what the separating planet rules.', 'जो गया वह शायद जा चुका; देखें कि अलग होता ग्रह किस भाव का स्वामी है।'),
        s('Being inside the orb does not save it. Sun 11°46′ past Saturn with a 12° orb is still ishrafa: the faster planet has crossed the meeting point, so the event is over.', 'दीप्तांश के भीतर होना इसे नहीं बचाता। शनि से 11°46′ आगे सूर्य, 12° दीप्तांश के साथ भी ईसराफ़ है: तेज़ ग्रह मिलन-बिंदु पार कर चुका, घटना हो चुकी।'),
      ],
      classNote: s('Class: only minutes past exact (Mercury 0°14′ past Saturn) means the event has just happened. It is still read as ithasala, perfected, not yet ishrafa; the engine allows up to 1°.',
        'कक्षा: सटीक बिंदु से केवल कुछ कला आगे (शनि से 0°14′ आगे बुध) का अर्थ है घटना अभी-अभी हुई। इसे अभी पूर्ण इत्थशाल ही पढ़ते हैं, ईसराफ़ नहीं; यंत्र 1° तक यही मानता है।') },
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

// ── The working of one ithasala, step by step ─────────────────
//  As the class does it on paper: sign start + degrees, the distance,
//  the nearest Tajika aspect, the mean orb, the faster planet, and
//  whether it is still short of the meeting point or past it.

const ASPECT_OF_HOUSE: Partial<Record<number, { angle: number; label: string }>> = {
  1: { angle: 0, label: '0°' }, 3: { angle: 60, label: '3–11' }, 11: { angle: 60, label: '3–11' },
  4: { angle: 90, label: '4–10' }, 10: { angle: 90, label: '4–10' }, 5: { angle: 120, label: '5–9' }, 9: { angle: 120, label: '5–9' },
  7: { angle: 180, label: '1–7' },
}

/** 131.383 → "131°23′". */
export function dms(x: number): string {
  const a = Math.abs(x)
  let d = Math.floor(a)
  let m = Math.round((a - d) * 60)
  if (m === 60) { d += 1; m = 0 }
  return `${d}°${String(m).padStart(2, '0')}′`
}

const lonOf = (g: GrahaData) => (Number.isFinite(g.lonSidereal) ? ((g.lonSidereal % 360) + 360) % 360 : (g.rashi - 1) * 30 + g.degree)

/** The class's paper working for one pair of the seven planets. */
export function ithasalaWorking(a: GrahaData, b: GrahaData, L: EngineLang = 'en'): string[] {
  const s = (en: string, hi: string) => say(L, en, hi)
  const sign = (r: Rashi) => (L === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
  const link = tajikaLink(a, b)
  const fast = link.fast === a.id ? a : b
  const slow = fast === a ? b : a
  const out: string[] = []
  for (const g of [fast, slow]) {
    const start = (g.rashi - 1) * 30
    out.push(s(`${gN(g.id, L)} at ${dms(g.degree)} ${sign(g.rashi)}: ${start}° + ${dms(g.degree)} = ${dms(lonOf(g))}.`,
      `${gN(g.id, L)} ${sign(g.rashi)} ${dms(g.degree)}: ${start}° + ${dms(g.degree)} = ${dms(lonOf(g))}।`))
  }
  let dist = Math.abs(lonOf(slow) - lonOf(fast))
  if (dist > 180) dist = 360 - dist
  const house = ((slow.rashi - fast.rashi + 12) % 12) + 1
  const asp = ASPECT_OF_HOUSE[house]
  if (!asp) {
    out.push(s(`Distance ${dms(dist)}. The signs are 2–12 or 6–8 apart: no Tajika aspect, so no ithasala or ishrafa.`,
      `दूरी ${dms(dist)}। राशियाँ 2–12 या 6–8 पर हैं: ताजिक दृष्टि नहीं, इसलिए न इत्थशाल न ईसराफ़।`))
    return out
  }
  const off = Math.abs(dist - asp.angle)
  out.push(asp.angle === 0
    ? s(`Same sign: a conjunction needs the degrees close. They are ${dms(off)} apart.`, `एक ही राशि: युति के लिए अंश निकट चाहिए। अंतर ${dms(off)}।`)
    : s(`Distance ${dms(dist)}. Nearest Tajika aspect: ${asp.angle}° (${asp.label}), so ${dms(off)} from exact.`,
      `दूरी ${dms(dist)}। निकटतम ताजिक दृष्टि: ${asp.angle}° (${asp.label}), इसलिए सटीक से ${dms(off)}।`))
  const da = DEEPTAMSA[fast.id] ?? 0, db = DEEPTAMSA[slow.id] ?? 0
  const inside = link.type !== 'none'
  out.push(s(`Orb (mean deeptāṃśa): (${da} + ${db}) ÷ 2 = ${dms(link.orb)}. ${inside ? 'Inside it.' : 'Outside it: no ithasala or ishrafa.'}`,
    `दीप्तांश (औसत): (${da} + ${db}) ÷ 2 = ${dms(link.orb)}। ${inside ? 'उसके भीतर।' : 'उससे बाहर: न इत्थशाल न ईसराफ़।'}`))
  if (!inside) return out
  const sp = (g: GrahaData) => s(`${dms(g.speed)}/day${g.speed < 0 ? ', retrograde' : ''}`, `${dms(g.speed)}/दिन${g.speed < 0 ? ', वक्री' : ''}`)
  out.push(s(`Faster planet: ${gN(fast.id, L)} (${sp(fast)}); slower: ${gN(slow.id, L)} (${sp(slow)}).`,
    `तेज़ ग्रह: ${gN(fast.id, L)} (${sp(fast)}); धीमा: ${gN(slow.id, L)} (${sp(slow)})।`))
  if (link.type === 'ithasala' && link.perfected) {
    out.push(s(`${gN(fast.id, L)} crossed the meeting point only ${dms(off)} ago: the event has just happened. Still read as ithasala, but no longer exact.`,
      `${gN(fast.id, L)} ने मिलन-बिंदु अभी ${dms(off)} पहले ही पार किया: घटना अभी-अभी हुई। अब भी इत्थशाल, पर सटीक नहीं।`))
  } else if (link.type === 'ithasala') {
    const wait = link.daysExact ?? link.daysAtCurrentSpeed
    out.push(s(`${gN(fast.id, L)} has not reached the meeting point and is closing in: ithasala, the event is coming.${wait != null ? ` Exact in ${exactWaitText(wait, L)}.` : ''}`,
      `${gN(fast.id, L)} अभी मिलन-बिंदु तक नहीं पहुँचा और निकट आ रहा है: इत्थशाल, घटना आने वाली है।${wait != null ? ` सटीक ${exactWaitText(wait, L)} में।` : ''}`))
  } else {
    out.push(s(`${gN(fast.id, L)} is ${dms(off)} past the meeting point: ishrafa. The event has already happened, even though the pair is still inside the orb.`,
      `${gN(fast.id, L)} मिलन-बिंदु से ${dms(off)} आगे: ईसराफ़। जोड़ा दीप्तांश के भीतर होकर भी घटना हो चुकी।`))
  }
  return out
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
    { id: 'ithasala-steps', title: s('Ithasala step by step', 'इत्थशाल क्रम से'), points: [
      s('Turn each planet into a longitude: sign start + degrees. Aries starts at 0°, Taurus 30°, Gemini 60°, Cancer 90°, Leo 120°, Virgo 150°, Libra 180°, Scorpio 210°, Sagittarius 240°, Capricorn 270°, Aquarius 300°, Pisces 330°.', 'हर ग्रह को भोगांश में बदलें: राशि का आरंभ + अंश। मेष 0° से, वृषभ 30°, मिथुन 60°, कर्क 90°, सिंह 120°, कन्या 150°, तुला 180°, वृश्चिक 210°, धनु 240°, मकर 270°, कुंभ 300°, मीन 330°।'),
      s('Subtract the two longitudes. The distance must lie near a Tajika aspect: 0° (together), 60° (3–11), 90° (4–10), 120° (5–9) or 180° (1–7). Mars 10° Leo is 130°, Venus 9° Libra is 189°: 59° apart, a 3–11.', 'दोनों भोगांश घटाएँ। दूरी किसी ताजिक दृष्टि के पास होनी चाहिए: 0° (साथ), 60° (3–11), 90° (4–10), 120° (5–9) या 180° (1–7)। सिंह 10° का मंगल 130°, तुला 9° का शुक्र 189°: 59° दूर, यानी 3–11।'),
      s('The signs must stand in the same relation. If the planets are not 5–9 by sign, a 5–9 aspect is ruled out whatever the degrees. You need not learn the angles by heart: the sign relation shows them.', 'राशियाँ भी उसी संबंध में हों। ग्रह राशि से 5–9 पर नहीं तो 5–9 दृष्टि नहीं, अंश जो भी हों। कोण रटने की ज़रूरत नहीं: राशि-संबंध उन्हें दिखा देता है।'),
      s('Picture two people walking to a meeting point, the exact aspect. The faster planet still behind the point and closing: ithasala, the event is coming. Already past it: ishrafa, the event has happened.', 'दो लोग एक मिलन-बिंदु, यानी सटीक दृष्टि, की ओर चलते सोचें। तेज़ ग्रह अभी बिंदु से पीछे और निकट आता: इत्थशाल, घटना आने वाली। बिंदु पार कर चुका: ईसराफ़, घटना हो चुकी।'),
      s('The boundary is the mean deeptāṃśa of the pair: Mars 8 and Venus 7 give 7°30′. Within it the link works; one minute beyond it, it is lost. The orb only fixes the boundary; it does not make the aspect.', 'सीमा जोड़े का औसत दीप्तांश है: मंगल 8 और शुक्र 7 से 7°30′। उसके भीतर संबंध काम करता है; एक कला भी बाहर तो गया। दीप्तांश केवल सीमा तय करता है; दृष्टि नहीं बनाता।'),
      s('Judge by degrees, never by houses. Lagna at 12° and Saturn at 12° in the 11th are an exact contact; you do not say Saturn has gone ahead because it is in the 11th. Houses are counted one way while the sky turns the other way through the day.', 'अंशों से परखें, भावों से कभी नहीं। 12° का लग्न और ग्यारहवें में 12° का शनि सटीक संबंध हैं; यह नहीं कहते कि शनि ग्यारहवें में है इसलिए आगे निकल गया। भाव एक दिशा में गिने जाते हैं, जबकि आकाश दिन भर दूसरी दिशा में घूमता है।'),
      s('A retrograde slower planet walking back towards the faster one closes the gap sooner; one walking away only widens it. A planet that has just turned direct is read with its new motion.', 'पीछे चलता वक्री धीमा ग्रह यदि तेज़ ग्रह की ओर लौटे तो दूरी जल्दी घटती है; दूर जाए तो केवल बढ़ती है। अभी मार्गी हुआ ग्रह अपनी नई गति से पढ़ें।'),
      s('Aspects work in pairs. With three planets in play, read each pair on its own. A conjunction needs the degrees close: Sun at 25° and Mercury at 13° in one sign are not a working conjunction.', 'दृष्टि जोड़ों में बनती है। तीन ग्रह हों तो हर जोड़ा अलग पढ़ें। युति के लिए अंश निकट चाहिए: एक राशि में 25° का सूर्य और 13° का बुध काम करती युति नहीं।'),
      s('Every chart has some ithasala or ishrafa somewhere. Use the ones between the lords and significators of the question, and the closest of them first.', 'हर कुंडली में कहीं न कहीं कोई इत्थशाल या ईसराफ़ मिलेगा। प्रश्न के स्वामियों और कारकों के बीच वाले लें, और उनमें सबसे निकट वाला पहले।'),
      s('The live cards below each link have a “show the working” option that does these steps for the chart.', 'नीचे हर संबंध के कार्ड में “गणना देखें” है, जो इस कुंडली के लिए यही क्रम करता है।'),
    ] },
    { id: 'speeds', title: s('Mean daily motion', 'औसत दैनिक गति'), points: [
      s('Keep these on your tongue when doing the arithmetic. Moon about 12°–13° a day; Mercury and Venus about 1°–1.5°; Sun about 1°; Mars about 0.5°; Jupiter about 5′ (0.08°); Saturn about 2′ (0.03°), the slowest.', 'गणना करते समय ये ज़बान पर हों। चंद्र लगभग 12°–13° प्रतिदिन; बुध और शुक्र लगभग 1°–1.5°; सूर्य लगभग 1°; मंगल लगभग 0.5°; गुरु लगभग 5′ (0.08°); शनि लगभग 2′ (0.03°), सबसे धीमा।'),
      s('These are averages for a direct planet; speed changes around retrogression and stations.', 'ये मार्गी ग्रह के औसत हैं; वक्री और स्तंभन के आसपास गति बदलती है।'),
      s('A lagna (one sign) rises in about two hours.', 'एक लग्न (एक राशि) लगभग दो घंटे में उदय होता है।'),
      s('A very fast planet past a very slow one, even inside the orb, has finished its contact: the event is over.', 'बहुत तेज़ ग्रह यदि बहुत धीमे ग्रह से आगे निकल गया, दीप्तांश के भीतर भी, तो उसका संबंध पूरा: घटना हो चुकी।'),
    ] },
    { id: 'other-person', title: s('Asking about another person', 'किसी और के विषय में प्रश्न'), points: [
      s('The lagna is always the one who asks. Turn the chart to the person asked about: a mother asking about her daughter, the 5th is the daughter.', 'लग्न सदा पूछने वाला है। जिसके बारे में पूछा, कुंडली को उसके भाव से घुमाएँ: माँ बेटी के बारे में पूछे तो पाँचवाँ भाव बेटी है।'),
      s('Count again from that house. Her husband is the 7th from the 5th, the 11th; her movement and the road are also read from the 7th from her house; her home and well-being from the 4th from it.', 'उस भाव से फिर गिनें। उसका पति पाँचवें से सातवाँ, यानी ग्यारहवाँ; उसकी गति और मार्ग भी उसके भाव से सातवें से; उसका घर और कुशल उससे चौथे से।'),
      s('Read that house’s lord as a matrix of three: the house it sits in, the sign, and the nakshatra lord.', 'उस भाव के स्वामी को तीन बातों से पढ़ें: वह किस भाव में बैठा, किस राशि में, और किसके नक्षत्र में।'),
      s('The 10th is law, courts, government and police. The person’s lord there points to a court matter: a court marriage, a complaint, police involvement.', 'दसवाँ भाव कानून, न्यायालय, सरकार और पुलिस है। व्यक्ति का स्वामी वहाँ हो तो न्यायालय का विषय: अदालती विवाह, शिकायत, पुलिस का हस्तक्षेप।'),
      s('Do not go deeper than the question. The other family’s details were not asked; leave them.', 'प्रश्न से अधिक गहराई में न जाएँ। दूसरे परिवार का विवरण पूछा नहीं गया; उसे छोड़ें।'),
    ] },
    { id: 'ran-away', title: s('Someone who left home', 'जो घर छोड़कर चला गया'), points: [
      s('First read the querist from the lagna. Its sign and the planet in it show the state of mind the question comes from, not the missing person.', 'पहले लग्न से पूछने वाले को पढ़ें। उसकी राशि और उसमें बैठा ग्रह बताते हैं कि प्रश्न किस मनःस्थिति से आया, लापता व्यक्ति को नहीं।'),
      s('A dual, watery lagna: deep emotion and a mixed outcome; an ubhayodaya sign may go either way, and the situation as the querist sees it will change. Look at both sides of the coin.', 'द्विस्वभाव, जल राशि का लग्न: गहरी भावना और मिला-जुला फल; उभयोदय राशि किसी भी ओर जा सकती है, और पूछने वाले की नज़र की स्थिति बदलेगी। सिक्के के दोनों पहलू देखें।'),
      s('Saturn in the lagna of such a question: self-doubt and self-blame, “they left because of me”.', 'ऐसे प्रश्न के लग्न में शनि: आत्म-संदेह और स्वयं को दोष, “मेरी वजह से गया”।'),
      s('A dual sign shows movement, but over a short distance.', 'द्विस्वभाव राशि गति दिखाती है, पर कम दूरी की।'),
      s('A planet in the lagna that was retrograde when the person left and turns direct on the day of the question: the situation reverses, and the person comes back.', 'लग्न का ग्रह जो व्यक्ति के जाते समय वक्री था और प्रश्न के दिन मार्गी हुआ: स्थिति पलटती है, व्यक्ति लौटता है।'),
      s('Saturn shows old contacts, and as the 11th lord the network and the wish fulfilled: the person turns back to old ties.', 'शनि पुराने संपर्क दिखाता है, और एकादशेश होकर संपर्क-जाल और इच्छापूर्ति: व्यक्ति पुराने संबंधों की ओर लौटता है।'),
      s('Ketu on the person’s house shows separation and detachment, the running away itself, not a lasting break.', 'व्यक्ति के भाव पर केतु अलगाव और वैराग्य दिखाता है, यानी भागना ही, स्थायी टूटन नहीं।'),
      s('The nerve to take such a step comes from Mars and the Sun; with Rahu, an impulsive step under an illusion.', 'ऐसा कदम उठाने का साहस मंगल और सूर्य से; राहु साथ हो तो भ्रम में आवेग का कदम।'),
      s('An ithasala of the relevant lords only minutes from exact, with the 11th involved: news the same day. The person comes home when the Moon reaches the house of return.', 'संबंधित स्वामियों का इत्थशाल सटीक से केवल कुछ कला दूर, साथ में ग्यारहवाँ भाव: उसी दिन समाचार। चंद्र जब वापसी के भाव में पहुँचे तब व्यक्ति घर आता है।'),
    ] },
    { id: 'money-owed', title: s('Money owed to you', 'आपका रुका हुआ पैसा'), points: [
      s('The other party is the 7th. Where the 7th lord sits shows their state: in the 8th, they are in a pit themselves and will pay slowly, from their own effort.', 'सामने वाला सातवाँ भाव है। सप्तमेश कहाँ बैठा, वह उसकी स्थिति दिखाता है: आठवें में हो तो वह स्वयं गड्ढे में है और धीरे-धीरे, अपनी मेहनत से चुकाएगा।'),
      s('The 5th and 8th lord in the lagna: money like a lottery, or money sunk; the querist may half have given it up.', 'पंचमेश और अष्टमेश लग्न में: लॉटरी जैसा पैसा, या डूबा पैसा; पूछने वाला शायद आधी उम्मीद छोड़ चुका।'),
      s('A retrograde significator means follow-up and diplomacy: keep after it.', 'वक्री कारक का अर्थ है पीछा और कूटनीति: लगे रहें।'),
      s('Time it by the retrograde planet regaining direct speed and moving into its next nakshatra; then see where that nakshatra’s lord will stand by then.', 'समय: वक्री ग्रह जब मार्गी गति पाकर अगले नक्षत्र में जाए; फिर देखें उस नक्षत्र का स्वामी तब कहाँ होगा।'),
      s('Confirm in D9: the 11th lord in the 2nd or Jupiter in the 11th says it comes. The 7th lord with the Moon is liquid cash; in Scorpio its flow is blocked.', 'D9 में पुष्टि: एकादशेश दूसरे में या गुरु ग्यारहवें में हो तो पैसा आएगा। सप्तमेश चंद्र के साथ नकद धन है; वृश्चिक में उसका प्रवाह रुका हुआ।'),
      s('Write a silent question down once it is told. Students who guessed health or a partner quarrel from the same chart were reading the chart, not the question.', 'मौन प्रश्न बताए जाने पर उसे लिख लें। उसी कुंडली से स्वास्थ्य या साथी से झगड़े का अनुमान लगाने वाले कुंडली पढ़ रहे थे, प्रश्न नहीं।'),
    ] },
    { id: 'cashless', title: s('Money for treatment', 'इलाज के लिए धन'), points: [
      s('When the real question is money for a patient, set the health aside and read the money.', 'जब असली प्रश्न रोगी के लिए धन का हो, तो स्वास्थ्य एक ओर रखकर धन पढ़ें।'),
      s('The 8th is others’ money and insurance. Its lord in a fixed sign with Mars: household things may have to be sold.', 'आठवाँ भाव दूसरों का धन और बीमा है। उसका स्वामी स्थिर राशि में मंगल के साथ: घर का सामान बेचना पड़ सकता है।'),
      s('The 10th is government and insurance schemes. Its lord in the 11th: cashless help can be had, through a junior or clerk-level person; the paperwork sticks for a while.', 'दसवाँ भाव सरकार और बीमा योजनाएँ। उसका स्वामी ग्यारहवें में: बिना नकद सहायता मिल सकती है, किसी छोटे या लिपिक स्तर के व्यक्ति से; कागज़ी काम कुछ समय अटकेगा।'),
      s('Start the paperwork again after the Moon changes sign, degree and navamsha. Dhanishta, Mars’s star, joined in D9 is a money star.', 'चंद्र के राशि, अंश और नवांश बदलने के बाद कागज़ी काम फिर शुरू करें। D9 में जुड़ा धनिष्ठा, मंगल का नक्षत्र, धन का नक्षत्र है।'),
    ] },
    { id: 'vargas', title: s('When D1 and D9 are not enough', 'जब D1 और D9 पर्याप्त न हों'), points: [
      s('If D1 and D9 do not show a fact you know, go to the varga of that matter. Forged papers behind a marriage did not show in D1 or D9; D30 showed the 7th lord in the 3rd (papers) with Māndi.', 'जो बात आप जानते हैं वह D1 और D9 में न दिखे, तो उस विषय का वर्ग देखें। विवाह के पीछे जाली कागज़ D1 या D9 में नहीं दिखे; D30 में सप्तमेश तीसरे (कागज़) में मांदि के साथ दिखा।'),
      s('Follow one significator through all the charts. For a second marriage, follow Venus: in D1, in D9 and in D30 it kept pointing to a home already built.', 'एक कारक को सभी कुंडलियों में देखें। दूसरे विवाह में शुक्र को: D1, D9 और D30 में वह बार-बार पहले से बसे घर की ओर इशारा करता रहा।'),
      s('A planet’s real quality in D1 can be read through the house it rules in D9.', 'D1 में ग्रह का असली गुण D9 में उसके स्वामित्व वाले भाव से पढ़ा जा सकता है।'),
      s('In a birth chart, read the dasha sequence first. The first dasha is the Moon’s nakshatra lord (often a negligible balance); the third dasha from birth is the vipat dasha, and its house shows where trouble starts.', 'जन्म कुंडली में पहले दशा-क्रम पढ़ें। पहली दशा चंद्र के नक्षत्र स्वामी की (अक्सर नगण्य शेष); जन्म से तीसरी दशा विपत् दशा है, और उसका भाव दिखाता है कि कष्ट कहाँ से शुरू होगा।'),
      s('Second spouse: make the 9th (3rd from the 7th) the lagna. Its 7th lord in the 8th from it: something about them stays hidden. Its 8th lord in the 4th from it with Venus: they already had a home and a married life.', 'दूसरा जीवनसाथी: नौवें भाव (सातवें से तीसरा) को लग्न बनाएँ। उस लग्न का सप्तमेश उससे आठवें में: उनके बारे में कुछ छिपा रहेगा। उस लग्न का अष्टमेश उससे चौथे में शुक्र के साथ: उनका पहले से घर और वैवाहिक जीवन था।'),
    ] },
    { id: 'nimitta', title: s('Omens (nimitta) and dreams', 'निमित्त और स्वप्न'), points: [
      s('Read omens only at the moment a question is put to you: a sneeze as the querist enters, a crow landing, a glass breaking. Not in daily life; a cat crossing your road means nothing.', 'निमित्त केवल उस क्षण पढ़ें जब कोई प्रश्न सामने आए: पूछने वाले के आते ही छींक, कौवे का बैठना, काँच का टूटना। रोज़ के जीवन में नहीं; रास्ता काटती बिल्ली का कोई अर्थ नहीं।'),
      s('Something breaking at the time of a question reads negative: damage.', 'प्रश्न के समय कुछ टूटना अशुभ पढ़ें: क्षति।'),
      s('Out of context, omens confuse: firecrackers before a trade said nothing clear. Their full study belongs to Sāmudrika and Svapna śāstra.', 'संदर्भ के बिना निमित्त भ्रम देते हैं: व्यापार से पहले पटाखों ने कुछ स्पष्ट नहीं कहा। इनका पूरा अध्ययन सामुद्रिक और स्वप्न शास्त्र का विषय है।'),
      s('A dream of a cat holding a white rabbit, which escapes when the cat is scolded: trouble came and passed. A golden cat: over within about 15 days; a black cat: about 45 days.', 'सपने में बिल्ली के मुँह में सफ़ेद खरगोश, जो डाँटने पर छूट जाए: मुसीबत आई और टल गई। सुनहरी बिल्ली: लगभग 15 दिन में समाप्त; काली बिल्ली: लगभग 45 दिन।'),
      s('Black magic questions: about 90% are fear; only one or two in a hundred show a real kriya in the chart.', 'तंत्र-अभिचार के प्रश्न: लगभग 90% केवल डर; सौ में एक-दो में ही कुंडली में सचमुच कोई क्रिया दिखती है।'),
    ] },
  ]
}


// ── Class cases (anonymised) ─────────────────────────────────

export interface ClassCase { id: string; title: string; question: string; chart: string[]; reading: string[]; outcome?: string; lesson: string }

export function prashnaClassCases(L: EngineLang = 'en'): ClassCase[] {
  const s = (en: string, hi: string) => say(L, en, hi)
  return [
    { id: 'daughter-left', title: s('A daughter who left home', 'घर छोड़कर गई बेटी'),
      question: s('A mother asks the day after her 21-year-old daughter left with only her clothes; the phone rang for a while, then went off. Will she come back?', 'माँ पूछती है, 21 वर्ष की बेटी केवल कपड़े लेकर घर से चली गई, उसके अगले दिन; फ़ोन कुछ देर बजा, फिर बंद हो गया। क्या वह लौटेगी?'),
      chart: [
        s('Pisces lagna (dual, watery, ubhayodaya) with Saturn, the 11th and 12th lord, turning direct that very day.', 'मीन लग्न (द्विस्वभाव, जल, उभयोदय) में शनि, एकादशेश और द्वादशेश, उसी दिन मार्गी हुआ।'),
        s('Ketu in the 5th (the daughter). The 5th lord Moon in the 10th, in Sagittarius.', 'पाँचवें (बेटी) में केतु। पंचमेश चंद्र दसवें में, धनु में।'),
        s('D9: Ketu in the 7th, the lagna lord in the 3rd (travel), Venus in the 5th.', 'D9: केतु सातवें में, लग्नेश तीसरे (यात्रा) में, शुक्र पाँचवें में।'),
        s('Mercury, the 7th lord, a few minutes from exact trine with Saturn; Mars and Venus about 10′ from an exact 3–11.', 'सप्तमेश बुध शनि से सटीक त्रिकोण के कुछ कला पास; मंगल और शुक्र सटीक 3–11 से लगभग 10′।'),
      ],
      reading: [
        s('5th lord in the 10th: a court marriage, and a police complaint from the family.', 'पंचमेश दसवें में: अदालती विवाह, और परिवार की ओर से पुलिस शिकायत।'),
        s('Her husband from the 11th (7th from the 5th); Saturn as its lord in the lagna links him to the mother.', 'उसका पति ग्यारहवें (पाँचवें से सातवाँ) से; उसका स्वामी शनि लग्न में बैठकर उसे माँ से जोड़ता है।'),
        s('Saturn turning direct: the situation reverses. Close ithasala with the 11th involved: news by evening, return when the Moon reaches the 11th.', 'शनि का मार्गी होना: स्थिति पलटेगी। ग्यारहवें के साथ निकट इत्थशाल: शाम तक समाचार, चंद्र के ग्यारहवें में पहुँचने पर वापसी।'),
        s('The lagna is the mother: deep emotion, and Saturn’s self-blame. She had no idea of an affair.', 'लग्न माँ है: गहरी भावना, और शनि का स्वयं को दोष। उसे प्रेम-संबंध का पता ही नहीं था।'),
      ],
      outcome: s('She had gone to a nearby city about 20 km away and married in court the man she loved, booked weeks earlier, because his family was fixing his marriage elsewhere. She called her mother at 6:30 that evening and came home.', 'वह लगभग 20 किलोमीटर दूर पास के शहर गई थी और उस व्यक्ति से अदालती विवाह किया जिससे प्रेम था, जिसकी बुकिंग हफ़्तों पहले हो चुकी थी, क्योंकि उसके परिवार ने उसकी शादी कहीं और तय कर दी थी। उसने उसी शाम साढ़े छह बजे माँ को फ़ोन किया और घर लौट आई।'),
      lesson: s('Identify the house of the person asked about, read its lord by house, sign and nakshatra, then let the closest ithasala time the news.', 'जिसके बारे में पूछा उसका भाव पहचानें, उसके स्वामी को भाव, राशि और नक्षत्र से पढ़ें, फिर सबसे निकट इत्थशाल से समाचार का समय निकालें।') },

    { id: 'money-silent', title: s('A silent question about money', 'धन पर मौन प्रश्न'),
      question: s('A student asks silently; later it turns out to be money owed to her: will it come?', 'एक विद्यार्थी मौन प्रश्न पूछती है; बाद में पता चलता है कि यह उसका रुका पैसा है: आएगा या नहीं?'),
      chart: [
        s('Leo lagna (fixed, shīrṣodaya) with retrograde Jupiter, the 5th and 8th lord, and Mars in Maghā.', 'सिंह लग्न (स्थिर, शीर्षोदय) में वक्री गुरु, पंचमेश और अष्टमेश, और मंगल मघा में।'),
        s('The lagna lord Sun in the 4th in Scorpio, in Jyeṣṭhā, with the 11th lord Mercury about 11° away: just beyond their 11° orb.', 'लग्नेश सूर्य चौथे में वृश्चिक में, ज्येष्ठा में, एकादशेश बुध से लगभग 11° दूर: उनके 11° दीप्तांश से ठीक बाहर।'),
        s('The 7th lord Saturn (the one who owes) in the 8th.', 'सप्तमेश शनि (जिस पर पैसा है) आठवें में।'),
        s('D9: the 11th lord in the 2nd, Jupiter in the 11th; the 7th lord with the Moon in the 6th, in Scorpio.', 'D9: एकादशेश दूसरे में, गुरु ग्यारहवें में; सप्तमेश चंद्र के साथ छठे में, वृश्चिक में।'),
      ],
      reading: [
        s('The money comes, but late and slowly. The debtor is in difficulty himself and will pay from his own effort.', 'पैसा आएगा, पर देर से और धीरे। देनदार स्वयं कठिनाई में है और अपनी मेहनत से चुकाएगा।'),
        s('Lagna lord and 11th lord separating: she has nearly given up hope. Retrograde Jupiter: follow up, with diplomacy.', 'लग्नेश और एकादशेश अलग होते हुए: वह लगभग उम्मीद छोड़ चुकी है। वक्री गुरु: पीछा करें, कूटनीति से।'),
        s('Timing: after Jupiter regains direct speed (around mid-March) and moves into Venus’s Pūrva Phalgunī, with Venus then in Capricorn heading for exaltation.', 'समय: गुरु के मार्गी गति पाने (लगभग मार्च के मध्य) और शुक्र के पूर्वा फाल्गुनी में जाने के बाद, जब शुक्र मकर में उच्च की ओर होगा।'),
      ],
      lesson: s('Before the question was told, readers guessed health or a quarrel. Write the question into your notes; a chart answers the question asked, not every possibility in it.', 'प्रश्न बताए जाने से पहले लोगों ने स्वास्थ्य या झगड़े का अनुमान लगाया। प्रश्न नोट्स में लिखें; कुंडली पूछे गए प्रश्न का उत्तर देती है, उसमें छिपी हर संभावना का नहीं।') },

    { id: 'cashless', title: s('An elderly patient in intensive care', 'गहन चिकित्सा में भर्ती बुज़ुर्ग'),
      question: s('Treatment costs are mounting. Can it be done cashless, through insurance or a government scheme?', 'इलाज का ख़र्च बढ़ रहा है। क्या बीमा या सरकारी योजना से बिना नकद हो पाएगा?'),
      chart: [
        s('Taurus lagna. The 8th in Sagittarius; its lord Jupiter in the 4th in Leo (fixed) with Mars in Maghā.', 'वृषभ लग्न। आठवाँ धनु में; उसका स्वामी गुरु चौथे में सिंह (स्थिर) में, मंगल के साथ मघा में।'),
        s('The 10th lord Saturn in the 11th.', 'दशमेश शनि ग्यारहवें में।'),
        s('D9: the Moon in the 8th; in D1 it is about to join Rahu in Capricorn, Rahu being in Dhaniṣṭhā.', 'D9: चंद्र आठवें में; D1 में वह मकर में राहु से मिलने वाला है, राहु धनिष्ठा में।'),
      ],
      reading: [
        s('Household things may have to be sold for the treatment.', 'इलाज के लिए घर का सामान बेचना पड़ सकता है।'),
        s('Cashless help is possible through a junior person; the paperwork sticks, and goes better if restarted after the Moon changes sign.', 'किसी छोटे व्यक्ति से बिना नकद सहायता संभव; कागज़ी काम अटकेगा, और चंद्र के राशि बदलने के बाद फिर शुरू करें तो बेहतर।'),
        s('On health, only as background: Mars–Ketu with the Moon, blood pressure out of control, heading towards multi-organ failure.', 'स्वास्थ्य पर, केवल पृष्ठभूमि में: मंगल–केतु के साथ चंद्र, रक्तचाप अनियंत्रित, कई अंगों के विफल होने की ओर।'),
      ],
      lesson: s('Answer the question asked. Here it was money, not the disease.', 'जो पूछा उसका उत्तर दें। यहाँ प्रश्न धन का था, रोग का नहीं।') },

    { id: 'two-marriages', title: s('Two failed marriages (birth chart)', 'दो असफल विवाह (जन्म कुंडली)'),
      question: s('A woman married at 15 on papers showing her as 18; that marriage broke. Her second husband turned out to be already married. Both parents fell paralysed and died, and relatives cut her off. How does the chart show it?', 'एक स्त्री का विवाह 15 वर्ष में हुआ, कागज़ों पर उसे 18 का दिखाकर; वह विवाह टूटा। दूसरा पति पहले से विवाहित निकला। माता-पिता दोनों लकवाग्रस्त होकर चल बसे, और रिश्तेदारों ने साथ छोड़ दिया। कुंडली इसे कैसे दिखाती है?'),
      chart: [
        s('Aquarius lagna, Rahu in it in Śatabhiṣā. The lagna lord Saturn in its own Capricorn in the 12th, in the Sun’s Uttarāṣāḍhā.', 'कुंभ लग्न, उसमें राहु शतभिषा में। लग्नेश शनि बारहवें में अपनी मकर राशि में, सूर्य के उत्तराषाढ़ा में।'),
        s('Born on an exact new moon: the Moon at 3°28′ Capricorn in Uttarāṣāḍhā, so the Sun, 7th lord, dominates.', 'ठीक अमावस्या का जन्म: चंद्र मकर 3°28′ उत्तराषाढ़ा में, इसलिए सप्तमेश सूर्य प्रधान।'),
        s('Mars, the 3rd and 10th lord, in the 4th in Kṛttikā. Venus, the 4th and 9th lord, in the 12th in Śravaṇa. Mercury, the 5th and 8th lord, in the 11th in Mūla.', 'तृतीयेश और दशमेश मंगल चौथे में कृत्तिका में। चतुर्थेश और नवमेश शुक्र बारहवें में श्रवण में। पंचमेश और अष्टमेश बुध ग्यारहवें में मूल में।'),
      ],
      reading: [
        s('Dashas: the Sun (a negligible balance), the Moon for ten years, then Mars from about 12–13, the third, vipat dasha, from the 4th house: home life breaks. Trouble came through the mother first, then the grandmother, then the father.', 'दशाएँ: सूर्य (नगण्य शेष), दस वर्ष चंद्र, फिर लगभग 12–13 से मंगल, तीसरी यानी विपत् दशा, चौथे भाव से: घरेलू जीवन टूटता है। कष्ट पहले माँ से, फिर दादी से, फिर पिता से आया।'),
        s('First marriage in Mars–Jupiter: Jupiter the husband, Mars the action; Mars in the Sun’s star wakes the 7th lord.', 'पहला विवाह मंगल–गुरु में: गुरु पति, मंगल क्रिया; सूर्य के नक्षत्र का मंगल सप्तमेश को जगाता है।'),
        s('The forged age papers did not show in D1 or D9. D30: the 7th lord in the 3rd with Māndi.', 'उम्र के जाली कागज़ D1 या D9 में नहीं दिखे। D30: सप्तमेश तीसरे में मांदि के साथ।'),
        s('Second marriage through Venus, the 9th lord: in the 12th, the 4th from the 9th, in the star of a new-moon Moon. D9: Venus in Gemini (dual) in the 4th with Mercury, there the 4th and 7th lord. D30: Venus exalted in Pisces (dual) with Jupiter. Every chart points to a home he already had. The truth came out in Rahu–Venus.', 'दूसरा विवाह नवमेश शुक्र से: बारहवें में, यानी नौवें से चौथे में, अमावस्या के चंद्र के नक्षत्र में। D9: शुक्र मिथुन (द्विस्वभाव) में चौथे में बुध के साथ, जो वहाँ चतुर्थेश और सप्तमेश है। D30: शुक्र मीन (द्विस्वभाव) में उच्च, गुरु के साथ। हर कुंडली उसके पहले से बसे घर की ओर इशारा करती है। सच राहु–शुक्र में सामने आया।'),
        s('Her courage: the lagna lord in its own sign endures outsiders; Saturn and Mars in 5–9 give strategic, planned action; Rahu in Śatabhiṣā heals and falls for illusion less than in Ārdrā or Svātī.', 'उसका साहस: अपनी राशि का लग्नेश बाहरी लोगों को झेलता है; 5–9 में शनि और मंगल योजनाबद्ध, रणनीतिक कदम देते हैं; शतभिषा का राहु उपचार करता है और आर्द्रा या स्वाति से कम भ्रम में पड़ता है।'),
      ],
      lesson: s('When D1 and D9 do not show a known fact, go to the varga of that matter, and follow one significator through every chart.', 'जब ज्ञात बात D1 और D9 में न दिखे, तो उस विषय का वर्ग देखें, और एक कारक को हर कुंडली में देखें।') },
  ]
}
