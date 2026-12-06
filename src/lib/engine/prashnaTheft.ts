// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaTheft.ts
//  Chora praśna: theft and recovery of missing articles, from the book
//  chapter "Theft and Recovery of Missing Articles" (pp. 211–243,
//  docs/research/prashna-theft-extract.md). Reads the cast chart for:
//  is it a theft query, stolen or only misplaced, the article, the theft
//  (time, chorgraha, how many, mode of entry), the thief (sex, age, looks,
//  who), where the article is, recovery and whether the thief is caught.
//  Every rule is a pointer; the verdict is a tally of them. Pure.
//  Also carries the class method (docs/research/prashna-theft-class.md):
//  3rd/6th/7th for insider or outsider, the 2nd–8th and 4th–11th lord
//  ties for recovery, the Arudha for reach, D3 for the thief, the Moon in
//  the 6th for enmity or open robbery, and the 10th lord for the police.
//  And Krishneeyam's stolen-article table (pp. 233–235).
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { TAJIKA_SEVEN, tajikaLink } from './tajika'
import { navamshaInSign } from './prashnaRashiEssentials'
import { mookStrength, nakshatraLord, readMook, type MookKind } from './prashnaMook'
import { calcArudha } from './arudhas'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type TheftTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface TheftItem { id: string; text: string; tone?: TheftTone }
export type TheftGroupId = 'query' | 'status' | 'article' | 'theft' | 'thief' | 'where' | 'recovery' | 'caught'
export interface TheftGroup { id: TheftGroupId; title: string; items: TheftItem[] }

export interface TheftChart {
  ascRashi: Rashi
  /** Sidereal ascendant, 0–360. */
  ascDegree: number
  grahas: GrahaData[]
  /** Navamsha sign of each planet. */
  d9?: Partial<Record<GrahaId, Rashi>>
  /** Asked between sunrise and sunset (for the punya saham formula). */
  isDay?: boolean
  /** Latitude of the place, for the size (oblique ascension) table. */
  latitude?: number
  /** Arudha sign, when the querist gave one (number, touch, letter). Defaults to the Arudha Lagna. */
  arudhaRashi?: Rashi
}

export interface TheftReading {
  groups: TheftGroup[]
  /** How many chora-praśna combinations are present. */
  theftSigns: number
  status: 'misplaced' | 'stolen' | 'unclear'
  recovery: { verdict: 'likely' | 'doubtful' | 'unlikely'; for: number; against: number; lostForever: boolean }
  /** The strongest of the 7th lord, kendra planets and the 11th-house planet. */
  chorgraha: GrahaId
  chorgrahas: GrahaId[]
  thieves: 'one' | 'many' | 'accomplice'
  sex: 'male' | 'female' | 'both' | 'unclear'
  navLagna: Rashi
  /** Who the class method points to, from the 3rd lord against the 6th lord. */
  party: 'insider' | 'outsider' | 'unclear'
  arudha: Rashi
}

// ── Basic tables ──────────────────────────────────────────────

const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const lordOf = (r: Rashi): GrahaId => SIGN_LORD[r - 1]
const houseFrom = (from: Rashi, sign: Rashi) => ((sign - from + 12) % 12) + 1
const nth = (from: Rashi, n: number): Rashi => (((from - 1 + n - 1) % 12) + 1) as Rashi
const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const KENDRA = [1, 4, 7, 10]
const TRIKONA = [1, 5, 9]
const DUSTHANA = [3, 6, 8, 12]
const DEBIL: Partial<Record<GrahaId, Rashi>> = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1 }
const EXALT: Partial<Record<GrahaId, Rashi>> = { Su: 1, Mo: 2, Ma: 10, Me: 6, Ju: 4, Ve: 12, Sa: 7 }
const MOVABLE = [1, 4, 7, 10], FIXED = [2, 5, 8, 11]
const SHIRSHODAYA = [3, 5, 6, 7, 8, 11], PRISHTODAYA = [1, 2, 4, 9, 10]
/** Nocturnal signs; Pisces is strong at both (sandhi). */
const NOCTURNAL = [1, 2, 3, 4, 9, 10]
const MALE = new Set<GrahaId>(['Su', 'Ma', 'Ju', 'Ke']), FEMALE = new Set<GrahaId>(['Mo', 'Ve', 'Ra'])

const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
const list = (ids: GrahaId[], lang: EngineLang) => ids.map(g => N(g, lang)).join(', ')

/** The rising navamsha sign for a sidereal longitude. */
export function navamshaSign(lon: number): Rashi {
  const l = ((lon % 360) + 360) % 360
  return ((Math.floor(l / (30 / 9)) % 12) + 1) as Rashi
}

const DHATU_PLANET: Partial<Record<GrahaId, T>> = {
  Ve: t('money or silver', 'धन या चाँदी'), Mo: t('money or silver', 'धन या चाँदी'),
  Me: t('gold', 'सोना'), Ju: t('gold jewellery set with costly gems', 'कीमती रत्न जड़े सोने के आभूषण'),
  Su: t('pearl or pearl jewellery', 'मोती या मोती के आभूषण'), Ma: t('red gems, coral, copper or lead', 'लाल रत्न, मूंगा, ताँबा या सीसा'),
  Sa: t('iron', 'लोहा'), Ra: t('ivory or bone', 'हाथीदाँत या हड्डी'), Ke: t('ivory or bone', 'हाथीदाँत या हड्डी'),
}
const KIND_T: Record<MookKind, T> = { dhatu: t('dhatu', 'धातु'), mula: t('mula', 'मूल'), jeeva: t('jeeva', 'जीव') }
const COMBO: Record<string, T> = {
  'dhatu-mula': t('something buried below the earth, or hidden treasure', 'धरती में दबी वस्तु, या छिपा खज़ाना'),
  'dhatu-jeeva': t('an idol made of metal', 'धातु की मूर्ति'),
  'mula-dhatu': t('clothes, wood, timber or goods made from plants', 'वस्त्र, लकड़ी, इमारती लकड़ी या वनस्पति से बनी वस्तुएँ'),
  'mula-jeeva': t('cattle, animals, or idols of wood', 'पशु, जानवर, या लकड़ी की मूर्तियाँ'),
  'jeeva-dhatu': t('things made from the remains of living beings: ivory, bone', 'जीवों के अवशेष से बनी वस्तुएँ: हाथीदाँत, हड्डी'),
  'jeeva-mula': t('woollens, hides and skins', 'ऊनी वस्त्र, चमड़ा और खालें'),
}
const COLOUR: T[] = [
  t('red', 'लाल'), t('white', 'सफ़ेद'), t('green', 'हरा'), t('pink', 'गुलाबी'), t('pale white', 'हल्का सफ़ेद'), t('variegated', 'चितकबरा'),
  t('black', 'काला'), t('black', 'काला'), t('yellow', 'पीला'), t('mixed, variegated', 'मिश्रित, चितकबरा'), t('dark brown or smoky', 'गहरा भूरा या धुएँ जैसा'), t('light blue', 'हल्का नीला'),
]
const ENTRY: Partial<Record<GrahaId, T>> = {
  Su: t('jumped over the wall, through the roof or skylight (upward-looking)', 'दीवार फाँदकर, छत या रोशनदान से (ऊर्ध्वमुख)'),
  Ma: t('jumped over the wall, through the roof or skylight (upward-looking)', 'दीवार फाँदकर, छत या रोशनदान से (ऊर्ध्वमुख)'),
  Me: t('broke grills or walls, cut a hole (sideways-looking)', 'जाली या दीवार तोड़कर, सेंध लगाकर (तिर्यक्मुख)'),
  Ve: t('broke grills or walls, cut a hole (sideways-looking)', 'जाली या दीवार तोड़कर, सेंध लगाकर (तिर्यक्मुख)'),
  Mo: t('came through the main entrance (forward-looking)', 'मुख्य द्वार से आया (अग्रमुख)'),
  Ju: t('came through the main entrance (forward-looking)', 'मुख्य द्वार से आया (अग्रमुख)'),
  Sa: t('through a burrow or tunnel, underground (downward-looking)', 'सुरंग या बिल से, भूमिगत (अधोमुख)'),
  Ra: t('through a burrow or tunnel, underground (downward-looking)', 'सुरंग या बिल से, भूमिगत (अधोमुख)'),
  Ke: t('through a burrow or tunnel, underground (downward-looking)', 'सुरंग या बिल से, भूमिगत (अधोमुख)'),
}
const SEVENTH_MODE: Partial<Record<GrahaId, T>> = {
  Ju: t('the theft was done in public', 'चोरी सबके सामने हुई'),
  Ma: t('the article is hidden underground in a pit', 'वस्तु गड्ढे में ज़मीन के नीचे छिपाई गई'),
  Ve: t('a duplicate key was used', 'नकली चाबी का प्रयोग हुआ'),
  Me: t('a guest committed it', 'किसी अतिथि ने चोरी की'),
  Sa: t('a servant is the thief', 'नौकर चोर है'),
}
const VARNA: Partial<Record<GrahaId, T>> = {
  Ju: t('brahmin', 'ब्राह्मण'), Ve: t('brahmin', 'ब्राह्मण'), Ma: t('kshatriya', 'क्षत्रिय'), Su: t('kshatriya', 'क्षत्रिय'),
  Mo: t('vaishya', 'वैश्य'), Me: t('shudra', 'शूद्र'), Sa: t('outside the four varnas', 'चारों वर्णों से बाहर'),
}
const AGE_PLANET: Partial<Record<GrahaId, T>> = {
  Ma: t('a child', 'बालक'), Me: t('a boy', 'किशोर'), Ve: t('about 16', 'लगभग 16 वर्ष'), Ju: t('about 30', 'लगभग 30 वर्ष'),
  Su: t('about 50', 'लगभग 50 वर्ष'), Mo: t('about 70', 'लगभग 70 वर्ष'), Sa: t('very old', 'बहुत वृद्ध'), Ra: t('very old', 'बहुत वृद्ध'), Ke: t('very old', 'बहुत वृद्ध'),
}
const SEVENTH_LORD_ID: Partial<Record<GrahaId, T>> = {
  Su: t('very old', 'बहुत वृद्ध'), Mo: t('young, attractive, intelligent, round-bodied (some say about 70)', 'युवा, आकर्षक, बुद्धिमान, गोल शरीर (कुछ के अनुसार लगभग 70)'),
  Ma: t('a young person or a brother', 'युवा व्यक्ति या भाई'), Me: t('a friend or a young boy', 'मित्र या किशोर'),
  Ju: t('middle-aged', 'अधेड़ उम्र'), Ve: t('a young woman', 'युवा स्त्री'), Sa: t('old, or a servant', 'वृद्ध, या नौकर'),
}
const FEATURES: Partial<Record<GrahaId, T>> = {
  Su: t('well built, strong, imposing, thin hair on the head, bilious, honey-coloured eyes', 'सुगठित, बलवान, प्रभावशाली, सिर पर कम बाल, पित्त प्रकृति, शहद जैसी आँखें'),
  Mo: t('round, attractive body, beautiful and intelligent, attractive eyes, sweet talker', 'गोल आकर्षक शरीर, सुंदर और बुद्धिमान, आकर्षक आँखें, मीठा बोलने वाला'),
  Ma: t('young, cruel yet generous, attractive, slender, unsteady', 'युवा, क्रूर पर उदार, आकर्षक, दुबला, चंचल'),
  Me: t('good talker, clever speech, imposing and humorous', 'अच्छा वक्ता, चतुर वाणी, प्रभावशाली और विनोदी'),
  Ju: t('large body, big eyes, high position and self-respect', 'बड़ा शरीर, बड़ी आँखें, ऊँचा पद और स्वाभिमान'),
  Ve: t('very attractive body, beautiful eyes and hair, fun-loving', 'अति आकर्षक शरीर, सुंदर आँखें और बाल, मौज-मस्ती प्रिय'),
  Sa: t('lazy, lean and tall, rough body hair, sparse hair on the head, big uneven teeth, dark eyes, unclean', 'आलसी, दुबला-लंबा, शरीर पर रूखे बाल, सिर पर कम बाल, बड़े टेढ़े दाँत, गहरी आँखें, अस्वच्छ'),
}
const CLOTHES: Partial<Record<GrahaId, T>> = {
  Su: t('saffron or coarse', 'केसरिया या मोटे'), Mo: t('white or new', 'सफ़ेद या नए'), Ma: t('red or burnt', 'लाल या जले हुए'),
  Me: t('green or unwashed', 'हरे या बिना धुले'), Ju: t('yellow, neither old nor new', 'पीले, न पुराने न नए'),
  Ve: t('bright, colourful, good quality', 'चमकीले, रंगीन, बढ़िया'), Sa: t('black or dark, old and torn', 'काले या गहरे, पुराने और फटे'),
}
const RELATION: Partial<Record<GrahaId, T>> = {
  Su: t('father', 'पिता'), Mo: t('mother', 'माता'), Ma: t('brother or son', 'भाई या पुत्र'), Me: t('a relative or friend', 'संबंधी या मित्र'),
  Ju: t('a prominent family member', 'परिवार का प्रमुख सदस्य'), Ve: t('wife', 'पत्नी'), Sa: t('son', 'पुत्र'),
}
const SEVENTH_LORD_HOUSE: Record<number, T> = {
  1: t('the querist himself', 'प्रश्नकर्ता स्वयं'), 2: t('a member of the family', 'परिवार का सदस्य'), 3: t('a brother or co-born', 'भाई या सहोदर'),
  4: t('the mother', 'माता'), 5: t('a child', 'संतान'), 6: t('an outsider, out of enmity', 'बाहरी व्यक्ति, शत्रुता से'), 8: t('an outsider, out of enmity', 'बाहरी व्यक्ति, शत्रुता से'),
}
const DIRECTION: Partial<Record<GrahaId, T>> = {
  Su: t('east', 'पूर्व'), Ve: t('south-east', 'दक्षिण-पूर्व'), Ma: t('south', 'दक्षिण'), Ra: t('south-west', 'दक्षिण-पश्चिम'),
  Sa: t('west', 'पश्चिम'), Mo: t('north-west', 'उत्तर-पश्चिम'), Me: t('north', 'उत्तर'), Ju: t('north-east', 'उत्तर-पूर्व'),
}
const SIGN_DIRECTION: T[] = [t('east', 'पूर्व'), t('south', 'दक्षिण'), t('west', 'पश्चिम'), t('north', 'उत्तर')]
const SIGN_PLACE: T[] = [
  t('grazing land, pasture or forest with sheep and goats', 'चरागाह, घास का मैदान या भेड़-बकरियों वाला वन'),
  t('fields where cattle roam, pastures', 'पशुओं के घूमने के खेत, चरागाह'),
  t('isolated places, bedrooms, villages', 'एकांत स्थान, शयनकक्ष, गाँव'),
  t('a pond, a crevice where crabs live', 'तालाब, केकड़ों वाली दरार'),
  t('hills, caves and forests', 'पहाड़ी, गुफ़ा और वन'),
  t('irrigated land with fine vegetation', 'हरी-भरी सिंचित भूमि'),
  t('market places, shops, towns', 'बाज़ार, दुकानें, नगर'),
  t('cremation ground, cave, hollow ground with ant hills', 'श्मशान, गुफ़ा, बाँबी वाली खोखली भूमि'),
  t('the capital, a palace or court, a battlefield, a place of activity', 'राजधानी, महल या दरबार, रणभूमि, कर्मस्थल'),
  t('river banks, forests, camps of wandering tribes', 'नदी तट, वन, घुमंतू जनों के डेरे'),
  t('the kitchen, a cooking place, a potter\'s house or workshop', 'रसोई, पकाने का स्थान, कुम्हार का घर या कार्यशाला'),
  t('near water (sea, lake), a lonely man\'s house, a temple or place of pilgrimage', 'जल के पास (समुद्र, झील), अकेले व्यक्ति का घर, मंदिर या तीर्थ'),
]
const PLANET_PLACE: Partial<Record<GrahaId, T[]>> = {
  Su: [t('the house of a quarrelsome woman', 'झगड़ालू स्त्री का घर'), t('the house of a young, beautiful woman', 'युवा सुंदर स्त्री का घर'), t('near water', 'जल के पास')],
  Mo: [t('the home of dancers', 'नर्तकियों का घर'), t('near water tanks', 'पानी की टंकी के पास'), t('under water', 'पानी के नीचे')],
  Ma: [t('a cooking place or furnace', 'रसोई या भट्टी'), t('a workshop, such as a blacksmith\'s', 'कार्यशाला, जैसे लोहार की')],
  Me: [t('a bungalow where a richly dressed woman lives', 'बंगला जहाँ सजी-धजी स्त्री रहती है')],
  Ju: [t('a cow shed or similar', 'गौशाला या वैसा स्थान'), t('a priest\'s house', 'पुरोहित का घर'), t('a temple or place of worship', 'मंदिर या पूजा स्थल'), t('the home of a virtuous woman', 'सदाचारी स्त्री का घर')],
  Ve: [t('bedrooms', 'शयनकक्ष'), t('a garden', 'बगीचा'), t('a pond or tank', 'तालाब या टंकी'), t('a dancer\'s house', 'नर्तकी का घर'), t('where scents or incense are kept', 'जहाँ सुगंध या धूप रखी हो'), t('a place full of flowers', 'फूलों से भरा स्थान')],
  Sa: [t('an old woman\'s house', 'वृद्ध स्त्री का घर'), t('among broken pots, or hidden in one', 'टूटे बर्तनों के बीच, या उनमें छिपी'), t('where the broom is kept, or a marshy spot', 'जहाँ झाड़ू रखी हो, या दलदली जगह')],
}
const MOON_ASPECT: Partial<Record<GrahaId, T>> = {
  Su: t('buried underground', 'ज़मीन में दबी'), Ma: t('buried underground', 'ज़मीन में दबी'), Me: t('buried underground', 'ज़मीन में दबी'),
  Ju: t('kept on a raised or high place', 'ऊँचे स्थान पर रखी'), Ve: t('under water', 'पानी के नीचे'), Sa: t('kept in the open', 'खुले में रखी'),
}
const FOURTH_PLACE: Partial<Record<GrahaId, T>> = {
  Su: t('with the master of the house', 'घर के स्वामी के पास'), Mo: t('water, a tank or pond', 'जल, टंकी या तालाब'), Ma: t('fire or the kitchen', 'अग्नि या रसोई'),
  Me: t('the reading room', 'पढ़ने का कमरा'), Ju: t('the place of worship or the garden', 'पूजा स्थान या बगीचा'), Ve: t('the bedroom', 'शयनकक्ष'), Sa: t('a dirty place', 'गंदी जगह'),
}
const ELEMENT_PLACE: T[] = [
  t('near the kitchen fire', 'रसोई की आग के पास'), t('on the floor (some say under the ground)', 'फ़र्श पर (कुछ के अनुसार ज़मीन के नीचे)'),
  t('above the ground, on a raised place', 'ज़मीन से ऊपर, ऊँचे स्थान पर'), t('near water or a water tank', 'जल या पानी की टंकी के पास'),
]
const DREKKANA_PLACE: T[] = [t('at the gate or near the entrance', 'द्वार पर या प्रवेश के पास'), t('in the middle of the house', 'घर के बीच में'), t('at the back of the house', 'घर के पिछले भाग में')]

/**
 * Krishneeyam's stolen-article table (book pp. 233–235): the rising sign
 * with the planets in it ('in'), aspecting it ('asp'), or none on it.
 * A row matches when all its planets are present.
 */
interface KrRow { signs: Rashi[]; mode: 'in' | 'asp' | 'none'; planets: GrahaId[]; text: T }
const kr = (signs: Rashi[], mode: KrRow['mode'], planets: GrahaId[], en: string, hi: string): KrRow => ({ signs, mode, planets, text: t(en, hi) })
const KRISHNEEYAM: KrRow[] = [
  kr([1, 8], 'in', ['Mo'], 'a child\'s bracelet', 'बच्चे का कंगन'),
  kr([1, 8], 'in', ['Me'], 'a gold bangle or necklace, in a garden', 'सोने की चूड़ी या हार, बगीचे में'),
  kr([1, 8], 'in', ['Ve'], 'gold zari cloth, taken by a sister or the mother', 'सोने की ज़री का वस्त्र, बहन या माता ने लिया'),
  kr([1, 8], 'in', ['Ju'], 'a gold ornament set with stones, stolen at a funeral or a fire, before many people', 'रत्न जड़ा सोने का आभूषण, मृत्यु-संस्कार या आग के समय, बहुतों के सामने चोरी'),
  kr([1, 8], 'in', ['Sa'], 'gold coins kept underground, by a maid servant', 'ज़मीन में रखे सोने के सिक्के, नौकरानी द्वारा'),
  kr([1, 8], 'asp', ['Mo', 'Ve'], 'news will come that many cattle were taken away', 'समाचार आएगा कि बहुत से पशु ले जाए गए'),
  kr([1, 8], 'asp', ['Mo', 'Ma'], 'buffaloes lost, most found the next day', 'भैंसें खोईं, अधिकतर अगले दिन मिलेंगी'),
  kr([1, 8], 'asp', ['Ma', 'Sa'], 'gold and bronze vessels, found on the 7th day', 'सोने और काँसे के बर्तन, सातवें दिन मिलेंगे'),
  kr([1, 8], 'asp', ['Ju', 'Ve', 'Mo'], 'bracelets and shawls taken from the bed by a maid servant', 'बिस्तर से कंगन और शॉल, नौकरानी द्वारा'),
  kr([1, 8], 'asp', ['Ju', 'Ma'], 'a gold sphere, by an old maid', 'सोने का गोला, वृद्ध नौकरानी द्वारा'),
  kr([1, 8], 'asp', ['Ma', 'Me'], 'gold-embroidered clothes and bronze vessels, by a clerk', 'ज़री के वस्त्र और काँसे के बर्तन, किसी लिपिक द्वारा'),
  kr([1, 8], 'asp', ['Me'], 'mules (a vehicle, today), found the next day', 'खच्चर (आज वाहन), अगले दिन मिलेंगे'),
  kr([1, 8], 'asp', ['Ve'], 'cattle, found on the 8th day', 'पशु, आठवें दिन मिलेंगे'),
  kr([1, 8], 'asp', ['Sa'], 'goats (small animals) lost days ago, found on the 9th day', 'बकरियाँ (छोटे पशु) कुछ दिन पहले खोईं, नौवें दिन मिलेंगी'),
  kr([2, 7], 'none', [], 'a quadruped', 'चौपाया पशु'),
  kr([2, 7], 'asp', ['Ju', 'Sa'], 'gold and glass', 'सोना और काँच'),
  kr([2, 7], 'asp', ['Ma', 'Sa'], 'ornaments worn on the face', 'चेहरे पर पहने जाने वाले आभूषण'),
  kr([2, 7], 'asp', ['Mo', 'Ve'], 'clothes embroidered with precious stones', 'रत्न जड़े कढ़ाईदार वस्त्र'),
  kr([2, 7], 'asp', ['Ve'], 'clothes', 'वस्त्र'),
  kr([2, 7], 'asp', ['Ju'], 'copper', 'ताँबा'),
  kr([2, 7], 'asp', ['Me'], 'a pot inlaid with precious stones', 'रत्न जड़ा पात्र'),
  kr([2, 7], 'asp', ['Sa'], 'iron', 'लोहा'),
  kr([2, 7], 'asp', ['Mo'], 'a woman is involved', 'कोई स्त्री जुड़ी है'),
  kr([2, 7], 'asp', ['Su'], 'an expensive or crown jewel', 'कीमती या राजसी रत्न'),
  kr([2, 7], 'asp', ['Ma'], 'a girdle (waist ornament)', 'करधनी'),
  kr([3, 6], 'asp', ['Me'], 'ornaments; a writer, musician or couple is involved', 'आभूषण; कोई लेखक, संगीतकार या दंपती जुड़ा'),
  kr([3, 6], 'asp', ['Ve'], 'clothes', 'वस्त्र'),
  kr([3, 6], 'asp', ['Ma'], 'gold ornaments', 'सोने के आभूषण'),
  kr([3, 6], 'asp', ['Sa'], 'iron', 'लोहा'),
  kr([3, 6], 'asp', ['Ju'], 'gold ornaments set with stones', 'रत्न जड़े सोने के आभूषण'),
  kr([3, 6], 'asp', ['Su'], 'an animal', 'पशु'),
  kr([3, 6], 'asp', ['Mo'], 'dress and garments', 'पोशाक और वस्त्र'),
  kr([4], 'none', [], 'a gold ornament dropped outside the house, in a garden or near a lake, found by a maid servant', 'सोने का आभूषण घर से बाहर, बगीचे में या झील के पास गिरा, नौकरानी को मिलेगा'),
  kr([4], 'in', ['Su', 'Ma'], 'lost in a tank with no water', 'सूखी टंकी में खोई'),
  kr([4], 'in', ['Ve'], 'lost in water, a lake', 'जल में, झील में खोई'),
  kr([4], 'in', ['Me'], 'lost in a garden', 'बगीचे में खोई'),
  kr([4], 'in', ['Mo'], 'lost in a toilet', 'शौचालय में खोई'),
  kr([4], 'asp', ['Mo'], 'an ornament dropped in water', 'जल में गिरा आभूषण'),
  kr([4], 'asp', ['Ve'], 'taken by a woman', 'किसी स्त्री ने लिया'),
  kr([4], 'asp', ['Sa'], 'taken by a maid servant', 'नौकरानी ने लिया'),
  kr([4], 'asp', ['Me'], 'taken by a male servant or a cook', 'नौकर या रसोइए ने लिया'),
  kr([4], 'asp', ['Su'], 'taken by a brahmin (a learned or priestly person)', 'ब्राह्मण (विद्वान या पुरोहित) ने लिया'),
  kr([4], 'asp', ['Ju'], 'taken by a friend', 'किसी मित्र ने लिया'),
  kr([5], 'in', ['Su'], 'gold', 'सोना'),
  kr([5], 'in', ['Mo'], 'bronze', 'काँसा'),
  kr([5], 'in', ['Ma'], 'copper', 'ताँबा'),
  kr([5], 'in', ['Me'], 'gems', 'रत्न'),
  kr([5], 'in', ['Ju'], 'silver', 'चाँदी'),
  kr([5], 'in', ['Ve'], 'lead', 'सीसा'),
  kr([5], 'in', ['Sa'], 'iron', 'लोहा'),
  kr([5], 'asp', ['Su'], 'gold', 'सोना'),
  kr([5], 'asp', ['Mo'], 'gold', 'सोना'),
  kr([5], 'asp', ['Ma'], 'a collection of gold ornaments', 'सोने के कई आभूषण'),
  kr([5], 'asp', ['Me'], 'an emerald ornament', 'पन्ने का आभूषण'),
  kr([5], 'asp', ['Ju'], 'a gold ornament set with stones', 'रत्न जड़ा सोने का आभूषण'),
  kr([5], 'asp', ['Ve'], 'gold', 'सोना'),
  kr([5], 'asp', ['Sa'], 'a pearl necklace', 'मोतियों का हार'),
  kr([9, 12], 'none', [], 'artifacts, an animal, gold, gems and jewellery', 'कलाकृतियाँ, पशु, सोना, रत्न और आभूषण'),
  kr([9, 12], 'in', ['Su'], 'gold or a weapon', 'सोना या शस्त्र'),
  kr([9, 12], 'in', ['Ma'], 'armour, ivory and the like', 'कवच, हाथीदाँत आदि'),
  kr([9, 12], 'in', ['Sa'], 'a treasure', 'खज़ाना'),
  kr([9, 12], 'in', ['Ra'], 'the thief is an old woman or a servant', 'चोर वृद्ध स्त्री या नौकर है'),
  kr([10, 11], 'none', [], 'gold, ornaments, garments, iron', 'सोना, आभूषण, वस्त्र, लोहा'),
  kr([10, 11], 'in', ['Me', 'Sa'], 'a liquid', 'कोई तरल पदार्थ'),
  kr([10, 11], 'in', ['Sa', 'Ve'], 'utensils', 'बर्तन'),
  kr([10, 11], 'in', ['Sa'], 'iron', 'लोहा'),
  kr([10, 11], 'in', ['Mo'], 'a diamond', 'हीरा'),
  kr([10, 11], 'in', ['Me'], 'a jar set with diamonds', 'हीरे जड़ा पात्र'),
  kr([10, 11], 'in', ['Ve'], 'scents', 'सुगंध'),
  kr([10, 11], 'in', ['Ma'], 'sealing wax', 'लाख (सीलिंग वैक्स)'),
  kr([10, 11], 'in', ['Su'], 'gold', 'सोना'),
]
const KR_MOON_DREK: T[] = [t('a government servant is the thief', 'सरकारी कर्मचारी चोर है'), t('a woman is the thief', 'कोई स्त्री चोर है'), t('an artist is the thief', 'कोई कलाकार चोर है')]
/** Most rows shown in one Krishneeyam item. */
const KR_MAX = 4

/** Time of the event from the Sun's house in the cast chart (class method). */
const SUN_TIME: Record<number, T> = {
  1: t('around sunrise', 'सूर्योदय के आसपास'), 12: t('early morning, soon after sunrise', 'सुबह जल्दी, सूर्योदय के बाद'), 11: t('mid-morning', 'दोपहर से पहले'),
  10: t('around midday', 'मध्याह्न के आसपास'), 9: t('early afternoon', 'दोपहर बाद'), 8: t('late afternoon, before sunset', 'दोपहर बाद देर से, सूर्यास्त से पहले'),
  7: t('around sunset', 'सूर्यास्त के आसपास'), 6: t('early evening', 'शाम को'), 5: t('late evening', 'देर शाम'),
  4: t('around midnight', 'मध्यरात्रि के आसपास'), 3: t('after midnight', 'मध्यरात्रि के बाद'), 2: t('before dawn', 'भोर से पहले'),
}
/** The thief from the D3 Lagna lord (class method). */
const D3_THIEF: Partial<Record<GrahaId, T>> = {
  Ma: t('a mature or middle-aged man in old clothes', 'पुराने कपड़ों में परिपक्व या अधेड़ पुरुष'),
  Sa: t('a mature or middle-aged man in old clothes, often of the labour class', 'पुराने कपड़ों में परिपक्व या अधेड़ पुरुष, प्रायः श्रमिक वर्ग'),
  Me: t('a young person, quick on the feet', 'युवा व्यक्ति, फुर्तीला'),
  Ju: t('an elder, responsible-looking person', 'बड़ी उम्र का, ज़िम्मेदार दिखने वाला व्यक्ति'),
}
const drekSign = (sign: Rashi, deg: number): Rashi => nth(sign, deg < 10 ? 1 : deg < 20 ? 5 : 9)
const signKind = (r: Rashi): MookKind => ([1, 5, 8].includes(r) ? 'dhatu' : [3, 6, 10, 11].includes(r) ? 'mula' : 'jeeva')

// ── Reading ───────────────────────────────────────────────────

export function readTheft(c: TheftChart, lang: EngineLang = 'en'): TheftReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const asc = c.ascRashi
  const ascLon = ((c.ascDegree % 360) + 360) % 360
  const ascDeg = ascLon % 30
  const navLagna = navamshaSign(ascLon)
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const seven = nine.filter(g => TAJIKA_SEVEN.includes(g.id))
  const house = (g: GrahaData) => houseFrom(asc, g.rashi)
  const sunG = G.get('Su'), moonG = G.get('Mo')
  const elong = sunG && moonG ? Math.min(Math.abs(moonG.lonSidereal - sunG.lonSidereal), 360 - Math.abs(moonG.lonSidereal - sunG.lonSidereal)) : 180
  /** Natural malefics, plus Mercury joined by a malefic and a dark Moon (within 72° of the Sun). */
  const isMal = (x: GrahaData): boolean => MALEFIC.has(x.id) || (x.id === 'Me' && nine.some(y => y.rashi === x.rashi && MALEFIC.has(y.id))) || (x.id === 'Mo' && elong < 72)
  const isBen = (x: GrahaData) => !isMal(x)
  const lordH = (h: number) => lordOf(nth(asc, h))
  const gl = (h: number) => G.get(lordH(h))
  const strength = (g: GrahaData) => mookStrength(g, asc, c.d9?.[g.id])
  const aspectsSign = (g: GrahaData, sign: Rashi) => hasParasharaAspect(g.rashi, g.id, sign)
  const onSign = (sign: Rashi, except?: GrahaId) => nine.filter(x => x.id !== except && (x.rashi === sign || aspectsSign(x, sign)))
  const pac = (a: GrahaData, b: GrahaData) => a.id !== b.id && (a.rashi === b.rashi || aspectsSign(a, b.rashi) || aspectsSign(b, a.rashi) || (lordOf(a.rashi) === b.id && lordOf(b.rashi) === a.id))
  const link = (a?: GrahaData, b?: GrahaData) => (a && b && a.id !== b.id && TAJIKA_SEVEN.includes(a.id) && TAJIKA_SEVEN.includes(b.id) ? tajikaLink(a, b) : null)
  const ith = (a?: GrahaData, b?: GrahaData) => link(a, b)?.type === 'ithasala'
  const ish = (a?: GrahaData, b?: GrahaData) => link(a, b)?.type === 'ishrafa'
  const malInf = (g: GrahaData) => onSign(g.rashi, g.id).filter(x => isMal(x))
  const benInf = (g: GrahaData) => onSign(g.rashi, g.id).filter(x => isBen(x))
  const inH = (h: number) => nine.filter(g => house(g) === h)
  const groups: TheftGroup[] = []
  const group = (id: TheftGroupId, title: T) => { const g: TheftGroup = { id, title: P(title, lang), items: [] }; groups.push(g); return g.items }

  const ll = gl(1), l2 = gl(2), l4 = gl(4), l7 = gl(7), l8 = gl(8), l10 = gl(10), l12 = gl(12)
  const mo = G.get('Mo'), su = G.get('Su'), ma = G.get('Ma'), sa = G.get('Sa'), ju = G.get('Ju')
  const hL = (g?: GrahaData) => (g ? house(g) : 0)
  const hN = (h: number) => L(`house ${h}`, `भाव ${h}`)

  // ── 1. Is this a theft query? ──
  const q = group('query', t('Is it a theft query?', 'क्या यह चोरी का प्रश्न है?'))
  const qa = (id: string, en: string, h: string) => q.push({ id, tone: 'bad', text: L(en, h) })
  if (ll && DUSTHANA.includes(hL(ll))) qa('ll-dusthana', `Lagna lord ${N(ll.id, lang)} in ${hN(hL(ll))}: a missing article.`, `लग्नेश ${N(ll.id, lang)} ${hN(hL(ll))} में: खोई वस्तु।`)
  if (l7 && DUSTHANA.includes(hL(l7))) qa('l7-dusthana', `7th lord ${N(l7.id, lang)} in ${hN(hL(l7))}: a missing article.`, `सप्तमेश ${N(l7.id, lang)} ${hN(hL(l7))} में: खोई वस्तु।`)
  if (sa && [7, 8, 12].includes(hL(sa))) qa('sa-chor', `Saturn in ${hN(hL(sa))}: a chora praśna by the classics.`, `शनि ${hN(hL(sa))} में: शास्त्रों के अनुसार चोर प्रश्न।`)
  const jupOn = (g: GrahaData) => !!ju && (ju.rashi === g.rashi || aspectsSign(ju, g.rashi))
  if ([2, 4, 5, 7].includes(asc)) {
    const hits = [ma, sa].filter((g): g is GrahaData => !!g && DUSTHANA.includes(house(g)) && !jupOn(g))
    if (hits.length) qa('bhattotpala', `${S(asc, lang)} Lagna with ${list(hits.map(g => g.id), lang)} in a dusthana, free of Jupiter (Bhattotpala): theft.`, `${S(asc, lang)} लग्न, ${list(hits.map(g => g.id), lang)} त्रिक में, गुरु के प्रभाव से मुक्त (भट्टोत्पल): चोरी।`)
  }
  const dl = [6, 8, 12].map(gl).filter((g): g is GrahaData => !!g)
  if (dl.length === 3 && (dl.every(g => KENDRA.includes(house(g))) || new Set(dl.map(g => g.rashi)).size === 1)) qa('dusthana-lords', 'Lords of 6, 8 and 12 in kendras or together.', '6, 8, 12 के स्वामी केंद्र में या एक साथ।')
  const ms7 = [ma, sa].filter((g): g is GrahaData => !!g && house(g) === 7)
  if (ms7.length) qa('ms-7', `${list(ms7.map(g => g.id), lang)} in the 7th.`, `${list(ms7.map(g => g.id), lang)} सातवें भाव में।`)
  if (l7 && (l7.id === 'Ma' || l7.id === 'Sa') && DUSTHANA.includes(hL(l7))) qa('l7-malefic-dusthana', `7th lord is ${N(l7.id, lang)}, in a dusthana.`, `सप्तमेश ${N(l7.id, lang)} त्रिक भाव में।`)
  if (l2 && l12 && hL(l2) === 6 && hL(l12) === 6) qa('l2-l12-6', '2nd and 12th lords in the 6th.', 'द्वितीयेश और द्वादशेश छठे भाव में।')
  if (l7 && l12 && (hL(l7) === 12 || hL(l12) === 7 || (KENDRA.includes(hL(l7)) && KENDRA.includes(hL(l12))))) qa('l7-l12', '7th lord in the 12th, 12th lord in the 7th, or both in kendras.', 'सप्तमेश बारहवें में, द्वादशेश सातवें में, या दोनों केंद्र में।')
  const kendra6 = nine.filter(g => [1, 4, 6, 7, 10].includes(house(g)))
  if (kendra6.length && kendra6.every(g => [4, 8, 12].includes(c.d9?.[g.id] ?? 0)) && inH(10).some(g => isMal(g))) qa('watery-navamsha', 'Planets in kendras and the 6th in Cancer, Scorpio or Pisces navamsha, a malefic in the 10th.', 'केंद्र और छठे के ग्रह कर्क, वृश्चिक या मीन नवांश में, दसवें में पाप ग्रह।')
  const theftSigns = q.length
  // Class method: the Moon in the 12th shows what the querist came about, not the theft itself; not tallied.
  if (mo && hL(mo) === 12) q.push({ id: 'moon-12', tone: 'neutral', text: L('Moon in the 12th: the querist has come about a loss (class method).', 'चंद्र बारहवें में: प्रश्नकर्ता किसी हानि के बारे में पूछने आया है (कक्षा विधि)।') })
  if (!theftSigns) q.push({ id: 'none', tone: 'neutral', text: L('No classical theft combination. Confirm the matter from the Mook tab; when recovery is likely these combinations often do not show.', 'कोई शास्त्रीय चोरी योग नहीं। विषय मूक टैब से पुष्ट करें; जब वस्तु मिलनी हो तब ये योग प्रायः नहीं दिखते।') })

  // ── Chorgraha ──
  const choraSet = new Map<GrahaId, GrahaData>()
  if (l7) choraSet.set(l7.id, l7)
  for (const g of nine) if (KENDRA.includes(house(g)) || house(g) === 11) choraSet.set(g.id, g)
  const chorgrahas = [...choraSet.keys()]
  const ranked = [...choraSet.values()].filter(g => g.id !== 'Ra' && g.id !== 'Ke').sort((a, b) => strength(b) - strength(a))
  const chorgraha = ranked[0]?.id ?? l7?.id ?? 'Sa'
  const chora = G.get(chorgraha)

  // ── 2. Stolen or only misplaced? ──
  const st = group('status', t('Stolen or only misplaced?', 'चोरी हुई या केवल कहीं रखी है?'))
  let misplaced = 0
  const mp = (id: string, en: string, h: string, tone: TheftTone = 'good') => { misplaced++; st.push({ id, tone, text: L(en, h) }) }
  const ownOnLagna = nine.filter(g => aspectsSign(g, asc) && (lordOf(g.rashi) === g.id || (c.d9?.[g.id] != null && lordOf(c.d9[g.id]!) === g.id)))
  if (ownOnLagna.length) mp('own-aspect', `${list(ownOnLagna.map(g => g.id), lang)}, in own sign or navamsha, aspects the Lagna: misplaced, not stolen.`, `${list(ownOnLagna.map(g => g.id), lang)} स्वराशि या स्वनवांश में होकर लग्न को देखता है: चोरी नहीं, कहीं रखी है।`)
  if (l4 && (hL(l4) === 1 || (mo && hL(mo) === 1 && aspectsSign(l4, mo.rashi)))) mp('l4-lagna', `4th lord ${N(l4.id, lang)} in the Lagna, or the Moon there aspected by it: found at the expected place.`, `चतुर्थेश ${N(l4.id, lang)} लग्न में, या लग्नस्थ चंद्र पर उसकी दृष्टि: अपेक्षित स्थान पर मिलेगी।`)
  const sunTiryak = !!su && [4, 8, 12].includes(hL(su))
  if (mo && ma && hL(mo) === 1 && hL(ma) === 7) {
    if (sunTiryak) st.push({ id: 'mo1-ma7-broken', tone: 'bad', text: L('Moon in the Lagna, Mars in the 7th, and the Sun in 4, 8 or 12: the thief broke a wall, chain or roof.', 'लग्न में चंद्र, सातवें में मंगल, और सूर्य 4, 8 या 12 में: चोर ने दीवार, ज़ंजीर या छत तोड़ी।') })
    else mp('mo1-ma7', 'Moon in the Lagna aspected by Mars from the 7th: not stolen, only misplaced.', 'लग्न में चंद्र पर सातवें से मंगल की दृष्टि: चोरी नहीं, केवल कहीं रखी है।')
  }
  if (mo && ma && sa && hL(mo) === 1 && hL(ma) === 11 && hL(sa) === 11) mp('dropped', 'Moon in the Lagna, Mars and Saturn in the 11th: not stolen but dropped, and it will not be found.', 'लग्न में चंद्र, ग्यारहवें में मंगल और शनि: चोरी नहीं, गिर गई, और नहीं मिलेगी।', 'bad')
  if (l2 && chora && l2.id !== chora.id && pac(l2, chora)) mp('l2-chora', `2nd lord ${N(l2.id, lang)} and the chorgraha ${N(chora.id, lang)} are linked: misplaced.`, `द्वितीयेश ${N(l2.id, lang)} और चोरग्रह ${N(chora.id, lang)} संबंधित: कहीं रखी है।`)
  if (l7 && hL(l7) === 11) mp('l7-11', '7th lord, a chorgraha, in the 11th: misplaced.', 'सप्तमेश (चोरग्रह) ग्यारहवें में: कहीं रखी है।')
  if (ll && l7 && ll.id !== l7.id && ((lordOf(ll.rashi) === l7.id && lordOf(l7.rashi) === ll.id) || ith(ll, l7))) mp('ll-l7', 'Exchange or ithsala between the Lagna lord and 7th lord: found at the expected place.', 'लग्नेश और सप्तमेश में परिवर्तन या इत्थशाल: अपेक्षित स्थान पर मिलेगी।')
  if (mo && PRISHTODAYA.includes(mo.rashi)) {
    if (sa && aspectsSign(sa, mo.rashi)) st.push({ id: 'mo-high', tone: 'neutral', text: L('Moon in a prishtodaya sign aspected by Saturn: if misplaced, it lies at a higher place.', 'पृष्ठोदय राशि में चंद्र पर शनि की दृष्टि: रखी हो तो ऊँचे स्थान पर।') })
    if (ma && aspectsSign(ma, mo.rashi)) st.push({ id: 'mo-eye', tone: 'neutral', text: L('Moon in a prishtodaya sign aspected by Mars: if misplaced, it lies at eye level.', 'पृष्ठोदय राशि में चंद्र पर मंगल की दृष्टि: रखी हो तो आँखों की ऊँचाई पर।') })
  }
  const status: TheftReading['status'] = misplaced > theftSigns ? 'misplaced' : theftSigns > 0 && (misplaced === 0 || theftSigns >= misplaced + 2) ? 'stolen' : 'unclear'
  if (!st.length) st.push({ id: 'none', tone: 'neutral', text: L('No sign of a merely misplaced article.', 'केवल कहीं रखी वस्तु का कोई संकेत नहीं।') })

  // ── 3. The article ──
  const ar = group('article', t('The article', 'वस्तु'))
  const lagnaKind: MookKind = [1, 5, 8].includes(asc) ? 'dhatu' : [3, 6, 10, 11].includes(asc) ? 'mula' : 'jeeva'
  const tally = readMook({ ascRashi: asc, ascDegree: c.ascDegree, grahas: c.grahas, ...(c.d9 ? { d9: c.d9 } : {}) }).tally
  const others = (Object.entries(tally) as [MookKind, number][]).sort((a, b) => b[1] - a[1])[0][0]
  if (others !== lagnaKind) ar.push({ id: 'combo', text: L(`Lagna shows ${P(KIND_T[lagnaKind], lang)}, the other tests ${P(KIND_T[others], lang)}: ${COMBO[`${lagnaKind}-${others}`].en}.`, `लग्न ${P(KIND_T[lagnaKind], lang)}, अन्य परीक्षण ${P(KIND_T[others], lang)}: ${COMBO[`${lagnaKind}-${others}`].hi}।`) })
  else ar.push({ id: 'kind', text: L(`Lagna and the other tests agree: ${P(KIND_T[lagnaKind], lang)}.`, `लग्न और अन्य परीक्षण सहमत: ${P(KIND_T[lagnaKind], lang)}।`) })
  const inLagna = inH(1).sort((a, b) => strength(b) - strength(a))
  const aspLagna = nine.filter(g => house(g) !== 1 && aspectsSign(g, asc)).sort((a, b) => strength(b) - strength(a))
  const lagnaPlanet = inLagna[0] ?? aspLagna[0]
  if (lagnaPlanet && (lagnaKind === 'dhatu' || others === 'dhatu')) ar.push({ id: 'dhatu-planet', text: L(`${N(lagnaPlanet.id, lang)} ${inLagna[0] ? 'in' : 'aspecting'} the Lagna, with dhatu: ${DHATU_PLANET[lagnaPlanet.id]?.en}.`, `${N(lagnaPlanet.id, lang)} लग्न ${inLagna[0] ? 'में' : 'पर दृष्टि'}, धातु के साथ: ${DHATU_PLANET[lagnaPlanet.id]?.hi}।`) })
  else if (lagnaPlanet) ar.push({ id: 'lagna-planet', text: L(`${N(lagnaPlanet.id, lang)} ${inLagna[0] ? 'in' : 'aspecting'} the Lagna gives the article its nature and shape (see Mook → Mushti).`, `${N(lagnaPlanet.id, lang)} लग्न ${inLagna[0] ? 'में' : 'पर दृष्टि'}: वस्तु का स्वभाव और आकार (मूक → मुष्टि देखें)।`) })
  else ar.push({ id: 'lagna-planet', text: L(`No planet in or aspecting the Lagna; read the Lagna lord ${ll ? N(ll.id, lang) : ''} and the sign.`, `लग्न में या उस पर कोई ग्रह नहीं; लग्नेश ${ll ? N(ll.id, lang) : ''} और राशि देखें।`) })
  const south = (c.latitude ?? 28) < -15
  const near = Math.abs(c.latitude ?? 28) < 15
  const sizeSign = south ? nth(asc, 7) : asc
  const size = near
    ? ([1, 6, 7, 12].includes(asc) ? 0 : [2, 5, 8, 11].includes(asc) ? 1 : 2)
    : ([1, 2, 11, 12].includes(sizeSign) ? 0 : [3, 10].includes(sizeSign) ? 1 : 2)
  const SIZE: T[] = [t('small (short ascension)', 'छोटी (अल्प उदय)'), t('medium (medium ascension)', 'मध्यम (मध्य उदय)'), t('large (long ascension)', 'बड़ी (दीर्घ उदय)')]
  ar.push({ id: 'size', text: L(`Size: ${SIZE[size].en}${near ? ', equator table' : south ? ', southern latitudes' : ''}.`, `आकार: ${SIZE[size].hi}${near ? ', विषुवत तालिका' : south ? ', दक्षिणी अक्षांश' : ''}।`) })
  const lagnaStrong = !!ll && strength(ll) >= 1
  const colourSign = ll && c.d9?.[ll.id] && !lagnaStrong ? navLagna : asc
  ar.push({ id: 'colour', text: L(`Colour: ${COLOUR[asc - 1].en} (${S(asc, lang)} rising); navamsha Lagna ${S(navLagna, lang)} gives ${COLOUR[navLagna - 1].en}. Take the stronger${colourSign === navLagna ? ', here the navamsha' : ''}.`, `रंग: ${COLOUR[asc - 1].hi} (${S(asc, lang)} उदित); नवांश लग्न ${S(navLagna, lang)} से ${COLOUR[navLagna - 1].hi}। बली को लें${colourSign === navLagna ? ', यहाँ नवांश' : ''}।`) })
  const saOnLagna = !!sa && (hL(sa) === 1 || aspectsSign(sa, asc))
  if (!lagnaStrong || saOnLagna) ar.push({ id: 'old', tone: 'neutral', text: L(`${saOnLagna ? 'Saturn on the Lagna' : 'A weak Lagna lord'}: the article is old or worn${saOnLagna ? ', perhaps with a hole (a ring, a bangle)' : ''}.`, `${saOnLagna ? 'लग्न पर शनि' : 'निर्बल लग्नेश'}: वस्तु पुरानी या घिसी${saOnLagna ? ', संभवतः छेद वाली (अँगूठी, चूड़ी)' : ''}।`) })
  else ar.push({ id: 'solid', tone: 'neutral', text: L('A strong Lagna lord: the article is strong and solid.', 'बली लग्नेश: वस्तु मज़बूत और ठोस।') })
  const llNav = ll ? c.d9?.[ll.id] : undefined
  if (ll && llNav) {
    const dear = llNav === ll.rashi || lordOf(llNav) === ll.id || EXALT[ll.id] === llNav
    const cheap = DEBIL[ll.id] === llNav || [6, 8, 12].includes(houseFrom(navLagna, llNav))
    if (dear) ar.push({ id: 'costly', tone: 'neutral', text: L('Lagna lord vargottama, own or exalted in navamsha: an expensive article.', 'लग्नेश वर्गोत्तम, नवांश में स्वराशि या उच्च: मूल्यवान वस्तु।') })
    else if (cheap) ar.push({ id: 'cheap', tone: 'neutral', text: L('Lagna lord debilitated or in 6, 8, 12 of the navamsha: not expensive.', 'लग्नेश नवांश में नीच या 6, 8, 12 में: सस्ती वस्तु।') })
  }
  const navLord = G.get(lordOf(navLagna))
  if (navLord) ar.push({ id: 'touch', tone: 'neutral', text: L(`Navamsha Lagna lord ${N(navLord.id, lang)} is ${strength(navLord) >= 1 ? 'strong: hard' : 'weak: soft'} to the touch (Shatpanchasika).`, `नवांश लग्नेश ${N(navLord.id, lang)} ${strength(navLord) >= 1 ? 'बली: छूने में कठोर' : 'निर्बल: छूने में कोमल'} (षट्पंचाशिका)।`) })
  const nk = signKind(navLagna)
  ar.push({ id: 'nav-kind', tone: 'neutral', text: L(`Navamsha Lagna ${S(navLagna, lang)} shows ${P(KIND_T[nk], lang)}: check it against what the querist says was lost.`, `नवांश लग्न ${S(navLagna, lang)} ${P(KIND_T[nk], lang)} दिखाता है: प्रश्नकर्ता की बताई वस्तु से मिलाएँ।`) })
  const l11 = gl(11)
  if (l11 && ((ll && l11.id !== ll.id && l11.rashi === ll.rashi) || (l2 && l11.id !== l2.id && l11.rashi === l2.rashi) || (ll && l2 && l11.id === l2.id && l2.rashi === ll.rashi))) ar.push({ id: 'many-items', tone: 'neutral', text: L(`11th lord ${N(l11.id, lang)} joins the Lagna or 2nd lord: more than one article (cash with several pieces, say).`, `एकादशेश ${N(l11.id, lang)} लग्नेश या द्वितीयेश के साथ: एक से अधिक वस्तुएँ (जैसे नकद के साथ कई गहने)।`) })

  // Krishneeyam (pp. 233–235). With nothing on the Lagna, the book (Illustrations 1 and 4) reads the planets that
  // touch it indirectly: the Lagna lord, its sign lord and planets aspecting it, against the 'aspecting' rows.
  {
    const rows = KRISHNEEYAM.filter(r => r.signs.includes(asc))
    const inSet = new Set(inLagna.map(g => g.id)), aspSet = new Set(aspLagna.map(g => g.id))
    const has = (set: Set<GrahaId>, r: KrRow) => r.planets.every(p => set.has(p))
    const bySize = (a: KrRow, b: KrRow) => b.planets.length - a.planets.length
    const touched = inSet.size + aspSet.size > 0
    let hits = rows.filter(r => (r.mode === 'in' && has(inSet, r)) || (r.mode === 'asp' && has(aspSet, r)) || (r.mode === 'none' && !touched)).sort(bySize)
    let indirect: GrahaId[] = []
    if (!touched && ll) {
      const disp = G.get(lordOf(ll.rashi))
      const set = new Set<GrahaId>([ll.id, ...(disp ? [disp.id] : []), ...nine.filter(g => g.id !== ll.id && aspectsSign(g, ll.rashi)).map(g => g.id)])
      indirect = [...set]
      const mode = rows.some(r => r.mode === 'asp') ? 'asp' : 'in'
      hits = [...hits, ...rows.filter(r => r.mode === mode && has(set, r)).sort(bySize)]
    }
    const extra: T[] = []
    if ([1, 8].includes(asc) && mo && hL(mo) === 1) extra.push(KR_MOON_DREK[Math.min(2, Math.floor(mo.degree / 10))])
    if (asc === 1 && ju && ma && ju.rashi === 4 && ma.rashi === 10) extra.push(t('a pot of ornaments and wealth, not to be found', 'आभूषणों और धन का घड़ा, नहीं मिलेगा'))
    if ([10, 11].includes(asc) && mo && mo.rashi === 2) extra.push(t('an exalted Moon: a woman of high standing is the thief', 'उच्च चंद्र: प्रतिष्ठित स्त्री चोर है'))
    const parts = [...hits.slice(0, KR_MAX).map(r => r.text), ...extra]
    if (parts.length) {
      const via = indirect.length
        ? L(`nothing on the Lagna, so through the Lagna lord ${list(indirect, lang)}`, `लग्न पर कोई ग्रह नहीं, अतः लग्नेश के माध्यम से ${list(indirect, lang)}`)
        : L(`${S(asc, lang)} Lagna`, `${S(asc, lang)} लग्न`)
      ar.push({ id: 'krishneeyam', tone: 'neutral', text: L(`Krishneeyam (${via}): ${parts.map(p => p.en).join('; ')}. Old-era indications, for research.`, `कृष्णीयम् (${via}): ${parts.map(p => p.hi).join('; ')}। पुराने युग के संकेत, शोध हेतु।`) })
    }
  }

  // ── 4. The theft ──
  const th = group('theft', t('The theft', 'चोरी'))
  th.push({ id: 'time', text: asc === 12
    ? L('Pisces rising, strong by day and night: at sunrise or sunset (sandhi).', 'मीन उदित, दिन-रात दोनों में बली: सूर्योदय या सूर्यास्त (संधि) पर।')
    : NOCTURNAL.includes(asc)
      ? L(`${S(asc, lang)} is a night sign: the theft was at night.`, `${S(asc, lang)} रात्रि राशि: चोरी रात में हुई।`)
      : L(`${S(asc, lang)} is a day sign: the theft was by day.`, `${S(asc, lang)} दिवा राशि: चोरी दिन में हुई।`) })
  th.push({ id: 'chorgraha', text: L(`Chorgrahas: ${list(chorgrahas, lang)} (7th lord, kendra and 11th-house planets). Strongest: ${N(chorgraha, lang)}.`, `चोरग्रह: ${list(chorgrahas, lang)} (सप्तमेश, केंद्र और ग्यारहवें के ग्रह)। सबसे बली: ${N(chorgraha, lang)}।`) })
  let thieves: TheftReading['thieves'] = 'one'
  if (l7) {
    thieves = [4, 8, 12].includes(l7.rashi) ? 'many' : [2, 3, 11].includes(l7.rashi) ? 'accomplice' : 'one'
    const TXT = { one: t('one person', 'एक व्यक्ति'), many: t('more than one person', 'एक से अधिक व्यक्ति'), accomplice: t('one thief with an accomplice', 'एक चोर, एक सहयोगी के साथ') }
    th.push({ id: 'count', text: L(`7th lord in ${S(l7.rashi, lang)}: ${TXT[thieves].en}.`, `सप्तमेश ${S(l7.rashi, lang)} में: ${TXT[thieves].hi}।`) })
  }
  const entryBy = l7 ?? chora
  if (entryBy && ENTRY[entryBy.id]) th.push({ id: 'entry', text: L(`Entry by ${N(entryBy.id, lang)} (7th lord): ${ENTRY[entryBy.id]!.en}.`, `प्रवेश, ${N(entryBy.id, lang)} (सप्तमेश) से: ${ENTRY[entryBy.id]!.hi}।`) })
  if (l7) {
    const on7 = new Set<GrahaId>([l7.id, ...inH(7).map(g => g.id), ...nine.filter(g => g.id !== l7.id && aspectsSign(g, l7.rashi)).map(g => g.id)])
    for (const p of on7) if (SEVENTH_MODE[p]) th.push({ id: `mode-${p}`, text: L(`${N(p, lang)} as or on the 7th lord, or in the 7th: ${SEVENTH_MODE[p]!.en}.`, `${N(p, lang)} सप्तमेश के रूप में, उस पर, या सातवें में: ${SEVENTH_MODE[p]!.hi}।`) })
    if (ll && isMal(l7) && ll.id !== l7.id && aspectsSign(ll, l7.rashi)) th.push({ id: 'public', text: L('Malefic 7th lord aspected by the Lagna lord: done in public.', 'पाप सप्तमेश पर लग्नेश की दृष्टि: सबके सामने हुई।') })
  }
  if (ll && su && houseFrom(su.rashi, ll.rashi) === 8) th.push({ id: 'public-sun', text: L('Lagna lord 8th from the Sun: done in public.', 'लग्नेश सूर्य से आठवें: सबके सामने हुई।') })
  if (mo && hL(mo) === 6) {
    th.push({ id: 'enmity', tone: 'bad', text: L('Moon in the 6th: done out of enmity or revenge, so by someone who knows the querist.', 'चंद्र छठे में: शत्रुता या बदले की भावना से हुई, अतः किसी परिचित ने की।') })
    if (ju && (hL(ju) === 6 || aspectsSign(ju, nth(asc, 6)))) th.push({ id: 'dacoity', tone: 'bad', text: L('Moon in the 6th with Jupiter on the 6th: an open robbery in daylight, by force, not a quiet theft. Jupiter saved the querist from worse.', 'चंद्र छठे में और छठे पर गुरु: चुपचाप चोरी नहीं, दिन-दहाड़े खुली डकैती, बलपूर्वक। गुरु ने प्रश्नकर्ता को बड़े नुकसान से बचाया।') })
  }
  if (su) th.push({ id: 'time-sun', tone: 'neutral', text: L(`Sun in ${hN(house(su))}: if the chart is cast near the event, ${SUN_TIME[house(su)].en} (class method; confirm with the querist).`, `सूर्य ${hN(house(su))} में: यदि कुंडली घटना के निकट बनी हो, तो ${SUN_TIME[house(su)].hi} (कक्षा विधि; प्रश्नकर्ता से पुष्टि करें)।`) })

  // ── 5. The thief ──
  const tf = group('thief', t('The thief', 'चोर'))
  const sexVotes = { m: 0, f: 0, n: 0 }
  const vote = (g: GrahaId) => { if (MALE.has(g)) sexVotes.m++; else if (FEMALE.has(g)) sexVotes.f++; else sexVotes.n++ }
  if (l7) {
    vote(l7.id)
    if (l7.rashi % 2 === 1) sexVotes.m++; else sexVotes.f++
    if (nth(asc, 7) % 2 === 1) sexVotes.m++; else sexVotes.f++
    for (const g of inH(7)) if (g.id !== l7.id) vote(g.id)
    for (const g of nine) if (g.id !== l7.id && house(g) !== 7 && (g.rashi === l7.rashi || aspectsSign(g, l7.rashi))) vote(g.id)
  }
  const navOdd = navLagna % 2 === 1
  const sex: TheftReading['sex'] = sexVotes.m > sexVotes.f ? 'male' : sexVotes.f > sexVotes.m ? 'female' : sexVotes.n && thieves === 'many' ? 'both' : 'unclear'
  const SEX = { male: t('male', 'पुरुष'), female: t('female', 'स्त्री'), both: t('men and women', 'पुरुष और स्त्री'), unclear: t('not clear', 'स्पष्ट नहीं') }
  tf.push({ id: 'sex', text: L(`Sex from the 7th lord, its sign, the 7th and planets on the 7th lord: ${sexVotes.m} male, ${sexVotes.f} female, ${sexVotes.n} neutral, so ${SEX[sex].en}. Navamsha Lagna ${S(navLagna, lang)} is ${navOdd ? 'odd: male' : 'even: female'} (Shatpanchasika).`, `सप्तमेश, उसकी राशि, सप्तम भाव और सप्तमेश पर ग्रहों से लिंग: ${sexVotes.m} पुरुष, ${sexVotes.f} स्त्री, ${sexVotes.n} नपुंसक, अतः ${SEX[sex].hi}। नवांश लग्न ${S(navLagna, lang)} ${navOdd ? 'विषम: पुरुष' : 'सम: स्त्री'} (षट्पंचाशिका)।`) })
  if (AGE_PLANET[chorgraha]) tf.push({ id: 'age-planet', text: L(`Age from the chorgraha ${N(chorgraha, lang)}: ${AGE_PLANET[chorgraha]!.en}.`, `चोरग्रह ${N(chorgraha, lang)} से आयु: ${AGE_PLANET[chorgraha]!.hi}।`) })
  if (su) {
    const h = house(su), n = ((1 - h + 12) % 12) + 1
    const band = h === 1 || h >= 10 ? t('a child', 'बालक') : h >= 7 ? t('young to adult', 'युवा से वयस्क') : h >= 4 ? t('adult to old', 'वयस्क से वृद्ध') : t('very old', 'बहुत वृद्ध')
    tf.push({ id: 'age-sun', text: L(`Sun in ${hN(h)}: ${band.en}; by the author's count, about ${n * 6} years.`, `सूर्य ${hN(h)} में: ${band.hi}; लेखक की गणना से लगभग ${n * 6} वर्ष।`) })
  }
  if (l7 && SEVENTH_LORD_ID[l7.id]) tf.push({ id: 'l7-id', text: L(`7th lord ${N(l7.id, lang)}: ${SEVENTH_LORD_ID[l7.id]!.en}.`, `सप्तमेश ${N(l7.id, lang)}: ${SEVENTH_LORD_ID[l7.id]!.hi}।`) })
  if (l7 && [3, 12].includes(hL(l7))) tf.push({ id: 'l7-servant', text: L('7th lord in the 3rd or 12th: a servant.', 'सप्तमेश तीसरे या बारहवें: नौकर।') })
  if (l7 && (lordOf(l7.rashi) === l7.id || EXALT[l7.id] === l7.rashi)) tf.push({ id: 'l7-prominent', text: L('7th lord exalted or in own sign: a professional or prominent person.', 'सप्तमेश उच्च या स्वराशि: पेशेवर या प्रतिष्ठित व्यक्ति।') })
  const looksBy = inH(7).filter(g => FEATURES[g.id]).sort((a, b) => strength(b) - strength(a))[0] ?? (FEATURES[chorgraha] ? chora : undefined)
  if (looksBy) tf.push({ id: 'looks', text: L(`Looks, from ${N(looksBy.id, lang)} ${house(looksBy) === 7 ? 'in the 7th' : '(strongest chorgraha)'}: ${FEATURES[looksBy.id]!.en}.`, `रूप, ${N(looksBy.id, lang)} ${house(looksBy) === 7 ? 'सातवें में' : '(सबसे बली चोरग्रह)'} से: ${FEATURES[looksBy.id]!.hi}।`) })
  if (navLord) tf.push({ id: 'build', text: L(`Build from the navamsha Lagna lord ${N(navLord.id, lang)}.`, `डील-डौल नवांश लग्नेश ${N(navLord.id, lang)} से।`) })
  if (CLOTHES[chorgraha]) tf.push({ id: 'clothes', text: L(`Clothes, from ${N(chorgraha, lang)}: ${CLOTHES[chorgraha]!.en}.`, `वस्त्र, ${N(chorgraha, lang)} से: ${CLOTHES[chorgraha]!.hi}।`) })
  if (ll && VARNA[ll.id]) tf.push({ id: 'varna', tone: 'neutral', text: L(`Varna from the Lagna lord ${N(ll.id, lang)} (classical): ${VARNA[ll.id]!.en}.`, `लग्नेश ${N(ll.id, lang)} से वर्ण (शास्त्रीय): ${VARNA[ll.id]!.hi}।`) })
  // Class method: the 3rd lord (insider) against the 6th lord (outsider).
  const l3 = gl(3), l6 = gl(6)
  let party: TheftReading['party'] = 'unclear'
  if (l3 && l6) {
    const s3 = strength(l3), s6 = strength(l6), ma6 = !!ma && hL(ma) === 6
    party = ma6 || (l3.id !== l6.id && s6 > s3) ? 'outsider' : l3.id !== l6.id && s3 > s6 ? 'insider' : 'unclear'
    const why = L(`3rd lord ${N(l3.id, lang)} (${s3}) against 6th lord ${N(l6.id, lang)} (${s6})${ma6 ? ', Mars in the 6th' : ''}`, `तृतीयेश ${N(l3.id, lang)} (${s3}) बनाम षष्ठेश ${N(l6.id, lang)} (${s6})${ma6 ? ', मंगल छठे में' : ''}`)
    tf.push({ id: 'party', tone: 'mixed', text: party === 'insider'
      ? L(`${why}: an insider, someone of the household, a close relative, a child or the house servant.`, `${why}: घर का व्यक्ति, परिवार का सदस्य, निकट संबंधी, बच्चा या घरेलू नौकर।`)
      : party === 'outsider'
        ? L(`${why}: an outsider, a stranger who came briefly and vanished, or an employee (not a house servant).`, `${why}: बाहरी व्यक्ति, अजनबी जो थोड़ी देर आया और गायब हो गया, या कर्मचारी (घरेलू नौकर नहीं)।`)
        : L(`${why}: insider or outsider is not clear; weigh the 7th lord.`, `${why}: घर का या बाहर का, स्पष्ट नहीं; सप्तमेश देखें।`) })
  }
  if (mo) tf.push({ id: 'moon-who', tone: 'neutral', text: MOVABLE.includes(mo.rashi)
    ? L(`Moon in movable ${S(mo.rashi, lang)}: an outsider.`, `चंद्र चर राशि ${S(mo.rashi, lang)} में: बाहरी व्यक्ति।`)
    : FIXED.includes(mo.rashi)
      ? L(`Moon in fixed ${S(mo.rashi, lang)}: someone inside the family.`, `चंद्र स्थिर राशि ${S(mo.rashi, lang)} में: परिवार के भीतर का व्यक्ति।`)
      : L(`Moon in dual ${S(mo.rashi, lang)}: someone living nearby.`, `चंद्र द्विस्वभाव राशि ${S(mo.rashi, lang)} में: पास रहने वाला व्यक्ति।`) })
  const d3Lagna = drekSign(asc, ascDeg), d3Lord = lordOf(d3Lagna)
  tf.push({ id: 'd3-lagna', text: L(`D3 Lagna ${S(d3Lagna, lang)}, lord ${N(d3Lord, lang)}: ${D3_THIEF[d3Lord]?.en ?? 'read the thief from its significations'}.`, `द्रेष्काण लग्न ${S(d3Lagna, lang)}, स्वामी ${N(d3Lord, lang)}: ${D3_THIEF[d3Lord]?.hi ?? 'उसके कारकत्व से चोर पढ़ें'}।`) })
  const d3On = nine.filter(g => { const d = drekSign(g.rashi, g.degree); return d === d3Lagna || hasParasharaAspect(d, g.id, d3Lagna) })
  if (d3On.length) tf.push({ id: 'd3-on-lagna', tone: 'neutral', text: L(`On the D3 Lagna: ${list(d3On.map(g => g.id), lang)}. Confirm in D3 what D1 shows.`, `द्रेष्काण लग्न पर: ${list(d3On.map(g => g.id), lang)}। जन्म कुंडली की बात द्रेष्काण में पुष्ट करें।`) })
  if (l7) { const d = drekSign(l7.rashi, l7.degree); tf.push({ id: 'd3-l7', tone: 'neutral', text: L(`7th lord ${N(l7.id, lang)} falls in D3 ${S(d, lang)} (lord ${N(lordOf(d), lang)}): read the thief from here too.`, `सप्तमेश ${N(l7.id, lang)} द्रेष्काण में ${S(d, lang)} (स्वामी ${N(lordOf(d), lang)}): चोर यहाँ से भी पढ़ें।`) }) }
  if (ll && hL(ll) === 8 && [l6, l7].some(g => g && g.id !== ll.id && g.rashi === ll.rashi)) tf.push({ id: 'hidden-record', tone: 'bad', text: L('6th or 7th lord with the Lagna lord in the 8th: the thief has a hidden criminal past.', 'छठे या सातवें का स्वामी लग्नेश के साथ आठवें में: चोर का छिपा आपराधिक अतीत।') })
  // Who
  const fixedNav = FIXED.includes(navLagna)
  tf.push({ id: 'who-sign', text: MOVABLE.includes(asc)
    ? L(`Movable Lagna: an outsider${fixedNav ? ' (but the navamsha is fixed: a family member)' : ''}.`, `चर लग्न: बाहरी व्यक्ति${fixedNav ? ' (पर नवांश स्थिर: परिवार का सदस्य)' : ''}।`)
    : FIXED.includes(asc)
      ? L('Fixed Lagna: a member of the family.', 'स्थिर लग्न: परिवार का सदस्य।')
      : L(`Dual Lagna: someone who visits the house now and then${fixedNav ? ' (navamsha fixed: a family member)' : ''}.`, `द्विस्वभाव लग्न: घर में आने-जाने वाला व्यक्ति${fixedNav ? ' (नवांश स्थिर: परिवार का सदस्य)' : ''}।`) })
  // Class method: a fixed Lagna with a fixed navamsha, or a vargottama Lagna, keeps it close and in the family.
  if (asc === navLagna || (FIXED.includes(asc) && fixedNav)) tf.push({ id: 'vargottama', tone: 'neutral', text: asc === navLagna
    ? L(`Vargottama Lagna (${S(asc, lang)} in both D1 and D9): it has not gone far; likely taken within the family.`, `वर्गोत्तम लग्न (${S(asc, lang)} राशि और नवांश दोनों में): वस्तु दूर नहीं गई; संभवतः परिवार के भीतर से ली गई।`)
    : L('Fixed Lagna with a fixed navamsha: it has not gone far; likely taken within the family.', 'स्थिर लग्न और स्थिर नवांश: वस्तु दूर नहीं गई; संभवतः परिवार के भीतर से ली गई।') })
  const suAsp = !!su && aspectsSign(su, asc), moAsp = !!mo && aspectsSign(mo, asc)
  if (suAsp && moAsp) tf.push({ id: 'sun-moon', text: L('Sun and Moon both aspect the Lagna: a family member.', 'सूर्य और चंद्र दोनों लग्न को देखते हैं: परिवार का सदस्य।') })
  else if (suAsp || moAsp) tf.push({ id: 'sun-moon', text: L(`Only the ${suAsp ? 'Sun' : 'Moon'} aspects the Lagna: a neighbour, or one staying with someone influential.`, `केवल ${suAsp ? 'सूर्य' : 'चंद्र'} लग्न को देखता है: पड़ोसी, या किसी प्रभावशाली के साथ रहने वाला।`) })
  if (ll && l7 && ll.id !== l7.id && hL(ll) === 1 && hL(l7) === 1) tf.push({ id: 'll-l7-lagna', text: L('Lagna lord and 7th lord together in the Lagna: a family member.', 'लग्नेश और सप्तमेश लग्न में साथ: परिवार का सदस्य।') })
  if (l7 && c.d9?.[l7.id] && lordOf(c.d9[l7.id]!) === l7.id) tf.push({ id: 'l7-own-nav', text: L('7th lord in its own navamsha: someone of the household.', 'सप्तमेश स्वनवांश में: घर का ही व्यक्ति।') })
  if (ish(l7, ma)) tf.push({ id: 'l7-ma-ishraf', tone: 'bad', text: L('Ishraf between the 7th lord and Mars: caught and convicted before.', 'सप्तमेश और मंगल में ईसराफ़: पहले भी पकड़ा और दंडित हुआ।') })
  if (ju && sa && aspectsSign(sa, ju.rashi)) tf.push({ id: 'notorious', tone: 'bad', text: L('Saturn aspects Jupiter: a notorious thief with a criminal record.', 'गुरु पर शनि की दृष्टि: आपराधिक इतिहास वाला कुख्यात चोर।') })
  const on7h = (g?: GrahaData) => !!g && (house(g) === 7 || aspectsSign(g, nth(asc, 7)))
  if (on7h(mo) && on7h(G.get('Ve'))) tf.push({ id: 'first-time', text: L('Moon and Venus on the 7th: a first offence, no record.', 'सातवें पर चंद्र और शुक्र: पहला अपराध, कोई रिकॉर्ड नहीं।') })
  if ((on7h(mo) && on7h(G.get('Me'))) || (mo && sa && (sa.rashi === mo.rashi || aspectsSign(sa, mo.rashi)))) tf.push({ id: 'hypocrite', tone: 'bad', text: L('Moon and Mercury on the 7th, or Saturn on the Moon: a cheat, an impostor.', 'सातवें पर चंद्र और बुध, या चंद्र पर शनि: धोखेबाज़, ठग।') })
  if (ish(ll, l7) || ish(mo, l7)) tf.push({ id: 'suspect-past', tone: 'bad', text: L('Lagna lord or Moon in ishraf with the 7th lord: the suspect has stolen before.', 'लग्नेश या चंद्र का सप्तमेश से ईसराफ़: संदिग्ध पहले भी चोरी कर चुका है।') })
  if (mo) {
    const linked = seven.filter(g => g.id !== 'Mo' && (ith(mo, g) || g.rashi === mo.rashi || aspectsSign(g, mo.rashi)))
    const bad = linked.filter(g => isMal(g)), good = linked.filter(g => isBen(g))
    if (bad.length > good.length) tf.push({ id: 'suspect', tone: 'bad', text: L(`Moon linked to malefics (${list(bad.map(g => g.id), lang)}): the person suspected is the thief.`, `चंद्र पाप ग्रहों (${list(bad.map(g => g.id), lang)}) से जुड़ा: संदिग्ध ही चोर है।`) })
    else if (good.length > bad.length) tf.push({ id: 'suspect', tone: 'good', text: L(`Moon linked to benefics (${list(good.map(g => g.id), lang)}): the person suspected is innocent.`, `चंद्र शुभ ग्रहों (${list(good.map(g => g.id), lang)}) से जुड़ा: संदिग्ध निर्दोष है।`) })
    if (hL(mo) === 1 && strength(mo) >= 1 && !inH(7).some(g => g.id !== 'Su')) tf.push({ id: 'full-moon', text: L('A strong Moon in the Lagna, no planet in the 7th but the Sun: an outsider.', 'लग्न में बली चंद्र, सातवें में सूर्य के सिवा कोई नहीं: बाहरी व्यक्ति।') })
  }
  if (l7 && SEVENTH_LORD_HOUSE[hL(l7)]) {
    const under = malInf(l7).length > 0
    tf.push({ id: 'l7-house', tone: under ? 'bad' : 'mixed', text: L(`7th lord in ${hN(hL(l7))}: ${SEVENTH_LORD_HOUSE[hL(l7)].en}${under ? '' : ' (holds only under malefic influence, absent here)'}.`, `सप्तमेश ${hN(hL(l7))} में: ${SEVENTH_LORD_HOUSE[hL(l7)].hi}${under ? '' : ' (पाप प्रभाव में ही लागू, यहाँ नहीं)'}।`) })
  }
  // Family relation from debilitation signs on 1, 7, 10.
  const debIn = nine.filter(g => DEBIL[g.id] != null && [1, 7, 10].some(h => nth(asc, h) === DEBIL[g.id]))
  if (debIn.length) {
    const pick = debIn.filter(g => KENDRA.includes(house(g))).sort((a, b) => strength(b) - strength(a))[0]
      ?? debIn.find(g => house(g) === 7 || (l7 && pac(g, l7)))
    if (pick && RELATION[pick.id]) tf.push({ id: 'relation', tone: 'mixed', text: L(`If a family member: ${N(pick.id, lang)}'s debilitation sign is on the 1st, 7th or 10th, so ${RELATION[pick.id]!.en}. Confirm with the punya saham.`, `यदि परिवार का सदस्य: ${N(pick.id, lang)} की नीच राशि 1, 7 या 10 पर है, अतः ${RELATION[pick.id]!.hi}। पुण्य सहम से पुष्टि करें।`) })
  }
  if (mo && su) {
    const day = c.isDay ?? true
    const [a, b] = day ? [mo.lonSidereal, su.lonSidereal] : [su.lonSidereal, mo.lonSidereal]
    const between = ((ascLon - b + 360) % 360) < ((a - b + 360) % 360)
    const ps = (((a - b + ascLon + (between ? 0 : 30)) % 360) + 360) % 360
    const psSign = (Math.floor(ps / 30) + 1) as Rashi
    const psBad = nine.filter(g => isMal(g) && (g.rashi === psSign || aspectsSign(g, psSign)))
    tf.push({ id: 'punya', tone: psBad.length ? 'bad' : 'good', text: L(`Punya saham ${S(psSign, lang)} ${Math.floor(ps % 30)}°, ${hN(houseFrom(asc, psSign))}; ${psBad.length ? `under ${list(psBad.map(g => g.id), lang)}, so a family finding stands` : 'free of malefics, so a family finding is not confirmed'}.`, `पुण्य सहम ${S(psSign, lang)} ${Math.floor(ps % 30)}°, ${hN(houseFrom(asc, psSign))}; ${psBad.length ? `${list(psBad.map(g => g.id), lang)} के प्रभाव में, अतः परिवार वाला निष्कर्ष पुष्ट` : 'पाप प्रभाव से मुक्त, अतः परिवार वाला निष्कर्ष पुष्ट नहीं'}।`) })
  }
  // Exalted/own planet in 1, 7, 10: accomplice
  const acc = nine.filter(g => [1, 7, 10].includes(house(g)) && (EXALT[g.id] === g.rashi || lordOf(g.rashi) === g.id))
  if (acc.length) tf.push({ id: 'accomplice', text: L(`${list(acc.map(g => g.id), lang)} exalted or own in a kendra (1, 7, 10): its significations show the accomplice.`, `${list(acc.map(g => g.id), lang)} केंद्र (1, 7, 10) में उच्च या स्वराशि: उसके कारकत्व सहयोगी बताते हैं।`) })
  if (l7) {
    const h = hL(l7)
    tf.push({ id: 'thief-where', text: KENDRA.includes(h)
      ? L('7th lord in a kendra: the thief is still at or near the scene.', 'सप्तमेश केंद्र में: चोर अभी घटना-स्थल पर या पास है।')
      : h === 3 ? L('7th lord in the 3rd: has left town but is close by.', 'सप्तमेश तीसरे में: नगर छोड़ गया पर पास ही है।')
        : h === 9 ? L('7th lord in the 9th: has fled far away.', 'सप्तमेश नौवें में: दूर भाग गया।')
          : L('7th lord outside the kendras: the thief has run away.', 'सप्तमेश केंद्र से बाहर: चोर भाग गया।') })
  }

  // ── 6. Where is the article ──
  const wh = group('where', t('Where is the article?', 'वस्तु कहाँ है?'))
  const kendraP = nine.filter(g => KENDRA.includes(house(g)) && DIRECTION[g.id]).sort((a, b) => strength(b) - strength(a))
  if (kendraP[0]) wh.push({ id: 'direction', text: L(`Direction: ${DIRECTION[kendraP[0].id]!.en}, from ${N(kendraP[0].id, lang)}, the strongest planet in a kendra.`, `दिशा: ${DIRECTION[kendraP[0].id]!.hi}, केंद्र के सबसे बली ग्रह ${N(kendraP[0].id, lang)} से।`) })
  else wh.push({ id: 'direction', text: L(`No planet in a kendra; direction from the Lagna sign: ${SIGN_DIRECTION[(asc - 1) % 4].en}.`, `केंद्र में कोई ग्रह नहीं; लग्न राशि से दिशा: ${SIGN_DIRECTION[(asc - 1) % 4].hi}।`) })
  const lagnaNakLord = nakshatraLord(Math.floor(ascLon / (360 / 27)))
  if (DIRECTION[lagnaNakLord]) wh.push({ id: 'direction-nak', tone: 'neutral', text: L(`Lagna nakshatra lord ${N(lagnaNakLord, lang)} points ${DIRECTION[lagnaNakLord]!.en}.`, `लग्न नक्षत्र स्वामी ${N(lagnaNakLord, lang)}: ${DIRECTION[lagnaNakLord]!.hi}।`) })
  const nav = navamshaInSign(ascDeg)
  const reach = MOVABLE.includes(asc) ? t('it has gone far', 'दूर चली गई') : FIXED.includes(asc) ? t('it is close by', 'पास ही है') : t('it is at a middle distance', 'मध्यम दूरी पर है')
  wh.push({ id: 'distance', text: L(`${S(asc, lang)} rising: ${reach.en}. Lagna in navamsha ${nav}: ${nav <= 5 ? 'within about 13 km (one yojana)' : `about ${(nav - 5) * 13} km away`}.`, `${S(asc, lang)} उदित: ${reach.hi}। लग्न ${nav}वें नवांश में: ${nav <= 5 ? 'लगभग 13 किमी (एक योजन) के भीतर' : `लगभग ${(nav - 5) * 13} किमी दूर`}।`) })
  wh.push({ id: 'place-sign', text: L(`Place from ${S(asc, lang)}: ${SIGN_PLACE[asc - 1].en}.`, `${S(asc, lang)} से स्थान: ${SIGN_PLACE[asc - 1].hi}।`) })
  for (const g of [...inLagna, ...aspLagna].filter(g => PLANET_PLACE[g.id]).slice(0, 2)) {
    const parts = PLANET_PLACE[g.id]!
    const part = parts[Math.min(parts.length - 1, Math.floor(ascDeg / (30 / parts.length)))]
    wh.push({ id: `place-${g.id}`, text: L(`${N(g.id, lang)} ${house(g) === 1 ? 'in' : 'aspecting'} the Lagna${parts.length > 1 ? `, its part of the sign` : ''}: ${part.en}.`, `${N(g.id, lang)} लग्न ${house(g) === 1 ? 'में' : 'पर दृष्टि'}${parts.length > 1 ? ', राशि का उसका भाग' : ''}: ${part.hi}।`) })
  }
  if (mo) {
    const onMo = nine.filter(g => g.id !== 'Mo' && MOON_ASPECT[g.id] && aspectsSign(g, mo.rashi))
    if (onMo.length) for (const g of onMo) wh.push({ id: `moon-${g.id}`, text: L(`${N(g.id, lang)} aspects the Moon: ${MOON_ASPECT[g.id]!.en}.`, `चंद्र पर ${N(g.id, lang)} की दृष्टि: ${MOON_ASPECT[g.id]!.hi}।`) })
    else wh.push({ id: 'moon-none', text: L(`Nothing aspects the Moon: hidden in a container of ${P(KIND_T[lagnaKind], lang)}.`, `चंद्र पर कोई दृष्टि नहीं: ${P(KIND_T[lagnaKind], lang)} के पात्र में छिपी।`) })
  }
  const drek = ascDeg < 10 ? 0 : ascDeg < 20 ? 1 : 2
  wh.push({ id: 'drekkana', text: L(`Drekkana ${drek + 1} rising: ${DREKKANA_PLACE[drek].en}.`, `${drek + 1}वाँ द्रेष्काण उदित: ${DREKKANA_PLACE[drek].hi}।`) })
  const fourth = inH(4).filter(g => FOURTH_PLACE[g.id]).sort((a, b) => strength(b) - strength(a))[0] ?? l4
  if (fourth && FOURTH_PLACE[fourth.id]) wh.push({ id: 'fourth', text: L(`${N(fourth.id, lang)} ${house(fourth) === 4 ? 'in the 4th' : 'as 4th lord'}: ${FOURTH_PLACE[fourth.id]!.en}.`, `${N(fourth.id, lang)} ${house(fourth) === 4 ? 'चौथे में' : 'चतुर्थेश के रूप में'}: ${FOURTH_PLACE[fourth.id]!.hi}।`) })
  const s4 = nth(asc, 4)
  wh.push({ id: 'fourth-element', text: L(`4th sign ${S(s4, lang)}: ${ELEMENT_PLACE[(s4 - 1) % 4].en}.`, `चौथी राशि ${S(s4, lang)}: ${ELEMENT_PLACE[(s4 - 1) % 4].hi}।`) })
  if (l2 && ([3, 9].includes(hL(l2)) || ith(l2, gl(3)) || ith(l2, gl(9))) && (MOVABLE.includes(asc) || (mo && MOVABLE.includes(mo.rashi)))) wh.push({ id: 'removed', tone: 'bad', text: L('2nd lord in or in ithsala with the 3rd or 9th, with a movable Lagna or Moon: the property has been carried away.', '2रा स्वामी 3 या 9 में या उनसे इत्थशाल, चर लग्न या चंद्र: संपत्ति दूर ले जाई गई।') })

  const arudha = c.arudhaRashi ?? calcArudha(asc, nine.map(g => ({ id: g.id, rashi: g.rashi })), { applyExceptions: true })
  wh.push({ id: 'arudha', text: MOVABLE.includes(arudha)
    ? L(`Arudha ${S(arudha, lang)}, movable: it has gone far, in a vehicle or still on the move.`, `आरूढ़ ${S(arudha, lang)}, चर: दूर चली गई, किसी वाहन में या अभी चल रही है।`)
    : FIXED.includes(arudha)
      ? L(`Arudha ${S(arudha, lang)}, fixed: kept at one place, a home, a shop or a fixed spot.`, `आरूढ़ ${S(arudha, lang)}, स्थिर: एक ही जगह रखी, घर, दुकान या कोई तय स्थान।`)
      : L(`Arudha ${S(arudha, lang)}, dual: not far, at a neighbour's, a nearby shop or with an acquaintance.`, `आरूढ़ ${S(arudha, lang)}, द्विस्वभाव: दूर नहीं, पड़ोसी के घर, पास की दुकान या किसी परिचित के पास।`) })
  if (FIXED.includes(asc) && !FIXED.includes(arudha) && mo && FIXED.includes(mo.rashi)) wh.push({ id: 'arudha-area', tone: 'neutral', text: L('Fixed Lagna and Moon with a moving Arudha: still in the same area, moving about, but not at home.', 'स्थिर लग्न और चंद्र, पर चर आरूढ़: उसी इलाके में घूम रही है, पर घर में नहीं।') })

  // ── 7. Recovery ──
  const rc = group('recovery', t('Will it be recovered?', 'क्या वस्तु मिलेगी?'))
  let pro = 0, con = 0, lostForever = false
  // Weight 2: the rules the author treats as decisive.
  const yes = (id: string, en: string, h: string, w = 1) => { pro += w; rc.push({ id, tone: 'good', text: L(en, h) }) }
  const no = (id: string, en: string, h: string, w = 1) => { con += w; rc.push({ id, tone: 'bad', text: L(en, h) }) }
  if (SHIRSHODAYA.includes(asc) && MOVABLE.includes(asc)) yes('shirsho-movable', 'Shirshodaya and movable Lagna.', 'शीर्षोदय और चर लग्न।')
  else if (SHIRSHODAYA.includes(asc) && !FIXED.includes(asc)) yes('shirsho', 'Shirshodaya Lagna.', 'शीर्षोदय लग्न।')
  if (PRISHTODAYA.includes(asc)) no('prishto', 'Prishtodaya Lagna: the wish is not fulfilled.', 'पृष्ठोदय लग्न: इच्छा पूरी नहीं होती।')
  if (FIXED.includes(asc)) no('fixed', 'Fixed Lagna: the status quo continues.', 'स्थिर लग्न: यथास्थिति बनी रहती है।', 2)
  const kt = nine.filter(g => [1, 4, 5, 7, 9, 10].includes(house(g)))
  const kb = kt.filter(g => isBen(g)).length, km = kt.filter(g => isMal(g)).length
  if (kb > km) yes('kendra-benefic', 'Benefics outnumber malefics in kendras and trikonas.', 'केंद्र-त्रिकोण में शुभ ग्रह पाप से अधिक।')
  else if (km > kb) no('kendra-malefic', 'Malefics predominate in kendras and trikonas.', 'केंद्र-त्रिकोण में पाप ग्रहों की प्रधानता।')
  if (ll && l7 && hL(ll) === 7 && hL(l7) === 1) yes('ll7-l71', 'Lagna lord in the 7th and 7th lord in the Lagna.', 'लग्नेश सातवें और सप्तमेश लग्न में।', 2)
  if (ll && l7 && hL(ll) === 7 && hL(l7) !== 1 && !pac(l7, ll) && l7.rashi !== asc && !aspectsSign(l7, asc)) no('ll7-alone', 'Lagna lord in the 7th, but the 7th lord has no tie to the Lagna or Lagna lord.', 'लग्नेश सातवें में, पर सप्तमेश का लग्न या लग्नेश से संबंध नहीं।')
  const benOn = (g?: GrahaData) => (g ? benInf(g).filter(x => x.id !== g.id).length > 0 || seven.some(x => isBen(x) && ith(g, x)) : false)
  if (benOn(ll) || benOn(mo)) yes('benefic-ll-mo', 'Lagna lord or Moon joined, aspected or in ithsala with benefics.', 'लग्नेश या चंद्र शुभ ग्रहों से युत, दृष्ट या इत्थशाल में।')
  const lagnaTie = (g?: GrahaData) => !!g && (hL(g) === 1 || hL(g) === 2 || aspectsSign(g, asc) || aspectsSign(g, nth(asc, 2)))
  const noTie = !lagnaTie(ll) && !lagnaTie(mo) && !(ll && mo && ith(ll, mo))
  if (ll && (aspectsSign(ll, asc) || aspectsSign(ll, nth(asc, 2)))) yes('ll-aspect', 'Lagna lord aspects the Lagna or the 2nd.', 'लग्नेश लग्न या दूसरे भाव को देखता है।')
  // The broader 'no-tie' rule below already covers this; count it once.
  else if (ll && hL(ll) !== 1 && !noTie) no('ll-no-aspect', 'Lagna lord does not aspect the Lagna or the 2nd.', 'लग्नेश लग्न या दूसरे भाव को नहीं देखता।')
  const s12 = nine.filter(g => house(g) === 12), s2 = nine.filter(g => house(g) === 2)
  const lagnaMal = nine.filter(g => isMal(g) && house(g) !== 1 && aspectsSign(g, asc))
  const lagnaBen = nine.filter(g => isBen(g) && house(g) !== 1 && aspectsSign(g, asc))
  if (s12.length && s2.length && [...s12, ...s2].every(g => isBen(g))) yes('shubha-kartari', 'Lagna hemmed by benefics (shubha kartari).', 'लग्न शुभ ग्रहों से घिरा (शुभ कर्तरी)।')
  if (s12.length && s2.length && [...s12, ...s2].every(g => isMal(g))) no('papa-kartari', 'Lagna hemmed by malefics (papa kartari).', 'लग्न पाप ग्रहों से घिरा (पाप कर्तरी)।')
  if (lagnaBen.length > lagnaMal.length) yes('lagna-benefic', `Benefics aspect the Lagna (${list(lagnaBen.map(g => g.id), lang)}).`, `लग्न पर शुभ दृष्टि (${list(lagnaBen.map(g => g.id), lang)})।`)
  else if (lagnaMal.length > lagnaBen.length) no('lagna-malefic', `Malefics aspect the Lagna (${list(lagnaMal.map(g => g.id), lang)}).`, `लग्न पर पाप दृष्टि (${list(lagnaMal.map(g => g.id), lang)})।`)
  if (mo) {
    const mlord = G.get(lordOf(mo.rashi))
    if (mlord && mlord.id !== 'Mo' && aspectsSign(mlord, mo.rashi)) yes('moon-lord', 'The Moon\'s sign lord aspects the Moon.', 'चंद्र राशि का स्वामी चंद्र को देखता है।')
    if (hL(mo) === 7 && benInf(mo).length) yes('moon-7', 'Moon in the 7th under benefic influence.', 'चंद्र सातवें में शुभ प्रभाव में।')
  }
  if (l2 && ((ll && (ith(ll, l2) || (ll.id !== l2.id && ll.rashi === l2.rashi && !ish(ll, l2)))) || (mo && (ith(mo, l2) || (mo.rashi === l2.rashi && !ish(mo, l2)))))) yes('l2-link', 'Lagna lord or Moon in ithsala with, or joined to, the 2nd lord.', 'लग्नेश या चंद्र का द्वितीयेश से इत्थशाल या युति।')
  if (noTie) no('no-tie', 'Neither the Lagna lord nor the Moon touches the Lagna or the 2nd.', 'न लग्नेश न चंद्र, लग्न या दूसरे भाव से जुड़ता।')
  // The strength of the Lagna lord and Moon must favour the querist.
  if (ll && [6, 8, 12].includes(hL(ll))) no('weak-ll', `Lagna lord ${N(ll.id, lang)} in ${hN(hL(ll))}, a house of loss.`, `लग्नेश ${N(ll.id, lang)} ${hN(hL(ll))} में, हानि का भाव।`)
  if (mo && [6, 8, 12].includes(hL(mo))) no('weak-mo', `Moon in ${hN(hL(mo))}, a house of loss.`, `चंद्र ${hN(hL(mo))} में, हानि का भाव।`)
  if (l8 && [7, 8].includes(hL(l8))) no('l8-78', `8th lord in ${hN(hL(l8))}: permanent loss.`, `अष्टमेश ${hN(hL(l8))} में: स्थायी हानि।`, 2)
  if (l2 && [7, 8].includes(hL(l2))) no('l2-78', `2nd lord in ${hN(hL(l2))}: the querist's wealth has gone to the thief.`, `द्वितीयेश ${hN(hL(l2))} में: प्रश्नकर्ता का धन चोर के पास गया।`, 2)
  if (l8 && hL(l8) === 2 && !benInf(l8).length) no('l8-2', '8th lord in the 2nd without benefic help.', 'अष्टमेश दूसरे में, शुभ सहायता के बिना।')
  if (su && mo && hL(su) === 1 && hL(mo) === 7) no('su1-mo7', 'Sun in the Lagna, Moon in the 7th.', 'सूर्य लग्न में, चंद्र सातवें में।')
  const lum = [su, mo].filter((g): g is GrahaData => !!g && [1, 2, 3].includes(house(g)))
  if (lum.length) no('lum-123', `${list(lum.map(g => g.id), lang)} in the 1st, 2nd or 3rd.`, `${list(lum.map(g => g.id), lang)} पहले, दूसरे या तीसरे में।`)
  if ([su, mo].some(g => g && house(g) === 4)) yes('lum-4', 'Sun or Moon in the 4th improves the chances.', 'सूर्य या चंद्र चौथे में: संभावना बढ़ती है।')
  if (l2 && [2, 4].includes(hL(l2))) yes('l2-24', `2nd lord in ${hN(hL(l2))}.`, `द्वितीयेश ${hN(hL(l2))} में।`)
  if (inH(4).some(g => isMal(g)) || nine.some(g => isMal(g) && house(g) !== 4 && aspectsSign(g, s4) && g.id !== 'Su')) no('malefic-4', 'Malefic influence on the 4th, the stolen property.', 'चौथे (चोरी की वस्तु) पर पाप प्रभाव।')
  if (ll && l7 && ll.id !== l7.id && ith(ll, l7) && !(hL(ll) === 7 && hL(l7) === 1)) yes('ll-l7-ith', 'Ithsala between the Lagna lord and 7th lord.', 'लग्नेश और सप्तमेश में इत्थशाल।', 2)
  if (l7 && hL(l7) === 1) {
    if (l7.isRetro) no('l7-retro-1', '7th lord retrograde in the Lagna: not recovered, though it is at the very place.', 'सप्तमेश वक्री होकर लग्न में: वहीं होकर भी नहीं मिलेगी।', 2)
    else yes('l7-1', '7th lord in the Lagna: the thief himself returns it.', 'सप्तमेश लग्न में: चोर स्वयं लौटाएगा।', 2)
  }
  if (l8 && hL(l8) === 1) yes('l8-1', '8th lord (the thief\'s wealth) in the Lagna: the thief returns it.', 'अष्टमेश (चोर का धन) लग्न में: चोर लौटाएगा।', 2)
  if (ll && l10 && ll.id !== l10.id && (pac(ll, l10) || ith(ll, l10))) yes('police', 'Lagna lord and 10th lord linked: recovered with police help.', 'लग्नेश और दशमेश संबंधित: पुलिस की सहायता से मिलेगी।')
  if (l10 && l8 && l10.id !== l8.id && ith(l10, l8)) no('police-thief', '10th lord in ithsala with the 8th lord: the police favour the thief.', 'दशमेश का अष्टमेश से इत्थशाल: पुलिस चोर का पक्ष लेती है।')
  const moJu = [mo, ju].filter((g): g is GrahaData => !!g && ([4, 7, 8, 10].includes(house(g)) || [4, 7, 8, 10].some(h => lordH(h) === g.id)))
  if (moJu.length) yes('mo-ju', `${list(moJu.map(g => g.id), lang)} owns or occupies the 4th, 7th, 8th or 10th.`, `${list(moJu.map(g => g.id), lang)} 4, 7, 8 या 10 का स्वामी या उसमें स्थित।`)
  if (ith(l2, gl(9)) || ith(l4, gl(11))) yes('l2-l9', '2nd lord in ithsala with the 9th lord, or 4th lord with the 11th lord.', 'द्वितीयेश का नवमेश से, या चतुर्थेश का एकादशेश से इत्थशाल।')
  const ben11 = inH(11).filter(g => isBen(g) && strength(g) >= 1)
  if (ben11.length) yes('ben-11', `Strong benefic ${list(ben11.map(g => g.id), lang)} in the 11th.`, `ग्यारहवें में बली शुभ ${list(ben11.map(g => g.id), lang)}।`)
  if (ith(l2, l8)) no('l2-l8', '2nd lord in ithsala with the 8th lord (some say recovery; the author found loss).', 'द्वितीयेश का अष्टमेश से इत्थशाल (कुछ के अनुसार प्राप्ति; लेखक ने हानि पाई)।')
  if (ith(l7, l8)) no('l7-l8', 'Ithsala between the 7th and 8th lords: permanent loss.', 'सप्तमेश और अष्टमेश में इत्थशाल: स्थायी हानि।', 2)
  if (ma && [7, 8].includes(hL(ma))) no('mars-78', `Mars in ${hN(hL(ma))}: it has changed hands.`, `मंगल ${hN(hL(ma))} में: वस्तु हाथ बदल चुकी।`)
  const ra = G.get('Ra')
  if (ra && su && hL(ra) === 1 && hL(su) === 8) no('ra1-su8', 'Rahu in the Lagna and Sun in the 8th.', 'राहु लग्न में और सूर्य आठवें में।')
  if (navLord && (DEBIL[navLord.id] === navLord.rashi || house(navLord) === 7)) {
    lostForever = true
    no('nav-lord', `Navamsha Lagna lord ${N(navLord.id, lang)} is ${DEBIL[navLord.id] === navLord.rashi ? 'debilitated' : ''}${DEBIL[navLord.id] === navLord.rashi && house(navLord) === 7 ? ' and ' : ''}${house(navLord) === 7 ? 'in the 7th' : ''}: lost for ever.`, `नवांश लग्नेश ${N(navLord.id, lang)} ${DEBIL[navLord.id] === navLord.rashi ? 'नीच' : ''}${DEBIL[navLord.id] === navLord.rashi && house(navLord) === 7 ? ' और ' : ''}${house(navLord) === 7 ? 'सातवें में' : ''}: सदा के लिए खो गई।`)
  }
  // Class method: the 2nd–8th tie takes it away; the 4th–11th tie keeps it safe.
  const tie = (a?: GrahaData, b?: GrahaData) => !!a && !!b && a.id !== b.id && (pac(a, b) || ith(a, b))
  const l2l8 = !!l2 && (hL(l2) === 8 || ith(l2, l8))
  const l8Strong = !!l8 && strength(l8) >= 1
  if (ll && l2 && ll.id !== l2.id && hL(ll) === 8 && hL(l2) === 8) no('ll-l2-8', 'Lagna lord and 2nd lord both in the 8th: the goods are gone.', 'लग्नेश और द्वितीयेश दोनों आठवें में: वस्तु जा चुकी।', 2)
  const debil211 = [...new Map([l2, l11].filter((g): g is GrahaData => !!g && DEBIL[g.id] === g.rashi).map(g => [g.id, g])).values()]
  if (debil211.length) no('l2-l11-debil', `${list(debil211.map(g => g.id), lang)} debilitated as 2nd or 11th lord: the gain is spoilt.`, `${list(debil211.map(g => g.id), lang)} द्वितीयेश या एकादशेश होकर नीच: लाभ बिगड़ा।`)
  if (l2l8 && tie(l4, l11) && !l8Strong) yes('intact-4-11', '2nd lord tied to the 8th, but the 4th and 11th lords are linked: the article is still intact and may come back.', 'द्वितीयेश का आठवें से संबंध, पर चतुर्थेश और एकादशेश जुड़े: वस्तु अभी सुरक्षित है और मिल सकती है।')
  if (l2l8 && tie(l2, l11)) { pro++; rc.push({ id: 'l2-l11', tone: 'mixed', text: L('2nd lord tied to the 8th and also to the 11th lord: it has left you and is with the thief, yet may come back.', 'द्वितीयेश आठवें से और एकादशेश से भी जुड़ा: वस्तु आपसे निकलकर चोर के पास है, फिर भी लौट सकती है।') }) }
  if (l2l8 && l8Strong && tie(l4, l11)) rc.push({ id: 'insurance', tone: 'neutral', text: L('Strong 8th lord with the 4th and 11th lords linked: money may come through insurance, if insured. It needs a police report and takes 3–6 months or more.', 'बली अष्टमेश और चतुर्थेश-एकादशेश जुड़े: बीमा हो तो पैसा बीमे से मिल सकता है। इसके लिए पुलिस रिपोर्ट चाहिए और 3–6 महीने या अधिक लगते हैं।') })
  const verdict: TheftReading['recovery']['verdict'] = lostForever || con >= pro + 2 ? 'unlikely' : pro >= con + 2 ? 'likely' : 'doubtful'

  // ── 8. Will the thief be caught ──
  const ca = group('caught', t('Will the thief be caught?', 'क्या चोर पकड़ा जाएगा?'))
  if (l2?.isCombust) ca.push({ id: 'l2-combust', tone: 'mixed', text: L('2nd lord combust: the thief is caught, yet the property is not recovered.', 'द्वितीयेश अस्त: चोर पकड़ा जाता है, पर वस्तु नहीं मिलती।') })
  const moSun = mo && su ? Math.min(Math.abs(mo.lonSidereal - su.lonSidereal), 360 - Math.abs(mo.lonSidereal - su.lonSidereal)) : 99
  if (l7?.isCombust || ma?.isCombust || moSun <= 12) ca.push({ id: 'apprehended', tone: 'good', text: L(`${l7?.isCombust ? '7th lord combust' : ma?.isCombust ? 'Mars combust' : 'Moon within 12° of the Sun'}: the police will catch the thief.`, `${l7?.isCombust ? 'सप्तमेश अस्त' : ma?.isCombust ? 'मंगल अस्त' : 'चंद्र सूर्य से 12° के भीतर'}: पुलिस चोर को पकड़ेगी।`) })
  const mal7 = inH(7).filter(g => isMal(g))
  if (mal7.length) ca.push({ id: 'malefic-7', tone: 'good', text: L(`Malefic in the 7th (${list(mal7.map(g => g.id), lang)}): the police will catch the thief.`, `सातवें में पाप ग्रह (${list(mal7.map(g => g.id), lang)}): पुलिस चोर को पकड़ेगी।`) })
  const friendly = (a?: GrahaData, b?: GrahaData) => !!a && !!b && a.id !== b.id && [3, 5, 9, 11].includes(houseFrom(a.rashi, b.rashi))
  const l5 = gl(5)
  if (l10 && l5 && ll && l2 && friendly(l10, ll) && friendly(l10, l2) && friendly(l5, ll) && friendly(l5, l2)) ca.push({ id: 'caught-recovered', tone: 'good', text: L('10th and 5th lords in friendly Tajika aspect with the Lagna and 2nd lords: caught, and the property recovered.', 'दशमेश और पंचमेश का लग्नेश और द्वितीयेश से मित्र ताजिक दृष्टि: चोर पकड़ा जाएगा और वस्तु मिलेगी।') })
  if (l10 && l7 && l10.id !== l7.id && (hL(l10) === 7 || l10.rashi === l7.rashi)) ca.push({ id: 'police-futile', tone: 'bad', text: L(`10th lord ${N(l10.id, lang)} (the police) sits with the thief: a case is made, but the police achieve nothing.`, `दशमेश ${N(l10.id, lang)} (पुलिस) चोर के साथ बैठा: केस बनेगा, पर पुलिस कुछ नहीं कर पाएगी।`) })
  if (l10 && sa && l10.id !== 'Sa' && aspectsSign(sa, l10.rashi)) ca.push({ id: 'police-stalled', tone: 'bad', text: L('Saturn aspects the 10th lord: the inquiry makes no progress.', 'दशमेश पर शनि की दृष्टि: जाँच आगे नहीं बढ़ती।') })
  if (ll && l10 && ith(ll, l10) && malInf(l10).length) ca.push({ id: 'radd', tone: 'bad', text: L('Lagna lord in ithasala with a 10th lord under malefic influence (radd): the police are ineffective.', 'लग्नेश का पाप-पीड़ित दशमेश से इत्थशाल (रद्द): पुलिस निष्प्रभावी।') })
  if (!ca.length) ca.push({ id: 'none', tone: 'neutral', text: L('No combination for the thief being caught.', 'चोर के पकड़े जाने का कोई योग नहीं।') })

  return { groups, theftSigns, status, recovery: { verdict, for: pro, against: con, lostForever }, chorgraha, chorgrahas, thieves, sex, navLagna, party, arudha }
}

// ── Reference ─────────────────────────────────────────────────

export interface TheftSection { id: string; title: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface TheftSectionDef { id: string; title: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: TheftSectionDef[] = [
  {
    id: 'houses', title: t('What to see from which house', 'किस भाव से क्या देखें'),
    rows: [
      { term: t('Lagna, Moon', 'लग्न, चंद्र'), text: t('The querist, who has lost the property.', 'प्रश्नकर्ता, जिसकी वस्तु खोई।') },
      { term: t('2nd', '2रा'), text: t('The querist\'s wealth.', 'प्रश्नकर्ता का धन।') },
      { term: t('4th', '4था'), text: t('The stolen property (also the Sun and Moon).', 'चोरी की वस्तु (सूर्य और चंद्र भी)।') },
      { term: t('7th', '7वाँ'), text: t('The thief (some take the 6th or its lord).', 'चोर (कुछ छठा या उसका स्वामी लेते हैं)।') },
      { term: t('8th', '8वाँ'), text: t('The thief\'s wealth, permanent loss; the 8th lord gives the thief\'s profession.', 'चोर का धन, स्थायी हानि; अष्टमेश से चोर का व्यवसाय।') },
      { term: t('10th', '10वाँ'), text: t('The authorities, the police.', 'प्रशासन, पुलिस।') },
    ],
  },
  {
    id: 'basics', title: t('Basic principles', 'मूल सिद्धांत'),
    points: [
      t('The Lagna (or Arudha) is the pivot. A malefic sign rising, joined or aspected by malefics: not recovered.', 'लग्न (या आरूढ़) धुरी है। पाप राशि उदित, पाप ग्रहों से युत या दृष्ट: नहीं मिलेगी।'),
      t('Shirshodaya and movable Lagna, benefics in kendras and trikonas, a strong benefic in the 11th: recovered.', 'शीर्षोदय और चर लग्न, केंद्र-त्रिकोण में शुभ, ग्यारहवें में बली शुभ: मिलेगी।'),
      t('Prishtodaya and fixed Lagna: the wish is not fulfilled, the status quo continues.', 'पृष्ठोदय और स्थिर लग्न: इच्छा पूरी नहीं, यथास्थिति।'),
      t('Always weigh the strength of the Lagna, Lagna lord and Moon. Combine the rules; never read one alone.', 'लग्न, लग्नेश और चंद्र का बल सदा देखें। नियमों को मिलाकर पढ़ें; किसी एक को अकेले नहीं।'),
    ],
  },
  {
    id: 'classParty', title: t('Class method: who took it', 'कक्षा विधि: किसने लिया'),
    rows: [
      { term: t('7th', '7वाँ'), text: t('Any second person: the other party, the probable thief.', 'कोई भी दूसरा व्यक्ति: सामने वाला, संभावित चोर।') },
      { term: t('6th', '6ठा'), text: t('An outsider: a stranger who came for a while and vanished, or an employee (not a house servant). Serious theft, crime, police.', 'बाहरी व्यक्ति: अजनबी जो कुछ देर आया और गायब हुआ, या कर्मचारी (घरेलू नौकर नहीं)। गंभीर चोरी, अपराध, पुलिस।') },
      { term: t('3rd', '3रा'), text: t('An insider: the household, a close relative, children, the house servant.', 'घर का व्यक्ति: परिवार, निकट संबंधी, बच्चे, घरेलू नौकर।') },
      { term: t('Lagna sign', 'लग्न राशि'), text: t('Fixed with a strong 3rd lord: the household. Movable with a strong 6th lord: an outsider. Mars in the 6th: likely an outsider.', 'स्थिर, बली तृतीयेश: घर का। चर, बली षष्ठेश: बाहरी। मंगल छठे में: प्रायः बाहरी।') },
      { term: t('Moon sign', 'चंद्र राशि'), text: t('Movable: an outsider. Dual: someone nearby. Fixed: inside the family.', 'चर: बाहरी। द्विस्वभाव: पास रहने वाला। स्थिर: परिवार के भीतर।') },
    ],
  },
  {
    id: 'classItems', title: t('Class method: which house for which article', 'कक्षा विधि: किस वस्तु के लिए कौन सा भाव'),
    rows: [
      { term: t('Cash', 'नकद'), text: t('2nd house and its lord.', 'दूसरा भाव और उसका स्वामी।') },
      { term: t('Jewellery, gold', 'गहने, सोना'), text: t('2nd house, Venus, Sun.', 'दूसरा भाव, शुक्र, सूर्य।') },
      { term: t('Documents', 'दस्तावेज़'), text: t('Mercury, 3rd house.', 'बुध, तीसरा भाव।') },
      { term: t('Mobile, laptop', 'मोबाइल, लैपटॉप'), text: t('Mercury, 3rd house. Ask too whether bank apps on it can be misused.', 'बुध, तीसरा भाव। यह भी देखें कि उसमें बैंक ऐप का दुरुपयोग हो सकता है या नहीं।') },
      { term: t('Vehicle', 'वाहन'), text: t('4th house, Venus (sometimes Saturn).', 'चौथा भाव, शुक्र (कभी शनि)।') },
      { term: t('Pets', 'पालतू पशु'), text: t('6th and 12th houses.', 'छठा और बारहवाँ भाव।') },
      { term: t('Home, property', 'घर, संपत्ति'), text: t('4th house (encroachment too).', 'चौथा भाव (अतिक्रमण भी)।') },
      { term: t('Shop theft', 'दुकान में चोरी'), text: t('2nd, 7th and 10th houses.', 'दूसरा, सातवाँ और दसवाँ भाव।') },
    ],
  },
  {
    id: 'classPillars', title: t('Class method: Lagna, Arudha, Moon, D9, D3', 'कक्षा विधि: लग्न, आरूढ़, चंद्र, नवांश, द्रेष्काण'),
    rows: [
      { term: t('Lagna', 'लग्न'), text: t('The foundation: the querist\'s control and the chance of recovery. A weak Lagna with a strong Lagna lord still leaves hope.', 'आधार: प्रश्नकर्ता का नियंत्रण और मिलने की संभावना। निर्बल लग्न पर बली लग्नेश हो तो भी आशा है।') },
      { term: t('Arudha', 'आरूढ़'), text: t('Condition, direction, distance and the kind of place. Movable: far, in motion. Fixed: at one place. Dual: nearby, at a neighbour\'s or acquaintance\'s.', 'स्थिति, दिशा, दूरी और स्थान का प्रकार। चर: दूर, गतिमान। स्थिर: एक जगह। द्विस्वभाव: पास, पड़ोसी या परिचित के यहाँ।') },
      { term: t('Moon', 'चंद्र'), text: t('The present condition: will it stay hidden, how soon it comes out. Read its next aspects and ithasalas.', 'वर्तमान स्थिति: छिपी रहेगी या नहीं, कितनी जल्दी सामने आएगी। उसकी आगामी दृष्टि और इत्थशाल देखें।') },
      { term: t('D9', 'नवांश'), text: t('The article\'s details (dhatu, mula, jeeva): check what the querist claims was lost.', 'वस्तु का विवरण (धातु, मूल, जीव): प्रश्नकर्ता के दावे की जाँच।') },
      { term: t('D3', 'द्रेष्काण'), text: t('The thief: Mars or Saturn, a mature man in old clothes; Mercury, a young quick person. Read the 7th and its lord there.', 'चोर: मंगल या शनि, पुराने कपड़ों में परिपक्व पुरुष; बुध, युवा फुर्तीला। वहाँ सातवाँ भाव और उसका स्वामी देखें।') },
      { term: t('D1 sign', 'राशि'), text: t('Direction, place and time.', 'दिशा, स्थान और समय।') },
    ],
  },
  {
    id: 'classRecovery', title: t('Class method: will it come back', 'कक्षा विधि: क्या वस्तु लौटेगी'),
    points: [
      t('First see whether the 2nd house or lord is tied to the 8th. 2nd lord in the 8th or in ithasala with the 8th lord: probably gone (gold melted, phones sold, vehicles stripped).', 'पहले देखें कि दूसरा भाव या उसका स्वामी आठवें से जुड़ा है या नहीं। द्वितीयेश आठवें में या अष्टमेश से इत्थशाल: प्रायः गई (सोना गलाया, फ़ोन बेचा, वाहन तोड़ा)।'),
      t('A weak 2nd–8th tie with a strong 4th–11th lord tie: still intact, may be recovered.', 'कमज़ोर 2–8 संबंध, पर बली 4–11 स्वामी संबंध: अभी सुरक्षित, मिल सकती है।'),
      t('2nd lord tied to the 8th and well tied to the 11th lord: with the thief, yet may come back.', 'द्वितीयेश आठवें से और एकादशेश से अच्छे संबंध में: चोर के पास, फिर भी लौट सकती है।'),
      t('Strong 8th lord with the 4th and 11th lords linked: money through insurance, only with a police report, after 3–6 months or more.', 'बली अष्टमेश, चतुर्थेश-एकादशेश जुड़े: बीमे से पैसा, केवल पुलिस रिपोर्ट के साथ, 3–6 महीने या अधिक बाद।'),
      t('Moon in the 6th: done out of enmity, by someone known. With Jupiter on the 6th: open robbery in daylight.', 'चंद्र छठे में: शत्रुता से, किसी परिचित द्वारा। छठे पर गुरु भी हो: दिन-दहाड़े खुली डकैती।'),
      t('10th lord with the thief, or Saturn on the 10th lord: the police achieve nothing.', 'दशमेश चोर के साथ, या दशमेश पर शनि: पुलिस कुछ नहीं कर पाती।'),
    ],
  },
  {
    id: 'classQuestions', title: t('Class method: what to settle first', 'कक्षा विधि: पहले क्या तय करें'),
    points: [
      t('Is it lost, kept and forgotten, or stolen? Is the querist sure, or guessing?', 'खोई, रखकर भूले, या चोरी हुई? प्रश्नकर्ता निश्चित है या अनुमान लगा रहा है?'),
      t('Where, and how far? Will the police be needed or help?', 'कहाँ, और कितनी दूर? पुलिस की ज़रूरत होगी या मदद मिलेगी?'),
      t('Will it come back, how much of it, and by when?', 'लौटेगी या नहीं, कितनी, और कब तक?'),
      t('Digital loss counts too: stolen data, faked social IDs, a phone with bank apps. The event has happened; ask whether the money comes back.', 'डिजिटल हानि भी: चोरी हुआ डेटा, नकली सोशल आईडी, बैंक ऐप वाला फ़ोन। घटना हो चुकी; पूछें कि पैसा लौटेगा या नहीं।'),
      t('Mars is the karaka of the thief, but never read Mars alone.', 'मंगल चोर का कारक है, पर मंगल को अकेले कभी न पढ़ें।'),
    ],
  },
  {
    id: 'thiefQuery', title: t('When the thief asks', 'जब चोर स्वयं पूछे'),
    points: [
      t('A malefic in the Lagna strengthens the thief; a malefic aspect on the Lagna or a benefic in it goes against him.', 'लग्न में पाप ग्रह चोर को बल देता है; लग्न पर पाप दृष्टि या लग्न में शुभ ग्रह उसके विरुद्ध।'),
      t('Lagna lord aspecting the Lagna, or in kendras and trikonas, favours him; in the 2nd, 6th, 8th or 12th: worry, loss, even jail.', 'लग्नेश लग्न को देखे या केंद्र-त्रिकोण में हो तो अनुकूल; 2, 6, 8 या 12 में: चिंता, हानि, कारावास तक।'),
      t('A benefic in the Lagna for a planned theft: the venture fails, though he stays safe.', 'योजित चोरी के लिए लग्न में शुभ ग्रह: प्रयास विफल, पर वह सुरक्षित रहता है।'),
    ],
  },
]

export function theftSections(lang: EngineLang = 'en'): TheftSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, lang),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, lang), text: P(r.text, lang) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, lang)) } : {}),
  }))
}
