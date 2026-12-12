// ─────────────────────────────────────────────────────────────
//  src/lib/engine/remedyWorkbench/mantra.ts
//  Mantra class of the Remedy Workbench:
//    · who can hold a mantra (patra) — 5/9/12/8, lagna, Moon, Saturn,
//      Jupiter + Venus, Mercury + 2nd, D9, D20, dasha
//    · sadhana yogas and the strongest planet → upasana (Mantreshwar)
//    · deity-name akshara vs the Moon sign
//    · the day to start a mantra (panchang limbs graded here)
//    · when remedies start to work (dasha windows + Jupiter/Saturn on the 9th)
//    · chart-triggered case rules taught with the class charts
//  Mantra and stotra texts live in texts.ts. Case-study names and birth
//  data are not included.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { NAKSHATRA_NAMES } from '@/types/astrology'
import { NAKSHATRA_HI } from '@/i18n/jyotish'
import { NATURAL_ENEMIES } from '@/lib/engine/dignity'
import { SIGN_LORD } from '@/lib/engine/nakshatraSystem'
import { fill } from '@/lib/engine/lang'
import { bi, type Bi, type RemedyGraha } from '@/lib/engine/remedyWorkbench/knowledge'
import { KARANA_IDS, type MantraDayLimbs } from '@/lib/engine/remedyWorkbench/mantraMuhurta'
import {
  BENEFICS, DUSTHANA, MALEFICS, ORD, OWNISH, aspectsSign, toDate, wrap, ymd,
  type ChartCtx, type GateStatus,
} from '@/lib/engine/remedyWorkbench/util'

// ── Types ────────────────────────────────────────────────────

export type MantraCheckId =
  | 'fifth' | 'fifth_navamsha' | 'ninth' | 'twelfth' | 'eighth' | 'lagna' | 'moon' | 'saturn' | 'jupiter_venus' | 'speech' | 'd20' | 'dasha'

export interface MantraCheck { id: MantraCheckId; label: string; status: GateStatus; note: string }

export type AksharaStatus = 'own' | 'ok' | 'dusthana' | 'enemy'

export interface MantraDay {
  date: string
  weekday: string
  tithi: string
  nakshatra: string
  yoga: string
  karana: string
  month: string
  grade: 'best' | 'good' | 'fair' | 'avoid'
  notes: string[]
}

export interface WorkbenchMantra {
  patra: { verdict: 'ready' | 'build' | 'not_now'; title: string; summary: string; length: string; checks: MantraCheck[]; method: string[] }
  yogas: { label: string; meaning: string }[]
  upasana: { planet: string; upasana: string; notes: string[] } | null
  akshara: { moonSign: string; rows: { sign: string; letters: string; status: AksharaStatus }[]; note: string }
  days: { today: MantraDay | null; good: MantraDay[]; note: string } | null
  reference: {
    rules: string[]
    interruptions: string[]
    sutak: string[]
    beforeJapa: string[]
    giving: string[]
    types: string[]
    classes: string[]
    kaliKula: string
    shriKula: string
    siddhaVidya: string
    siddhis: string[]
    muhurta: { limb: string; good: string }[]
    months: string[]
  }
}

export interface WorkbenchWindow { lords: string; start: string; end: string; now: boolean; why: string[]; doubleTransit: boolean | null }
export interface WorkbenchRemedyWindows { items: WorkbenchWindow[]; notes: string[] }

/** Sidereal signs of Jupiter and Saturn on a date (from the ephemeris, passed in by the route). */
export type TransitAt = (d: Date) => { Ju: number; Sa: number } | null

// ── Knowledge ────────────────────────────────────────────────

const CHECK_LABEL: Record<MantraCheckId, Bi> = {
  fifth: bi('5th house — mantra, past punya, japa siddhi', '5वां भाव — मंत्र, पूर्व पुण्य, जप सिद्धि'),
  fifth_navamsha: bi('5th in D9 — will the japa last?', 'नवांश में 5वां — क्या जप टिकेगा?'),
  ninth: bi('9th house — faith in the giver and the mantra', '9वां भाव — मंत्र देने वाले और मंत्र पर विश्वास'),
  twelfth: bi('12th house — meditation and silence', '12वां भाव — ध्यान और मौन'),
  eighth: bi('8th house — diksha and the kind of sadhana', '8वां भाव — दीक्षा और साधना का प्रकार'),
  lagna: bi('Lagna — body and willpower to sit', 'लग्न — बैठने की शारीरिक और इच्छा शक्ति'),
  moon: bi('Moon — the mind runs the mantra', 'चंद्र — मंत्र मन से चलता है'),
  saturn: bi('Saturn — discipline and continuity', 'शनि — अनुशासन और निरंतरता'),
  jupiter_venus: bi('Jupiter and Venus — mantra siddhi', 'गुरु और शुक्र — मंत्र सिद्धि'),
  speech: bi('Mercury and 2nd — pronunciation, catching the sound', 'बुध और 2रा — उच्चारण, ध्वनि पकड़ना'),
  d20: bi('D20 — will the mantra fruit, and quickly?', 'D20 — मंत्र फल देगा, और जल्दी?'),
  dasha: bi('Dasha — does the running period support it?', 'दशा — क्या चल रही दशा साथ देती है?'),
}

/** Mantreshwar (Phaladeepika): the strongest planet shows the upasana that succeeds. */
export const UPASANA: Partial<Record<RemedyGraha, Bi>> = {
  Su: bi('Shakti upasana (the Sun is inner fire and vitality)', 'शक्ति उपासना (सूर्य आंतरिक अग्नि और प्राण शक्ति है)'),
  Mo: bi('Tamasi upasana', 'तामसी उपासना'),
  Ma: bi('Shiva upasana', 'शिव उपासना'),
  Me: bi('Tantra sadhana', 'तंत्र साधना'),
  Ju: bi('Sakar Brahma upasana (worship of God with form)', 'साकार ब्रह्म उपासना'),
  Ve: bi('Any mantra sadhana', 'कोई भी मंत्र साधना'),
}

/** Tantric mantra-rashi table: the first letter of a deity's name gives its rashi. */
const AKSHARA: string[] = [
  'अ आ इ ई', 'उ ऊ ऋ', 'ॠ ऌ ॡ', 'ए ऐ', 'ओ औ', 'अं अः श ष स ह ळ',
  'क ख ग घ ङ', 'च छ ज झ ञ', 'ट ठ ड ढ ण', 'त थ द ध न', 'प फ ब भ म', 'य र ल व',
]

const WEEKDAY: Bi[] = [
  bi('Sunday', 'रविवार'), bi('Monday', 'सोमवार'), bi('Tuesday', 'मंगलवार'), bi('Wednesday', 'बुधवार'),
  bi('Thursday', 'गुरुवार'), bi('Friday', 'शुक्रवार'), bi('Saturday', 'शनिवार'),
]
const TITHI_NAME: Bi[] = [
  bi('Pratipada', 'प्रतिपदा'), bi('Dwitiya', 'द्वितीया'), bi('Tritiya', 'तृतीया'), bi('Chaturthi', 'चतुर्थी'), bi('Panchami', 'पंचमी'),
  bi('Shashthi', 'षष्ठी'), bi('Saptami', 'सप्तमी'), bi('Ashtami', 'अष्टमी'), bi('Navami', 'नवमी'), bi('Dashami', 'दशमी'),
  bi('Ekadashi', 'एकादशी'), bi('Dwadashi', 'द्वादशी'), bi('Trayodashi', 'त्रयोदशी'), bi('Chaturdashi', 'चतुर्दशी'),
]
const YOGA_NAME: Bi[] = [
  bi('Vishkambha', 'विष्कुंभ'), bi('Priti', 'प्रीति'), bi('Ayushman', 'आयुष्मान'), bi('Saubhagya', 'सौभाग्य'), bi('Shobhana', 'शोभन'),
  bi('Atiganda', 'अतिगंड'), bi('Sukarma', 'सुकर्मा'), bi('Dhriti', 'धृति'), bi('Shula', 'शूल'), bi('Ganda', 'गंड'),
  bi('Vriddhi', 'वृद्धि'), bi('Dhruva', 'ध्रुव'), bi('Vyaghata', 'व्याघात'), bi('Harshana', 'हर्षण'), bi('Vajra', 'वज्र'),
  bi('Siddhi', 'सिद्धि'), bi('Vyatipata', 'व्यतीपात'), bi('Variyan', 'वरीयान'), bi('Parigha', 'परिघ'), bi('Shiva', 'शिव'),
  bi('Siddha', 'सिद्ध'), bi('Sadhya', 'साध्य'), bi('Shubha', 'शुभ'), bi('Shukla', 'शुक्ल'), bi('Brahma', 'ब्रह्म'),
  bi('Indra', 'इंद्र'), bi('Vaidhriti', 'वैधृति'),
]
const KARANA_NAME: Record<(typeof KARANA_IDS)[number], Bi> = {
  Kimstughna: bi('Kimstughna', 'किंस्तुघ्न'), Bava: bi('Bava', 'बव'), Balava: bi('Balava', 'बालव'), Kaulava: bi('Kaulava', 'कौलव'),
  Taitila: bi('Taitila', 'तैतिल'), Gara: bi('Gara', 'गर'), Vanija: bi('Vanija', 'वणिज'), Vishti: bi('Vishti (Bhadra)', 'विष्टि (भद्रा)'),
  Shakuni: bi('Shakuni', 'शकुनि'), Chatushpada: bi('Chatushpada', 'चतुष्पद'), Naga: bi('Naga', 'नाग'),
}
const MASA_NAME: Bi[] = [
  bi('Chaitra', 'चैत्र'), bi('Vaishakha', 'वैशाख'), bi('Jyeshtha', 'ज्येष्ठ'), bi('Ashadha', 'आषाढ़'), bi('Shravana', 'श्रावण'), bi('Bhadrapada', 'भाद्रपद'),
  bi('Ashvin', 'आश्विन'), bi('Kartika', 'कार्तिक'), bi('Margashirsha', 'मार्गशीर्ष'), bi('Pausha', 'पौष'), bi('Magha', 'माघ'), bi('Phalguna', 'फाल्गुन'),
]

/** Taught as good for starting a mantra or sadhana. */
const GOOD_TITHI = new Set([2, 3, 5, 7, 10, 11, 12])
const BAD_TITHI = new Set([4, 9, 14])
const BAD_VARA = new Set([0, 2, 6])
/** Ashwini, Rohini, Mrigashira, Punarvasu, Pushya, Magha, P.Phalguni, Swati, Anuradha, Mula, both Ashadhas, Shatabhisha, both Bhadrapadas, Revati. */
const GOOD_NAK = new Set([0, 3, 4, 6, 7, 9, 10, 14, 16, 18, 19, 20, 23, 24, 25, 26])
/** Priti, Ayushman, Saubhagya, Shobhana, Sukarma, Dhriti, Vriddhi, Dhruva, Harshana, Variyan, Shiva, Siddha, Sadhya, Indra. */
const GOOD_YOGA = new Set([2, 3, 4, 5, 7, 8, 11, 12, 14, 18, 20, 21, 22, 26])
const GOOD_KARANA = new Set(['Bava', 'Balava', 'Kaulava', 'Taitila', 'Vanija'])

export const MANTRA_RULES: Bi[] = [
  bi('Brahmacharya throughout. No oil on the body, no perfume. One meal a day (a diabetic may take a light meal twice).', 'पूरे समय ब्रह्मचर्य। शरीर पर तेल नहीं, इत्र नहीं। दिन में एक बार भोजन (मधुमेह हो तो दोनों समय हल्का भोजन)।'),
  bi('No cloth on the head, no talking, no stretched legs during japa. No laziness, yawning, sleep, sneezing or fear while it runs.', 'जप में सिर पर वस्त्र नहीं, बातचीत नहीं, पैर फैलाकर नहीं। जप के समय आलस, जम्हाई, नींद, छींक या भय नहीं।'),
  bi('Touching one\'s private parts during japa, knowingly or not, breaks the brahmacharya of that sitting.', 'जप के समय अपने गुप्तांग को छूना, जानकर या अनजाने में, उस बैठक का ब्रह्मचर्य भंग करता है।'),
  bi('Neither fast nor very slow — and never sung. Mantras set to music (as on YouTube) are not japa.', 'न जल्दी, न बहुत धीमे — और गाकर कभी नहीं। गाए गए मंत्र (जैसे यूट्यूब पर) जप नहीं हैं।'),
  bi('The count fixed on the first day is the count every day: 11 malas on day one means 11 malas daily — not 10, not 12. Fewer or more breaks the mala. Set it by your capacity.', 'पहले दिन की संख्या ही रोज की संख्या: पहले दिन 11 माला तो रोज 11 — न 10, न 12। कम या ज्यादा से माला खंडित। संख्या अपनी शक्ति अनुसार रखें।'),
  bi('One unstitched garment (men and women alike), washed daily. Japa is done alone; change afterwards if needed.', 'एक बिना सिला वस्त्र (स्त्री-पुरुष दोनों), रोज धुला। जप अकेले में; बाद में कपड़े बदल सकते हैं।'),
  bi('Some sadhanas also need sleeping on the floor, silence, three baths a day, or not leaving the house. Mantras for personal ends are not of this kind.', 'कुछ साधनाओं में भूमि शयन, मौन, तीन समय स्नान, या घर से बाहर न निकलना भी जरूरी। स्वार्थ पूर्ति के मंत्र ऐसे नहीं होते।'),
  bi('As your bhava towards the mantra, the tirtha, the brahmin, the deity, the astrologer, the medicine and the guru, so is the siddhi: mantra and siddhi are bound together — but only when the mantra\'s rules are kept. Fail them and people blame God instead of seeing their own mistake.', 'मंत्र, तीर्थ, द्विज, देव, दैवज्ञ, भेषज और गुरु में जैसी भावना, वैसी सिद्धि: मंत्र और सिद्धि जुड़े हैं — पर तभी जब मंत्र के नियम निभें। न निभें तो लोग अपनी गलती नहीं देखते, भगवान को दोष देते हैं।'),
  bi('Without a sankalp japa means nothing — sakam (for a wish) or nishkam (for none), but take one.', 'संकल्प के बिना जप का कोई अर्थ नहीं — सकाम लें या निष्काम, पर लें।'),
  bi('When unsure of the asana for a mantra, a woollen blanket (kambal) asana is safe.', 'किसी मंत्र का आसन समझ न आए तो कंबल का आसन ठीक है।'),
  bi('Without bhuta shuddhi no sadhana succeeds — the purification of the elements comes first; it has five mantras of its own. That is why a pandit opens every puja with the pavitra mantra even after you have bathed: it purifies the inner mind, the ground and the ten directions so the worship reaches where it is sent.', 'भूत शुद्धि के बिना कोई साधना सफल नहीं — पहले तत्वों की शुद्धि; इसके अपने पांच मंत्र हैं। इसीलिए पंडित स्नान के बाद भी हर पूजा पवित्रीकरण मंत्र से शुरू करते हैं: वह भीतर के मन, धरा और दसों दिशाओं को शुद्ध करता है ताकि पूजा सही जगह पहुंचे।'),
  bi('Abhisheka means bringing the mantra\'s consciousness down into you; vimalikaran means purifying yourself — pronunciation, bhava, purpose, ego and desires — not the mantra, which is already pure.', 'अभिषेक का अर्थ मंत्र की चेतना को अपने भीतर उतारना; विमलीकरण का अर्थ स्वयं को शुद्ध करना — उच्चारण, भाव, उद्देश्य, अहंकार और इच्छाएं — मंत्र को नहीं, वह तो शुद्ध है।'),
  bi('Japa that has become only a habit of the body clock gives fruit by shraddha, but you will not feel it. Sit in the dham of the deity whose mantra you do.', 'जो जप केवल बॉडी क्लॉक की आदत बन गया, वह श्रद्धा अनुसार फल देता है पर अनुभव नहीं होता। जिस देवता का मंत्र है, उसके धाम में स्वयं को बैठाकर जप करें।'),
]

export const INTERRUPTIONS: Bi[] = [
  bi('A phone call or talk breaks the mala. If talking is unavoidable, do achaman and anganyas again before resuming.', 'फोन या बातचीत से माला खंडित। बात करना ही पड़े तो फिर से आचमन और अंगन्यास करके ही जप शुरू करें।'),
  bi('Nature\'s call: do not hold it. Go, rinse the mouth seven times, write the beej on the tongue, sprinkle water on the body, bow to the asana, sit, and resume with achaman and anganyas.', 'मल-मूत्र का वेग: रोकें नहीं। जाकर आएं, सात बार कुल्ला करें, जीभ पर बीज लिखें, शरीर पर जल छिड़कें, आसन को प्रणाम कर बैठें, आचमन और अंगन्यास से फिर शुरू करें।'),
]

export const SUTAK: Bi[] = [
  bi('Birth sutak (jata sutak) during a running sankalp: 108 japa of the Ishta mantra with an Om samput, then show the yoni mudra to the Ishta — the sutak does not fall on you.', 'चल रहे संकल्प में जन्म सूतक: इष्ट मंत्र का ओंकार संपुट के साथ 108 जप, फिर इष्ट को योनि मुद्रा — सूतक नहीं लगता।'),
  bi('Death sutak: the bhuta-lipi method — the varnamala forward, the Ishta mantra six times, the varnamala in reverse — 1,000 times (10 malas) before the daily japa until purification (10–13 days), with three pranayamas at the start and end. Strict: it cannot be broken.', 'मृत्यु सूतक: भूत लिपि विधान — वर्णमाला सीधी, इष्ट मंत्र छह बार, वर्णमाला उल्टी — शुद्धि तक (10–13 दिन) रोज जप से पहले 1,000 बार (10 माला), आरंभ और अंत में तीन प्राणायाम। कठिन: खंडित नहीं किया जा सकता।'),
]

export const BEFORE_JAPA: Bi[] = [
  bi('Pranayama first, to cut the tie with the outer world. If not possible, chant Om aloud three times — it clears negativity around you — then fall silent and do the japa (mental japa is fine).', 'पहले प्राणायाम, ताकि बाहरी संसार से नाता टूटे। न हो सके तो तीन बार जोर से ओम — आसपास की नकारात्मकता तुरंत हटती है — फिर मौन होकर जप (मानसिक जप ठीक)।'),
  bi('Practise japa with the breath: one breath, three mantras — one while inhaling, one while holding in the belly, one while exhaling slowly. Start with a short mantra (ekakshari, panchakshari) and grow to mala mantras.', 'सांस के साथ जप का अभ्यास: एक सांस, तीन मंत्र — सांस लेते हुए, पेट में रोकते हुए, धीरे छोड़ते हुए। छोटे मंत्र (एकाक्षरी, पंचाक्षरी) से शुरू कर माला मंत्र तक जाएं।'),
  bi('Long mala mantras (Bagalamukhi, Viparit Pratyangira) need long breath-holding — strengthen the lungs (underwater swimming or slow practice).', 'लंबे माला मंत्र (बगलामुखी, विपरीत प्रत्यंगिरा) में देर तक सांस रोकनी पड़ती है — फेफड़े मजबूत करें (पानी के अंदर तैराकी या धीमा अभ्यास)।'),
  bi('A chalisa or stotra is not done in one breath: sit on an asana, know its meaning (Sundarkand opens with Rama\'s stuti, not Hanuman\'s), and read it with attention.', 'चालीसा या स्तोत्र एक सांस में नहीं: आसन पर बैठें, अर्थ जानें (सुंदरकांड राम स्तुति से शुरू होता है, हनुमान से नहीं), और ध्यान से पढ़ें।'),
  bi('Your own practice: the Panchayatan mantras with your Ishta in the centre; or the Ishta mantra until it is felt within; or Gayatri.', 'अपनी साधना: पंचायतन के मंत्र, बीच में अपने इष्ट; या इष्ट मंत्र जब तक भीतर अनुभूति न हो; या गायत्री।'),
]

export const GIVING: Bi[] = [
  bi('You can give a mantra only after doing it yourself — first Gayatri done properly. A mantra lifted from a book carries pustak (jnana) dosh, and one cross-question exposes you.', 'मंत्र तभी दे सकते हैं जब स्वयं किया हो — पहले गायत्री ठीक से। किताब से उठाया मंत्र पुस्तक (ज्ञान) दोष लाता है, और एक प्रश्न में पोल खुल जाती है।'),
  bi('If you must give a mantra from a book, first place it before your Ishta or Gurudev: "I am giving this mantra — make it succeed and forgive my errors."', 'किताब से मंत्र देना ही पड़े तो पहले इष्ट या गुरुदेव के सामने रखें: "यह मंत्र दे रहा/रही हूं — इसे सफल करें और मेरी गलतियां क्षमा करें।"'),
  bi('Give only to someone who will do it. If they break it, their sankalp falls on you: your punya and japa go with the mantra, and the result of their misuse reaches you within 90 days.', 'केवल उसे दें जो कर पाए। वह तोड़े तो उसका संकल्प आप पर आता है: आपका पुण्य और जप संख्या मंत्र के साथ जाते हैं, और गलत उपयोग का फल 90 दिनों में आप तक पहुंचता है।'),
  bi('A mantric or tantric remedy is given with its complete vidhan — nyasa, rishi, chhanda, dhyana and rules. Without them, do not give it.', 'मांत्रिक या तांत्रिक उपाय पूरे विधान के साथ — न्यास, ऋषि, छंद, ध्यान और नियम। इनके बिना न दें।'),
  bi('Some mantras are given before sunset, some after. Know which.', 'कुछ मंत्र सूर्यास्त से पहले दिए जाते हैं, कुछ बाद में। यह जानें।'),
  bi('Generic mantras do not work where a specific form is shown: if the chart asks for Uchchhishta Ganapati, plain Ganapati mantras (Atharvashirsha, beej, panchakshari) will not act.', 'जहां विशेष रूप दिखे वहां सामान्य मंत्र काम नहीं करते: कुंडली उच्छिष्ट गणपति मांगे तो साधारण गणपति मंत्र (अथर्वशीर्ष, बीज, पंचाक्षरी) असर नहीं करेंगे।'),
  bi('Never give a Mahavidya mantra unless you know its full vidhan. If something fierce is truly needed, give the Pauranic form.', 'महाविद्या का मंत्र कभी न दें जब तक पूरा विधान न पता हो। उग्र उपाय सचमुच चाहिए तो पौराणिक रूप दें।'),
  bi('A good acharya leaves the asana if the yajaman does not sit properly: the yajaman\'s mistake falls on the one who took the sankalp for him.', 'अच्छा आचार्य यजमान ठीक न बैठे तो आसन छोड़ देता है: यजमान की गलती संकल्प लेने वाले पर पड़ती है।'),
  bi('Result depends on the sankalp; when the mantra, the rules and the timing are right, the result is certain.', 'परिणाम संकल्प पर निर्भर; मंत्र, नियम और समय सही हों तो परिणाम निश्चित।'),
]

export const TYPES: Bi[] = [
  bi('Vedic — hidden in the Rig and Yajur Veda; every line there is a mantra (health mantras for kidney, liver, heart, eyes, speech, bones, muscles). Hardest to pronounce: silent nuktas must be learnt.', 'वैदिक — ऋग्वेद और यजुर्वेद में छिपे; वहां हर पंक्ति मंत्र है (गुर्दा, यकृत, हृदय, आंख, वाणी, हड्डी, मांसपेशी के मंत्र)। उच्चारण सबसे कठिन: मौन नुक्ते सीखने पड़ते हैं।'),
  bi('Pauranic — simpler forms from the Puranas; the safe choice when a fierce deity is needed and the vidhan is not known.', 'पौराणिक — पुराणों के सरल रूप; उग्र देवता चाहिए और विधान न पता हो तो यही सुरक्षित।'),
  bi('Tantric (tantrokta) — powerful, with nyasa and rules. Daily lamp, incense and naivedya are already tantric technique; what matters is knowing the rules.', 'तांत्रिक (तंत्रोक्त) — शक्तिशाली, न्यास और नियम के साथ। रोज का दीपक, धूप और नैवेद्य भी तंत्र की तकनीक है; जरूरी है नियम जानना।'),
  bi('Shabar — not kilit, so no utkilan is needed and no full vidhan; for those who cannot follow tantric rules.', 'शाबर — कीलित नहीं, इसलिए उत्कीलन या पूरा विधान नहीं; जो तांत्रिक नियम न निभा सकें उनके लिए।'),
  bi('Durga Saptashati: the problem-wise mantras printed at the back work only as a samputa path (the mantra wrapped around the path). Read plainly they give nothing; the vilom (reverse) path is tantrokta.', 'दुर्गा सप्तशती: पीछे छपे समस्यानुसार मंत्र संपुटित पाठ से ही फल देते हैं (पाठ के चारों ओर मंत्र)। सीधे पढ़ने से कुछ नहीं; विलोम पाठ तंत्रोक्त है।'),
  bi('Ramcharitmanas has many layered remedies; they need time and effort, and then the trouble settles. Hanuman is the hero of two kands: in Kishkindha he won back Sugriva\'s lost wealth and kingdom; in Sundarkand he consoled Rama and established his name.', 'रामचरितमानस में अनेक परतों वाले उपाय हैं; समय और मेहनत चाहिए, फिर परेशानी सुलझती है। हनुमान दो कांडों के नायक हैं: किष्किंधा में सुग्रीव का खोया धन और राज्य दिलवाया; सुंदरकांड में राम को तसल्ली दी और उनका नाम स्थापित किया।'),
  bi('The Rig Veda also has Gayatri forms for daily troubles — one for prosperity, one when appetite is gone and you feel low but do not want a doctor. When someone\'s karma has gone off track there is a short Narayana (Ananta) mantra said without Om. Texts are in the Mantra texts card.', 'ऋग्वेद में रोज की परेशानियों के लिए गायत्री के रूप भी हैं — एक समृद्धि के लिए, एक जब भूख न लगे और तबीयत हल्की डाउन हो पर डॉक्टर के पास जाने का मन न हो। जब किसी के कर्म पटरी से उतर गए हों तो नारायण (अनंत) का एक छोटा मंत्र है जो ओम के बिना बोला जाता है। पाठ मंत्र पाठ कार्ड में।'),
  bi('Vishnu has a Vedic and a Pauranic Gayatri (Matsya and Vishnu Purana); they act differently. For Sita–Ram worship, chanting or writing "Sitaram" 108 times also works.', 'विष्णु की वैदिक और पौराणिक गायत्री (मत्स्य और विष्णु पुराण) अलग-अलग असर देती हैं। सीता-राम की पूजा में "सीताराम" जपना या 108 बार लिखना भी चलता है।'),
  bi('Mantras exist for rashis, for each of the 28 nakshatras (e.g. Magha for pitru dosh, Vishakha when conception does not hold) and for the planets in Vedic, tantric and Pauranic forms — know when to give a nakshatra mantra and when a devata mantra.', 'राशियों के, 28 नक्षत्रों में से हर एक के (जैसे पितृ दोष के लिए मघा, गर्भ न ठहरे तो विशाखा) और ग्रहों के वैदिक, तांत्रिक और पौराणिक मंत्र होते हैं — कब नक्षत्र मंत्र देना है और कब देवता मंत्र, यह जानें।'),
]

export const CLASSES: Bi[] = [
  bi('Presiding powers of mantras (15): Rudra, Mangal, Garuda, Gandharva, Yaksha, Raksha, Bhujanga, Kinnara, Pishacha, Bhuta, Daitya, Indra, Siddha, Vidyadhara, Asura — more than half are bhuta, asura and rakshasa: rakshasas have mantras too.', 'मंत्रों के अधिष्ठाता (15): रुद्र, मंगल, गरुड़, गंधर्व, यक्ष, रक्ष, भुजंग, किन्नर, पिशाच, भूत, दैत्य, इंद्र, सिद्ध, विद्याधर, असुर — आधे से ज्यादा भूत, असुर, राक्षस: राक्षसों के भी मंत्र होते हैं।'),
  bi('By number of letters: one letter Kartari, two Suchi, three Mudgara, four Musala. Before an anushthan know how many letters the mantra has and whose it is.', 'अक्षर संख्या से: एक अक्षर कर्तरी, दो सूची, तीन मुद्गर, चार मुसल। अनुष्ठान से पहले जानें मंत्र कितने अक्षर का है और किसका है।'),
  bi('Mantra peethas include shmashana, shoka and harana peethas; the Rudrayamala gives the rini–dhani chakra (which letters leave you in debt or in credit with a mantra).', 'मंत्र पीठों में श्मशान, शोक और हरण पीठ हैं; रुद्रयामल में ऋणी–धनी चक्र दिया है (किन वर्णों से मंत्र ऋणी या धनी बनाता है)।'),
]

export const KALI_KULA = bi(
  'Kali kula — Kali, Tara, Bhuvaneshwari, Chhinnamasta among the Mahavidyas, and also Rakta Kali, Mahishamardini, Tripura, Durga and Pratyangira. They overturn the giver and the receiver alike: never give them by mistake.',
  'काली कुल — महाविद्याओं में काली, तारा, भुवनेश्वरी, छिन्नमस्ता, और साथ में रक्त काली, महिषमर्दिनी, त्रिपुरा, दुर्गा और प्रत्यंगिरा। देने वाले और लेने वाले दोनों को पलट देती हैं: गलती से भी न दें।',
)
export const SHRI_KULA = bi(
  'Shri kula — Tripura Sundari / Tripura Bhairavi, Bagala, Kamala, Dhumavati, Matangi. Give none of these as a mantra or sadhana.',
  'श्री कुल — त्रिपुर सुंदरी / त्रिपुर भैरवी, बगला, कमला, धूमावती, मातंगी। इनमें से कोई मंत्र या साधना न दें।',
)
export const SIDDHA_VIDYA = bi(
  'About 17–18 Siddha vidyas give results very fast, each with its own function: Mahabhairava, Chandeshwara, Shulapani, Batuka Bhairava, Narasimha, Rama, Krishna, Gopala, Martanda Bhairava, Vetala, Ganapati, Uchchhishta Ganapati, Shmashana Bhairavi, Unmukhi, Chandika, Lakshmi, Mahalakshmi, Saraswati.',
  'लगभग 17–18 सिद्ध विद्याएं बहुत जल्दी फल देती हैं, हर एक का अलग कार्य: महाभैरव, चंडेश्वर, शूलपाणि, बटुक भैरव, नरसिंह, राम, कृष्ण, गोपाल, मार्तंड भैरव, वेताल, गणपति, उच्छिष्ट गणपति, श्मशान भैरवी, उन्मुखी, चंडिका, लक्ष्मी, महालक्ष्मी, सरस्वती।',
)

export const MUHURTA_TABLE: { limb: Bi; good: Bi }[] = [
  { limb: bi('Tithi', 'तिथि'), good: bi('Good: 2, 3, 5, 7, 10, 11, 12 and Purnima. Never 4, 9, 14 — in either paksha. Special: Akshaya Tritiya, Nag Panchami, Janmashtami, Durga Ashtami, and Kartik Krishna 13, 14 and Amavasya.', 'शुभ: 2, 3, 5, 7, 10, 11, 12 और पूर्णिमा। 4, 9, 14 कभी नहीं — किसी भी पक्ष में। विशेष: अक्षय तृतीया, नाग पंचमी, जन्माष्टमी, दुर्गा अष्टमी, और कार्तिक कृष्ण 13, 14 और अमावस्या।') },
  { limb: bi('Vara', 'वार'), good: bi('Any day except Saturday, Tuesday and Sunday.', 'शनि, मंगल और रविवार को छोड़ कोई भी वार।') },
  { limb: bi('Nakshatra', 'नक्षत्र'), good: bi('Ashwini, Rohini, Mrigashira, Punarvasu, Pushya, Magha, Purva Phalguni, Swati, Anuradha, Mula, Purva and Uttara Ashadha, Shatabhisha, Purva and Uttara Bhadrapada, Revati. Guru-Pushya = sarva siddhi.', 'अश्विनी, रोहिणी, मृगशिरा, पुनर्वसु, पुष्य, मघा, पूर्व फाल्गुनी, स्वाति, अनुराधा, मूल, पूर्व और उत्तर आषाढ़ा, शतभिषा, पूर्व और उत्तर भाद्रपद, रेवती। गुरु-पुष्य = सर्व सिद्धि।') },
  { limb: bi('Yoga', 'योग'), good: bi('Priti, Ayushman, Saubhagya, Shobhana, Dhriti, Vriddhi, Dhruva, Sukarma, Sadhya, Harshana, Variyan, Shiva, Siddha, Indra.', 'प्रीति, आयुष्मान, सौभाग्य, शोभन, धृति, वृद्धि, ध्रुव, सुकर्मा, साध्य, हर्षण, वरीयान, शिव, सिद्ध, इंद्र।') },
  { limb: bi('Karana', 'करण'), good: bi('Bava, Balava, Kaulava, Taitila, Vanija.', 'बव, बालव, कौलव, तैतिल, वणिज।') },
]

export const MONTHS: Bi[] = [
  bi('Chaitra — Gopala and Krishna mantras.', 'चैत्र — गोपाल और कृष्ण के मंत्र।'),
  bi('Ashadha — Lakshmi; Kartika and Margashirsha are also good for Lakshmi and the Shri mantra.', 'आषाढ़ — लक्ष्मी; कार्तिक और मार्गशीर्ष भी लक्ष्मी और श्री मंत्र के लिए अच्छे।'),
  bi('Magha and Phalguna — for tantrokta mantras.', 'माघ और फाल्गुन — तंत्रोक्त मंत्रों के लिए।'),
  bi('Mala (adhika) masa — every kind of mantra start is forbidden.', 'मल (अधिक) मास — हर प्रकार के मंत्र का आरंभ वर्जित।'),
  bi('For a serious sadhana check all five limbs of the panchang; daily mantras do not need this.', 'गंभीर साधना के लिए पंचांग के पांचों अंग देखें; रोज के मंत्रों के लिए जरूरी नहीं।'),
  bi('Match the deity\'s name rashi (first letter) with the person\'s rashi: not an enemy sign and not 6/8/12 from it.', 'देवता के नाम की राशि (पहला अक्षर) व्यक्ति की राशि से मिलाएं: शत्रु राशि नहीं और उससे 6/8/12 नहीं।'),
]

export const PATRA_METHOD: Bi[] = [
  bi('Read the mantra trikona (1, 5, 9) and the dhana trikona (2, 6, 10), and with them Saturn, Jupiter and Venus — then the Moon: will the mind spoil it?', 'मंत्र त्रिकोण (1, 5, 9) और धन त्रिकोण (2, 6, 10) देखें, साथ में शनि, गुरु और शुक्र — फिर चंद्र: कहीं मन तो खराब नहीं करेगा?'),
  bi('To go deeper: the atmakaraka, the karakamsha and the 9th from the karakamsha.', 'और गहराई में: आत्मकारक, कारकांश और कारकांश से 9वां।'),
  bi('Venus runs from bhoga to moksha: see how deep in bhoga the person is.', 'शुक्र भोग से मोक्ष तक: देखें व्यक्ति भोग में कितना है।'),
  bi('Spiritually the 6th is a house of sadhana too: 6, 8 and 12 all matter here — that is why the word is sadhana, not just japa.', 'आध्यात्मिक दृष्टि से 6वां भी साधना का भाव है: यहां 6, 8, 12 सब महत्वपूर्ण — इसीलिए शब्द साधना है, केवल जप नहीं।'),
  bi('The dasha is the biggest check: give the mantra by the dasha.', 'दशा सबसे बड़ी जांच है: मंत्र दशा अनुसार दें।'),
]

export const SIDDHIS: Bi[] = [
  bi('Ashta siddhi (Hanuman is their giver): Anima, Mahima, Laghima, Prapti, Prakamya, Ishitva, Vashitva, Kamavasayita.', 'अष्ट सिद्धि (दाता हनुमान जी): अणिमा, महिमा, लघिमा, प्राप्ति, प्राकाम्य, ईशित्व, वशित्व, कामावसायिता।'),
  bi('Ten secondary siddhis: free of hunger and thirst, hearing and seeing from afar, moving with the speed of mind, taking any form, entering another body, dying at will, witnessing the play of the gods, fulfilment of every resolve, and unobstructed command.', 'दस गौण सिद्धियां: भूख-प्यास से मुक्ति (अनूर्मि), दूर श्रवण, दूर दर्शन, मनोजव, कामरूप, परकाया प्रवेश, स्वच्छंद मरण, देव क्रीड़ा अनुदर्शन, यथा संकल्प सिद्धि, और अप्रतिहत आज्ञा।'),
  bi('Five minor (kshudra) siddhis: knowing past, present and future; freedom from the pairs of opposites; knowing other minds; checking fire, sun, water and poison; and remaining unconquered.', 'पांच क्षुद्र सिद्धियां: त्रिकाल ज्ञान, द्वंद्व से मुक्ति, पर-चित्त ज्ञान, अग्नि-सूर्य-जल-विष का स्तंभन, और अपराजय।'),
  bi('Shaktipat: only a sadguru can give it — read Shankaracharya\'s Vivekachudamani and the Vashishtha Samhita; an old tantra also lists kinds of diksha given at a distance.', 'शक्तिपात: केवल सद्गुरु दे सकते हैं — शंकराचार्य का विवेकचूड़ामणि और वशिष्ठ संहिता पढ़ें; एक पुराने तंत्र में दूर से दी जाने वाली दीक्षा के प्रकार भी हैं।'),
]

// ── Quick remedies, case rules, counselling (Reference tab) ──

export const QUICK_REMEDIES: Bi[] = [
  bi('Important work: at a Dakshinmukhi Hanuman (sindoor murti, gada in hand) leave a whole coconut with your sankalp at his right foot — do not break it (or ask the pandit to place it).', 'महत्वपूर्ण काम: दक्षिणमुखी हनुमान (सिंदूर वाली मूर्ति, हाथ में गदा) के दाएं पांव पर संकल्प का अखंड नारियल छोड़ें — फोड़ें नहीं (या पंडित जी से रखवाएं)।'),
  bi('An emotional wish: an east-facing Hanuman in ashirvad mudra, without the gada. It works, but slowly.', 'भावनात्मक इच्छा: पूर्वमुखी हनुमान, आशीर्वाद मुद्रा, हाथ में गदा नहीं। काम होता है, पर देर से।'),
  bi('Conflict, enemies, a boss who harasses: Panchmukhi Hanuman, or Hanuman in veer mudra — with a sankalp. A casual bow in passing gives nothing.', 'झगड़ा, शत्रु, परेशान करता बॉस: पंचमुखी हनुमान, या वीर मुद्रा के हनुमान — संकल्प के साथ। आते-जाते सिर झुकाने से कुछ नहीं।'),
  bi('Saturn trouble: put the tilak from Hanuman\'s right foot on your forehead — he leapt to Lanka from the right foot (Valmiki Ramayana). Not the left.', 'शनि की परेशानी: हनुमान जी के दाएं पांव का टीका माथे पर लगाएं — उन्होंने लंका के लिए दाएं पांव से छलांग लगाई (वाल्मीकि रामायण)। बायां नहीं।'),
  bi('Debt: worship Mangal and read the Rin-mochan stotra.', 'कर्ज: मंगल की पूजा और ऋणमोचन स्तोत्र।'),
  bi('Marriage: Hanuman arranges marriages quickly (he arranged Lav and Kush\'s) — e.g. red flowers on five Tuesdays.', 'विवाह: हनुमान जी जल्दी विवाह करवाते हैं (लव-कुश का करवाया) — जैसे पांच मंगलवार लाल फूल।'),
  bi('Meetings: leave in the Jupiter or Sun hora. Meeting with authority → Surya mandir; negotiation → Ganesha; court or legal → Durga or Hanuman. Opposition → Tuesday, Hanuman, mustard oil.', 'मीटिंग: गुरु या सूर्य की होरा में निकलें। अधिकारी से मिलना → सूर्य मंदिर; बातचीत/सौदा → गणेश; कोर्ट → दुर्गा या हनुमान। विरोधी → मंगलवार, हनुमान, सरसों का तेल।'),
  bi('On the way to the meeting: the purpose\'s mantra, said in the car or in transit.', 'मीटिंग के रास्ते में: उस उद्देश्य का मंत्र, गाड़ी में या सफर में।'),
  bi('Before suggesting a temple by water from a water sign, ask which water: Scorpio is stagnant, dirty water — not a clean river.', 'जल राशि देखकर पानी के पास का मंदिर बताने से पहले देखें कौन सा पानी: वृश्चिक रुका हुआ, गंदा पानी है — साफ नदी नहीं।'),
  bi('A "walking" remedy works only if exact: if the chart says an eastern temple and you send them south, it fails and they blame you.', 'चलते-फिरते उपाय सटीक हों तभी काम करते हैं: कुंडली पूर्व का मंदिर कहे और आप दक्षिण भेजें तो विफल, और दोष आप पर।'),
  bi('Pressed for a remedy you do not want to give: give one that connects them to God and raises confidence — go to the temple and tell the deity everything. The problem then feels smaller.', 'ऐसा उपाय मांगा जाए जो आप देना न चाहें: वह दें जो भगवान से जोड़े और आत्मविश्वास बढ़ाए — मंदिर जाकर देवता को सब बता दें। समस्या अपने आप छोटी लगने लगती है।'),
]

export const CASE_REMEDIES: { problem: Bi; reason: Bi; remedy: Bi }[] = [
  { problem: bi('Interview nerves, stammering', 'इंटरव्यू में घबराहट, अटकना'), reason: bi('Mercury in a Mars sign, Ketu in lagna; 6th = competition', 'बुध मंगल की राशि में, लग्न में केतु; 6वां = प्रतियोगिता'), remedy: bi('Baglamukhi darshan weekly (Wednesday or Saturday) at a Baglamukhi dham (e.g. Bankhandi in Himachal, Nalkheda near Ujjain) — she holds the tongue; exams clear in Mercury\'s dasha', 'हर हफ्ते (बुधवार या शनिवार) बगलामुखी धाम में दर्शन (जैसे हिमाचल में बनखंडी, उज्जैन के पास नलखेड़ा) — वे जीभ को थामती हैं; परीक्षा बुध की दशा में निकलेगी') },
  { problem: bi('Relationship blocked, Jupiter in the 9th', 'संबंध अटका, गुरु 9वें में'), reason: bi('Jupiter is the marriage karaka for women; it also sits in Saturn\'s sign', 'गुरु स्त्रियों के लिए विवाह कारक; शनि की राशि में'), remedy: bi('Shiva and Parvati tied together with kalava (gathbandhan); water from the naga on Shiva down to Parvati and Ganesha — the whole Shiva parivar. Worship couples, never one alone (Ram–Sita, Lakshmi–Narayana)', 'शिव-पार्वती का कलावे से गठबंधन; शिव पर नाग देवता से जल शुरू कर पार्वती और गणेश तक — पूरा शिव परिवार। जोड़े की पूजा, अकेले की नहीं (राम-सीता, लक्ष्मी-नारायण)') },
  { problem: bi('Hidden depression', 'छिपा अवसाद'), reason: bi('Mercury dasha with Mercury in Cancer (Mercury = Vaishnav and Gauri), Moon in the 10th', 'बुध की दशा, बुध कर्क में (बुध = वैष्णव और गौरी), चंद्र 10वें में'), remedy: bi('Ramcharitmanas regularly — Ram Darbar, Gauri, Shiva and Hanuman all in it; Sundarkand and Kishkindha kand — from when the dasha opens', 'नियमित रामचरितमानस पाठ — राम दरबार, गौरी, शिव, हनुमान सब उसमें; सुंदरकांड और किष्किंधा कांड — दशा खुलने से') },
  { problem: bi('Money stuck after winning the case', 'केस जीतने के बाद भी पैसा अटका'), reason: bi('9th lord in the 8th, 6th lord with Rahu, Saturn in the 2nd (Scorpio)', 'नवमेश 8वें में, षष्ठेश राहु के साथ, शनि 2रे में (वृश्चिक)'), remedy: bi('Viparit Pratyangira path — a mantric remedy. No fasting (Saturn in the 2nd delays it further); the more mantras spoken, the better', 'विपरीत प्रत्यंगिरा पाठ — मांत्रिक उपाय। व्रत नहीं (2रे का शनि और देर करेगा); जितने मंत्र बोलेगा, उतना भला') },
  { problem: bi('Long court case', 'लंबा कोर्ट केस'), reason: bi('6th = the dispute, 12th = its result; Rahu in the 12th gives illusions of winning; Saturn, Ketu, Rahu, Mars cruel', '6वां = विवाद, 12वां = उसका परिणाम; 12वें का राहु जीत का भ्रम देता है; शनि, केतु, राहु, मंगल क्रूर'), remedy: bi('A krura (fierce) remedy: Rudra, and Kali-kula sadhana with Viparit Pratyangira — only by someone who knows the vidhan. Results at the window; begin now', 'क्रूर उपाय: रुद्र, और विपरीत प्रत्यंगिरा के साथ काली कुल साधना — केवल विधान जानने वाले से। परिणाम खिड़की पर; शुरुआत अभी') },
  { problem: bi('Anxiety, palpitations, poor sleep', 'चिंता, धड़कन, नींद की समस्या'), reason: bi('Moon with Ketu on the nodal axis, Ketu dasha with Mars sub-period; emotions held in', 'चंद्र केतु के साथ राहु-केतु अक्ष पर, केतु दशा में मंगल; भावनाएं दबी हुई'), remedy: bi('Pranayama and yogic kriyas — medicine will not act now; let go of small hurts and share feelings', 'प्राणायाम और योगिक क्रियाएं — अभी दवा असर नहीं करेगी; छोटी बातें छोड़ें और भावनाएं साझा करें') },
  { problem: bi('Stuck career, dasha of Mercury in the 8th', 'अटका करियर, 8वें के बुध की दशा'), reason: bi('Mercury (Ganapati) in the 8th, in a Ketu nakshatra (Mula), masculine sign', 'बुध (गणपति) 8वें में, केतु के नक्षत्र (मूल) में, पुरुष राशि'), remedy: bi('Uchchhishta Ganapati (tantric Ganesha), dwadashakshari, sphatik or rudraksha mala — only with the vidhan. First take a job; a remedy "for the business to run" will not work', 'उच्छिष्ट गणपति (तांत्रिक गणेश), द्वादशाक्षरी, स्फटिक या रुद्राक्ष माला — केवल विधान के साथ। पहले नौकरी करें; "व्यापार चले" के लिए उपाय काम नहीं करेगा') },
  { problem: bi('One trouble after another (karmic theme)', 'एक के बाद एक परेशानी (कार्मिक थीम)'), reason: bi('5th lord in the 11th, 9th lord in the 9th, 8th lord in the 12th — last-birth karma', 'पंचमेश 11वें, नवमेश 9वें, अष्टमेश 12वें — पिछले जन्म के कर्म'), remedy: bi('No remedy: hold the hand of the Ishta (whom they believe in), patience; later life turns good', 'उपाय नहीं: इष्ट (जिन्हें मानते हों) का हाथ पकड़ें, धैर्य; जीवन का अंतिम भाग अच्छा') },
  { problem: bi('Dominated at home, cannot take a stand', 'घर में दबा हुआ, अपने लिए खड़ा नहीं हो पाता'), reason: bi('Sun in the 12th on the Rahu–Ketu axis, weak lagna lord, Moon in Vishakha (anxiety), Saturn with Mercury', 'सूर्य 12वें में राहु-केतु अक्ष पर, कमजोर लग्नेश, चंद्र विशाखा में (चिंता), शनि के साथ बुध'), remedy: bi('Behavioural: say what is right and what is wrong; walk 5–6 km a day (Saturn — patience, and it wakes Mars), not the gym; at most a temple darshan for sadbuddhi', 'व्यवहारिक: जो सही है उसे सही और गलत को गलत कहें; रोज 5–6 किमी पैदल (शनि — धैर्य, और मंगल जागता है), जिम नहीं; अधिक से अधिक सद्बुद्धि के लिए मंदिर दर्शन') },
  { problem: bi('Marriage delayed by a long checklist', 'लंबी अपेक्षाओं से विवाह में देरी'), reason: bi('Retrograde planet in the 7th, combust 7th lord, Jupiter amplifying expectations', '7वें में वक्री ग्रह, अस्त सप्तमेश, गुरु अपेक्षाएं बढ़ाता'), remedy: bi('No remedy: loosen the checklist and the temper; it moves with the dasha and, once fixed, the marriage happens within 2–3 months', 'उपाय नहीं: अपेक्षाएं और गुस्सा कम करें; दशा से चलेगा, और तय होते ही 2–3 महीने में विवाह') },
  { problem: bi('No will to work or earn', 'काम या कमाई की इच्छा नहीं'), reason: bi('Lagna lord debilitated in the 4th (comfort), Rahu in the 8th aspecting the 2nd', 'लग्नेश 4थे में नीच (आराम), राहु 8वें से 2रे को देखता'), remedy: bi('No remedy — they will not do it. Get them out of the comfort zone (out of the house) first', 'उपाय नहीं — वे करेंगे नहीं। पहले आराम के दायरे (घर) से बाहर निकालें') },
  { problem: bi('Pitru dosha', 'पितृ दोष'), reason: bi('Ancestral affliction', 'पितरों से जुड़ा दोष'), remedy: bi('The Magha nakshatra mantra for the Pitrs (seven generations) — text in the Mantra texts card; vidhan from the teacher', 'मघा नक्षत्र का पितरों का मंत्र (सात पीढ़ियां) — पाठ मंत्र पाठ कार्ड में; विधान गुरु से') },
  { problem: bi('Wealth and prosperity', 'धन और समृद्धि'), reason: bi('General', 'सामान्य'), remedy: bi('Vishnu or Gayatri — the Rig Veda prosperity mantra, a form of Gayatri — text in the Mantra texts card', 'विष्णु या गायत्री — ऋग्वेद का समृद्धि मंत्र, गायत्री का ही रूप — पाठ मंत्र पाठ कार्ड में') },
  { problem: bi('A child\'s nerve problem from birth', 'बच्चे की जन्म से नसों की समस्या'), reason: bi('Shiva shows in the chart (Venus–Saturn, the Moon, the 3rd and 4th)', 'कुंडली में शिव दिखते हैं (शुक्र–शनि, चंद्र, 3रा और 4था)'), remedy: bi('Shiva abhishek every morning at one fixed time for 108 days; drops of the abhishek water to the child through the day — see the 108-day vow card', 'रोज सुबह एक तय समय पर 108 दिन शिव अभिषेक; दिन भर बच्चे को अभिषेक जल की बूंदें — 108 दिन के संकल्प का कार्ड देखें') },
  { problem: bi('Child: late speech, stammering', 'बच्चा: देर से बोलना, हकलाना'), reason: bi('3rd lord Mercury with Rahu, active at birth; a 12th-lord Jupiter mahadasha is already healing', 'तृतीयेश बुध राहु के साथ, जन्म पर सक्रिय; 12वें के स्वामी गुरु की महादशा पहले से ठीक कर रही है'), remedy: bi('Hardly needs one: a turmeric tilak on the forehead (lagna, consciousness) and the throat (speech), and one grain of mishri a day', 'उपाय की लगभग जरूरत नहीं: माथे (लग्न, चेतना) और गले (वाणी) पर हल्दी का टीका, और रोज मिश्री का एक दाना') },
  { problem: bi('Mars dasha starting, irritability, health', 'मंगल दशा शुरू, चिड़चिड़ापन, स्वास्थ्य'), reason: bi('Mars, lord of the 3rd and 8th, in the 6th in Aquarius with Jupiter (a one-way vipreet yoga); Moon in the 8th; a gentle (saumya) chart, not a fierce one', 'मंगल, 3रे और 8वें का स्वामी, 6वें में कुंभ में गुरु के साथ (एकतरफा विपरीत योग); चंद्र 8वें में; सौम्य कुंडली, उग्र नहीं'), remedy: bi('Water to Shiva daily, and red flowers daily to the Devi in the same temple. Not Hanuman: his worship needs patience, and anger would rise and upset the body. Sundarkand only if she has the patience. Keep away from the occult; a little astrology study is fine.', 'रोज शिव जी पर जल, और उसी मंदिर में देवी को रोज लाल फूल। हनुमान जी नहीं: उनकी पूजा में धैर्य चाहिए, क्रोध बढ़ेगा और शरीर का संतुलन बिगड़ेगा। सुंदरकांड तभी जब धैर्य हो। तंत्र-मंत्र से दूर रहें; थोड़ा ज्योतिष पढ़ना ठीक है।') },
  { problem: bi('Wants to marry at 48', '48 की उम्र में विवाह चाहती हैं'), reason: bi('7th lord badly afflicted; an exalted dara karaka in the 12th with Rahu; 7th lord in Swati (a karmic bond); only a one-year window left. Opportunities were refused when young — a content Moon felt no need.', 'सप्तमेश बहुत पीड़ित; उच्च का दारा कारक 12वें में राहु के साथ; सप्तमेश स्वाति में (कार्मिक बंधन); केवल एक साल की खिड़की। युवावस्था में मौके ठुकराए — संतुष्ट चंद्र को जरूरत नहीं लगी।'), remedy: bi('Shiva–Gauri puja and Vishnu Sahasranama with great dedication. Marry only after matching charts; keep property papers clear so neither the husband nor his children get it (Mercury with Rahu: a wrong signature). Better still not to marry — living in an ashram is an option.', 'बहुत समर्पण से शिव–गौरी पूजा और विष्णु सहस्रनाम। कुंडली मिलाकर ही विवाह; संपत्ति के कागज साफ रखें ताकि न पति को मिले न उसके बच्चों को (बुध राहु के साथ: गलत हस्ताक्षर)। विवाह न करें तो और अच्छा — आश्रम में रहना एक विकल्प है।') },
  { problem: bi('Job or business?', 'नौकरी या व्यापार?'), reason: bi('6th lord in the 9th with Jupiter', 'षष्ठेश 9वें में गुरु के साथ'), remedy: bi('Take the job first: fortune rises through service; business later', 'पहले नौकरी: भाग्य सेवा से उदय; व्यापार बाद में') },
]

export const COUNSEL: Bi[] = [
  bi('The problems people bring are predefined: health, children, marriage, post-marital trouble, career, and finance — and finance alone has three different remedies: a business, a job, or money stuck somewhere.', 'लोग जो समस्याएं लाते हैं वे तय हैं: स्वास्थ्य, संतान, विवाह, विवाहेतर संबंध, करियर, और धन — और धन के ही तीन अलग उपाय: व्यापार, नौकरी, या कहीं अटका पैसा।'),
  bi('First decide whether this must be suffered (bhogna) or can be corrected. If it must be suffered, give only a basic puja and do not put your hand in.', 'पहले तय करें कि इसे भोगना ही है या सुधारा जा सकता है। भोगना ही है तो केवल सामान्य पूजा दें, हाथ न डालें।'),
  bi('A post-marital affair: see why it happened, whose fault weighs more, the marital and child happiness, whether it can come back on track, and whether the person is ready to leave. Not ready → a remedy for sadbuddhi. Ready to leave the third person → uchchatan.', 'विवाहेतर संबंध: क्यों हुआ, किसकी गलती ज्यादा, विवाह और संतान का सुख, क्या पटरी पर लौट सकता है, और क्या व्यक्ति छोड़ने को तैयार है। तैयार नहीं → सद्बुद्धि का उपाय। तीसरे व्यक्ति को छोड़ने को तैयार → उच्चाटन।'),
  bi('Shatkarma only when it saves a life or a home. Vashikaran only between husband and wife (or, as of old, on enemies and for the family\'s welfare) — never on a boyfriend, girlfriend or someone seen on the road.', 'षट्कर्म तभी जब किसी का जीवन या घर बच रहा हो। वशीकरण केवल पति-पत्नी के बीच (या पहले की तरह शत्रु पर और परिवार की सुख-समृद्धि के लिए) — प्रेमी-प्रेमिका या राह चलते व्यक्ति पर कभी नहीं।'),
  bi('A deep, years-long problem needs equally deep dedication: a path or a mantra with its full vidhi, not a walking remedy.', 'गहरी, वर्षों पुरानी समस्या के लिए उतना ही गहरा समर्पण: पूरे विधि-विधान के साथ पाठ या मंत्र, चलता-फिरता उपाय नहीं।'),
  bi('Build trust first: explain why each event happened, link one event to the next, and show their daily behaviour pattern. Give one small thing that works quickly.', 'पहले विश्वास बनाएं: हर घटना क्यों हुई, एक घटना को दूसरी से जोड़ें, और रोज का व्यवहार दिखाएं। कोई छोटी चीज दें जो जल्दी असर करे।'),
  bi('The astrologer is also a counsellor: sometimes counselling alone does the work. Stay in daily touch while staying detached — it is risky work.', 'ज्योतिषी परामर्शदाता भी है: कभी केवल समझाने से काम हो जाता है। रोज संपर्क में रहें पर अलग रहकर — जोखिम का काम है।'),
  bi('Where a yoga for a favourable result exists (a court case) you may interfere; in a marriage or relationship that must end, you cannot.', 'जहां अनुकूल परिणाम का योग हो (कोर्ट केस) वहां हस्तक्षेप कर सकते हैं; जो विवाह या संबंध खत्म होना ही है, उसमें नहीं।'),
  bi('Think fifty times before giving a remedy: the aim is guidance. Your job is also to make sure you do not become a partner in the sin.', 'उपाय देने से पहले पचास बार सोचें: उद्देश्य मार्गदर्शन है। यह भी देखें कि आप पाप के भागीदार न बनें।'),
  bi('Pap and punya are not defined anywhere; hidden factors decide them. Do what your heart says, and ask forgiveness if it went wrong — but "it was their fate" never excuses hurting someone.', 'पाप और पुण्य कहीं परिभाषित नहीं; छिपे कारण तय करते हैं। जो मन कहे करें, गलत हुआ तो क्षमा मांगें — पर "उसकी किस्मत" कहकर किसी को चोट देना कभी उचित नहीं।'),
  bi('Gems: the teacher\'s own view is sceptical. Only for health; apart from pearl, cat\'s eye and to some extent coral, gems are costly, and a cheap one does nothing.', 'रत्न: शिक्षक का अपना मत संदेह का है। केवल स्वास्थ्य के लिए; मोती, लहसुनिया और कुछ हद तक मूंगे को छोड़ सब महंगे, और सस्ता रत्न कुछ नहीं करता।'),
  bi('Ordinary puja and remedial puja are different things. Puja done only for selfish ends, at intervals, or dropped on seeing others prosper without it, is not counted as puja — and gives no peace of mind.', 'साधारण पूजा-पाठ और उपाय वाली पूजा अलग हैं। केवल स्वार्थ के लिए, बीच-बीच में, या दूसरों को बिना पूजा के अच्छा करते देख छोड़ी गई पूजा पूजा नहीं गिनी जाती — और मन की शांति नहीं देती।'),
  bi('Give remedies to genuine people. Someone who will not do it (an addiction with no will, an ego that must prove you wrong, one who talks only of stones) — do not spend a remedy there.', 'उपाय सच्चे लोगों को दें। जो करेगा ही नहीं (बिना इच्छा का नशा, हर बात में आपको गलत साबित करने वाला अहंकार, केवल रत्नों की बात करने वाला) — वहां उपाय न खर्च करें।'),
  bi('Money stuck after a dispute: read 2, 5, 6, 9 and 11 (all money houses) and the 8th (money from disputes); the 6th is the dispute and the 12th its result. Money that is bound to sink will sink — then there is no remedy: tell them to prepare and change themselves.', 'विवाद के बाद अटका पैसा: 2, 5, 6, 9, 11 (सब धन भाव) और 8वां (विवाद से धन) देखें; 6वां विवाद, 12वां उसका परिणाम। जो पैसा डूबना है वह डूबेगा — तब कोई उपाय नहीं: तैयार रहने और खुद को बदलने को कहें।'),
  bi('Daily worship goes to the Ishta. A remedy for a specific goal is chosen by the problem, the dasha and the planet\'s placement — it may be a deity they have never heard of, and it is that deity who will carry them across.', 'रोज की पूजा इष्ट की। किसी विशेष उद्देश्य का उपाय समस्या, दशा और ग्रह की स्थिति से चुना जाता है — हो सकता है ऐसे देवता हों जिनका नाम भी न सुना हो, और वही पार लगाएंगे।'),
  bi('When the planets explain the case clearly, do not go to Navatara; use it only when the planets do not.', 'जब ग्रह साफ बता रहे हों तो नवतारा में न जाएं; उसका उपयोग तभी जब ग्रह न समझाएं।'),
  bi('Most problems are about how the mind holds them: someone who stands strong in a big problem has made it small.', 'अधिकतर समस्याएं इस पर हैं कि मन उन्हें कैसे पकड़ता है: जो बड़ी समस्या में भी मजबूती से खड़ा है, उसके लिए वह छोटी है।'),
]

export const TIMING_NOTES: Bi[] = [
  bi('A remedy comes when the work is about to happen anyway; at such a time even a blind man\'s remedy works. Before the window nothing acts — the person has to go through it.', 'उपाय तब आता है जब काम होने वाला ही होता है; उस समय अंधे का बताया उपाय भी काम करता है। खिड़की से पहले कुछ असर नहीं — व्यक्ति को उससे गुजरना होगा।'),
  bi('If the current problem does not show in the prashna, it is past-life karma: it has to be suffered (prayaschitta is possible). If it shows in both, it is this life\'s and can be put off.', 'वर्तमान समस्या प्रश्न में न दिखे तो पिछले जन्म का कर्म: भोगना होगा (प्रायश्चित संभव)। दोनों में दिखे तो इस जन्म का, टाला जा सकता है।'),
  bi('A mantra given properly does not stop what must be suffered, but it gives the strength to bear it and lowers its intensity.', 'ठीक से दिया गया मंत्र भोग को रोकता नहीं, पर उसे सहने की शक्ति देता है और तीव्रता कम करता है।'),
  bi('A client who has turned optimistic over the last 6–7 months is sensing the turn: validate it, explain what is opening, give foundation practices now, and counsel the old patterns so they are not repeated.', 'जो व्यक्ति पिछले 6–7 महीनों से आशावादी हो गया है वह बदलाव महसूस कर रहा है: इसे मानें, बताएं क्या खुल रहा है, अभी नींव की साधना दें, और पुराने पैटर्न न दोहराएं यह समझाएं।'),
  bi('If a wrong is returned quickly (instant karma), the account closes there. When a life has run 25–30 years in trouble, two or three more years to the window is soon — the turn shows early.', 'गलती का फल जल्दी लौट आए (इंस्टेंट कर्म) तो हिसाब वहीं खत्म। जब जीवन के 25–30 साल परेशानी में गए हों तो खिड़की तक दो-तीन साल जल्दी है — बदलाव पहले से दिखने लगता है।'),
  bi('Every remedy takes time; it is not a magic wand. Do not tell an anxious person a long wait bluntly.', 'हर उपाय समय लेता है; यह जादू की छड़ी नहीं। चिंतित व्यक्ति को लंबा इंतजार सीधे न बताएं।'),
]

// ── Builders ─────────────────────────────────────────────────

const DIG_LABEL: Record<string, Bi> = {
  exalted: bi('exalted', 'उच्च'), moolatrikona: bi('moolatrikona', 'मूलत्रिकोण'), own: bi('own sign', 'स्वराशि'),
  great_friend: bi('great friend', 'अधिमित्र'), friend: bi('friend', 'मित्र'), neutral: bi('neutral', 'सम'),
  enemy: bi('enemy', 'शत्रु'), great_enemy: bi('great enemy', 'अधिशत्रु'), debilitated: bi('debilitated', 'नीच'),
}

const DIG_SCORE: Record<string, number> = { exalted: 3, moolatrikona: 2.5, own: 2, great_friend: 1.5, friend: 1, neutral: 0, enemy: -1, great_enemy: -1.5, debilitated: -2 }

export function buildMantraDesk(ctx: ChartCtx, days: MantraDayLimbs[] | null | undefined): WorkbenchMantra {
  const { chart, t, hi, grahas, gName, signName, house, lordOf, signOfHouse, occupants, ratio, md, ad } = ctx

  const isStrong = (id: RemedyGraha) => {
    const g = grahas.get(id)
    if (!g || g.dignity === 'debilitated') return false
    const r = ratio(id)
    return OWNISH.has(g.dignity) || (r != null && r >= 1.15 && !DUSTHANA.has(house(id)))
  }
  const isWeak = (id: RemedyGraha) => {
    const g = grahas.get(id)
    if (!g) return false
    const r = ratio(id)
    return g.dignity === 'debilitated' || DUSTHANA.has(house(id)) || (g.isCombust && id !== 'Su') || (r != null && r < 0.85 && !OWNISH.has(g.dignity))
  }
  const benefic = (id: RemedyGraha) => BENEFICS.has(id) && !(id === 'Mo' && grahas.get('Mo')?.isWaxingMoon === false)
  const malefic = (id: RemedyGraha) => MALEFICS.has(id) || (id === 'Mo' && grahas.get('Mo')?.isWaxingMoon === false)
  const aspectsH = (id: RemedyGraha, h: number) => {
    const g = grahas.get(id)
    return Boolean(g && aspectsSign(id, g.rashi, signOfHouse(h)))
  }
  const connected = (a: RemedyGraha, b: RemedyGraha) => {
    const ga = grahas.get(a), gb = grahas.get(b)
    if (!ga || !gb) return false
    return ga.rashi === gb.rashi || aspectsSign(a, ga.rashi, gb.rashi) || aspectsSign(b, gb.rashi, ga.rashi)
  }
  const names = (ids: RemedyGraha[]) => (ids.length ? ids.map(gName).join(', ') : '—')
  const dig = (id: RemedyGraha) => grahas.get(id)?.dignity ?? 'neutral'
  const digLabel = (d: string | undefined) => (d ? t(DIG_LABEL[d] ?? bi(d, d)) : '—')

  const L1 = lordOf(1), L5 = lordOf(5), L9 = lordOf(9), L10 = lordOf(10), L12 = lordOf(12)
  const checks: MantraCheck[] = []
  const push = (id: MantraCheckId, status: GateStatus, note: string) => checks.push({ id, label: t(CHECK_LABEL[id]), status, note })

  // 5th house
  const in5 = occupants(5)
  const ben5 = in5.filter(benefic)
  const mal5 = in5.filter(malefic)
  const juOn5 = house('Ju') === 5 || aspectsH('Ju', 5) || connected('Ju', L5)
  const l5Bad = isWeak(L5)
  const fifthStatus: GateStatus = !l5Bad && (ben5.length > 0 || juOn5) ? 'pass' : l5Bad && (mal5.length > 0 && !ben5.length || !juOn5) ? 'fail' : 'warn'
  push('fifth', fifthStatus, fill(t(bi('5th lord {l} in the {h} ({d}); benefics in the 5th: {b}; Jupiter on the 5th or its lord: {j}.', 'पंचमेश {l} {h} भाव में ({d}); 5वें में शुभ ग्रह: {b}; 5वें या पंचमेश पर गुरु: {j}।')), {
    l: gName(L5), h: ORD(house(L5), hi), d: digLabel(dig(L5)), b: names(ben5), j: juOn5 ? t(bi('yes', 'हां')) : t(bi('no', 'नहीं')),
  }))

  // 5th in D9
  const d9 = (chart.vargas?.D9 ?? chart.vargas?.d9 ?? []) as GrahaData[]
  const d9Lagna = chart.vargaLagnas?.D9
  if (d9Lagna && d9.length) {
    const s5 = wrap(d9Lagna + 4)
    const lord = SIGN_LORD[s5 as Rashi] as RemedyGraha
    const lordD9 = d9.find(g => g.id === lord)
    const occ = d9.filter(g => g.rashi === s5).map(g => g.id as RemedyGraha)
    const bad = (lordD9 && ['debilitated', 'enemy', 'great_enemy'].includes(lordD9.dignity)) || (occ.some(malefic) && !occ.some(benefic))
    const good = (lordD9 && OWNISH.has(lordD9.dignity)) || occ.some(benefic)
    const status: GateStatus = bad ? (fifthStatus === 'pass' ? 'fail' : 'warn') : good ? 'pass' : 'info'
    push('fifth_navamsha', status, fill(t(bi('D9 5th is {s}; its lord {l} in D9 is {d}; occupants: {o}.{x}', 'नवांश का 5वां {s}; स्वामी {l} नवांश में {d}; स्थित: {o}।{x}')), {
      s: signName(s5), l: gName(lord), d: digLabel(lordD9?.dignity), o: names(occ),
      x: bad && fifthStatus === 'pass' ? t(bi(' D1 5th is good but D9 5th is broken: the japa will start and be left midway.', ' D1 का 5वां अच्छा पर नवांश का 5वां टूटा: जप शुरू होगा और बीच में छूटेगा।')) : '',
    }))
  }

  // 9th: faith
  const in9 = occupants(9)
  const mal9 = in9.filter(malefic)
  const kartari = occupants(8).some(malefic) && occupants(10).some(malefic)
  const ninthIssues = [mal9.length && !in9.some(benefic), kartari, isWeak(L9)].filter(Boolean).length
  push('ninth', ninthIssues === 0 ? 'pass' : ninthIssues === 1 ? 'warn' : 'fail', fill(t(bi('9th lord {l} in the {h}; malefics in the 9th: {m}; papakartari on the 9th: {k}. Faith in the giver and in the mantra matters most.', 'नवमेश {l} {h} भाव में; 9वें में पाप ग्रह: {m}; 9वें पर पापकर्तरी: {k}। देने वाले और मंत्र पर विश्वास सबसे जरूरी।')), {
    l: gName(L9), h: ORD(house(L9), hi), m: names(mal9), k: kartari ? t(bi('yes', 'हां')) : t(bi('no', 'नहीं')),
  }))

  // 12th
  const in12 = occupants(12)
  push('twelfth', in12.some(benefic) ? 'pass' : in12.some(malefic) ? 'warn' : 'info', fill(t(bi('In the 12th: {o}; 12th lord {l} in the {h}. A good 12th keeps the mind in dhyana and silent during japa. 6, 8 and 12 are not bad here — they can give the power to take the highest mantras.', '12वें में: {o}; द्वादशेश {l} {h} भाव में। अच्छा 12वां जप में मन को ध्यान और मौन में रखता है। 6, 8, 12 यहां बुरे नहीं — ऊंचे मंत्र ग्रहण करने की शक्ति दे सकते हैं।')), {
    o: names(in12), l: gName(L12), h: ORD(house(L12), hi),
  }))

  // 8th
  const in8 = occupants(8)
  push('eighth', 'info', in8.some(malefic)
    ? fill(t(bi('Malefics in the 8th ({o}): drawn to tantra, tivra and krura mantras. Give them only with the vidhan.', '8वें में पाप ग्रह ({o}): तंत्र, तीव्र और क्रूर मंत्रों की ओर झुकाव। केवल विधान के साथ दें।')), { o: names(in8.filter(malefic)) })
    : t(bi('The 8th is the house of diksha: sadhana is possible here; no pull towards fierce mantras.', '8वां दीक्षा का भाव: यहां से साधना संभव; उग्र मंत्रों की ओर खिंचाव नहीं।')))

  // Lagna
  const lagnaWeak = isWeak(L1) || (occupants(1).some(malefic) && !occupants(1).some(benefic))
  push('lagna', lagnaWeak ? 'warn' : 'pass', lagnaWeak
    ? fill(t(bi('Lagna lord {l} is weak or the lagna is afflicted: body and willpower are weak — they cannot sit long. Give short mantras.', 'लग्नेश {l} कमजोर या लग्न पीड़ित: शरीर और इच्छाशक्ति कमजोर — देर तक नहीं बैठ पाएंगे। छोटे मंत्र दें।')), { l: gName(L1) })
    : fill(t(bi('Lagna lord {l} holds: they can sit for a longer mantra.', 'लग्नेश {l} सधा हुआ: लंबे मंत्र के लिए बैठ सकते हैं।')), { l: gName(L1) }))

  // Moon
  const moon = grahas.get('Mo')
  const moonNode = moon ? ['Ra', 'Ke', 'Sa'].filter(n => grahas.get(n as RemedyGraha)?.rashi === moon.rashi) as RemedyGraha[] : []
  const moonBad = isWeak('Mo') || moonNode.length > 0
  const helpers = (['Sa', 'Ju', 'Ve'] as RemedyGraha[]).filter(isStrong)
  push('moon', !moonBad ? 'pass' : helpers.length >= 2 ? 'warn' : 'fail', !moonBad
    ? t(bi('Moon is steady: the mind will settle on the mantra.', 'चंद्र स्थिर: मन मंत्र पर टिकेगा।'))
    : fill(t(bi('Moon is disturbed{w}: the mind wavers and gives up early. Not one-dimensional — strong {h} can help overcome it.', 'चंद्र विचलित{w}: मन भटकेगा और जल्दी छोड़ेगा। एक-आयामी नहीं — बलवान {h} इससे पार कराने में मदद कर सकते हैं।')), {
      w: moonNode.length ? fill(t(bi(' (with {p})', ' ({p} के साथ)')), { p: names(moonNode) }) : '', h: helpers.length ? names(helpers) : t(bi('Saturn, Jupiter or Venus', 'शनि, गुरु या शुक्र')),
    }))

  // Saturn
  push('saturn', isStrong('Sa') ? 'pass' : isWeak('Sa') ? 'warn' : 'info', isStrong('Sa')
    ? t(bi('Saturn is strong: discipline and patience for a long anushthan.', 'शनि बलवान: लंबे अनुष्ठान के लिए अनुशासन और धैर्य।'))
    : isWeak('Sa') ? t(bi('Saturn is weak: continuity breaks. Keep the count small and fixed.', 'शनि कमजोर: निरंतरता टूटेगी। संख्या छोटी और तय रखें।'))
      : t(bi('Saturn is average: discipline has to be built.', 'शनि सामान्य: अनुशासन बनाना होगा।')))

  // Jupiter + Venus
  const juS = isStrong('Ju'), veS = isStrong('Ve'), juW = isWeak('Ju'), veW = isWeak('Ve')
  push('jupiter_venus', juS && veS ? 'pass' : juW && veW ? 'fail' : juW || veW ? 'warn' : 'info', juS && veS
    ? t(bi('Venus strong and Jupiter good: success with only a little japa.', 'शुक्र बलवान और गुरु अच्छा: थोड़े जप से भी सफलता।'))
    : fill(t(bi('Jupiter {j}, Venus {v}. These two give siddhi; Jupiter gives the faith without which no mantra works.', 'गुरु {j}, शुक्र {v}। ये दोनों सिद्धि देते हैं; गुरु वह श्रद्धा देता है जिसके बिना कोई मंत्र काम नहीं करता।')), {
      j: juS ? t(bi('strong', 'बलवान')) : juW ? t(bi('weak', 'कमजोर')) : t(bi('average', 'सामान्य')),
      v: veS ? t(bi('strong', 'बलवान')) : veW ? t(bi('weak', 'कमजोर')) : t(bi('average', 'सामान्य')),
    }))

  // Mercury + 2nd
  const in2 = occupants(2)
  const speechBad = isWeak('Me') || (in2.some(malefic) && !in2.some(benefic))
  push('speech', speechBad ? 'warn' : 'pass', speechBad
    ? fill(t(bi('Mercury or the 2nd is afflicted (2nd: {o}): pronunciation may slip and the mantra\'s frequency is hard to catch. Check the uchcharan; start short.', 'बुध या 2रा पीड़ित (2रा: {o}): उच्चारण बिगड़ सकता है और मंत्र की आवृत्ति पकड़ना कठिन। उच्चारण जांचें; छोटे से शुरू करें।')), { o: names(in2) })
    : t(bi('Mercury and the 2nd support clear pronunciation.', 'बुध और 2रा स्पष्ट उच्चारण का साथ देते हैं।')))

  // D20
  const d20 = (chart.vargas?.D20 ?? chart.vargas?.d20 ?? []) as GrahaData[]
  const d20Lagna = chart.vargaLagnas?.D20
  if (d20Lagna && d20.length) {
    const lord = SIGN_LORD[d20Lagna as Rashi] as RemedyGraha
    const lordD = d20.find(g => g.id === lord)
    const trik = [d20Lagna, wrap(d20Lagna + 4), wrap(d20Lagna + 8)]
    const benTrik = d20.filter(g => trik.includes(g.rashi) && (g.id === 'Ju' || g.id === 'Ve')).map(g => g.id as RemedyGraha)
    const good = (lordD && (DIG_SCORE[lordD.dignity] ?? 0) >= 1) || benTrik.length > 0
    const bad = lordD?.dignity === 'debilitated' && !benTrik.length
    push('d20', good ? 'pass' : bad ? 'warn' : 'info', fill(t(bi('D20 lagna {s}, its lord {l} is {d}; Jupiter / Venus in D20 trikonas: {b}. A good D20 makes the mantra fruit, and quickly.', 'D20 लग्न {s}, स्वामी {l} {d}; D20 त्रिकोण में गुरु / शुक्र: {b}। अच्छा D20 मंत्र को फल देता है, और जल्दी।')), {
      s: signName(d20Lagna), l: gName(lord), d: digLabel(lordD?.dignity), b: names(benTrik),
    }))
  }

  // Dasha
  const runners = [md?.lord, ad?.lord].filter((l): l is RemedyGraha => Boolean(l && grahas.has(l as RemedyGraha))) as RemedyGraha[]
  const backs = runners.filter(l => [L5, L9, L12, 'Ju'].includes(l) || [5, 9, 12].includes(house(l)))
  push('dasha', backs.length ? 'pass' : 'warn', backs.length
    ? fill(t(bi('{p} runs now and is tied to 5 / 9 / 12 or is Jupiter: the dasha backs a mantra given now.', '{p} अभी चल रहा है और 5 / 9 / 12 से जुड़ा या गुरु है: दशा अभी दिए मंत्र का साथ देती है।')), { p: names(backs) })
    : fill(t(bi('Running {p}: not tied to 5 / 9 / 12 or Jupiter. Give a mantra by the dasha — it is the biggest check of all.', 'चल रहा {p}: 5 / 9 / 12 या गुरु से नहीं जुड़ा। मंत्र दशा अनुसार दें — यही सबसे बड़ी जांच है।')), { p: names(runners) }))

  const fails = checks.filter(c => c.status === 'fail').length
  const warns = checks.filter(c => c.status === 'warn').length
  const fifthFail = checks.find(c => c.id === 'fifth')?.status === 'fail'
  const dashaWarn = checks.find(c => c.id === 'dasha')?.status === 'warn'
  const verdict: WorkbenchMantra['patra']['verdict'] = fails >= 2 || (fifthFail && dashaWarn) ? 'not_now' : fails === 0 && warns <= 3 ? 'ready' : 'build'
  const patra: WorkbenchMantra['patra'] = {
    verdict,
    title: t(verdict === 'ready' ? bi('Can hold a mantra', 'मंत्र धारण कर सकते हैं') : verdict === 'build' ? bi('Build up first', 'पहले तैयारी') : bi('Not a mantra now', 'अभी मंत्र नहीं')),
    summary: t(verdict === 'ready'
      ? bi('The chart supports mantra and japa: choose the deity and the form from the deity levels, and give it with its rules.', 'कुंडली मंत्र और जप का साथ देती है: देवता और रूप देवता स्तरों से चुनें, और नियमों के साथ दें।')
      : verdict === 'build'
        ? bi('Some factors are weak: start with a short mantra, a path or Gayatri, and grow the practice before a full anushthan.', 'कुछ कारक कमजोर: छोटे मंत्र, पाठ या गायत्री से शुरू करें, पूरे अनुष्ठान से पहले अभ्यास बढ़ाएं।')
        : bi('Do not give a mantra now: their sankalp would fall on you. Give behaviour, seva or a simple temple remedy, and counsel.', 'अभी मंत्र न दें: उनका संकल्प आप पर आएगा। व्यवहार, सेवा या सरल मंदिर उपाय दें, और समझाएं।')),
    length: lagnaWeak
      ? t(bi('Mantra length: short (ekakshari, panchakshari), grown slowly.', 'मंत्र की लंबाई: छोटा (एकाक्षरी, पंचाक्षरी), धीरे-धीरे बढ़ाएं।'))
      : t(bi('Mantra length: can sit for long and mala mantras.', 'मंत्र की लंबाई: लंबे और माला मंत्र के लिए बैठ सकते हैं।')),
    checks,
    method: PATRA_METHOD.map(t),
  }

  // ── Sadhana yogas ──
  const yogas: WorkbenchMantra['yogas'] = []
  const yoga = (label: Bi, meaning: Bi) => yogas.push({ label: t(label), meaning: t(meaning) })
  if (connected('Ju', 'Ma') && connected('Ju', 'Me') && connected('Ma', 'Me')) yoga(bi('Jupiter, Mars and Mercury together or aspecting each other', 'गुरु, मंगल, बुध साथ या एक दूसरे को देखते'), bi('Success in sadhana.', 'साधना में सफलता।'))
  if (house('Ju') === 9 && house('Me') === 9) yoga(bi('Jupiter and Mercury both in the 9th', 'गुरु और बुध दोनों 9वें में'), bi('Brahma sakshatkara is possible.', 'ब्रह्म साक्षात्कार संभव।'))
  if (grahas.get('Su')?.dignity === 'exalted' && L1 !== 'Su' && grahas.get(L1)?.rashi === grahas.get('Su')?.rashi) yoga(bi('Exalted Sun with the lagna lord', 'उच्च का सूर्य लग्नेश के साथ'), bi('A very good sadhak.', 'बहुत अच्छा साधक।'))
  if (L1 !== 'Ju' && connected('Ju', L1)) yoga(bi('Jupiter on the lagna lord', 'लग्नेश पर गुरु'), bi('Can compose mantras himself.', 'स्वयं मंत्र रचने वाला हो सकता है।'))
  if (L1 !== 'Ve' && connected('Ve', L1)) yoga(bi('Venus on the lagna lord', 'लग्नेश पर शुक्र'), bi('The same gift with Venus: insight into mantra.', 'शुक्र से भी यही: मंत्र की समझ।'))
  if (house(L10) === 10) yoga(bi('10th lord in the 10th', 'दशमेश 10वें में'), bi('Worshipper of God with form (sakar murti).', 'साकार मूर्ति का उपासक।'))
  if (L10 !== 'Sa' && grahas.get(L10)?.rashi === grahas.get('Sa')?.rashi) yoga(bi('10th lord with Saturn', 'दशमेश शनि के साथ'), bi('Tamasic worship.', 'तामसिक उपासक।'))
  if (house('Ra') === 8) yoga(bi('Rahu in the 8th', 'राहु 8वें में'), bi('A very good mantra and tantra sadhak — but keeps it hidden and never shows it.', 'बहुत अच्छा मंत्र और तंत्र साधक — पर स्वयं को छिपाकर रखता है।'))
  if ((L10 !== 'Ve' && connected(L10, 'Ve')) || (L10 !== 'Mo' && connected(L10, 'Mo'))) yoga(bi('10th lord linked to Venus or the Moon', 'दशमेश का शुक्र या चंद्र से संबंध'), bi('Does sadhana with the help of others.', 'दूसरों की सहायता से साधना करता है।'))
  if (house('Su') === 5 || aspectsH('Su', 5)) yoga(bi('Sun in or aspecting the 5th', 'सूर्य 5वें में या 5वें पर दृष्टि'), bi('Sure success in Shakti upasana (the Sun keeps pointing to Shakti: inner fire).', 'शक्ति उपासना में निश्चित सफलता (सूर्य बार-बार शक्ति की ओर: आंतरिक अग्नि)।'))
  if (occupants(5).some(benefic) && occupants(9).some(benefic)) yoga(bi('5th and 9th with benefics', '5वें और 9वें में शुभ ग्रह'), bi('Saguna upasak, dakshina marga.', 'सगुण उपासक, दक्षिण मार्ग।'))
  if (house('Ma') === 9 || aspectsH('Ma', 9)) yoga(bi('Mars in or aspecting the 9th', 'मंगल 9वें में या 9वें पर दृष्टि'), bi('Shiva aradhana comes naturally.', 'शिव आराधना अच्छे से कर पाएगा।'))
  if (house('Sa') === 9) yoga(bi('Saturn in the 9th', 'शनि 9वें में'), bi('Can take sannyasa, or renounce after 60–65 — only if other yogas support it.', 'संन्यास ले सकता है, या 60–65 के बाद — तभी जब अन्य योग भी साथ दें।'))
  if (house('Mo') === 9 && moon && ![...grahas.values()].some(g => g.id !== 'Mo' && aspectsSign(g.id, g.rashi, moon.rashi))) yoga(bi('Moon in the 9th with no aspect from any planet', '9वें में चंद्र, किसी ग्रह की दृष्टि नहीं'), bi('Taught from a classical text as sure sannyasa: no attachment to anyone. Check it against real life.', 'शास्त्रीय ग्रंथ से: निश्चित संन्यासी — किसी से लगाव नहीं। व्यवहार में जांचें।'))
  const strong10 = occupants(10).filter(isStrong)
  if (strong10.length >= 3 && strong10.some(p => dig(p) === 'exalted')) yoga(bi('Three strong planets in the 10th, one exalted', '10वें में तीन बलवान ग्रह, एक उच्च'), bi('Sadhana is a must for this person.', 'इसे साधना करनी ही है।'))

  // ── Mantreshwar: strongest planet → upasana ──
  const seven: RemedyGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
  const ranked = seven.filter(id => grahas.has(id)).sort((a, b) => {
    const ra = ratio(a), rb = ratio(b)
    if (ra != null && rb != null && ra !== rb) return rb - ra
    return (DIG_SCORE[dig(b)] ?? 0) - (DIG_SCORE[dig(a)] ?? 0)
  })
  const top = ranked[0]
  const upasana: WorkbenchMantra['upasana'] = top
    ? {
        planet: gName(top),
        upasana: UPASANA[top] ? t(UPASANA[top]!) : t(bi('Not given for Saturn in class — read the next strongest planet.', 'कक्षा में शनि के लिए नहीं बताया — अगला बलवान ग्रह पढ़ें।')),
        notes: [
          t(bi('Mantreshwar (Phaladeepika): the strongest planet shows the upasana that succeeds. Strength here is shadbala, then dignity.', 'मंत्रेश्वर (फलदीपिका): सबसे बलवान ग्रह वह उपासना बताता है जो सफल होती है। बल यहां षड्बल, फिर गरिमा।')),
          ...(top === 'Sa' && ranked[1] && UPASANA[ranked[1]] ? [fill(t(bi('Next strongest: {p} → {u}', 'अगला बलवान: {p} → {u}')), { p: gName(ranked[1]), u: t(UPASANA[ranked[1]]!) })] : []),
        ],
      }
    : null

  // ── Deity-name akshara vs the Moon sign ──
  const moonSign = moon?.rashi ?? ctx.asc
  const moonLord = SIGN_LORD[moonSign as Rashi] as GrahaId
  const enemies = new Set(NATURAL_ENEMIES[moonLord] ?? [])
  const akshara: WorkbenchMantra['akshara'] = {
    moonSign: signName(moonSign),
    rows: AKSHARA.map((letters, i) => {
      const r = i + 1
      const rel = wrap(r - moonSign + 1)
      const status: AksharaStatus = r === moonSign ? 'own' : DUSTHANA.has(rel) ? 'dusthana' : enemies.has(SIGN_LORD[r as Rashi]) ? 'enemy' : 'ok'
      return { sign: signName(r), letters, status }
    }),
    note: t(bi('The first letter of a deity\'s name gives the deity\'s rashi. Before starting a sadhana check it is not 6/8/12 from the person\'s Moon sign and not an enemy sign (its lord a natural enemy of the Moon sign\'s lord).', 'देवता के नाम का पहला अक्षर देवता की राशि देता है। साधना से पहले देखें कि वह व्यक्ति की चंद्र राशि से 6/8/12 न हो और शत्रु राशि न हो (उसका स्वामी चंद्र राशि के स्वामी का नैसर्गिक शत्रु)।')),
  }

  return {
    patra,
    yogas,
    upasana,
    akshara,
    days: days?.length ? gradeDays(days, ctx) : null,
    reference: {
      rules: MANTRA_RULES.map(t),
      interruptions: INTERRUPTIONS.map(t),
      sutak: SUTAK.map(t),
      beforeJapa: BEFORE_JAPA.map(t),
      giving: GIVING.map(t),
      types: TYPES.map(t),
      classes: CLASSES.map(t),
      kaliKula: t(KALI_KULA),
      shriKula: t(SHRI_KULA),
      siddhaVidya: t(SIDDHA_VIDYA),
      siddhis: SIDDHIS.map(t),
      muhurta: MUHURTA_TABLE.map(m => ({ limb: t(m.limb), good: t(m.good) })),
      months: MONTHS.map(t),
    },
  }
}

/** Special days of the mantra calendar (amanta month index, tithi 1–30). */
function specialDay(amanta: number, tithi: number): Bi | null {
  if (amanta === 1 && tithi === 3) return bi('Akshaya Tritiya', 'अक्षय तृतीया')
  if (amanta === 4 && tithi === 5) return bi('Nag Panchami', 'नाग पंचमी')
  if (amanta === 4 && tithi === 23) return bi('Janmashtami', 'जन्माष्टमी')
  if ((amanta === 6 || amanta === 0) && tithi === 8) return bi('Durga Ashtami', 'दुर्गा अष्टमी')
  // Kartik Krishna (purnimanta) = Ashvin Krishna (amanta): Dhanteras, Narak Chaturdashi, Diwali Amavasya.
  if (amanta === 6 && (tithi === 28 || tithi === 29 || tithi === 30)) return bi('Kartik Krishna 13 / 14 / Amavasya', 'कार्तिक कृष्ण 13 / 14 / अमावस्या')
  return null
}

export function gradeMantraDay(d: MantraDayLimbs, t: (x: Bi) => string): MantraDay {
  const shukla = d.tithi <= 15
  const p = shukla ? d.tithi : d.tithi - 15
  const tithiLabel = d.tithi === 15 ? t(bi('Purnima', 'पूर्णिमा')) : d.tithi === 30 ? t(bi('Amavasya', 'अमावस्या'))
    : `${t(shukla ? bi('Shukla', 'शुक्ल') : bi('Krishna', 'कृष्ण'))} ${t(TITHI_NAME[p - 1]!)}`
  const karanaId = KARANA_IDS[d.karana] ?? 'Bava'
  const special = specialDay(d.amanta, d.tithi)
  const tithiGood = GOOD_TITHI.has(p) && p !== 15 || d.tithi === 15
  const tithiBad = BAD_TITHI.has(p)
  const varaBad = BAD_VARA.has(d.vara)
  const nakGood = GOOD_NAK.has(d.nakshatra)
  const yogaGood = GOOD_YOGA.has(d.yoga)
  const karanaGood = GOOD_KARANA.has(karanaId)
  const guruPushya = d.vara === 4 && d.nakshatra === 7
  const notes: string[] = []
  if (special) notes.push(fill(t(bi('Special: {s}', 'विशेष: {s}')), { s: t(special) }))
  if (guruPushya) notes.push(t(bi('Guru-Pushya: sarva siddhi', 'गुरु-पुष्य: सर्व सिद्धि')))
  if (tithiBad) notes.push(t(bi('Tithi 4 / 9 / 14: restricted', 'तिथि 4 / 9 / 14: वर्जित')))
  if (varaBad) notes.push(t(bi('Saturday, Tuesday or Sunday: not for starting', 'शनि, मंगल या रविवार: आरंभ के लिए नहीं')))
  if (d.amanta === 10 || d.amanta === 11) notes.push(t(bi('Magha / Phalguna: for tantrokta mantras', 'माघ / फाल्गुन: तंत्रोक्त मंत्रों के लिए')))
  let grade: MantraDay['grade']
  if (special || guruPushya) grade = 'best'
  else if (tithiBad || varaBad) grade = 'avoid'
  else if (tithiGood && nakGood && yogaGood && karanaGood) grade = 'best'
  else if (tithiGood && nakGood) grade = 'good'
  else grade = 'fair'
  return {
    date: d.date,
    weekday: t(WEEKDAY[d.vara]!),
    tithi: tithiLabel,
    nakshatra: t(bi(NAKSHATRA_NAMES[d.nakshatra] ?? '', NAKSHATRA_HI[d.nakshatra] ?? '')),
    yoga: t(YOGA_NAME[d.yoga - 1] ?? bi('', '')),
    karana: t(KARANA_NAME[karanaId]),
    month: t(MASA_NAME[d.amanta] ?? bi('', '')),
    grade,
    notes,
  }
}

function gradeDays(days: MantraDayLimbs[], ctx: ChartCtx): NonNullable<WorkbenchMantra['days']> {
  const graded = days.map(d => gradeMantraDay(d, ctx.t))
  return {
    today: graded[0] ?? null,
    good: graded.slice(1).filter(d => d.grade === 'best' || d.grade === 'good').slice(0, 10),
    note: ctx.t(bi('Limbs at local sunrise at the birth place; a tithi or nakshatra can change during the day. Lunar month is approximate (adhika masa not resolved). "Best" = all of tithi, vara, nakshatra, yoga and karana are good (or a special day / Guru-Pushya); "good" = tithi, vara and nakshatra.', 'अंग जन्म स्थान के सूर्योदय पर; तिथि या नक्षत्र दिन में बदल सकता है। चांद्र मास अनुमानित (अधिक मास नहीं निकाला)। "श्रेष्ठ" = तिथि, वार, नक्षत्र, योग, करण पांचों शुभ (या विशेष दिन / गुरु-पुष्य); "अच्छा" = तिथि, वार और नक्षत्र।')),
  }
}

/** When remedies start to work: dasha windows tied to Jupiter / 9th / 5th, checked against Jupiter + Saturn on the 9th. */
export function buildRemedyWindows(ctx: ChartCtx, transitAt?: TransitAt): WorkbenchRemedyWindows {
  const { t, gName, house, lordOf, signOfHouse, md, vim, now, grahas } = ctx
  const L5 = lordOf(5), L9 = lordOf(9)
  const ninth = signOfHouse(9)
  const horizon = now.getTime() + 15 * 365.25 * 86_400_000
  const items: WorkbenchWindow[] = []
  outer: for (const m of vim) {
    if ((toDate(m.end)?.getTime() ?? 0) <= now.getTime()) continue
    for (const a of m.children ?? []) {
      const s = toDate(a.start), e = toDate(a.end)
      if (!s || !e || e.getTime() <= now.getTime()) continue
      if (s.getTime() > horizon) break outer
      const lord = a.lord as RemedyGraha
      const why: string[] = []
      if (lord === 'Ju') why.push(t(bi('Jupiter — guru, faith, guidance', 'गुरु — गुरु, श्रद्धा, मार्गदर्शन')))
      if (lord === L9) why.push(t(bi('9th lord — dharma and luck', 'नवमेश — धर्म और भाग्य')))
      if (lord === L5) why.push(t(bi('5th lord — mantra and past punya', 'पंचमेश — मंत्र और पूर्व पुण्य')))
      if (grahas.has(lord) && house(lord) === 9) why.push(t(bi('sits in the 9th', '9वें में स्थित')))
      if (!why.length) continue
      let doubleTransit: boolean | null = null
      const at = s.getTime() < now.getTime() ? now : s
      const tr = transitAt?.(at)
      if (tr) {
        const juOn = tr.Ju === ninth || aspectsSign('Ju', tr.Ju, ninth)
        const saOn = tr.Sa === ninth || aspectsSign('Sa', tr.Sa, ninth)
        doubleTransit = juOn && saOn
      }
      items.push({ lords: `${gName(m.lord)} – ${gName(a.lord)}`, start: ymd(s), end: ymd(e), now: s.getTime() <= now.getTime(), why, doubleTransit })
      if (items.length >= 6) break outer
    }
  }

  const notes: string[] = TIMING_NOTES.map(t)
  notes.unshift(t(bi('Remedies open when a period of Jupiter, the 9th lord or the 5th lord runs; when transit Jupiter and Saturn both fall on the natal 9th (double transit) the 9th activates fully — someone must guide them then, or that window too passes.', 'उपाय तब खुलते हैं जब गुरु, नवमेश या पंचमेश की अवधि चले; जब गोचर में गुरु और शनि दोनों जन्म के 9वें पर पड़ें (डबल गोचर) तो 9वां पूरा सक्रिय — तब कोई मार्गदर्शक चाहिए, नहीं तो वह खिड़की भी निकल जाएगी।')))
  if (md) {
    const idx = vim.indexOf(md)
    if (idx === 2) notes.push(t(bi('This is the third mahadasha of life — the vipat dasha by tara count: troubles come by nature here.', 'यह जीवन की तीसरी महादशा है — तारा गणना से विपत दशा: इसमें कष्ट स्वभाव से आते हैं।')))
    const first = vim[0] ? grahas.get(vim[0].lord as RemedyGraha) : undefined
    if (first?.dignity === 'debilitated') notes.push(fill(t(bi('Life\'s dasha began from a debilitated planet ({p}): much of the early bandwidth was spent there.', 'जीवन की दशा नीच ग्रह ({p}) से शुरू हुई: शुरुआती समय का बड़ा हिस्सा वहीं खर्च हुआ।')), { p: gName(vim[0]!.lord) }))
    const mdG = grahas.get(md.lord as RemedyGraha)
    if (mdG?.dignity === 'debilitated') notes.push(fill(t(bi('Mahadasha lord {p} is debilitated: if its debility is cancelled (neecha bhanga) the results come good but late, with more effort — nothing extra has to be "activated" in the dasha.', 'महादशा स्वामी {p} नीच का: नीचभंग हो तो परिणाम अच्छे पर देर से, अधिक प्रयास से — दशा में अलग से कुछ "सक्रिय" नहीं करना।')), { p: gName(md.lord) }))
  }
  if (!items.length) notes.unshift(t(bi('No period of Jupiter, the 9th or 5th lord in the next 15 years: time the remedy by the target planets instead.', 'अगले 15 वर्षों में गुरु, नवमेश या पंचमेश की कोई अवधि नहीं: उपाय का समय लक्षित ग्रहों से तय करें।')))
  return { items, notes }
}

/** Chart-triggered rules from the class charts (anonymised). */
export function caseLessons(ctx: ChartCtx, focus: string): string[] {
  const { t, grahas, house, lordOf, md, ad } = ctx
  const out: string[] = []
  const running = new Set([md?.lord, ad?.lord].filter(Boolean) as string[])
  const g = (id: RemedyGraha) => grahas.get(id)
  const L1 = lordOf(1), L6 = lordOf(6), L8 = lordOf(8), L5 = lordOf(5), L9 = lordOf(9), L12 = lordOf(12)

  if (house('Sa') === 2) out.push(t(bi('Saturn in the 2nd (the house of food): fasting (vrat) delays things further. Give speech — mantras and path — instead of vrat.', 'शनि 2रे (भोजन का भाव) में: व्रत चीजों को और देर कराएगा। व्रत की जगह वाणी — मंत्र और पाठ — दें।')))
  if (running.has('Sa') || L1 === 'Sa' || house('Sa') === 1) out.push(t(bi('Saturn colours the chart: prescribe long walks (5–6 km) rather than the gym. Walking needs patience (Saturn) and wakes Mars; the gym gives only physical activity.', 'शनि कुंडली पर हावी: जिम नहीं, लंबी सैर (5–6 किमी) दें। पैदल चलने में धैर्य (शनि) लगता है और मंगल जागता है; जिम में केवल शारीरिक गतिविधि।')))
  if (md?.lord === 'Ke') out.push(t(bi(`Ketu mahadasha${ad?.lord === 'Ma' ? ' with Mars sub-period' : ''}: yogic remedies — pranayama, yogic kriyas — work faster than medicine for the mind now.`, `केतु महादशा${ad?.lord === 'Ma' ? ' में मंगल' : ''}: अभी मन के लिए दवा से जल्दी योगिक उपाय — प्राणायाम, योगिक क्रियाएं — काम करते हैं।`)))
  const moon = g('Mo')
  if (moon && ['Ra', 'Ke'].some(n => g(n as RemedyGraha)?.rashi === moon.rashi)) out.push(t(bi('Moon with a node: emotions are held in and small hurts are carried for days (anxiety, palpitations). Pranayama and sharing feelings before any ritual.', 'चंद्र राहु/केतु के साथ: भावनाएं दबी रहती हैं और छोटी बातें दिनों तक चलती हैं (चिंता, धड़कन)। किसी अनुष्ठान से पहले प्राणायाम और भावनाएं साझा करना।')))
  const me = g('Me')
  if (me && running.has('Me') && (house('Me') === 8 || [0, 9, 18].includes(me.nakshatraIndex))) {
    const feminine = me.rashi % 2 === 0 || ['Mo', 'Ve'].some(p => g(p as RemedyGraha)?.rashi === me.rashi)
    out.push(feminine
      ? t(bi('Mercury runs from the 8th or a Ketu nakshatra, but with feminine energy (even sign or with Moon / Venus): the remedy goes to a fierce Devi rather than Ganapati — tantric, so only with the vidhan.', 'बुध 8वें या केतु के नक्षत्र से चल रहा है, पर स्त्री ऊर्जा के साथ (सम राशि या चंद्र / शुक्र साथ): उपाय गणपति की जगह उग्र देवी का — तांत्रिक, केवल विधान के साथ।'))
      : t(bi('Mercury (Ganapati) runs from the 8th or a Ketu nakshatra: the form is Uchchhishta (tantric) Ganapati — plain Ganapati mantras will not act. Only with the vidhan.', 'बुध (गणपति) 8वें या केतु के नक्षत्र से चल रहा है: रूप उच्छिष्ट (तांत्रिक) गणपति — साधारण गणपति मंत्र असर नहीं करेंगे। केवल विधान के साथ।')))
  }
  if ((me && (me.rashi === 1 || me.rashi === 8)) || house('Ke') === 1) out.push(t(bi('Mercury in a Mars sign or Ketu in the lagna: words get stuck under pressure (interviews, stammering, palpitations). Baglamukhi — who holds the tongue — weekly darshan (Wednesday or Saturday).', 'बुध मंगल की राशि में या लग्न में केतु: दबाव में शब्द अटकते हैं (इंटरव्यू, हकलाना, धड़कन)। बगलामुखी — जो जीभ थामती हैं — साप्ताहिक दर्शन (बुधवार या शनिवार)।')))
  if (house(L6) === 9) out.push(t(bi('6th lord in the 9th: fortune rises through service — a job first, business later. A remedy "for the business" will not work before that.', 'षष्ठेश 9वें में: भाग्य सेवा से उदय — पहले नौकरी, व्यापार बाद में। उससे पहले "व्यापार के लिए" उपाय काम नहीं करेगा।')))
  if (focus === 'marriage' && (house('Ju') === 9 || running.has('Ju'))) out.push(t(bi('Jupiter (the marriage karaka for women) is involved: worship deities as a couple — Shiva–Parvati tied with kalava (gathbandhan), Ram–Sita, Lakshmi–Narayana — never one alone.', 'गुरु (स्त्रियों के लिए विवाह कारक) शामिल: देवताओं की जोड़े में पूजा — कलावे से शिव-पार्वती गठबंधन, राम-सीता, लक्ष्मी-नारायण — अकेले कभी नहीं।')))
  if (md?.lord === 'Me' && me?.rashi === 4) out.push(t(bi('Mercury dasha with Mercury in Cancer: Mercury shows both the Vaishnav path and Maa Gauri — Ramcharitmanas holds Ram Darbar, Gauri, Shiva and Hanuman together.', 'बुध की दशा, बुध कर्क में: बुध वैष्णव मार्ग और मां गौरी दोनों दिखाता है — रामचरितमानस में राम दरबार, गौरी, शिव और हनुमान सब साथ।')))
  const sun = g('Su')
  if (sun && house('Su') === 12 && (['Ra', 'Ke'] as RemedyGraha[]).some(n => house(n) === 12 || house(n) === 6)) {
    out.push(t(bi('Sun in the 12th on the nodal axis: cannot take a stand for himself and is dominated by whoever wants to. This is behavioural — no ritual fixes it; at most a temple darshan for sadbuddhi.', 'सूर्य 12वें में राहु-केतु अक्ष पर: अपने लिए खड़ा नहीं हो पाता, जो चाहे दबा लेता है। यह व्यवहारिक है — कोई अनुष्ठान इसे ठीक नहीं करता; अधिक से अधिक सद्बुद्धि के लिए मंदिर दर्शन।')))
  }
  if (g(L1)?.dignity === 'debilitated' && house(L1) === 4) out.push(t(bi('Lagna lord debilitated in the 4th: stuck in the comfort zone. No remedy will be done; first get them out of the house.', 'लग्नेश 4थे में नीच: आराम के दायरे में अटका। कोई उपाय नहीं करेगा; पहले घर से बाहर निकालें।')))
  const karmic = [house(L5) === 11, house(L9) === 9, house(L8) === 12].filter(Boolean).length
  if (karmic >= 2) out.push(t(bi('Two or more of: 5th lord in the 11th, 9th lord in the 9th, 8th lord in the 12th — a karmic theme from the last birth: one trouble after another. Hold the Ishta\'s hand and be patient; no remedy cuts it.', 'इनमें से दो या अधिक: पंचमेश 11वें, नवमेश 9वें, अष्टमेश 12वें — पिछले जन्म की कार्मिक थीम: एक के बाद एक परेशानी। इष्ट का हाथ पकड़ें और धैर्य रखें; कोई उपाय इसे नहीं काटता।')))
  if (house('Ra') === 12) out.push(t(bi('Rahu in the 12th (the result house of a dispute): illusions of success — "it is going my way" — that do not materialise behind the curtain.', 'राहु 12वें (विवाद के परिणाम का भाव) में: सफलता के भ्रम — "मेरे पक्ष में हो रहा है" — जो पर्दे के पीछे साकार नहीं होते।')))
  const L9n = lordOf(9), L11 = lordOf(11)
  if (house(L9n) === 8) out.push(t(bi('9th lord in the 8th (12th from itself): the remedy that forms is a mantric one — mantras and path, not a physical upay.', 'नवमेश 8वें में (अपने से 12वें): जो उपाय बनता है वह मांत्रिक है — मंत्र और पाठ, भौतिक उपाय नहीं।')))
  const ve = g('Ve')
  if (ve && g('Ke')?.rashi === ve.rashi) out.push(t(bi('Venus with Ketu: people of the opposite sex come quickly and go quickly — friends and relatives too, not only partners. Keep some distance and no expectations.', 'शुक्र केतु के साथ: विपरीत लिंग के लोग जल्दी आते हैं और जल्दी जाते हैं — केवल साथी नहीं, मित्र और रिश्तेदार भी। थोड़ी दूरी रखें, अपेक्षा नहीं।')))
  const ju = g('Ju'), sa = g('Sa')
  if (ju && sa && ju.rashi === sa.rashi && [1, 4, 7].includes(house('Ju'))) out.push(t(bi('Jupiter and Saturn together in a kendra: money comes, but with difficulty (in the 10th, an upachaya, the story differs).', 'गुरु और शनि केंद्र में साथ: पैसा आएगा, पर मुश्किल से (10वें में, जो उपचय है, कहानी अलग)।')))
  if (md?.lord === 'Ra' && g('Ra')?.rashi === 4) out.push(t(bi('Rahu\'s mahadasha with Rahu in Cancer: a Krishna temple can open the luck.', 'राहु की महादशा, राहु कर्क में: कृष्ण मंदिर से भाग्य उदय हो सकता है।')))
  if (house(L11) === 12) out.push(t(bi('11th lord in the 12th: desires are fulfilled — and any raja yoga fruits — only once the person goes out, away from home and family.', 'एकादशेश 12वें में: इच्छाएं — और कोई राजयोग — तभी फलते हैं जब व्यक्ति घर-परिवार से बाहर निकले।')))
  const inKendra = [...grahas.keys()].filter(id => [1, 4, 7, 10].includes(house(id))).length
  if (inKendra >= 4) out.push(t(bi('Four or more planets in kendras: in Jaimini read the Mandooka dasha.', 'केंद्रों में चार या अधिक ग्रह: जैमिनी में मंडूक दशा देखें।')))
  if (moon?.nakshatraIndex === 26) out.push(t(bi('Moon in Revati, a chhidra nakshatra: work keeps getting stuck.', 'चंद्र रेवती में, छिद्र नक्षत्र: काम अटकते रहते हैं।')))
  if (g('Ke')?.nakshatraIndex === 8) out.push(t(bi('Ketu in Ashlesha holds on and does not let go: grief and hurt are kept inside — letting go and sharing are part of the remedy.', 'केतु आश्लेषा में पकड़ कर रखता है, छोड़ता नहीं: दुख और चोट भीतर रहते हैं — छोड़ना और साझा करना उपाय का हिस्सा है।')))
  if (g(L12)?.dignity === 'debilitated' && g(L6)?.dignity === 'exalted') out.push(t(bi('6th lord exalted, 12th lord debilitated: the fight is strong but its result is weak — a krura remedy is needed for disputes.', 'षष्ठेश उच्च, द्वादशेश नीच: लड़ाई मजबूत पर परिणाम कमजोर — विवाद में क्रूर उपाय चाहिए।')))
  return out
}
