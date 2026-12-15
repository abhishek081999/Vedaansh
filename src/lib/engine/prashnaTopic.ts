// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaTopic.ts
//  Guesses the kind of praśna question from its text (English, Hindi or
//  Hinglish keywords), so the AI prompt can name the karya bhava and read
//  the karyesh without the user picking a topic. A guess only: the UI lets
//  the user override it. Pure.
// ─────────────────────────────────────────────────────────────

import type { QuestionKind } from './prashnaQuestions'

/** Patterns per kind. Order breaks ties (more specific kinds first). */
const PATTERNS: Array<[QuestionKind, RegExp[]]> = [
  ['propertySale', [/\b(sell|sale|selling|sold)\b[^.?!]*\b(house|flat|land|plot|property|apartment|home|shop)\b/, /\b(property|plot|flat|land)\b[^.?!]*\b(sell|sale|sold|buyer)\b/, /बेच|बिक्री|बिकेगा|बिकेगी|प्रॉपर्टी/, /\bbik(e|egi|ega)\b|\bbech/]],
  ['missing', [/\bmissing (person|child|son|daughter|boy|girl)\b/, /\b(son|daughter|brother|sister|husband|wife|father|mother|child|boy|girl|friend|he|she)\b[^.?!]*\b(missing|disappeared|ran away|run away|left home|not (come|came|returned) (back|home))\b/, /\b(ran away|run away|runaway|eloped|disappeared|whereabouts)\b/, /लापता|गायब|भाग (गया|गई|गए)|घर छोड़/, /(बेटा|बेटी|भाई|बहन|पति|पत्नी|पिता|माँ|बच्चा|बच्ची|लड़का|लड़की)[^.?!।]*(गुम|लापता|गायब|लौट)/, /\b(lapata|laapata|gayab|bhag gay[aie])\b/]],
  ['lost', [/\b(lost|stolen|theft|thief|missing|misplaced|robbed|burglary)\b/, /\bfind (my|the|our)\b/, /चोरी|खो (गया|गई|गए)|खोया|गुम/, /\b(chori|kho gay[aie]|gum)\b/]],
  ['police', [/\b(police|fir|arrest(ed)?|jail|bail|custody)\b/, /पुलिस|गिरफ्तार|जेल|ज़मानत|जमानत/]],
  ['accident', [/\b(accident|crash|injur(y|ed)|collision)\b/, /दुर्घटना|हादसा|एक्सीडेंट/]],
  ['entity', [/\b(spirit|ghost|entity|haunt(ed|ing)?|possess(ed|ion)|paranormal|black magic)\b/, /आत्मा|भूत|प्रेत|साया|टोना|जादू/, /\b(bhoot|pret|saaya|aatma)\b/]],
  ['transfer', [/\b(transfer|transferred|posting|relocat(e|ion))\b/, /तबादला|स्थानांतरण|ट्रांसफर/, /\btabadla\b/]],
  ['promotion', [/\b(promotion|promoted|increment|appraisal|hike|raise)\b/, /पदोन्नति|प्रमोशन|तरक्की/, /\btarakki\b/]],
  ['children', [/\b(child|children|baby|babies|pregnan(t|cy)|conceive|conception|son|daughter|kids?)\b/, /संतान|बच्च|गर्भ|पुत्र|पुत्री/, /\b(santan|bachch?a|garbh)\b/]],
  ['marriage', [/\b(marr(y|ied|iage)|wedding|spouse|husband|wife|fianc[eé]e?|engagement|divorce|relationship|boyfriend|girlfriend|partner|love|proposal)\b/, /विवाह|शादी|पति|पत्नी|रिश्ता|सगाई|प्रेम|तलाक/, /\b(shaadi|shadi|vivah|rishta|sagai)\b/]],
  ['health', [/\b(health|ill|illness|sick|sickness|disease|surgery|operation|hospital|recover(y)?|cure|treatment|fever|pain|patient)\b/, /स्वास्थ्य|बीमार|रोग|ऑपरेशन|अस्पताल|इलाज|सेहत/, /\b(bimar|beemar|rog|ilaaj|sehat)\b/]],
  ['quarrel', [/\b(quarrel|fight|dispute|argument|enemy|enemies|court|case|lawsuit|litigation|conflict)\b/, /झगड़ा|झगड़े|लड़ाई|विवाद|मुकदमा|शत्रु|कोर्ट/, /\b(jhagda|ladai|mukadma)\b/]],
  ['investment', [/\b(invest(ment|ing)?|business|deal|partnership|profit|venture|startup|loan|offer)\b/, /निवेश|व्यापार|व्यवसाय|बिज़नेस|बिजनेस|सौदा|मुनाफ़ा|लाभ/, /\b(vyapar|nivesh|munafa)\b/]],
  ['job', [/\b(job|jobs|interview|employment|hired|hiring|vacancy|selection|selected|recruit(ment)?|career|work|placement|offer letter)\b/, /नौकरी|साक्षात्कार|इंटरव्यू|रोज़गार|रोजगार|चयन/, /\b(naukri|naukari)\b/]],
]

/** The kind of question its text most likely asks, or null when nothing matches. */
export function detectQuestionKind(text: string | null | undefined): QuestionKind | null {
  const s = (text ?? '').toLowerCase()
  if (!s.trim()) return null
  let best: QuestionKind | null = null
  let bestScore = 0
  for (const [kind, res] of PATTERNS) {
    const score = res.reduce((n, re) => n + (re.test(s) ? 1 : 0), 0)
    if (score > bestScore) { best = kind; bestScore = score }
  }
  return best
}

/** Book saham topic for each kind of question. */
export const KIND_SAHAM_TOPIC: Record<QuestionKind, string> = {
  job: 'career', promotion: 'career', transfer: 'career',
  marriage: 'marriage', children: 'children',
  health: 'health', accident: 'health',
  propertySale: 'property', lost: 'general', missing: 'travel', quarrel: 'dispute', police: 'dispute',
  entity: 'general', investment: 'money',
}
