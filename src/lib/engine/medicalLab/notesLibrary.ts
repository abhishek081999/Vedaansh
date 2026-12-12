// ─────────────────────────────────────────────────────────────
//  src/lib/engine/medicalLab/notesLibrary.ts
//  Medical Lab notes library: every class teaching in one place,
//  split into sections of tables, mind maps, lists and callouts.
//  Built from the knowledge tables so the notes and the analysis
//  never drift apart. Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { getNakshatraMedical } from '@/lib/engine/nakshatraMedical'
import {
  AYURVEDA, CANCER_NOTES, CASES, CHAKRAS, CHILD_KARMA, COUNSEL, HOUSE_BODY, LIFESTYLE, METHOD, MUKHA_TEXT,
  NAK_DEITY_KARMA, NAK_GROUPS, NAK_MUKHA, NAK_SYSTEMS, PERSPECTIVE, PLANET_BODY, SIGN_BODY, SPECIAL_POINTS,
  SYSTEMS, TITHI_LORD, VANASPATI, bi, type Bi, type Mukha, type SystemId,
} from '@/lib/engine/medicalLab/knowledge'
import { RULE_GROUPS, ruleCatalog, type RuleGroup } from '@/lib/engine/medicalLab/rules'
import type { MedCtx } from '@/lib/engine/medicalLab/ctx'

export type NoteBlock =
  | { kind: 'list'; title?: string; items: string[] }
  | { kind: 'table'; title?: string; head: string[]; rows: string[][] }
  | { kind: 'mindmap'; title?: string; root: string; branches: { label: string; items: string[] }[] }
  | { kind: 'callout'; title?: string; tone: 'info' | 'warn'; text: string }
  | { kind: 'cases'; title?: string; items: { title: string; text: string }[] }

export interface NoteSection { id: string; title: string; intro: string; blocks: NoteBlock[] }

const DOSHA_HI: Record<string, string> = { Vata: 'वात', Pitta: 'पित्त', Kapha: 'कफ' }

const PLANETS = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

const GROUP_NAME: Record<RuleGroup, Bi> = {
  vitality: bi('Vitality and constitution', 'जीवन शक्ति और शरीर रचना'),
  brain: bi('Brain, nerves and mind', 'मस्तिष्क, नसें और मन'),
  senses: bi('Eyes, ears, face', 'आंखें, कान, चेहरा'),
  chest: bi('Throat, chest and heart', 'गला, छाती और हृदय'),
  abdomen: bi('Digestion and abdomen', 'पाचन और पेट'),
  pelvis: bi('Kidneys, reproductive, excretory', 'किडनी, प्रजनन, उत्सर्जन'),
  frame: bi('Spine, bones and limbs', 'रीढ़, हड्डियां और अंग'),
  skin: bi('Skin and allergy', 'त्वचा और एलर्जी'),
  serious: bi('Serious and chronic', 'गंभीर और पुराने रोग'),
}

const WEIGHT: Record<1 | 2 | 3, Bi> = { 1: bi('Mild', 'हल्का'), 2: bi('Moderate', 'मध्यम'), 3: bi('Severe', 'गंभीर') }

export function buildNotesLibrary(c: MedCtx): NoteSection[] {
  const T = (xs: Bi[]) => xs.map((x) => c.t(x))
  const t = (x: Bi) => c.t(x)
  const h = (en: string, hi: string) => c.t(bi(en, hi))
  const sysName = new Map<SystemId, string>(SYSTEMS.map((s) => [s.id, c.t(s.name)]))
  const naks = (ids: readonly number[]) => ids.map((i) => c.nakName(i)).join(', ')
  const planets = (ids: string[]) => ids.map((p) => c.gName(p)).join(', ')

  const sections: NoteSection[] = []
  const add = (id: string, title: Bi, intro: Bi, blocks: NoteBlock[]) => sections.push({ id, title: t(title), intro: t(intro), blocks })

  // 1 ── Method
  add('method', bi('How to read a disease', 'रोग कैसे पढ़ें'),
    bi('The five factors, the order of checking and how promise, dasha and transit fit together.', 'पांच कारक, जांच का क्रम, और योग, दशा व गोचर कैसे साथ आते हैं।'), [
      { kind: 'mindmap', title: h('Reading a disease', 'रोग का पठन'), root: h('Disease', 'रोग'), branches: [
        { label: h('Planet — what kind', 'ग्रह — किस प्रकार का'), items: [h('karaka of the organ', 'अंग का कारक'), h('afflicting planet gives the nature', 'पीड़क ग्रह स्वभाव देता है'), h('dignity: exalted = ignorance, debilitated = fight', 'गरिमा: उच्च = अनदेखी, नीच = संघर्ष')] },
        { label: h('Nakshatra — exact organ', 'नक्षत्र — सटीक अंग'), items: [h('Moon nakshatra = mental karma', 'चंद्र नक्षत्र = मानसिक कर्म'), h('lagna nakshatra = physical karma', 'लग्न नक्षत्र = शारीरिक कर्म'), h('6th / 8th cusp = karma of disease', '6ठा / 8वां भाव = रोग का कर्म'), h('deity tells why it came', 'देवता बताता है क्यों आया')] },
        { label: h('House — function', 'भाव — कार्य'), items: [h('organ house', 'अंग का भाव'), h('link to 6, 8, 12 confirms', '6, 8, 12 से संबंध पुष्टि करता है'), h('1-5-9 brings treatment', '1-5-9 इलाज लाते हैं')] },
        { label: h('Sign — region', 'राशि — क्षेत्र'), items: [h('head to feet: Aries to Pisces', 'सिर से पैर: मेष से मीन'), h('element gives the dosha', 'तत्व दोष देता है')] },
        { label: h('Dasha — when', 'दशा — कब'), items: [h('chart gives probability', 'चार्ट संभावना देता है'), h('dasha confirms', 'दशा पुष्टि करती है'), h('transit pinpoints', 'गोचर सटीक करता है'), h('tithi lord triggers', 'तिथि स्वामी ट्रिगर करता है')] },
        { label: h('Vargas — confirm', 'वर्ग — पुष्टि'), items: ['D3', 'D6', 'D9', 'D27', 'D30'] },
      ] },
      { kind: 'list', title: h('Method notes', 'विधि के नोट्स'), items: T(METHOD) },
      { kind: 'table', title: h('Order of checking', 'जांच का क्रम'), head: [h('Step', 'चरण'), h('Check', 'जांच'), h('Why', 'क्यों')], rows: [
        ['1', h('Age and first dasha', 'आयु और पहली दशा'), h('by-birth or later disease', 'जन्म से या बाद का रोग')],
        ['2', h('Lagna, lagna lord, Moon, Sun', 'लग्न, लग्नेश, चंद्र, सूर्य'), h('body, mind and prana — the base', 'शरीर, मन और प्राण — आधार')],
        ['3', h('6th, 8th, 12th and their lords', '6ठा, 8वां, 12वां और उनके स्वामी'), h('disease, chronic, hospital', 'रोग, पुराना रोग, अस्पताल')],
        ['4', h('Organ house, sign and karaka', 'अंग का भाव, राशि और कारक'), h('which organ', 'कौन सा अंग')],
        ['5', h('Nakshatras of Moon, lagna, 6th, 8th', 'चंद्र, लग्न, 6ठे, 8वें के नक्षत्र'), h('exact organ and the karma', 'सटीक अंग और कर्म')],
        ['6', h('Special points: 22nd drekkana, 64th navamsha, Gulika', 'विशेष बिंदु: 22वां द्रेष्काण, 64वां नवमांश, गुलिक'), h('health-only danger points', 'केवल स्वास्थ्य के खतरे के बिंदु')],
        ['7', h('D3, D6, D9, D27, D30', 'D3, D6, D9, D27, D30'), h('the pattern must repeat', 'पैटर्न दोहराना चाहिए')],
        ['8', h('Dasha, transit, tithi', 'दशा, गोचर, तिथि'), h('when it opens and triggers', 'कब खुलता और ट्रिगर होता है')],
      ] },
    ])

  // 2 ── Body maps
  add('body', bi('Body maps: houses, signs, planets', 'शरीर के नक्शे: भाव, राशि, ग्रह'),
    bi('Kalapurusha: where each house and sign sits in the body, and what each planet rules.', 'कालपुरुष: शरीर में हर भाव और राशि कहां है, और हर ग्रह किसका स्वामी है।'), [
      { kind: 'table', title: h('Houses', 'भाव'), head: [h('House', 'भाव'), h('Body', 'शरीर'), h('Role in health', 'स्वास्थ्य में भूमिका')],
        rows: Array.from({ length: 12 }, (_, i) => [c.ord(i + 1), t(HOUSE_BODY[i + 1]!.body), t(HOUSE_BODY[i + 1]!.role)]) },
      { kind: 'table', title: h('Signs', 'राशियां'), head: [h('Sign', 'राशि'), h('Region', 'क्षेत्र')],
        rows: Array.from({ length: 12 }, (_, i) => [c.signName(i + 1), t(SIGN_BODY[i + 1]!)]) },
      { kind: 'mindmap', title: h('Planets in the body', 'शरीर में ग्रह'), root: h('Kalapurusha', 'कालपुरुष'),
        branches: PLANETS.map((p) => ({ label: c.gName(p), items: t(PLANET_BODY[p]!.body).split(/,\s*/) })) },
      { kind: 'table', title: h('Planets: logic and dosha', 'ग्रह: तर्क और दोष'), head: [h('Planet', 'ग्रह'), h('Logic', 'तर्क'), h('Dosha', 'दोष')],
        rows: PLANETS.map((p) => [c.gName(p), t(PLANET_BODY[p]!.logic), t(PLANET_BODY[p]!.dosha)]) },
    ])

  // 3 ── Organ systems
  add('systems', bi('Organ systems', 'अंग तंत्र'),
    bi('For each organ: its houses, karakas, signs, the diseases and the logic taught in class.', 'हर अंग के लिए: उसके भाव, कारक, राशियां, रोग और कक्षा में सिखाया तर्क।'), [
      { kind: 'table', head: [h('System', 'तंत्र'), h('Houses', 'भाव'), h('Karakas', 'कारक'), h('Signs', 'राशियां'), h('Diseases', 'रोग'), h('Logic', 'तर्क')],
        rows: SYSTEMS.filter((s) => !s.gender || c.female).map((s) => [t(s.name), s.houses.map(c.ord).join(', '), planets(s.karakas), s.signs.map(c.signName).join(', '), t(s.diseases), t(s.logic)]) },
    ])

  // 4 ── Nakshatras
  const mukhaRows = (['urdhva', 'tiryak', 'adho'] as Mukha[]).map((m) => [t(MUKHA_TEXT[m].name), t(MUKHA_TEXT[m].zone), t(MUKHA_TEXT[m].psyche), naks(NAK_MUKHA.flatMap((x, i) => (x === m ? [i] : [])))])
  add('nakshatras', bi('Nakshatras, deities and disease karma', 'नक्षत्र, देवता और रोग का कर्म'),
    bi('The nakshatra gives the exact organ; its deity tells why the disease came and how it behaves. Mukha (facing) gives the body zone.', 'नक्षत्र सटीक अंग देता है; उसका देवता बताता है रोग क्यों आया और कैसे चलता है। मुख शरीर का क्षेत्र देता है।'), [
      { kind: 'table', title: h('All 27 nakshatras', 'सभी 27 नक्षत्र'), head: [h('Nakshatra', 'नक्षत्र'), h('Lord', 'स्वामी'), h('Deity', 'देवता'), h('Dosha', 'दोष'), h('Mukha', 'मुख'), h('Systems', 'तंत्र'), h('Deity karma', 'देवता का कर्म')],
        rows: Array.from({ length: 27 }, (_, i) => {
          const m = getNakshatraMedical(i, c.lang)
          return [c.nakName(i), c.gName(m.lord), m.deity, c.hi ? DOSHA_HI[m.dosha] ?? m.dosha : m.dosha, t(MUKHA_TEXT[NAK_MUKHA[i]!].name), NAK_SYSTEMS[i]!.map((s) => sysName.get(s) ?? s).join(', '), NAK_DEITY_KARMA[i] ? t(NAK_DEITY_KARMA[i]!) : '—']
        }) },
      { kind: 'table', title: h('Mukha (facing) of the nakshatras', 'नक्षत्रों का मुख'), head: [h('Mukha', 'मुख'), h('Zone', 'क्षेत्र'), h('Mind', 'मन'), h('Nakshatras', 'नक्षत्र')], rows: mukhaRows },
      { kind: 'table', title: h('Disease groups of nakshatras', 'नक्षत्रों के रोग समूह'), head: [h('Group', 'समूह'), h('Nakshatras', 'नक्षत्र'), h('Why', 'क्यों')], rows: [
        [h('Asthma', 'अस्थमा'), naks(NAK_GROUPS.asthma), h('Rahu nakshatras — Ardra the strongest', 'राहु के नक्षत्र — आर्द्रा सबसे प्रबल')],
        [h('TB tendency', 'टीबी की प्रवृत्ति'), naks(NAK_GROUPS.tb), h('Ketu (Mula) and Mercury — infection, immunity drop', 'केतु (मूल) और बुध — संक्रमण, इम्युनिटी में गिरावट')],
        [h('Fluid, mucus', 'तरल, बलगम'), naks(NAK_GROUPS.fluid), h('Moon nakshatras — fluid imbalance', 'चंद्र के नक्षत्र — तरल असंतुलन')],
        [h('Lungs', 'फेफड़े'), naks(NAK_GROUPS.lungs), h('Moon and Mercury nakshatras of the lungs', 'फेफड़ों के चंद्र और बुध नक्षत्र')],
        [h('Blood cancer', 'ब्लड कैंसर'), naks(NAK_GROUPS.bloodCancer), h('blood nakshatras on Mars, Moon or lagna', 'मंगल, चंद्र या लग्न पर रक्त के नक्षत्र')],
      ] },
    ])

  // 5 ── Health perspective
  add('perspective', bi('Health perspective (turn it around)', 'स्वास्थ्य का दृष्टिकोण (उलटा सोचें)'),
    bi('In health a strong planet is not a shield. Read where the trouble comes from first.', 'स्वास्थ्य में बलवान ग्रह ढाल नहीं है। पहले देखें परेशानी कहां से आती है।'), [
      { kind: 'table', title: h('The reversal', 'उलटाव'), head: [h('Placement', 'स्थिति'), h('In general reading', 'सामान्य फलादेश में'), h('In health', 'स्वास्थ्य में')], rows: [
        [h('Exalted / own sign', 'उच्च / स्वराशि'), h('strength, good results', 'बल, शुभ फल'), h('comfort and ignorance — disease taken lightly, found late', 'आराम और अनदेखी — रोग को हल्के में लेना, देर से पता')],
        [h('Debilitated', 'नीच'), h('weakness', 'कमज़ोरी'), h('the will to fight — the person takes it seriously', 'लड़ने की इच्छा — व्यक्ति गंभीरता से लेता है')],
        [h('Benefic (Jupiter, Venus)', 'शुभ (गुरु, शुक्र)'), h('protection', 'रक्षा'), h('can be the one that harms: Venus kidneys, Jupiter liver and gall bladder', 'वही नुकसान कर सकता है: शुक्र किडनी, गुरु लीवर और पित्ताशय')],
        [h('1-5-9 link', '1-5-9 संबंध'), h('luck, escape', 'भाग्य, बचाव'), h('treatment and the right doctor — not escape from the disease', 'इलाज और सही डॉक्टर — रोग से बचाव नहीं')],
        [h('Organ house linked to 6, 8, 12', 'अंग भाव 6, 8, 12 से जुड़ा'), h('—', '—'), h('disease confirmed; without the link it is temporary', 'रोग पक्का; संबंध न हो तो अस्थायी')],
      ] },
      { kind: 'list', items: T(PERSPECTIVE) },
    ])

  // 6 ── Severity and recovery
  add('severity', bi('Severity ladder and recovery', 'गंभीरता की सीढ़ी और रिकवरी'),
    bi('How serious it is and how well and how fast the person recovers. The lab grades every organ with these rungs.', 'कितना गंभीर है और व्यक्ति कितनी अच्छी तरह और कितनी जल्दी ठीक होता है। लैब हर अंग को इन्हीं सीढ़ियों से आंकती है।'), [
      { kind: 'table', title: h('Severity ladder (lungs example from class)', 'गंभीरता की सीढ़ी (कक्षा का फेफड़ों का उदाहरण)'), head: [h('Rung', 'स्तर'), h('Condition', 'शर्त'), h('What it means', 'अर्थ')], rows: [
        [h('Mild', 'हल्का'), h('organ house afflicted, but a benefic aspect on it', 'अंग भाव पीड़ित, पर उस पर शुभ दृष्टि'), h('manageable', 'संभालने योग्य')],
        [h('Moderate', 'मध्यम'), h('4th–6th link and a weak Moon', '4थे–6ठे का संबंध और कमज़ोर चंद्र'), h('keeps coming back', 'बार-बार लौटता है')],
        [h('Severe', 'गंभीर'), h('linked to 6/8/12, or with Saturn or Rahu', '6/8/12 से जुड़ा, या शनि या राहु के साथ'), h('serious, chronic', 'गंभीर, पुराना')],
        [h('Life-threatening', 'जानलेवा'), h('organ house, lagna and Moon all afflicted, dasha active, planets, houses and nakshatras all point to the same disease', 'अंग भाव, लग्न और चंद्र सब पीड़ित, दशा सक्रिय, ग्रह, भाव और नक्षत्र सब एक ही रोग की ओर'), h('danger — say it only with full confidence', 'खतरा — पूरे विश्वास से ही कहें')],
      ] },
      { kind: 'callout', tone: 'info', title: h('Shifts', 'बदलाव'), text: h('Up one rung when three or more vargas repeat the affliction. Down one rung when Jupiter protects the organ house and there is no 8th link.', 'तीन या अधिक वर्ग पीड़ा दोहराएं तो एक स्तर ऊपर। गुरु अंग भाव की रक्षा करे और 8वें से संबंध न हो तो एक स्तर नीचे।') },
      { kind: 'table', title: h('Recovery', 'रिकवरी'), head: [h('Helps', 'सहायक'), h('Holds back', 'बाधक')], rows: [
        [h('Jupiter aspects the organ house or the Moon', 'गुरु की अंग भाव या चंद्र पर दृष्टि'), h('Saturn and Rahu dominate', 'शनि और राहु हावी')],
        [h('Strong lagna lord', 'बलवान लग्नेश'), h('8th house active (dasha lord rules or sits in it)', '8वां भाव सक्रिय (दशा स्वामी उसका स्वामी या उसमें)')],
        [h('Benefic dasha', 'शुभ दशा'), h('Jupiter weak or afflicted', 'गुरु कमज़ोर या पीड़ित')],
        [h('Debilitated karaka — will to fight; 1-5-9 — right treatment', 'नीच कारक — लड़ने की इच्छा; 1-5-9 — सही इलाज'), h('Organ house tied to the 8th', 'अंग भाव 8वें से जुड़ा')],
      ] },
      { kind: 'table', title: h('Speed of recovery', 'रिकवरी की गति'), head: [h('Sign', 'संकेत'), h('Speed', 'गति'), h('Example', 'उदाहरण')], rows: [
        [c.gName('Sa'), h('slow', 'धीमी'), h('TB', 'टीबी')],
        [c.gName('Ma'), h('fast', 'तेज़'), h('pneumonia', 'निमोनिया')],
        [c.nakName(21), h('slow — the person nurses the illness', 'धीमी — व्यक्ति बीमारी को पालता है'), '—'],
        [c.nakName(0), h('sudden healing', 'अचानक ठीक होना'), '—'],
        [c.nakName(26), h('change the treatment', 'इलाज बदलें'), '—'],
      ] },
    ])

  // 7 ── Vargas
  add('vargas', bi('Divisional charts for health', 'स्वास्थ्य के लिए वर्ग चार्ट'),
    bi('A combination in D1 is a promise; it is real when the pattern repeats in the vargas.', 'D1 में योग एक वादा है; वर्गों में पैटर्न दोहराए तब वह वास्तविक है।'), [
      { kind: 'table', head: [h('Varga', 'वर्ग'), h('Shows', 'क्या दिखाता है'), h('What to look for', 'क्या देखें')], rows: [
        ['D3', h('drekkana — body parts, the 22nd drekkana', 'द्रेष्काण — अंग, 22वां द्रेष्काण'), h('malefic on the organ sign, karaka with a malefic', 'अंग राशि पर पाप ग्रह, कारक पाप ग्रह के साथ')],
        ['D6', h('shashtamsha — disease and enemies', 'षष्ठांश — रोग और शत्रु'), h('karaka debilitated or in 6/8/12 with a malefic', 'कारक नीच या 6/8/12 में पाप ग्रह के साथ')],
        ['D9', h('navamsha — inner strength, the 64th navamsha', 'नवमांश — भीतरी बल, 64वां नवमांश'), h('does the D1 affliction repeat?', 'क्या D1 की पीड़ा दोहराती है?')],
        ['D27', h('bhamsha — strength to fight', 'भांश — लड़ने की शक्ति'), h('strong karaka = the body can fight', 'बलवान कारक = शरीर लड़ सकता है')],
        ['D30', h('trimshamsha — misfortune and disease', 'त्रिंशांश — दुर्भाग्य और रोग'), h('always open it; disease shows here', 'इसे हमेशा खोलें; रोग यहीं दिखता है')],
      ] },
      { kind: 'callout', tone: 'info', text: h('The lab counts a varga as confirming when the organ sign holds a malefic, or a karaka is joined by a malefic or debilitated there (2 points or more).', 'लैब किसी वर्ग को तब पुष्टि मानती है जब अंग राशि में पाप ग्रह हो, या कारक वहां पाप ग्रह के साथ या नीच हो (2 या अधिक अंक)।') },
    ])

  // 8 ── Combinations index
  const cat = ruleCatalog(c)
  add('combinations', bi('All classical combinations', 'सभी शास्त्रीय योग'),
    bi('Every combination the lab checks, grouped by area, with its logic. Apply them liberally, not literally — except those marked literal.', 'लैब जो भी योग जांचती है, क्षेत्र के अनुसार, उसके तर्क के साथ। इन्हें शब्दशः नहीं, उदारता से लगाएं — सिवाय उनके जो शाब्दिक चिह्नित हैं।'),
    RULE_GROUPS.flatMap((g): NoteBlock[] => {
      const rs = cat.filter((r) => r.group === g)
      return rs.length ? [{ kind: 'table', title: `${t(GROUP_NAME[g])} (${rs.length})`, head: [h('Combination', 'योग'), h('Weight', 'भार'), h('Logic', 'तर्क')],
        rows: rs.map((r) => [r.name + (r.literal ? h(' · literal', ' · शाब्दिक') : ''), r.tone === 'protect' ? h('Protective', 'रक्षक') : t(WEIGHT[r.weight]), r.logic]) }] : []
    }))

  // 9 ── Cancer
  add('cancer', bi('Cancer and tumours', 'कैंसर और ट्यूमर'),
    bi('Four planets together make the signature; each decides one part of the story.', 'चार ग्रह मिलकर संकेत बनाते हैं; हर एक कहानी का एक हिस्सा तय करता है।'), [
      { kind: 'mindmap', root: h('Cancer signature', 'कैंसर का संकेत'), branches: [
        { label: c.gName('Ma'), items: [h('cuts and inflames', 'काटता और सुजाता है'), h('bone marrow in blood cancer', 'ब्लड कैंसर में अस्थि मज्जा')] },
        { label: c.gName('Ra'), items: [h('multiplies cells', 'कोशिकाएं बढ़ाता है'), h('with Jupiter: uncontrolled growth', 'गुरु के साथ: अनियंत्रित वृद्धि')] },
        { label: c.gName('Sa'), items: [h('decides the stage', 'स्टेज तय करता है'), h('stronger Saturn = later diagnosis', 'बलवान शनि = देर से डायग्नोसिस')] },
        { label: c.gName('Ju'), items: [h('decides the speed', 'गति तय करता है'), h('stronger Jupiter = faster growth', 'बलवान गुरु = तेज़ वृद्धि'), h('benefic dasha starts the healing', 'शुभ दशा हीलिंग शुरू करती है')] },
        { label: c.gName('Ke'), items: [h('surgery', 'सर्जरी')] },
        { label: c.gName('Me'), items: [h('brain cancer', 'मस्तिष्क कैंसर'), h('immunity in blood cancer', 'ब्लड कैंसर में इम्युनिटी')] },
      ] },
      { kind: 'list', items: T(CANCER_NOTES) },
      { kind: 'callout', tone: 'warn', text: h('Never announce cancer. Confirm in D6 and D30 with the dasha, and send for a check-up.', 'कैंसर की घोषणा कभी न करें। D6 और D30 में दशा के साथ पुष्टि करें और जांच के लिए भेजें।') },
    ])

  // 10 ── Children and balarishta
  add('children', bi('Children and balarishta', 'बच्चे और बालारिष्ट'),
    bi('Danger to health in the first 12 years, whose karma acts on the child, and what cancels it.', 'पहले 12 वर्षों में स्वास्थ्य का खतरा, किसका कर्म बच्चे पर असर करता है, और क्या इसे भंग करता है।'), [
      { kind: 'table', title: h('Whose karma acts', 'किसका कर्म असर करता है'), head: [h('Age', 'आयु'), h('Karma', 'कर्म')], rows: [
        ['0–4', h('the mother\'s past-life karma', 'माता का पूर्व-जन्म कर्म')], ['4–8', h('the father\'s karma', 'पिता का कर्म')], ['8–12', h('the child\'s own karma', 'बच्चे का अपना कर्म')],
      ] },
      { kind: 'table', title: h('Balarishta combinations and cancellations', 'बालारिष्ट योग और भंग'), head: [h('Balarishta', 'बालारिष्ट'), h('Cancels it', 'भंग करता है')], rows: [
        [h('Moon in 6/8/12 under malefics', '6/8/12 में पाप दृष्ट चंद्र'), h('Strong Jupiter in the lagna', 'लग्न में बलवान गुरु')],
        [h('Moon in gandanta', 'गंडांत में चंद्र'), h('All benefics in kendras', 'सभी शुभ ग्रह केंद्र में')],
        [h('Weak Moon in the lagna, malefics in kendras and the 8th', 'लग्न में कमज़ोर चंद्र, केंद्र और 8वें में पाप ग्रह'), h('Strong lagna lord in a kendra with a benefic aspect', 'केंद्र में बलवान लग्नेश, शुभ दृष्टि के साथ')],
        [h('Moon in the lagna, malefics in the 7th', 'लग्न में चंद्र, 7वें में पाप ग्रह'), h('Day birth in Krishna / night birth in Shukla paksha', 'दिन का जन्म कृष्ण / रात का जन्म शुक्ल पक्ष में')],
        [h('Moon hemmed by malefics, no benefic help', 'चंद्र पाप ग्रहों के बीच, शुभ सहायता नहीं'), h('Moon in a sign of Venus, Mercury or Jupiter (D1, D3, D9)', 'चंद्र शुक्र, बुध या गुरु की राशि में (D1, D3, D9)')],
        [h('Retrograde Jupiter or Venus in 6/8/12', '6/8/12 में वक्री गुरु या शुक्र'), h('Rahu in 3/6/11 with a benefic aspect', '3/6/11 में राहु, शुभ दृष्टि के साथ')],
        [h('Sandhya birth, Moon hora, gandanta Moon', 'संध्या जन्म, चंद्र होरा, गंडांत चंद्र'), h('Rahu in the lagna in Aries, Taurus or Cancer', 'मेष, वृषभ या कर्क लग्न में राहु')],
        [h('Vajramushti (clenched fist)', 'वज्रमुष्टि'), h('Waxing Moon seen by every benefic', 'बढ़ते चंद्र पर सभी शुभ ग्रहों की दृष्टि')],
        [h('Birth near an eclipse', 'ग्रहण के समय का जन्म'), h('Benefics in a trik house from lagna or Moon', 'लग्न या चंद्र से त्रिक भाव में शुभ ग्रह')],
      ] },
      { kind: 'list', items: T(CHILD_KARMA) },
    ])

  // 11 ── Special points
  add('special', bi('Special health points', 'स्वास्थ्य के विशेष बिंदु'),
    bi('Points used only for health: never in general prediction.', 'केवल स्वास्थ्य के लिए प्रयुक्त बिंदु: सामान्य फलादेश में कभी नहीं।'), [
      { kind: 'table', head: [h('Point', 'बिंदु'), h('How to find it', 'कैसे निकालें'), h('Use', 'उपयोग')], rows: [
        [h('22nd drekkana', '22वां द्रेष्काण'), h('8th from the lagna drekkana (0–10° same sign, 10–20° the 5th, 20–30° the 9th)', 'लग्न द्रेष्काण से 8वां (0–10° वही राशि, 10–20° 5वीं, 20–30° 9वीं)'), h('its lord\'s dasha can bring disease or danger', 'इसके स्वामी की दशा रोग या खतरा ला सकती है')],
        [h('64th navamsha', '64वां नवमांश'), h('Moon\'s degree placed in the 8th from the Moon', 'चंद्र का अंश चंद्र से 8वें में'), h('same — health only', 'वही — केवल स्वास्थ्य')],
        [h('Gulika', 'गुलिक'), h('Saturn\'s portion of the day or night', 'दिन या रात का शनि का भाग'), h('poisons the point it joins', 'जिस बिंदु से जुड़े उसे विषाक्त करता है')],
        [h('Mrityu bhaga', 'मृत्यु भाग'), h('critical degree of each planet in each sign', 'हर राशि में हर ग्रह का संवेदनशील अंश'), h('a planet there is fragile', 'वहां ग्रह नाज़ुक')],
        [h('Sarpa / pakshi drekkana', 'सर्प / पक्षी द्रेष्काण'), h('fixed drekkanas of Cancer, Scorpio, Pisces / Taurus', 'कर्क, वृश्चिक, मीन / वृषभ के निश्चित द्रेष्काण'), h('venom, sudden trouble', 'विष, अचानक परेशानी')],
      ] },
      { kind: 'list', items: T(SPECIAL_POINTS) },
    ])

  // 12 ── Timing
  add('timing', bi('Timing a disease', 'रोग का समय'),
    bi('Promise in the chart, dasha to open it, transit and tithi to trigger it.', 'चार्ट में वादा, खोलने के लिए दशा, ट्रिगर के लिए गोचर और तिथि।'), [
      { kind: 'mindmap', root: h('When', 'कब'), branches: [
        { label: h('Dasha', 'दशा'), items: [h('6th, 8th, 12th lords', '6ठे, 8वें, 12वें के स्वामी'), h('maraka lords', 'मारक स्वामी'), h('22nd drekkana and 64th navamsha lords', '22वें द्रेष्काण और 64वें नवमांश के स्वामी'), h('Yogini and Chara to cross-check', 'जांच के लिए योगिनी और चर')] },
        { label: h('Transit', 'गोचर'), items: [h('Saturn and Rahu from lagna and Moon', 'लग्न और चंद्र से शनि और राहु'), h('same degree within 1°', '1° के भीतर वही अंश'), h('Jupiter trine = healing', 'गुरु त्रिकोण = उपचार')] },
        { label: h('Tithi', 'तिथि'), items: [h('Ashtami, Amavasya are critical', 'अष्टमी, अमावस्या संवेदनशील'), h('afflicted birth tithi lord + weak Moon + active dasha = trigger', 'पीड़ित जन्म तिथि स्वामी + कमज़ोर चंद्र + सक्रिय दशा = ट्रिगर')] },
        { label: h('Moon', 'चंद्र'), items: [h('in a sensitive nakshatra on the day', 'उस दिन संवेदनशील नक्षत्र में')] },
      ] },
      { kind: 'table', title: h('Tithi lords', 'तिथि स्वामी'), head: [h('Tithi (Shukla / Krishna)', 'तिथि (शुक्ल / कृष्ण)'), h('Lord', 'स्वामी')],
        rows: [...TITHI_LORD.map((l, i) => [i === 14 ? h('15 (Purnima) / 30 (Amavasya)', '15 (पूर्णिमा) / 30 (अमावस्या)') : `${i + 1} / ${i + 16}`, i === 14 ? `${c.gName(l)} / ${c.gName('Ra')}` : c.gName(l)])] },
    ])

  // 13 ── Ayurveda and chakras
  add('ayurveda', bi('Ayurveda and chakras', 'आयुर्वेद और चक्र'),
    bi('The three doshas and the seven chakras with their planets.', 'तीन दोष और सात चक्र उनके ग्रहों के साथ।'), [
      { kind: 'list', title: h('Doshas', 'दोष'), items: T(AYURVEDA) },
      { kind: 'table', title: h('Chakras', 'चक्र'), head: [h('Chakra', 'चक्र'), h('Place', 'स्थान'), h('Planets', 'ग्रह'), h('When blocked', 'अवरुद्ध होने पर')],
        rows: CHAKRAS.map((k) => [t(k.name), t(k.place), planets(k.planets), t(k.effect)]) },
    ])

  // 14 ── Remedies and lifestyle
  add('remedies', bi('Vanaspati, food and lifestyle', 'वनस्पति, भोजन और जीवनशैली'),
    bi('Plants, food and the way of life the classes recommended.', 'कक्षाओं में सुझाए गए पौधे, भोजन और जीवनशैली।'), [
      { kind: 'list', title: h('Vanaspati', 'वनस्पति'), items: T(VANASPATI) },
      { kind: 'list', title: h('Lifestyle', 'जीवनशैली'), items: T(LIFESTYLE) },
    ])

  // 15 ── Counselling
  add('counsel', bi('How to counsel', 'परामर्श कैसे दें'),
    bi('What to say, what not to say, and when to send the person to a doctor.', 'क्या कहें, क्या न कहें, और कब व्यक्ति को डॉक्टर के पास भेजें।'), [
      { kind: 'callout', tone: 'warn', text: h('Astrology locates and times; the doctor diagnoses and treats.', 'ज्योतिष स्थान और समय बताता है; डॉक्टर निदान और इलाज करता है।') },
      { kind: 'list', items: T(COUNSEL) },
    ])

  // 16 ── Cases
  add('cases', bi('Case studies (anonymised)', 'केस स्टडी (गुमनाम)'),
    bi('Teaching cases from the classes, without names or birth data.', 'कक्षाओं के शिक्षण केस, बिना नाम या जन्म विवरण के।'), [
      { kind: 'cases', items: CASES.map((x) => ({ title: t(x.title), text: t(x.text) })) },
    ])

  return sections
}
