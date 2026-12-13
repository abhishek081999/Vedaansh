// ─────────────────────────────────────────────────────────────
//  src/lib/engine/childLab/knowledge.ts
//  Child (Santaan) lab: the class teachings as tables. Every string
//  is English + Hindi. Cases are anonymised (no student, client or
//  public-figure names, no birth details). Pure. Server only
//  (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { bi, type Bi } from '@/lib/engine/remedyWorkbench/knowledge'

export { bi, type Bi }

/** The nine grahas the classes use (no outer planets). */
export type Nine = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke'
export type ChildTypeId = 'rin' | 'dharmik' | 'moksha'
export type NakGroup = 'blessing' | 'neutral' | 'debt' | 'mixed'
export type ChildKind = 'blessing' | 'neutral' | 'debt' | 'transform'

// ── Sign facts used by the rules ──

export const EXALT: Partial<Record<Nine, number>> = { Su: 1, Mo: 2, Ma: 10, Me: 6, Ju: 4, Ve: 12, Sa: 7 }
export const DEBIL: Partial<Record<Nine, number>> = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1 }
export const OWN: Partial<Record<Nine, number[]>> = { Su: [5], Mo: [4], Ma: [1, 8], Me: [3, 6], Ju: [9, 12], Ve: [2, 7], Sa: [10, 11] }

// ── The 5th house ──

export const FIFTH_MEANINGS: { what: Bi; detail: Bi }[] = [
  { what: bi('Santaan', 'संतान'), detail: bi('Children and progeny — the main subject.', 'संतान और वंश — मुख्य विषय।') },
  { what: bi('Poorva punya', 'पूर्व पुण्य'), detail: bi('Merit carried from past lives: previously stored fortune.', 'पिछले जन्मों का संचित पुण्य: पहले से जमा भाग्य।') },
  { what: bi('Sanchit karma', 'संचित कर्म'), detail: bi('The karmic bank — the fixed deposit of past deeds.', 'कर्म का बैंक — पिछले कर्मों की सावधि जमा।') },
  { what: bi('Pad prapti', 'पद प्राप्ति'), detail: bi('Position, status and authority.', 'पद, प्रतिष्ठा और अधिकार।') },
  { what: bi('Mantra and sadhana', 'मंत्र और साधना'), detail: bi('Chanting, mantra siddhi and spiritual practice.', 'जप, मंत्र सिद्धि और आध्यात्मिक अभ्यास।') },
  { what: bi('Learning', 'विद्या'), detail: bi('Education and training — both giving and receiving.', 'शिक्षा और प्रशिक्षण — देना भी, लेना भी।') },
  { what: bi('Creativity and romance', 'सृजन और प्रेम'), detail: bi('Creative expression, love affairs, celebration.', 'सृजनात्मक अभिव्यक्ति, प्रेम संबंध, उत्सव।') },
  { what: bi('Followers and ministers', 'अनुयायी और मंत्री'), detail: bi('Disciples, advisers, counsellors; poetry and management.', 'शिष्य, सलाहकार, मंत्री; काव्य और प्रबंधन।') },
  { what: bi('Derived meanings', 'व्युत्पन्न अर्थ'), detail: bi('Mother\'s speech (2nd from the 4th), a sibling\'s skills (3rd from the 3rd), the partner\'s gains (11th from the 7th).', 'मां की वाणी (4थे से 2रा), भाई बहन का कौशल (3रे से 3रा), साथी का लाभ (7वें से 11वां)।') },
  { what: bi('Windfall', 'आकस्मिक लाभ'), detail: bi('Lottery and sudden gain — only when the 5th joins the 8th and the 11th; otherwise not.', 'लॉटरी और अचानक लाभ — केवल जब 5वां 8वें और 11वें से जुड़े; अन्यथा नहीं।') },
]

// ── The factors and the charts ──

export type FactorId = 'h5' | 'l5' | 'Ju' | 'Mo' | 'Ve' | 'Ma'
export const FACTOR: Record<FactorId, { name: Bi; role: Bi }> = {
  h5: { name: bi('5th house', '5वां भाव'), role: bi('The field of santaan: its sign, occupants and aspects.', 'संतान का क्षेत्र: उसकी राशि, उसमें बैठे ग्रह और दृष्टियां।') },
  l5: { name: bi('5th lord', '5वें का स्वामी'), role: bi('The platform where the soul\'s unfinished story completes.', 'वह मंच जहां आत्मा की अधूरी कहानी पूरी होती है।') },
  Ju: { name: bi('Jupiter', 'गुरु'), role: bi('Jiva karaka — the verdict on a new soul; in a woman\'s chart it carries both husband and child.', 'जीव कारक — नई आत्मा पर निर्णय; स्त्री की कुंडली में पति और संतान दोनों।') },
  Mo: { name: bi('Moon', 'चंद्र'), role: bi('Conception, the cycle and emotional readiness: an afflicted Moon brings conception trouble.', 'गर्भधारण, चक्र और भावनात्मक तैयारी: पीड़ित चंद्र गर्भधारण में समस्या देता है।') },
  Ve: { name: bi('Venus', 'शुक्र'), role: bi('Reproductive capacity: the seed in a man, the ovum in a woman.', 'प्रजनन क्षमता: पुरुष में बीज, स्त्री में अंडाणु।') },
  Ma: { name: bi('Mars', 'मंगल'), role: bi('Blood, the uterus and implantation: garbha.', 'रक्त, गर्भाशय और प्रत्यारोपण: गर्भ।') },
}

export type LayerId = 'D1' | 'D9' | 'D7' | 'moon'
export const LAYER: Record<LayerId, { name: Bi; role: Bi }> = {
  D1: { name: bi('D1 — the promise', 'D1 — वादा'), role: bi('Will children come: delay, denial, obstacles, medical issues. At the energy level everything is already visible here.', 'संतान होगी या नहीं: देरी, निषेध, बाधा, चिकित्सा समस्या। ऊर्जा स्तर पर सब यहीं दिखता है।') },
  D9: { name: bi('D9 — confirmation', 'D9 — पुष्टि'), role: bi('The D1 5th lord in D9, the D9 5th house and Jupiter\'s strength in both.', 'D1 के 5वें स्वामी की D9 में स्थिति, D9 का 5वां भाव और दोनों में गुरु का बल।') },
  D7: { name: bi('D7 — the blueprint', 'D7 — संतान का नक्शा'), role: bi('Number, nature and the parent–child relation. Check Jupiter, Rahu and Ketu first.', 'संख्या, स्वभाव और माता-पिता–संतान का रिश्ता। पहले गुरु, राहु और केतु देखें।') },
  moon: { name: bi('Chandra kundali — readiness', 'चंद्र कुंडली — तैयारी'), role: bi('Emotional and mental readiness, hormonal rhythm and conception timing. Underrated today; the ancients predicted mostly from the Moon.', 'भावनात्मक और मानसिक तैयारी, हार्मोन की लय और गर्भधारण का समय। आज कम आंकी जाती है; प्राचीन फलादेश अधिकतर चंद्र से होता था।') },
}

// ── Three kinds of children ──

export const CHILD_TYPE: Record<ChildTypeId, { name: Bi; text: Bi }> = {
  rin: { name: bi('Rinanubandh santaan — the debt child', 'ऋणानुबंध संतान — ऋण की संतान'), text: bi('Born to settle a karmic account. It can bring havoc and hardship into the parents\' life until the debt is paid — money, emotion or power and control.', 'कर्म का हिसाब चुकाने आई संतान। ऋण चुकने तक माता-पिता के जीवन में उथल-पुथल और कष्ट ला सकती है — धन, भावना या शक्ति और नियंत्रण का।') },
  dharmik: { name: bi('Dharmik santaan — the righteous child', 'धार्मिक संतान — धर्म की संतान'), text: bi('A child who uplifts the lineage and adds to it.', 'ऐसी संतान जो वंश को ऊपर उठाती है और उसमें जोड़ती है।') },
  moksha: { name: bi('Mokshadayi santaan — the liberating child', 'मोक्षदायी संतान — मुक्ति देने वाली संतान'), text: bi('A spiritual catalyst for the parents. Signatures: Ketu–Jupiter, Sun–Jupiter, Saturn–Rahu.', 'माता-पिता के लिए आध्यात्मिक उत्प्रेरक। पहचान: केतु–गुरु, सूर्य–गुरु, शनि–राहु।') },
}

// ── Planets in the 5th ──

export const IN_FIFTH: Record<Nine, Bi> = {
  Su: bi('Sun in the 5th: a proud, self-willed child; few children, and the father\'s authority shapes the bond. Sun on Jupiter or the Moon gives delay, not denial.', '5वें में सूर्य: स्वाभिमानी, अपनी चलाने वाली संतान; कम संतान, और पिता का अधिकार रिश्ता बनाता है। गुरु या चंद्र पर सूर्य देरी देता है, निषेध नहीं।'),
  Mo: bi('Moon in the 5th: emotional bond with children, a sensitive child; conception follows the mind and the cycle.', '5वें में चंद्र: संतान से भावनात्मक जुड़ाव, संवेदनशील संतान; गर्भधारण मन और चक्र के पीछे चलता है।'),
  Ma: bi('Mars in the 5th: a sharp, energetic child; watch miscarriage, surgery and caesarean.', '5वें में मंगल: तेज, ऊर्जावान संतान; गर्भपात, शल्य और सिजेरियन पर ध्यान।'),
  Me: bi('Mercury in the 5th: a clever, talkative child; few children, sometimes twins.', '5वें में बुध: चतुर, बोलने वाली संतान; कम संतान, कभी जुड़वां।'),
  Ju: bi('Jupiter in the 5th: blessing and wisdom, though the karaka in its own house can slow the first child.', '5वें में गुरु: आशीर्वाद और ज्ञान, पर अपने ही भाव में कारक पहली संतान को धीमा कर सकता है।'),
  Ve: bi('Venus in the 5th: a graceful, creative child; often daughters; pleasure with children.', '5वें में शुक्र: सुंदर, सृजनशील संतान; अक्सर पुत्री; संतान से सुख।'),
  Sa: bi('Saturn in the 5th: a karmic balancing child, delay and heavy karma. A retrograde Saturn alone gives only a mild delay.', '5वें में शनि: कर्म संतुलन वाली संतान, देरी और भारी कर्म। अकेला वक्री शनि केवल हल्की देरी देता है।'),
  Ra: bi('Rahu in the 5th: an uncontrollable, unpredictable child; IVF and unusual routes to conception. With Jupiter: intelligent but confused.', '5वें में राहु: बेकाबू, अप्रत्याशित संतान; आईवीएफ और असामान्य रास्ते। गुरु के साथ: बुद्धिमान पर उलझी हुई।'),
  Ke: bi('Ketu in the 5th: a detached, old soul; miscarriage or separation is possible; with Jupiter in the 9th, a lucky adopted child.', '5वें में केतु: विरक्त, पुरानी आत्मा; गर्भपात या अलगाव संभव; 9वें में गुरु हो तो भाग्यशाली गोद ली संतान।'),
}

/** Where the 5th lord sits: the platform on which the story completes. */
export const L5_IN: Record<number, Bi> = {
  1: bi('In the lagna: the child mirrors the self; you complete your own story through them.', 'लग्न में: संतान आपका प्रतिबिंब; उनके द्वारा आप अपनी कहानी पूरी करते हैं।'),
  2: bi('In the 2nd: children join family wealth and speech; the family grows through them.', '2रे में: संतान कुटुंब, धन और वाणी से जुड़ती है; परिवार उनसे बढ़ता है।'),
  3: bi('In the 3rd: courageous children, few in number; effort is needed.', '3रे में: साहसी संतान, संख्या में कम; प्रयास चाहिए।'),
  4: bi('In the 4th: a happy home with children; the mother and the house carry the bond.', '4थे में: संतान के साथ सुखी घर; मां और घर रिश्ते को संभालते हैं।'),
  5: bi('In the 5th: a strong, natural promise of children.', '5वें में: संतान का मजबूत, सहज वादा।'),
  6: bi('In the 6th: a debt child — dispute, illness or service tied to children; adoption can show.', '6ठे में: ऋण वाली संतान — संतान से जुड़ा विवाद, रोग या सेवा; गोद लेना दिख सकता है।'),
  7: bi('In the 7th: children follow marriage; the partner shapes the bond.', '7वें में: संतान विवाह के पीछे आती है; साथी रिश्ता बनाता है।'),
  8: bi('In the 8th: transformation — you cannot control the child; shocks and sudden turns around children.', '8वें में: रूपांतरण — संतान पर नियंत्रण नहीं; संतान के आसपास झटके और अचानक मोड़।'),
  9: bi('In the 9th: a dharmic, fortunate child who carries the blessings forward.', '9वें में: धार्मिक, भाग्यशाली संतान जो आशीर्वाद आगे ले जाती है।'),
  10: bi('In the 10th: the child continues the parent\'s work and name.', '10वें में: संतान माता-पिता का काम और नाम आगे ले जाती है।'),
  11: bi('In the 11th: desire for children fulfilled; can also show a child from a second marriage.', '11वें में: संतान की इच्छा पूरी; दूसरे विवाह से संतान भी दिखा सकता है।'),
  12: bi('In the 12th: loss or detachment — a child living far away, abroad, or a lost child.', '12वें में: हानि या विरक्ति — दूर, विदेश में रहने वाली संतान, या खोई संतान।'),
}

// ── Nakshatra: the child's soul agenda ──

export interface NakChild { group: NakGroup; agenda: Bi; parent: Bi; hidden: Bi }

/** Index 0 = Ashwini … 26 = Revati. */
export const NAK_CHILD: NakChild[] = [
  { group: 'neutral', agenda: bi('The healer: comes to heal or to be healed.', 'उपचारक: ठीक करने या ठीक होने आती है।'), parent: bi('Quick, restless care; early illnesses healed fast.', 'तेज, बेचैन देखभाल; जल्दी रोग, जल्दी ठीक।'), hidden: bi('An old service owed between the two.', 'दोनों के बीच पुरानी सेवा का ऋण।') },
  { group: 'debt', agenda: bi('Karmic justice: control and the carrying of burdens.', 'कर्म का न्याय: नियंत्रण और बोझ उठाना।'), parent: bi('Heavy duties; fights over control.', 'भारी जिम्मेदारी; नियंत्रण पर संघर्ष।'), hidden: bi('A life–death account from the past.', 'अतीत का जीवन–मृत्यु वाला हिसाब।') },
  { group: 'mixed', agenda: bi('The cutter: sharp, purifying, ego-driven.', 'काटने वाली: तीखी, शुद्ध करने वाली, अहं वाली।'), parent: bi('Ego clashes and harsh words.', 'अहं का टकराव और कठोर शब्द।'), hidden: bi('Pride that must be burnt.', 'अभिमान जिसे जलना है।') },
  { group: 'mixed', agenda: bi('Attachment: beauty, comfort and growth.', 'मोह: सुंदरता, सुख और बढ़त।'), parent: bi('Deep attachment; spoiling the child.', 'गहरा मोह; लाड़ में बिगाड़ना।'), hidden: bi('Clinging that has to loosen.', 'पकड़ जिसे ढीला होना है।') },
  { group: 'mixed', agenda: bi('The seeker: restless and curious.', 'खोजी: बेचैन और जिज्ञासु।'), parent: bi('A child hard to settle.', 'टिकने में कठिन संतान।'), hidden: bi('An unfinished search.', 'अधूरी खोज।') },
  { group: 'debt', agenda: bi('The storm: trauma that breaks and remakes.', 'तूफान: आघात जो तोड़कर फिर बनाता है।'), parent: bi('Tears, shocks, intense phases.', 'आंसू, झटके, तीव्र दौर।'), hidden: bi('Pain from a past bond returns to be washed.', 'पुराने रिश्ते का दर्द धुलने लौटता है।') },
  { group: 'neutral', agenda: bi('The second chance: return and renewal.', 'दूसरा अवसर: लौटना और नवीकरण।'), parent: bi('Things come back — sometimes after a miscarriage.', 'चीजें लौटती हैं — कभी गर्भपात के बाद।'), hidden: bi('A soul that tried before and comes again.', 'आत्मा जिसने पहले कोशिश की, फिर आती है।') },
  { group: 'blessing', agenda: bi('The nourisher: blessing and care.', 'पोषक: आशीर्वाद और देखभाल।'), parent: bi('A child who looks after the parents.', 'संतान जो माता-पिता की देखभाल करती है।'), hidden: bi('Merit returning as a child.', 'संतान के रूप में लौटता पुण्य।') },
  { group: 'debt', agenda: bi('The tightest karmic bond: control and entanglement.', 'सबसे कसा कर्म बंधन: नियंत्रण और उलझाव।'), parent: bi('Manipulation, hidden fights, emotional hooks.', 'चालाकी, छिपे संघर्ष, भावनात्मक फंदे।'), hidden: bi('The most dangerous debt of the 27.', '27 में सबसे खतरनाक ऋण।') },
  { group: 'mixed', agenda: bi('Ancestral: carries the lineage and its pride.', 'पैतृक: वंश और उसका गौरव साथ लाती है।'), parent: bi('Ancestors speak through the child.', 'पूर्वज संतान के द्वारा बोलते हैं।'), hidden: bi('Pitru karma — an ancestor may return.', 'पितृ कर्म — कोई पूर्वज लौट सकता है।') },
  { group: 'mixed', agenda: bi('Enjoyment: pleasure and comfort.', 'भोग: आनंद और आराम।'), parent: bi('Little discipline; indulgence.', 'कम अनुशासन; लाड़।'), hidden: bi('Pleasure that must find a limit.', 'भोग जिसे सीमा मिलनी है।') },
  { group: 'neutral', agenda: bi('Duty: a dependable helper.', 'कर्तव्य: भरोसेमंद सहायक।'), parent: bi('A child you can rely on.', 'ऐसी संतान जिस पर भरोसा हो।'), hidden: bi('A contract of support.', 'सहारे का अनुबंध।') },
  { group: 'neutral', agenda: bi('Control and skill: clever hands.', 'नियंत्रण और कौशल: कुशल हाथ।'), parent: bi('A skilful child who likes control.', 'कुशल संतान जिसे नियंत्रण पसंद।'), hidden: bi('Craft carried from the past.', 'अतीत से आया हुनर।') },
  { group: 'mixed', agenda: bi('Ego creation: pride and confusion.', 'अहं का निर्माण: गर्व और उलझन।'), parent: bi('Pride in the child, clashes of image.', 'संतान पर गर्व, छवि का टकराव।'), hidden: bi('A self-image to be rebuilt.', 'आत्म-छवि जिसे फिर बनना है।') },
  { group: 'neutral', agenda: bi('Independence: distance and freedom.', 'स्वतंत्रता: दूरी और आजादी।'), parent: bi('The child moves away early.', 'संतान जल्दी दूर चली जाती है।'), hidden: bi('A bond that needs space to heal.', 'रिश्ता जिसे भरने के लिए जगह चाहिए।') },
  { group: 'mixed', agenda: bi('Ambition: goals and comparison.', 'महत्वाकांक्षा: लक्ष्य और तुलना।'), parent: bi('Pressure to perform; comparison with others.', 'प्रदर्शन का दबाव; दूसरों से तुलना।'), hidden: bi('An old rivalry.', 'पुरानी प्रतिद्वंद्विता।') },
  { group: 'blessing', agenda: bi('Devotion: loyalty and friendship.', 'भक्ति: निष्ठा और मित्रता।'), parent: bi('A loyal child — a friend from a past life.', 'निष्ठावान संतान — पिछले जन्म का मित्र।'), hidden: bi('Friendship returning.', 'लौटती मित्रता।') },
  { group: 'debt', agenda: bi('Power struggle: the eldest\'s authority.', 'शक्ति का संघर्ष: बड़े का अधिकार।'), parent: bi('Who rules the house?', 'घर पर किसका राज?'), hidden: bi('A battle for authority unfinished.', 'अधिकार की अधूरी लड़ाई।') },
  { group: 'debt', agenda: bi('Reset: destruction and transformation at the root.', 'पुनःआरंभ: जड़ से विनाश और रूपांतरण।'), parent: bi('Upheaval that uproots old patterns.', 'उथल-पुथल जो पुराने ढर्रे उखाड़ती है।'), hidden: bi('Lineage karma cut at the root.', 'जड़ से कटता वंश कर्म।') },
  { group: 'mixed', agenda: bi('Pride and status: invincibility.', 'गर्व और प्रतिष्ठा: अजेय भाव।'), parent: bi('A child who must win.', 'संतान जिसे जीतना ही है।'), hidden: bi('Status owed or claimed.', 'प्रतिष्ठा जो देनी या लेनी है।') },
  { group: 'neutral', agenda: bi('Responsibility: the final victory through duty.', 'जिम्मेदारी: कर्तव्य से अंतिम जीत।'), parent: bi('A responsible child.', 'जिम्मेदार संतान।'), hidden: bi('A duty to be completed.', 'पूरा करने वाला कर्तव्य।') },
  { group: 'neutral', agenda: bi('The teacher: lessons through listening.', 'शिक्षक: सुनने से सीख।'), parent: bi('The child teaches the parent.', 'संतान माता-पिता को सिखाती है।'), hidden: bi('Lessons not learnt last time.', 'पिछली बार न सीखे पाठ।') },
  { group: 'mixed', agenda: bi('Wealth and rhythm: material success.', 'धन और लय: भौतिक सफलता।'), parent: bi('Wealth comes, but an emotional gap remains.', 'धन आता है, पर भावनात्मक दूरी रहती है।'), hidden: bi('Giving without closeness.', 'निकटता के बिना देना।') },
  { group: 'mixed', agenda: bi('The detached healer: secrets and isolation.', 'विरक्त उपचारक: रहस्य और एकांत।'), parent: bi('A child who keeps to themselves.', 'संतान जो अपने में रहती है।'), hidden: bi('Healing that needs solitude.', 'उपचार जिसे एकांत चाहिए।') },
  { group: 'mixed', agenda: bi('Transformation: dual karma, unpredictable.', 'रूपांतरण: दोहरा कर्म, अप्रत्याशित।'), parent: bi('Sudden swings between extremes.', 'छोरों के बीच अचानक झूलना।'), hidden: bi('Two accounts running at once.', 'एक साथ चलते दो हिसाब।') },
  { group: 'blessing', agenda: bi('Stability: deep, calm and mature.', 'स्थिरता: गहरी, शांत और परिपक्व।'), parent: bi('A grounding presence.', 'स्थिर करने वाली उपस्थिति।'), hidden: bi('An elder soul at rest.', 'विश्राम में बड़ी आत्मा।') },
  { group: 'blessing', agenda: bi('Closure: settlement and completion.', 'समापन: हिसाब पूरा होना।'), parent: bi('A child who completes things for the family.', 'संतान जो परिवार के काम पूरे करती है।'), hidden: bi('The last account closed kindly.', 'आखिरी हिसाब प्रेम से बंद।') },
]

export const NAK_GROUP_NAME: Record<NakGroup, Bi> = {
  blessing: bi('Blessing', 'आशीर्वाद'),
  neutral: bi('Neutral', 'सम'),
  debt: bi('Heavy debt', 'भारी ऋण'),
  mixed: bi('Mixed', 'मिश्रित'),
}

/** Rahu's nakshatras: Ardra, Swati, Shatabhisha — the lesson comes ten times over. */
export const RAHU_NAKS = [5, 14, 23]

// ── D7: each child, its kind and the seven parts ──

export const CHILD_KIND: Record<ChildKind, { name: Bi; text: Bi }> = {
  blessing: { name: bi('Blessing', 'आशीर्वाद'), text: bi('Benefics hold this child\'s house and lord: support and good karma.', 'इस संतान के भाव और स्वामी पर शुभ ग्रह: सहारा और अच्छा कर्म।') },
  neutral: { name: bi('Neutral', 'सम'), text: bi('Neither pull dominates: an ordinary give and take.', 'कोई खिंचाव हावी नहीं: साधारण लेन-देन।') },
  debt: { name: bi('Debt', 'ऋण'), text: bi('Malefic pressure on the house or lord: an account to be settled.', 'भाव या स्वामी पर पाप दबाव: चुकाने वाला हिसाब।') },
  transform: { name: bi('Transformational', 'रूपांतरणकारी'), text: bi('Rahu, Ketu or the 8th touches this child: the child changes the parent\'s life, or the bond turns unexpectedly.', 'राहु, केतु या 8वां इस संतान को छूता है: संतान माता-पिता का जीवन बदलती है, या रिश्ता अचानक मुड़ता है।') },
}

/** Saptamsha parts (deities) for an odd sign; reversed for even signs. */
export const D7_PARTS: { name: Bi; nature: Bi }[] = [
  { name: bi('Kshara (salt)', 'क्षार (खारा)'), nature: bi('harsh, tested', 'कठोर, परखा हुआ') },
  { name: bi('Ksheera (milk)', 'क्षीर (दूध)'), nature: bi('nourishing, pure', 'पोषक, शुद्ध') },
  { name: bi('Dadhi (curd)', 'दधि (दही)'), nature: bi('steady, cooling', 'स्थिर, शीतल') },
  { name: bi('Ajya (ghee)', 'आज्य (घी)'), nature: bi('auspicious, sacred', 'शुभ, पवित्र') },
  { name: bi('Ikshu rasa (cane juice)', 'इक्षु रस (गन्ने का रस)'), nature: bi('sweet, pleasant', 'मीठा, सुखद') },
  { name: bi('Madya (wine)', 'मद्य (मदिरा)'), nature: bi('intoxicating, restless', 'मादक, बेचैन') },
  { name: bi('Shuddha jala (pure water)', 'शुद्ध जल'), nature: bi('clear, detached', 'निर्मल, विरक्त') },
]

/** D7 houses that read each child in turn (1st child = D7 lagna). */
export const CHILD_HOUSES = [1, 3, 5, 7, 9, 11]

// ── Fertility ──

export const FERTILITY_ROLE: { id: Nine; role: Bi; male: Bi; female: Bi }[] = [
  { id: 'Mo', role: bi('Ritu — the cycle', 'ऋतु — चक्र'), male: bi('Mind and desire; fear blocks performance.', 'मन और इच्छा; डर प्रदर्शन रोकता है।'), female: bi('Hormones, the cycle, conception.', 'हार्मोन, चक्र, गर्भधारण।') },
  { id: 'Ve', role: bi('Beej — the seed', 'बीज'), male: bi('Semen quality and sperm count.', 'वीर्य की गुणवत्ता और शुक्राणु।'), female: bi('Ovum and ovulation.', 'अंडाणु और अंडोत्सर्ग।') },
  { id: 'Ma', role: bi('Garbha — the womb', 'गर्भ'), male: bi('Drive and blood; supports Venus.', 'ऊर्जा और रक्त; शुक्र का सहायक।'), female: bi('Uterus and implantation (with the 4th house).', 'गर्भाशय और प्रत्यारोपण (4थे भाव के साथ)।') },
  { id: 'Ju', role: bi('Jeevan — the life', 'जीवन'), male: bi('Life force in the seed.', 'बीज में जीवन शक्ति।'), female: bi('Foetal growth, month by month.', 'भ्रूण की बढ़त, महीने दर महीने।') },
  { id: 'Su', role: bi('Vitality', 'तेज'), male: bi('Primary with Venus: vitality of the seed.', 'शुक्र के साथ मुख्य: बीज का तेज।'), female: bi('Vital heat; too much burns.', 'जीवन ताप; अधिक हो तो जलाता है।') },
  { id: 'Sa', role: bi('Blockage', 'अवरोध'), male: bi('Delay, weakness, fear.', 'देरी, कमजोरी, डर।'), female: bi('Tube blockage, PCOS, fibroids (with Mars).', 'नलिका अवरोध, पीसीओएस, फाइब्रॉइड (मंगल के साथ)।') },
  { id: 'Ke', role: bi('Release', 'छूटना'), male: bi('Detachment from the act.', 'क्रिया से विरक्ति।'), female: bi('Miscarriage and ovum release.', 'गर्भपात और अंडाणु का छूटना।') },
  { id: 'Ra', role: bi('The unusual', 'असामान्य'), male: bi('Anxiety and haste.', 'चिंता और जल्दबाजी।'), female: bi('IVF, false pregnancy, hormonal noise.', 'आईवीएफ, झूठी गर्भावस्था, हार्मोन की गड़बड़ी।') },
]

/** Nakshatras of the Moon, Venus or Mars that the class tied to female fertility. */
export const FEMALE_NAK: Partial<Record<number, Bi>> = {
  18: bi('Moola: fallopian tube trouble or removal of the uterus.', 'मूल: नलिका की समस्या या गर्भाशय निकलना।'),
  8: bi('Ashlesha: hormonal imbalance.', 'आश्लेषा: हार्मोन असंतुलन।'),
  23: bi('Shatabhisha: weak ovum.', 'शतभिषा: कमजोर अंडाणु।'),
  5: bi('Ardra: miscarriage.', 'आर्द्रा: गर्भपात।'),
  17: bi('Jyeshtha: hormonal imbalance.', 'ज्येष्ठा: हार्मोन असंतुलन।'),
  14: bi('Swati: irregular cycle.', 'स्वाति: अनियमित चक्र।'),
  2: bi('Krittika: PCOS and excess heat.', 'कृत्तिका: पीसीओएस और अधिक ताप।'),
  1: bi('Bharani: infections of the reproductive organs.', 'भरणी: प्रजनन अंगों में संक्रमण।'),
}

export const INFERTILITY_TYPES: Bi[] = [
  bi('Impotence (cannot) vs celibacy (does not).', 'नपुंसकता (कर नहीं सकते) बनाम ब्रह्मचर्य (करते नहीं)।'),
  bi('Temporary vs permanent.', 'अस्थायी बनाम स्थायी।'),
  bi('Marriage-specific: fine before marriage, not after — or the reverse.', 'विवाह से जुड़ा: विवाह से पहले ठीक, बाद में नहीं — या उल्टा।'),
  bi('Psychological: fear, trauma, no desire.', 'मनोवैज्ञानिक: डर, आघात, इच्छा न होना।'),
  bi('Karmic: an account from the past.', 'कार्मिक: अतीत का हिसाब।'),
  bi('Dasha-bound or transit-bound: only in a period.', 'दशा या गोचर से बंधा: केवल एक अवधि में।'),
  bi('Physical: the organ itself.', 'शारीरिक: अंग स्वयं।'),
]

// ── Yogas (labels; conditions are coded in index.ts) ──

export type YogaId =
  | 'b1' | 'b2' | 'b3' | 'b4' | 'b5' | 'b6' | 'b7' | 'b8' | 'b9' | 'b10'
  | 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'c6' | 'c7' | 'c8'
  | 's1' | 's2' | 's3' | 's4' | 's5' | 's6' | 's7' | 's8' | 's9'

export const YOGA: Record<YogaId, Bi> = {
  b1: bi('5th house or 5th lord under benefic influence', '5वें भाव या 5वें स्वामी पर शुभ प्रभाव'),
  b2: bi('5th house, 5th lord and Jupiter all under benefic aspect', '5वां भाव, 5वां स्वामी और गुरु तीनों पर शुभ दृष्टि'),
  b3: bi('A strong lagna lord in the 5th with a strong Jupiter', '5वें में बलवान लग्नेश और बलवान गुरु'),
  b4: bi('Jupiter as 5th lord, strong, linked to the lagna lord', 'गुरु 5वें का स्वामी, बलवान, लग्नेश से जुड़ा'),
  b5: bi('Jupiter dignified across the ten vargas', 'दस वर्गों में गुरु गरिमा में'),
  b6: bi('Lagna lord and 5th lord conjunct, aspecting or in exchange', 'लग्नेश और 5वें स्वामी की युति, दृष्टि या परिवर्तन'),
  b7: bi('Lagna lord and 5th lord in kendras with a strong 2nd lord', 'लग्नेश और 5वां स्वामी केंद्र में, 2रे का स्वामी बलवान'),
  b8: bi('The navamsha lord of the lagna lord in a good house', 'लग्नेश का नवमांश स्वामी शुभ भाव में'),
  b9: bi('Lagna lord and 9th lord in the 7th, 2nd lord in the lagna', 'लग्नेश और 9वें स्वामी 7वें में, 2रे का स्वामी लग्न में'),
  b10: bi('The 7th lord\'s navamsha lord linked to the 1st, 9th or 2nd lord', '7वें स्वामी का नवमांश स्वामी 1ले, 9वें या 2रे स्वामी से जुड़ा'),
  c1: bi('Rahu in Sagittarius or Pisces, Jupiter, Saturn and Mars in the 5th, 9th lord in the 8th', 'धनु या मीन में राहु, 5वें में गुरु, शनि और मंगल, 9वें का स्वामी 8वें में'),
  c2: bi('9th lord in the 5th, Jupiter with Rahu, Mars in the 8th', '9वें का स्वामी 5वें में, गुरु राहु साथ, मंगल 8वें में'),
  c3: bi('Debilitated 9th lord, 12th lord in the 5th with or aspected by Rahu', 'नीच 9वें स्वामी, 12वें का स्वामी 5वें में राहु के साथ या उसकी दृष्टि में'),
  c4: bi('Jupiter debilitated, Rahu in the 1st or 5th, 5th lord in 6/8/12', 'गुरु नीच, राहु 1ले या 5वें में, 5वां स्वामी 6/8/12 में'),
  c5: bi('Leo or Scorpio lagna with Jupiter (5th lord) in the 8th', 'सिंह या वृश्चिक लग्न, 5वें का स्वामी गुरु 8वें में'),
  c6: bi('5th lord in the 8th with the Sun and the Moon', '5वें का स्वामी 8वें में सूर्य और चंद्र के साथ'),
  c7: bi('Jupiter in a Saturn navamsha; Saturn, Mars and the 5th lord in the 12th', 'गुरु शनि के नवमांश में; शनि, मंगल और 5वें स्वामी 12वें में'),
  c8: bi('Jupiter and Saturn in the lagna with Rahu in the 9th, or Jupiter with Rahu in the 12th', 'लग्न में गुरु शनि और 9वें में राहु, या 12वें में गुरु राहु'),
  s1: bi('Saturn and Sun in the 5th, weak Moon in the 7th, Rahu in the lagna, Jupiter in the 12th', '5वें में शनि सूर्य, 7वें में कमजोर चंद्र, लग्न में राहु, 12वें में गुरु'),
  s2: bi('Saturn as 5th lord in the 8th, Mars in the lagna, Jupiter in the 8th', 'शनि 5वें का स्वामी 8वें में, लग्न में मंगल, 8वें में गुरु'),
  s3: bi('A malefic in the lagna, Sun in the 12th, Saturn, Mercury or Mars in the 5th, 5th lord in the 8th', 'लग्न में पाप ग्रह, 12वें में सूर्य, 5वें में शनि, बुध या मंगल, 5वां स्वामी 8वें में'),
  s4: bi('Rahu in the lagna, Saturn in the 5th, Jupiter in the 8th', 'लग्न में राहु, 5वें में शनि, 8वें में गुरु'),
  s5: bi('Rahu in the lagna; Jupiter or Venus linked to Saturn–Moon; lagna lord in the 8th', 'लग्न में राहु; गुरु या शुक्र शनि–चंद्र से जुड़े; लग्नेश 8वें में'),
  s6: bi('Jupiter and the 5th lord both debilitated and aspected by debilitated planets', 'गुरु और 5वां स्वामी दोनों नीच, नीच ग्रहों की दृष्टि में'),
  s7: bi('Saturn in the 1st, Rahu in the 5th, Sun in the 8th, Mars in the 12th', '1ले में शनि, 5वें में राहु, 8वें में सूर्य, 12वें में मंगल'),
  s8: bi('7th lord in 6/8/12, Moon in the 5th, Saturn with Gulika in the lagna', '7वें का स्वामी 6/8/12 में, 5वें में चंद्र, लग्न में शनि गुलिक के साथ'),
  s9: bi('Saturn, Venus and the 8th lord in the 5th, Jupiter in the 8th', '5वें में शनि, शुक्र और 8वें का स्वामी, 8वें में गुरु'),
}

// ── Remedies by planet ──

export const REMEDY: Record<Nine, Bi> = {
  Su: bi('Sun: Surya arghya at sunrise and pitru tarpan — the father\'s line.', 'सूर्य: सूर्योदय पर अर्घ्य और पितृ तर्पण — पिता का वंश।'),
  Mo: bi('Moon: mantra, yantra and ayurveda — and medical care first; the Moon is the body\'s rhythm.', 'चंद्र: मंत्र, यंत्र और आयुर्वेद — और पहले चिकित्सा; चंद्र शरीर की लय है।'),
  Ma: bi('Mars: medical care for the uterus and blood; Skanda (Kartikeya) worship is the traditional prayer for a child.', 'मंगल: गर्भाशय और रक्त की चिकित्सा; स्कंद (कार्तिकेय) पूजा संतान की पारंपरिक प्रार्थना।'),
  Me: bi('Mercury: Shiva worship.', 'बुध: शिव पूजा।'),
  Ju: bi('Jupiter: Santan Gopal mantra and stotra; respect for teachers and elders.', 'गुरु: संतान गोपाल मंत्र और स्तोत्र; गुरुजनों और बड़ों का सम्मान।'),
  Ve: bi('Venus: Shiva worship.', 'शुक्र: शिव पूजा।'),
  Sa: bi('Saturn: seva and pitru karma — shraddha, tarpan, serving the old; patience with delay.', 'शनि: सेवा और पितृ कर्म — श्राद्ध, तर्पण, बुजुर्गों की सेवा; देरी में धैर्य।'),
  Ra: bi('Rahu: kanyadaan — helping a girl\'s marriage.', 'राहु: कन्यादान — किसी कन्या के विवाह में सहायता।'),
  Ke: bi('Ketu: Rudra worship (Rudrabhishek).', 'केतु: रुद्र पूजा (रुद्राभिषेक)।'),
}

// ── Adoption ──

export const ADOPT_HOUSE: { house: number; text: Bi }[] = [
  { house: 5, text: bi('Biological child', 'जैविक संतान') },
  { house: 9, text: bi('Adopted child — the child of dharma', 'गोद ली संतान — धर्म की संतान') },
  { house: 11, text: bi('A child from a second marriage', 'दूसरे विवाह से संतान') },
  { house: 4, text: bi('Raising someone else\'s child', 'किसी और की संतान को पालना') },
  { house: 12, text: bi('A lost child', 'खोई संतान') },
  { house: 8, text: bi('Loss and hidden matters', 'हानि और छिपे विषय') },
]

/** Age windows by planet for adoption (years). */
export const ADOPT_AGE: Record<Nine, { from: number; to: number | null }> = {
  Mo: { from: 24, to: 28 }, Ve: { from: 25, to: 30 }, Ma: { from: 28, to: 32 }, Me: { from: 30, to: 34 },
  Sa: { from: 34, to: 40 }, Ra: { from: 38, to: 44 }, Ke: { from: 42, to: null }, Ju: { from: 0, to: null }, Su: { from: 0, to: null },
}

export const AGE_FLAVOUR: { from: number; to: number | null; text: Bi }[] = [
  { from: 24, to: 28, text: bi('Emotional — the heart decides.', 'भावनात्मक — दिल फैसला करता है।') },
  { from: 28, to: 34, text: bi('Circumstantial — life arranges it.', 'परिस्थितिजन्य — जीवन व्यवस्था करता है।') },
  { from: 34, to: 40, text: bi('Karmic and duty-bound.', 'कार्मिक और कर्तव्य से बंधा।') },
  { from: 40, to: 48, text: bi('After loss.', 'हानि के बाद।') },
  { from: 48, to: null, text: bi('Spiritual.', 'आध्यात्मिक।') },
]

/** Sign of the D9 5th lord: why the adoption happens. */
export const ADOPT_REASON: Partial<Record<number, Bi>> = {
  7: bi('Libra: through a relationship.', 'तुला: किसी रिश्ते के कारण।'),
  8: bi('Scorpio: after losing a biological child.', 'वृश्चिक: जैविक संतान खोने के बाद।'),
  10: bi('Capricorn: duty or social obligation.', 'मकर: कर्तव्य या सामाजिक दायित्व।'),
  11: bi('Aquarius: duty or social cause.', 'कुंभ: कर्तव्य या सामाजिक कारण।'),
  3: bi('Gemini: a legal process.', 'मिथुन: कानूनी प्रक्रिया।'),
}

/** Janma nakshatra hints for adoption. */
export const ADOPT_NAK: Partial<Record<number, Bi>> = {
  18: bi('Moola: the lineage breaks and restarts.', 'मूल: वंश टूटता और फिर शुरू होता है।'),
  26: bi('Revati: adoption and taking in.', 'रेवती: गोद लेना और अपनाना।'),
  16: bi('Anuradha: a loyal child not of the blood.', 'अनुराधा: खून की नहीं पर निष्ठावान संतान।'),
}

// ── The twelve kinds of sons (classical list) ──

export const PUTRA_TYPES: { name: Bi; text: Bi }[] = [
  { name: bi('Aurasa', 'औरस'), text: bi('Born of one\'s own wife — the biological child.', 'अपनी पत्नी से जन्मा — जैविक संतान।') },
  { name: bi('Kshetraja', 'क्षेत्रज'), text: bi('Born of the wife by another, with sanction.', 'अनुमति से पत्नी से दूसरे द्वारा जन्मा।') },
  { name: bi('Dattaka', 'दत्तक'), text: bi('Given in adoption by the parents.', 'माता-पिता द्वारा गोद दिया गया।') },
  { name: bi('Kritrima', 'कृत्रिम'), text: bi('Made a son by choice — taken in as an adult.', 'चुनकर पुत्र बनाया — बड़ा होकर अपनाया।') },
  { name: bi('Gudhotpanna', 'गूढ़ोत्पन्न'), text: bi('Born secretly; the father unknown.', 'छिपकर जन्मा; पिता अज्ञात।') },
  { name: bi('Apaviddha', 'अपविद्ध'), text: bi('Abandoned and taken in.', 'त्यागा हुआ और अपनाया गया।') },
  { name: bi('Kanina', 'कानीन'), text: bi('Born before the mother\'s marriage.', 'मां के विवाह से पहले जन्मा।') },
  { name: bi('Sahodha', 'सहोढ़'), text: bi('The bride was pregnant at marriage.', 'विवाह के समय वधू गर्भवती थी।') },
  { name: bi('Kreeta', 'क्रीत'), text: bi('Bought from the parents.', 'माता-पिता से खरीदा गया।') },
  { name: bi('Paunarbhava', 'पौनर्भव'), text: bi('Son of a remarried woman.', 'पुनर्विवाहित स्त्री का पुत्र।') },
  { name: bi('Svayamdatta', 'स्वयंदत्त'), text: bi('Gave himself in adoption.', 'स्वयं को गोद दिया।') },
  { name: bi('Shaudra', 'शौद्र'), text: bi('Born of a wife of another class.', 'दूसरे वर्ण की पत्नी से जन्मा।') },
]

// ── Class notes ──

export interface NoteSet { id: string; title: Bi; items: Bi[] }

export const NOTES: NoteSet[] = [
  { id: 'what', title: bi('The 5th as the expansion of the soul', '5वां: आत्मा का विस्तार'), items: [
    bi('"Atma vai putra namasi": the child is the self reborn. The 5th from the Kaal Purush is Leo — the Sun\'s own sign — so a child is the soul expanding.', '"आत्मा वै पुत्र नामासि": संतान स्वयं का पुनर्जन्म है। काल पुरुष का 5वां सिंह है — सूर्य की अपनी राशि — इसलिए संतान आत्मा का विस्तार है।'),
    bi('Fire runs through the trine: the 1st is the fire of the self, the 5th fixed creative fire, the 9th divine fire. The Sun is exalted in the 1st, at home in the 5th and debilitated in the 7th.', 'त्रिकोण में अग्नि चलती है: 1ला स्वयं की अग्नि, 5वां स्थिर सृजन की अग्नि, 9वां दिव्य अग्नि। सूर्य 1ले में उच्च, 5वें में स्वगृही और 7वें में नीच।'),
    bi('The 5th is an unfinished story; the 5th lord is the platform where it completes.', '5वां एक अधूरी कहानी है; 5वां स्वामी वह मंच है जहां वह पूरी होती है।'),
    bi('Every child is a karmic result — no exceptions. The child comes from your sanchit karma.', 'हर संतान कर्म का फल है — कोई अपवाद नहीं। संतान आपके संचित कर्म से आती है।'),
    bi('The chain 1 → 5 → 9: the self, sanchit karma, sanchit punya. It must be open for a child to come.', 'श्रृंखला 1 → 5 → 9: स्वयं, संचित कर्म, संचित पुण्य। संतान के लिए यह खुली होनी चाहिए।'),
  ] },
  { id: 'questions', title: bi('Questions to answer', 'किन प्रश्नों के उत्तर'), items: [
    bi('Will children come at all?', 'संतान होगी भी या नहीं?'),
    bi('Naturally, or through remedies and medical help (IVF)?', 'सहज, या उपाय और चिकित्सा (आईवीएफ) से?'),
    bi('Adoption?', 'गोद लेना?'),
    bi('Delay — and why? Denial? Obstacles?', 'देरी — और क्यों? निषेध? बाधाएं?'),
    bi('Is the issue in the man, the woman, or both?', 'समस्या पुरुष में, स्त्री में, या दोनों में?'),
  ] },
  { id: 'factors', title: bi('Saturn, Rahu and the Sun', 'शनि, राहु और सूर्य'), items: [
    bi('Saturn and Rahu are the heavy afflictions for children; Mercury and the nodes sometimes play games too.', 'संतान के लिए शनि और राहु भारी पीड़ा हैं; बुध और राहु केतु भी कभी खेल कर जाते हैं।'),
    bi('Sun afflicting Jupiter or the Moon gives delay, not denial.', 'सूर्य गुरु या चंद्र को पीड़ित करे तो देरी, निषेध नहीं।'),
    bi('A weak Jupiter: strong desire, weak result — people in denial cases spend heavily on IVF.', 'कमजोर गुरु: तीव्र इच्छा, कमजोर फल — निषेध के मामलों में लोग आईवीएफ पर बहुत खर्च करते हैं।'),
    bi('Saturn with the Moon, or aspecting it: delay is certain.', 'शनि चंद्र के साथ या उसे देखे: देरी निश्चित।'),
  ] },
  { id: 'soul', title: bi('How a soul chooses its parents', 'आत्मा माता-पिता कैसे चुनती है'), items: [
    bi('A soul does not come at random: it chooses by the parents\' vibration, their karma and their lineage. Read D1, D9 and D7 together at the energy level.', 'आत्मा यूं ही नहीं आती: माता-पिता की तरंग, उनके कर्म और उनके वंश से चुनती है। D1, D9 और D7 को ऊर्जा स्तर पर साथ पढ़ें।'),
    bi('The child chooses you. The emotions at death become the blueprint of the next birth.', 'संतान आपको चुनती है। मृत्यु के समय की भावनाएं अगले जन्म का नक्शा बनती हैं।'),
    bi('Three debts tie parent and child: money, emotion, and power or control.', 'तीन ऋण माता-पिता और संतान को बांधते हैं: धन, भावना, और शक्ति या नियंत्रण।'),
    bi('When the bond with the parents ends, look where else the child\'s karma is tied — siblings, partner, place.', 'जब माता-पिता से कर्म बंधन खत्म हो, देखें संतान का कर्म और कहां बंधा है — भाई बहन, साथी, स्थान।'),
    bi('The child\'s fortune runs from the mother\'s chart in the first years, and from the father\'s later.', 'पहले वर्षों में संतान का भाग्य मां की कुंडली से चलता है, बाद में पिता की से।'),
    bi('Some lives change drastically after a child: the child\'s own karma, a gate closing and another opening, or the child bringing its own fortune.', 'कुछ जीवन संतान के बाद बहुत बदलते हैं: संतान का अपना कर्म, एक द्वार बंद और दूसरा खुलना, या संतान का अपना भाग्य।'),
    bi('Open your parents\' charts and find yourself in them: your own reality shows there.', 'अपने माता-पिता की कुंडली खोलकर उसमें स्वयं को खोजें: आपकी असलियत वहीं दिखती है।'),
  ] },
  { id: 'lineage', title: bi('Lineage and karmic closure', 'वंश और कर्म का समापन'), items: [
    bi('A lineage runs seven, eight or ten generations; one person becomes the last. Through them the lineage\'s karmic burden closes.', 'वंश सात, आठ या दस पीढ़ी चलता है; कोई एक आखिरी बनता है। उसी से वंश का कर्म भार बंद होता है।'),
    bi('Not having children can be the closure — only when the line ends there. If a sibling has children, the lineage continues; only that branch stops.', 'संतान न होना समापन हो सकता है — केवल जब वंश वहीं खत्म हो। भाई बहन की संतान हो तो वंश चलता है; केवल वह शाखा रुकती है।'),
    bi('Signs of lineage blockage: delay, miscarriages, a child with low survival, pitru dosha, developmental delay.', 'वंश अवरोध के संकेत: देरी, गर्भपात, कम जीवन वाली संतान, पितृ दोष, विकास में देरी।'),
    bi('Royal houses kept their names through adoption — even adopting a daughter\'s son — long after the biological line ended.', 'राजघरानों ने जैविक वंश खत्म होने के बाद भी गोद लेकर नाम चलाया — पुत्री के पुत्र को गोद लेकर भी।'),
    bi('Matri shaap hints: Moola or Rahu on the 4th/5th, the 4th or 5th linked to the 6th, the 6th lord in the 4th.', 'मातृ शाप के संकेत: 4थे/5वें पर मूल या राहु, 4था या 5वां 6ठे से जुड़ा, 6ठे का स्वामी 4थे में।'),
  ] },
  { id: 'nakshatra', title: bi('Reading the nakshatras', 'नक्षत्र कैसे पढ़ें'), items: [
    bi('The 5th\'s nakshatra shows the karma; the 5th lord\'s shows how it is channelled; the D7 nakshatra shows which child carries it.', '5वें का नक्षत्र कर्म दिखाता है; 5वें स्वामी का बताता है वह कैसे बहता है; D7 का नक्षत्र बताता है कौन सी संतान उसे उठाती है।'),
    bi('Parent and child in the same nakshatra: an exact past-life relation. In opposite nakshatras: love and hate.', 'माता-पिता और संतान एक ही नक्षत्र में: पिछले जन्म का सीधा रिश्ता। विपरीत नक्षत्रों में: प्रेम और घृणा।'),
    bi('In a Rahu nakshatra the lesson comes ten times over.', 'राहु के नक्षत्र में पाठ दस गुना आता है।'),
    bi('Mastered fully, the nakshatra can tell everything — even without the planets.', 'पूरा साध लिया जाए तो नक्षत्र सब बता सकता है — ग्रहों के बिना भी।'),
  ] },
  { id: 'd7', title: bi('The D7 blueprint', 'D7 का नक्शा'), items: [
    bi('1st child from the D7 lagna, 2nd from the 3rd, 3rd from the 5th, 4th from the 7th, 5th from the 9th, 6th from the 11th.', 'पहली संतान D7 लग्न से, दूसरी 3रे से, तीसरी 5वें से, चौथी 7वें से, पांचवीं 9वें से, छठी 11वें से।'),
    bi('For each child read the house, its lord, its nakshatra, the aspects, Jupiter and malefic pressure.', 'हर संतान के लिए भाव, उसका स्वामी, नक्षत्र, दृष्टियां, गुरु और पाप दबाव पढ़ें।'),
    bi('Scoring: a benefic in the house adds, a malefic takes away, a link to the 8th or 12th takes away; an exalted, own or friendly lord adds, a debilitated, combust, retrograde or afflicted lord takes away; no malefic pressure adds, one is mild, two are heavy.', 'अंक: भाव में शुभ ग्रह जोड़ता है, पाप ग्रह घटाता है, 8वें या 12वें से संबंध घटाता है; उच्च, स्वगृही या मित्र स्वामी जोड़ता है, नीच, अस्त, वक्री या पीड़ित स्वामी घटाता है; पाप दबाव न हो तो जुड़ता है, एक हल्का, दो भारी।'),
    bi('Miscarriages count as children. A gap of three or four years between children often hides one.', 'गर्भपात भी संतान गिने जाते हैं। दो संतानों के बीच तीन चार साल का अंतर अक्सर एक छिपाता है।'),
    bi('Mars in the D7 5th, or Rahu with Mercury in the D7 lagna, troubles the children.', 'D7 के 5वें में मंगल, या D7 लग्न में राहु बुध, संतान को परेशान करते हैं।'),
    bi('A nakshatra repeated between D1 and D7 is a direct past-life link.', 'D1 और D7 में दोहराया नक्षत्र पिछले जन्म का सीधा संबंध है।'),
    bi('D7 also reads marriage — and a marriage caused by pregnancy.', 'D7 विवाह भी पढ़ता है — और गर्भावस्था के कारण हुआ विवाह भी।'),
  ] },
  { id: 'timing', title: bi('Timing a child', 'संतान का समय'), items: [
    bi('Dasha: the 5th lord, a planet in the 5th, the 9th lord, the lagna lord or Jupiter — and D7 activated.', 'दशा: 5वां स्वामी, 5वें में बैठा ग्रह, 9वें का स्वामी, लग्नेश या गुरु — और D7 सक्रिय।'),
    bi('Transit: Jupiter over or aspecting the 5th, the 9th or the lagna. Saturn\'s transit can also give a child in such a dasha.', 'गोचर: गुरु 5वें, 9वें या लग्न पर या उन्हें देखता। ऐसी दशा में शनि का गोचर भी संतान दे सकता है।'),
    bi('The Moon must be involved: without it conception cannot happen.', 'चंद्र जुड़ा होना चाहिए: उसके बिना गर्भधारण नहीं होता।'),
    bi('Adhana kundali: the conception chart — its nakshatra sits close to the birth Moon (within about seven degrees).', 'आधान कुंडली: गर्भधारण की कुंडली — उसका नक्षत्र जन्म चंद्र के पास (लगभग सात अंश) होता है।'),
    bi('No family planning brings a child by will alone; it comes at its own time.', 'कोई परिवार नियोजन केवल इच्छा से संतान नहीं लाता; वह अपने समय पर आती है।'),
    bi('A child\'s age activates events in the parent\'s life.', 'संतान की उम्र माता-पिता के जीवन में घटनाएं सक्रिय करती है।'),
  ] },
  { id: 'sphuta', title: bi('Beej and kshetra sphuta', 'बीज और क्षेत्र स्फुट'), items: [
    bi('Beej sphuta (the man\'s seed): add the longitudes of the Sun, Venus and Jupiter; take away 360° as often as needed.', 'बीज स्फुट (पुरुष का बीज): सूर्य, शुक्र और गुरु के भोगांश जोड़ें; जरूरत हो उतनी बार 360° घटाएं।'),
    bi('Kshetra sphuta (the woman\'s field): add the Moon, Mars and Jupiter the same way.', 'क्षेत्र स्फुट (स्त्री का क्षेत्र): चंद्र, मंगल और गुरु इसी तरह जोड़ें।'),
    bi('Read the result like a planet: its sign, lord, nakshatra, then where it falls in D9 and in D7 (one D7 part = 30°/7 ≈ 4°17′).', 'परिणाम को ग्रह की तरह पढ़ें: राशि, स्वामी, नक्षत्र, फिर D9 और D7 में कहां गिरता है (D7 का एक भाग = 30°/7 ≈ 4°17′)।'),
    bi('Classically the beej sphuta is strong in an odd sign and navamsha, the kshetra sphuta in an even sign and navamsha.', 'शास्त्रीय रूप से बीज स्फुट विषम राशि और नवमांश में, क्षेत्र स्फुट सम राशि और नवमांश में बलवान।'),
    bi('Used rarely — when the delay is extreme, medicine has failed and every other reading is inconclusive. It shows when the body is ready and whether the karmic gate is open.', 'कभी-कभार — जब देरी बहुत हो, चिकित्सा विफल हो और बाकी पठन अनिर्णीत हों। यह बताता है शरीर कब तैयार है और कर्म का द्वार खुला है या नहीं।'),
    bi('Worked example from class (kshetra): Mars 100°46′ + Jupiter 203°40′ + Moon 279°00′ = 583°26′; less 360° = 223°26′ = Scorpio 13°26′ — Anuradha.', 'कक्षा का उदाहरण (क्षेत्र): मंगल 100°46′ + गुरु 203°40′ + चंद्र 279°00′ = 583°26′; 360° घटाकर 223°26′ = वृश्चिक 13°26′ — अनुराधा।'),
  ] },
  { id: 'male', title: bi('Male infertility', 'पुरुष बांझपन'), items: [
    bi('Venus and the Sun are primary; Mars and Jupiter support.', 'शुक्र और सूर्य मुख्य; मंगल और गुरु सहायक।'),
    bi('Rahu or Saturn in the 2nd, Mercury in the 8th and the Moon in the 12th.', '2रे में राहु या शनि, 8वें में बुध और 12वें में चंद्र।'),
    bi('Venus and Mars together in Aries or Scorpio.', 'मेष या वृश्चिक में शुक्र मंगल साथ।'),
    bi('Venus and Mars in the 8th, afflicted: testicular or sperm trouble. Mars, Saturn and Venus together in the 8th.', '8वें में पीड़ित शुक्र मंगल: अंडकोष या शुक्राणु की समस्या। 8वें में मंगल, शनि और शुक्र साथ।'),
    bi('Saturn–Mercury: erectile weakness. Moon–Rahu: premature release. Saturn–Moon in 2/4/7/8/12: fear-based impotence.', 'शनि–बुध: शिथिलता। चंद्र–राहु: शीघ्र स्खलन। 2/4/7/8/12 में शनि–चंद्र: डर से उपजी नपुंसकता।'),
    bi('In a man it shows plainly; read whether it is before or after marriage, permanent, temporary or situational.', 'पुरुष में यह साफ दिखता है; पढ़ें कि विवाह से पहले है या बाद, स्थायी, अस्थायी या परिस्थितिजन्य।'),
  ] },
  { id: 'female', title: bi('Female infertility', 'स्त्री बांझपन'), items: [
    bi('Read the body, hormones, desire and psychology, then karma: hormones, ovaries, uterus, the cycle, conception, foetal growth, the womb, the partner, and miscarriages.', 'शरीर, हार्मोन, इच्छा और मनोविज्ञान, फिर कर्म पढ़ें: हार्मोन, अंडाशय, गर्भाशय, चक्र, गर्भधारण, भ्रूण की बढ़त, गर्भ, साथी और गर्भपात।'),
    bi('Moon: hormones and the cycle. Venus: ovulation. Mars with the 4th: uterus and implantation. Saturn: tube blockage, infection, removal, PCOS; with Mars, fibroids.', 'चंद्र: हार्मोन और चक्र। शुक्र: अंडोत्सर्ग। मंगल 4थे के साथ: गर्भाशय और प्रत्यारोपण। शनि: नलिका अवरोध, संक्रमण, निकालना, पीसीओएस; मंगल के साथ फाइब्रॉइड।'),
    bi('Ketu (and Mars): miscarriage. 5th house: no conception. 8th house: repeated miscarriage. Jupiter: can the womb grow the foetus. Rahu: IVF and false pregnancy.', 'केतु (और मंगल): गर्भपात। 5वां भाव: गर्भधारण न होना। 8वां भाव: बार-बार गर्भपात। गुरु: गर्भ भ्रूण बढ़ा पाएगा या नहीं। राहु: आईवीएफ और झूठी गर्भावस्था।'),
    bi('Moon–Saturn: hormonal. Moon–Rahu: irregular cycle. Moon–Ketu: no eggs. Venus–Ketu: ovum release. Mars–Rahu: surgery. Mars in the 8th: miscarriage, caesarean or surgery.', 'चंद्र–शनि: हार्मोन। चंद्र–राहु: अनियमित चक्र। चंद्र–केतु: अंडे न बनना। शुक्र–केतु: अंडाणु का छूटना। मंगल–राहु: शल्य। 8वें में मंगल: गर्भपात, सिजेरियन या शल्य।'),
    bi('Moon = ritu, Venus = beej, Mars = garbha, Jupiter = jeevan.', 'चंद्र = ऋतु, शुक्र = बीज, मंगल = गर्भ, गुरु = जीवन।'),
    bi('In a woman infertility hides behind a normal married life; it takes time to find and as long to say. Without a balancing planet or a remedy you may choose not to say it.', 'स्त्री में बांझपन सामान्य वैवाहिक जीवन के पीछे छिपा रहता है; पकड़ने में समय लगता है और बताने में भी। संतुलन वाला ग्रह या उपाय न हो तो न बताना भी चुन सकते हैं।'),
  ] },
  { id: 'karmic', title: bi('Karmic infertility', 'कार्मिक बांझपन'), items: [
    bi('Venus–Ketu: relationship karma.', 'शुक्र–केतु: रिश्तों का कर्म।'),
    bi('Moon–Saturn: emotional pain carried forward.', 'चंद्र–शनि: आगे चला भावनात्मक दर्द।'),
    bi('Mars–Ketu: the karma of a past pregnancy loss — sometimes an abortion chosen before returns as a loss now.', 'मंगल–केतु: पिछले गर्भपात का कर्म — कभी पहले चुना गया गर्भपात अब हानि बनकर लौटता है।'),
    bi('Read the D9 of each planet: a planet weak in D9 shows where the body gives way.', 'हर ग्रह का D9 पढ़ें: D9 में कमजोर ग्रह बताता है शरीर कहां हारता है।'),
  ] },
  { id: 'yogas', title: bi('How to use the yogas', 'योग कैसे प्रयोग करें'), items: [
    bi('Every condition of a curse or spirit yoga must match; a partial match is not the yoga.', 'शाप या प्रेत योग की हर शर्त मिलनी चाहिए; आंशिक मिलान योग नहीं है।'),
    bi('A curse yoga shows the karmic cause behind a delay; it is a reason for remedy, never a verdict to frighten.', 'शाप योग देरी के पीछे का कर्म कारण दिखाता है; यह उपाय का कारण है, डराने का निर्णय कभी नहीं।'),
  ] },
  { id: 'remedies', title: bi('Remedies', 'उपाय'), items: [
    bi('Mercury or Venus: Shiva. Moon: mantra, yantra and ayurveda — medical. Rahu: kanyadaan. Ketu: Rudra.', 'बुध या शुक्र: शिव। चंद्र: मंत्र, यंत्र और आयुर्वेद — चिकित्सा। राहु: कन्यादान। केतु: रुद्र।'),
    bi('Santan Gopal mantra and stotra for the child.', 'संतान के लिए संतान गोपाल मंत्र और स्तोत्र।'),
    bi('When conception will not come: medical help, or a muhurta for the attempt — a muhurta can bypass these blocks.', 'जब गर्भधारण न हो: चिकित्सा सहायता, या प्रयास के लिए मुहूर्त — मुहूर्त इन बाधाओं को पार कर सकता है।'),
  ] },
  { id: 'adoption', title: bi('Adoption rules', 'गोद लेने के नियम'), items: [
    bi('Classic: an afflicted 5th, the 5th lord in 6/8/12, a weak Jupiter and a strong 9th — all four.', 'शास्त्रीय: पीड़ित 5वां, 5वां स्वामी 6/8/12 में, कमजोर गुरु और बलवान 9वां — चारों।'),
    bi('The 9th joined to the 8th and linked to the 5th points to adoption; step-parenting is read the same way.', '9वां 8वें से जुड़कर 5वें से संबंध करे तो गोद लेना; सौतेले माता-पिता भी ऐसे ही पढ़ें।'),
    bi('Saturn in the 5th, Rahu on the 5th, an afflicted Moon and Jupiter aspecting the 9th.', '5वें में शनि, 5वें पर राहु, पीड़ित चंद्र और 9वें पर गुरु की दृष्टि।'),
    bi('5th lord linked to the 9th lord with Rahu: a non-biological child.', '5वें स्वामी का 9वें स्वामी से संबंध और राहु: गैर-जैविक संतान।'),
    bi('Ketu in the 5th with Jupiter in the 9th: a lucky adopted child. Rahu in the 5th with Jupiter in the 9th: a child of another caste or country.', '5वें में केतु और 9वें में गुरु: भाग्यशाली गोद ली संतान। 5वें में राहु और 9वें में गुरु: दूसरी जाति या देश की संतान।'),
    bi('Saturn, Moon and the 9th: raising another\'s child. Moon with the 4th and 9th: a relative\'s child.', 'शनि, चंद्र और 9वां: दूसरे की संतान पालना। चंद्र 4थे और 9वें के साथ: रिश्तेदार की संतान।'),
    bi('D7: lagna lord in the 12th non-biological; Ketu in the lagna separation; Rahu in the lagna non-traditional or IVF; strong Saturn responsibility; weak 5th with strong 9th confirms; Jupiter in the 9th a lucky adopted child.', 'D7: लग्नेश 12वें में गैर-जैविक; लग्न में केतु अलगाव; लग्न में राहु अपरंपरागत या आईवीएफ; बलवान शनि जिम्मेदारी; कमजोर 5वां और बलवान 9वां पुष्टि; 9वें में गुरु भाग्यशाली गोद ली संतान।'),
    bi('D9: the sign of the 5th lord gives the reason. Moon in the D9 4th, Ketu in the D9 5th, Saturn in the D9 9th (late), Jupiter in Pisces (spiritual).', 'D9: 5वें स्वामी की राशि कारण बताती है। D9 के 4थे में चंद्र, 5वें में केतु, 9वें में शनि (देर से), मीन में गुरु (आध्यात्मिक)।'),
    bi('Same nakshatra for the 9th and 5th lords: the adopted child was a biological child in a past life.', '9वें और 5वें स्वामी का एक ही नक्षत्र: गोद ली संतान पिछले जन्म में जैविक संतान थी।'),
    bi('Timing: rule out the biological child first → the 9th and its lord → their link to Saturn, Rahu or Jupiter → their dashas → Jupiter transiting the 9th → the D7 9th activated.', 'समय: पहले जैविक संतान को परखें → 9वां और उसका स्वामी → शनि, राहु या गुरु से संबंध → उनकी दशाएं → 9वें पर गुरु का गोचर → D7 का 9वां सक्रिय।'),
    bi('Gender: the sign of the 9th, of the 9th lord, of Jupiter and of the D7 9th, and the nakshatra; on a tie Jupiter and Venus decide.', 'लिंग: 9वें की राशि, 9वें स्वामी की, गुरु की और D7 के 9वें की, और नक्षत्र; बराबरी पर गुरु और शुक्र निर्णय करते हैं।'),
    bi('An adopted child is ruled from dharma: support from them is past punya, trouble is past debt. D4 (4th and 6th), the D30 lagna and D12 confirm.', 'गोद ली संतान धर्म से चलती है: उनसे सहारा पिछला पुण्य, परेशानी पिछला ऋण। D4 (4था और 6ठा), D30 लग्न और D12 पुष्टि करते हैं।'),
  ] },
  { id: 'special', title: bi('Pregnancy and special cases', 'गर्भावस्था और विशेष स्थितियां'), items: [
    bi('Twins and triplets — often IVF today.', 'जुड़वां और तीन — आज अक्सर आईवीएफ से।'),
    bi('Premature birth: the 5th linked to the 8th.', 'समय से पहले जन्म: 5वां 8वें से जुड़ा।'),
    bi('A yoga where the first child must go before the second comes and stays for life; after that the rest survive.', 'एक योग जिसमें पहली संतान जाती है तब दूसरी आती है और जीवन भर रहती है; उसके बाद बाकी बचती हैं।'),
    bi('IVF with the couple\'s own cells, donor sperm or egg, and surrogacy — all read through the 5th.', 'दंपति की अपनी कोशिकाओं से आईवीएफ, दाता शुक्राणु या अंडाणु, और सरोगेसी — सब 5वें से पढ़ें।'),
    bi('Children from more than one marriage: read the 11th with the 5th.', 'एक से अधिक विवाह से संतान: 5वें के साथ 11वां पढ़ें।'),
    bi('Hidden children — hard to confirm fully, though combinations exist.', 'छिपी संतान — पूरी पुष्टि कठिन, पर योग होते हैं।'),
    bi('The home before birth shows in the child\'s own lagna, Sun, Moon and Jupiter; conception usually falls in the first fifteen days after a cycle.', 'जन्म से पहले का घर संतान के अपने लग्न, सूर्य, चंद्र और गुरु में दिखता है; गर्भधारण प्रायः चक्र के बाद पहले पंद्रह दिनों में।'),
    bi('Balarishta: danger to a young child — read only with great care.', 'बालारिष्ट: छोटे बच्चे पर संकट — केवल बहुत सावधानी से पढ़ें।'),
  ] },
  { id: 'counsel', title: bi('The astrologer\'s care', 'ज्योतिषी की सावधानी'), items: [
    bi('Never declare denial. Say what is delayed, what helps and when; send the couple to a doctor first.', 'कभी निषेध घोषित न करें। बताएं क्या देर से है, क्या मदद करता है और कब; दंपति को पहले डॉक्टर के पास भेजें।'),
    bi('Santaan sukh has many forms: children alive but distant, a parent posted far away, a child who does not survive, a child raised who is not of the blood.', 'संतान सुख के कई रूप हैं: संतान जीवित पर दूर, माता-पिता दूर तैनात, संतान जो नहीं बचती, अपनाई संतान जो खून की नहीं।'),
    bi('Practice until the notes are not needed in a consultation.', 'इतना अभ्यास करें कि परामर्श में नोट्स न चाहिए।'),
  ] },
]

// ── Cases (anonymised) ──

export interface CaseNote { id: string; title: Bi; text: Bi }

export const CASES: CaseNote[] = [
  { id: 'twins', title: bi('Twins — one stayed, one left', 'जुड़वां — एक रहा, एक गया'),
    text: bi('A woman\'s chart with a weak Moon, an afflicted Jupiter in Moola and Saturn blocking: Saturn aspected Venus. In a Rahu–Ketu period one twin did not survive; soon after Saturn\'s pressure lifted, the Sun and Mars in D7 began to work and a second child came quickly in a Venus sub-period. The Moola and Revati colouring pointed to an old reluctance about a child returning, and to an ancestor\'s soul coming in.', 'एक स्त्री की कुंडली: कमजोर चंद्र, मूल में पीड़ित गुरु, और शनि अवरोध बनाता हुआ: शनि की शुक्र पर दृष्टि। राहु–केतु की अवधि में एक जुड़वां नहीं बचा; शनि का दबाव हटते ही D7 के सूर्य और मंगल काम करने लगे और शुक्र की उप-अवधि में जल्दी दूसरी संतान आई। मूल और रेवती का रंग पुरानी अनिच्छा के लौटने और किसी पूर्वज की आत्मा के आने की ओर इशारा करता था।') },
  { id: 'fibroid', title: bi('Saturn–Mars–Ketu — fibroid and cyst', 'शनि–मंगल–केतु — फाइब्रॉइड और गांठ'),
    text: bi('A mother\'s chart with Saturn, Mars and Ketu together: two operations — one for a fibroid, one for an ovarian cyst. Rahu added the push towards medical routes. For a removal of the uterus, read Mars and the 4th house in the dashas against the exact date.', 'एक मां की कुंडली जिसमें शनि, मंगल और केतु साथ: दो ऑपरेशन — एक फाइब्रॉइड का, एक अंडाशय की गांठ का। राहु ने चिकित्सा के रास्ते की ओर धकेला। गर्भाशय निकलने के लिए दशाओं में मंगल और 4था भाव सटीक तारीख से मिलाएं।') },
  { id: 'gap', title: bi('Eight years between two children', 'दो संतानों के बीच आठ साल'),
    text: bi('A long gap between two children was read as a hidden miscarriage in between, and the D7 houses were counted with it. The class rule: a gap of three or four years between children usually hides one.', 'दो संतानों के बीच लंबे अंतर को बीच में छिपा गर्भपात पढ़ा गया, और D7 के भाव उसी को गिनकर पढ़े गए। कक्षा का नियम: संतानों के बीच तीन चार साल का अंतर अक्सर एक को छिपाता है।') },
  { id: 'sphuta', title: bi('Kshetra sphuta worked in class', 'कक्षा में निकाला क्षेत्र स्फुट'),
    text: bi('Students added the Moon, Mars and Jupiter of a woman\'s chart: the sum crossed 583°, less 360° left about 223° — Scorpio 13°, in Anuradha. Then they read Scorpio\'s lord, the sphuta\'s D9 and D7 places, and whether Jupiter supported it.', 'विद्यार्थियों ने एक स्त्री की कुंडली के चंद्र, मंगल और गुरु जोड़े: योग 583° पार, 360° घटाकर लगभग 223° — वृश्चिक 13°, अनुराधा में। फिर वृश्चिक का स्वामी, स्फुट का D9 और D7 स्थान, और गुरु का सहारा पढ़ा गया।') },
  { id: 'saturn-sun', title: bi('Sun and Saturn in Capricorn — the delay', 'मकर में सूर्य और शनि — देरी'),
    text: bi('The Sun with Saturn in Capricorn delayed the child: the Sun\'s pressure on the karakas gives delay, not denial. The number of years of delay was read from the dasha, not from the yoga.', 'मकर में शनि के साथ सूर्य ने संतान में देरी दी: कारकों पर सूर्य का दबाव देरी देता है, निषेध नहीं। देरी के वर्ष योग से नहीं, दशा से पढ़े गए।') },
  { id: 'royal', title: bi('A royal house kept alive by adoption', 'गोद लेकर चलता राजघराना'),
    text: bi('Two royal houses whose biological lines had ended continued by adoption for generations — in one case a daughter\'s son adopted to carry the name. Lineage closure on the biological side, dharma (the 9th) carrying the name.', 'दो राजघराने जिनका जैविक वंश खत्म हो चुका था, गोद लेकर पीढ़ियों चले — एक में पुत्री के पुत्र को नाम चलाने के लिए गोद लिया गया। जैविक ओर वंश का समापन, नाम धर्म (9वें) ने उठाया।') },
  { id: 'triplets', title: bi('Triplets late in life', 'बड़ी उम्र में तीन संतान'),
    text: bi('A well-known woman had triplets through IVF late in life: Rahu\'s route to the 5th, with Jupiter still able to grow the life.', 'एक प्रसिद्ध महिला को बड़ी उम्र में आईवीएफ से तीन संतानें हुईं: 5वें तक राहु का रास्ता, और गुरु जीवन बढ़ाने में सक्षम।') },
  { id: 'homework-couple', title: bi('Husband and wife read together', 'पति और पत्नी साथ पढ़े गए'),
    text: bi('Homework: a couple\'s charts side by side — the husband for impotence, the wife for infertility — and a third woman\'s chart for infertility alone. Read each partner for their own part before blaming either.', 'गृहकार्य: दंपति की कुंडलियां साथ — पति में नपुंसकता, पत्नी में बांझपन — और एक तीसरी स्त्री की कुंडली केवल बांझपन के लिए। किसी को दोष देने से पहले हर साथी को उसके हिस्से के लिए पढ़ें।') },
]

export const HOMEWORK: Bi[] = [
  bi('Open your parents\' charts and find your own placement there: which of the three kinds of child were you?', 'अपने माता-पिता की कुंडली खोलकर अपनी स्थिति देखें: आप तीनों में से कौन सी संतान थे?'),
  bi('Work out the beej and kshetra sphuta for one couple by hand, then check them against this lab.', 'एक दंपति का बीज और क्षेत्र स्फुट हाथ से निकालें, फिर इस लैब से मिलाएं।'),
  bi('For a family you know, count the D7 houses child by child — include any miscarriage.', 'किसी परिचित परिवार के लिए D7 के भाव संतान दर संतान गिनें — गर्भपात को भी शामिल करें।'),
  bi('Bring charts with delayed children, a removed uterus (with the exact date), twins and adoption.', 'देर से संतान, गर्भाशय निकलने (सटीक तारीख के साथ), जुड़वां और गोद लेने वाली कुंडलियां लाएं।'),
  bi('For the removed-uterus chart, read D1 together with D4, D12 and D30, and time the operation from the dasha running on that date.', 'गर्भाशय निकलने वाली कुंडली में D1 के साथ D4, D12 और D30 पढ़ें, और ऑपरेशन की तारीख पर चल रही दशा से उसका समय मिलाएं।'),
]
