// ─────────────────────────────────────────────────────────────
//  src/lib/engine/marriageLab/knowledge.ts
//  Marriage lab: the marriage classes as tables. Every string is
//  English + Hindi. Cases are anonymised (no student, client or
//  public-figure names, no birth details). Pure. Server only
//  (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { bi, type Bi } from '@/lib/engine/remedyWorkbench/knowledge'

export { bi, type Bi }

/** The nine grahas the classes use. */
export type Nine = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke'
export type TypeId = 'venus' | 'jupiter' | 'rahu' | 'saturn' | 'moon'
export type Level = 'strong' | 'balanced' | 'weak'

// ── Marriage-type ("pradhan") energies ──

export const TYPE_ORDER: TypeId[] = ['venus', 'jupiter', 'moon', 'saturn', 'rahu']
export const TYPE_PLANET: Record<TypeId, Nine> = { venus: 'Ve', jupiter: 'Ju', moon: 'Mo', saturn: 'Sa', rahu: 'Ra' }

export const MARRIAGE_TYPE: Record<TypeId, { name: Bi; core: Bi; text: Bi; watch: Bi }> = {
  venus: {
    name: bi('Venus-led marriage', 'शुक्र प्रधान विवाह'),
    core: bi('experience, closeness, touch', 'अनुभव, निकटता, स्पर्श'),
    text: bi('Venus opens the marriage: attraction, romance, travel, being seen as a couple. Venus gives experiences, not lasting peace — good, bad or neutral, they keep flowing like a mountain river.', 'शुक्र विवाह शुरू करवाता है: आकर्षण, रोमांस, घूमना, एक जोड़े की तरह दिखना। शुक्र अनुभव देता है, स्थायी शांति नहीं — अच्छे, बुरे या सम, वे पहाड़ी नदी की तरह बहते रहते हैं।'),
    watch: bi('Without Jupiter the closeness has no depth; after about three years the two may start walking in different directions.', 'गुरु के बिना निकटता में गहराई नहीं होती; लगभग तीन साल बाद दोनों अलग दिशाओं में चलने लग सकते हैं।'),
  },
  jupiter: {
    name: bi('Jupiter-led marriage', 'गुरु प्रधान विवाह'),
    core: bi('meaning, direction, values', 'अर्थ, दिशा, मूल्य'),
    text: bi('Jupiter gives the marriage its meaning: shared values, a common purpose, ethics, forgiveness and a long view. The couple works as a team.', 'गुरु विवाह को अर्थ देता है: साझा मूल्य, एक साझा उद्देश्य, नैतिकता, क्षमा और लंबी दृष्टि। जोड़ा एक टीम की तरह काम करता है।'),
    watch: bi('Without Venus it becomes a dutiful, ideal-looking marriage with little warmth — respected outside, a paper flower inside.', 'शुक्र के बिना यह कर्तव्य वाला, आदर्श दिखने वाला विवाह बन जाता है जिसमें गर्माहट कम है — बाहर सम्मान, भीतर कागज का फूल।'),
  },
  moon: {
    name: bi('Moon-led marriage', 'चंद्र प्रधान विवाह'),
    core: bi('emotional security, nurture', 'भावनात्मक सुरक्षा, पोषण'),
    text: bi('The Moon makes the marriage an inner emotional security system. Whatever insecurity existed before marriage moves into the marriage; the partner is asked for assurance more than for love.', 'चंद्र विवाह को भीतरी भावनात्मक सुरक्षा का तंत्र बना देता है। विवाह से पहले की हर असुरक्षा विवाह में आ जाती है; साथी से प्रेम से अधिक आश्वासन मांगा जाता है।'),
    watch: bi('An insecure Moon tied to the 7th turns the marriage into an emotional war zone: doubt, dependence, fear of being left, testing the partner.', 'सातवें से जुड़ा असुरक्षित चंद्र विवाह को भावनात्मक युद्ध क्षेत्र बना देता है: शक, निर्भरता, छोड़े जाने का डर, साथी की परीक्षा लेना।'),
  },
  saturn: {
    name: bi('Saturn-led marriage', 'शनि प्रधान विवाह'),
    core: bi('responsibility, patience, duty', 'जिम्मेदारी, धैर्य, कर्तव्य'),
    text: bi('Saturn runs the marriage on responsibility. Romance is low, emotional expression is controlled, the commitment is strong and drama is rare.', 'शनि विवाह को जिम्मेदारी पर चलाता है। रोमांस कम, भावनाओं की अभिव्यक्ति नियंत्रित, प्रतिबद्धता मजबूत और नाटक कम।'),
    watch: bi('A pressed Saturn makes the native emotionally unavailable: duties are done, feelings are not shown.', 'दबा हुआ शनि जातक को भावनात्मक रूप से अनुपलब्ध बना देता है: कर्तव्य पूरे होते हैं, भावनाएं नहीं दिखतीं।'),
  },
  rahu: {
    name: bi('Rahu-led marriage', 'राहु प्रधान विवाह'),
    core: bi('hunger, obsession, the unfinished', 'भूख, जुनून, अधूरापन'),
    text: bi('Rahu, the natural significator of marriage in the classes, amplifies whatever little Venus gives. Strong magnetism, sudden decisions, marrying against the odds or under emotional pressure.', 'राहु, कक्षा में विवाह का नैसर्गिक कारक, शुक्र जितना थोड़ा भी देता है उसे बढ़ा देता है। तेज आकर्षण, अचानक फैसले, विरोध के बावजूद या भावनात्मक दबाव में विवाह।'),
    watch: bi('With weak Venus and weak Jupiter, Rahu crosses boundaries: secret ties, emotional addiction, guilt that comes very late.', 'कमजोर शुक्र और कमजोर गुरु के साथ राहु सीमाएं लांघता है: छिपे रिश्ते, भावनात्मक लत, अपराधबोध जो बहुत देर से आता है।'),
  },
}

// ── Venus × Jupiter: the four combinations ──

export const VJ_QUAD: Record<string, { name: Bi; text: Bi; signs: Bi[] }> = {
  'strong-weak': {
    name: bi('Venus strong, Jupiter weak', 'शुक्र बली, गुरु दुर्बल'),
    text: bi('A marriage of show: attraction, romance and a perfect picture on social media for about three years, then talk thins, purposes split and each goes their own way. Something is missing — that something is Jupiter.', 'दिखावे का विवाह: लगभग तीन साल आकर्षण, रोमांस और सोशल मीडिया पर एकदम सही तस्वीर, फिर बातचीत कम, उद्देश्य अलग और दोनों अपनी-अपनी राह। कुछ कमी है — वह कमी गुरु है।'),
    signs: [bi('feelings without understanding', 'समझ के बिना भावनाएं'), bi('small things become big', 'छोटी बात बड़ी बन जाती है'), bi('forgiveness is hard', 'क्षमा कठिन'), bi('the future looks hazy', 'भविष्य धुंधला दिखता है')],
  },
  'strong-strong': {
    name: bi('Venus and Jupiter both working', 'शुक्र और गुरु दोनों काम करते हुए'),
    text: bi('Closeness from Venus, direction from Jupiter. They struggle and they evolve; arguments end in understanding; the more problems come, the closer they grow. This is the bond the classes call real.', 'शुक्र से निकटता, गुरु से दिशा। संघर्ष होता है और दोनों विकसित होते हैं; बहस समझ पर खत्म होती है; जितनी समस्याएं आती हैं, निकटता उतनी बढ़ती है। कक्षा इसी को असली बंधन कहती है।'),
    signs: [bi('debates turn into development', 'बहस विकास में बदलती है'), bi('shared goals', 'साझा लक्ष्य'), bi('the soul expands', 'आत्मा का विस्तार')],
  },
  'weak-strong': {
    name: bi('Jupiter strong, Venus weak', 'गुरु बली, शुक्र दुर्बल'),
    text: bi('A dutiful marriage: ethical, responsible, respectful of both families, financially steady — an ideal couple to others. What is missing is rasa: touch, play, romance. The partner says "a wonderful person, just not romantic". It does not break; it does not grow.', 'कर्तव्य वाला विवाह: नैतिक, जिम्मेदार, दोनों परिवारों का सम्मान, आर्थिक रूप से स्थिर — दूसरों के लिए आदर्श जोड़ा। कमी है रस की: स्पर्श, खेल, रोमांस। साथी कहता है "इंसान बहुत अच्छा है, बस रोमांटिक नहीं"। टूटता नहीं; बढ़ता भी नहीं।'),
    signs: [bi('love as teamwork and guidance', 'प्रेम यानी टीम का काम और मार्गदर्शन'), bi('intimacy as formality', 'निकटता एक औपचारिकता'), bi('warmth may be sought outside, then guilt', 'गर्माहट बाहर खोजी जा सकती है, फिर अपराधबोध')],
  },
  'weak-weak': {
    name: bi('Venus and Jupiter both weak', 'शुक्र और गुरु दोनों दुर्बल'),
    text: bi('An immature soul in the relationship class — nursery level. Quick attraction, very high expectations, quick disappointment. Love is taken as possession, marriage as the solution, and the partner is blamed. Divorce comes fast, relationships keep changing, or the native suffers silently.', 'रिश्तों की कक्षा में अपरिपक्व आत्मा — नर्सरी स्तर। जल्दी आकर्षण, बहुत ऊंची अपेक्षाएं, जल्दी निराशा। प्रेम को अधिकार, विवाह को समाधान माना जाता है, और साथी को दोष दिया जाता है। तलाक जल्दी, रिश्ते बदलते रहते हैं, या जातक चुपचाप सहता है।'),
    signs: [bi('excitement → expectation → illusion breaks → distance → endure or exit', 'उत्साह → अपेक्षा → भ्रम टूटना → दूरी → सहना या निकलना'), bi('"the right person never came"', '"सही इंसान नहीं मिला"')],
  },
}

export const VJ_RAHU = {
  title: bi('Weak Venus, weak Jupiter, strong Rahu', 'दुर्बल शुक्र, दुर्बल गुरु, बली राहु'),
  text: bi('Rahu amplifies the little experience Venus gives, and Jupiter gives no direction: desire overpowers discrimination, obsessive attraction, no boundaries, guilt very late. These are souls with an experience-debt — they are not looking for love but for completeness.', 'राहु शुक्र के थोड़े से अनुभव को बढ़ा देता है, और गुरु दिशा नहीं देता: इच्छा विवेक पर हावी, जुनूनी आकर्षण, कोई सीमा नहीं, अपराधबोध बहुत देर से। ये अनुभव के ऋण वाली आत्माएं हैं — ये प्रेम नहीं, पूर्णता खोज रही हैं।'),
  remedy: bi('The way out is in the Moon, Saturn and the D9 Jupiter: a strong waxing Moon, a disciplined Saturn, a strong Jupiter in D9. Remedies will not work here; counselling will — repeated sittings, a lifestyle, not a single sentence.', 'रास्ता चंद्र, शनि और नवांश के गुरु में है: बली शुक्ल चंद्र, अनुशासित शनि, नवांश में बली गुरु। यहां उपाय काम नहीं करेंगे; परामर्श करेगा — बार-बार बैठकें, एक जीवनशैली, एक वाक्य नहीं।'),
}

// ── The 7th house: struggle × attachment ──

export const SEVENTH_QUAD: Record<string, { name: Bi; text: Bi }> = {
  'struggle-attach': {
    name: bi('Struggle and attachment', 'संघर्ष और आसक्ति'),
    text: bi('Ups and downs in married life are necessary here: there is pressure on the 7th and there is attachment to it.', 'यहां वैवाहिक जीवन में उतार-चढ़ाव जरूरी है: सातवें पर दबाव भी है और उससे आसक्ति भी।'),
  },
  'calm-attach': {
    name: bi('No struggle, but attachment', 'संघर्ष नहीं, पर आसक्ति'),
    text: bi('Few fights, but a pressed, unspoken stress of expectations.', 'झगड़े कम, पर अपेक्षाओं का एक दबा हुआ, अनकहा तनाव।'),
  },
  'struggle-detach': {
    name: bi('Struggle without attachment', 'आसक्ति के बिना संघर्ष'),
    text: bi('The 7th is pressed but the native does not hold on to it: the relationship is fought and then let go.', 'सातवां दबा हुआ है पर जातक उसे पकड़ता नहीं: रिश्ते में लड़ाई होती है और फिर छोड़ दिया जाता है।'),
  },
  'calm-detach': {
    name: bi('Neither struggle nor attachment', 'न संघर्ष, न आसक्ति'),
    text: bi('A mature partnership of duty and respect: few expectations, little drama, little romance. Or the native never feels the need to marry. Possessiveness near zero — the marriage runs on duties alone.', 'कर्तव्य और सम्मान की परिपक्व साझेदारी: अपेक्षाएं कम, नाटक कम, रोमांस कम। या जातक को विवाह की जरूरत ही महसूस नहीं होती। अधिकार भाव लगभग शून्य — विवाह केवल कर्तव्यों पर चलता है।'),
  },
}

// ── Moon combinations (self-sufficient Moon) ──

export const MOON_COMBO: { id: string; when: Bi; result: Bi }[] = [
  { id: 'weak7', when: bi('Self-sufficient Moon + weak 7th', 'आत्मनिर्भर चंद्र + दुर्बल सातवां'), result: bi('marries only to marry; interest fades', 'केवल शादी करने के लिए शादी; रुचि खत्म हो जाती है') },
  { id: 'strong7', when: bi('Self-sufficient Moon + strong 7th', 'आत्मनिर्भर चंद्र + बली सातवां'), result: bi('a stable marriage', 'स्थिर विवाह') },
  { id: 'weakVK', when: bi('Self-sufficient Moon + weak Venus or Ketu', 'आत्मनिर्भर चंद्र + दुर्बल शुक्र या केतु'), result: bi('a high chance of no marriage', 'विवाह न होने की प्रबल संभावना') },
  { id: 'strongJu', when: bi('Self-sufficient Moon + strong Jupiter', 'आत्मनिर्भर चंद्र + बली गुरु'), result: bi('a peaceful, mature marriage', 'शांत, परिपक्व विवाह') },
]

export const MOON_STAGES: { name: Bi; text: Bi }[] = [
  { name: bi('Hurt — protective independence', 'घायल — रक्षात्मक स्वतंत्रता'), text: bi('"I need no one" — said after emotional turbulence; the partner becomes a wall, intimacy a formality.', '"मुझे किसी की जरूरत नहीं" — भावनात्मक उथल-पुथल के बाद कहा गया; साथी दीवार बन जाता है, निकटता औपचारिकता।') },
  { name: bi('Mature — balanced centre', 'परिपक्व — संतुलित केंद्र'), text: bi('Relationships are kept, not built; peace comes first; needs and independence are balanced. Fewer fights, less possessiveness, a stable bond.', 'रिश्ते निभाए जाते हैं, बनाए नहीं; शांति पहले; जरूरत और स्वतंत्रता में संतुलन। झगड़े कम, अधिकार भाव कम, स्थिर बंधन।') },
  { name: bi('Spiritual — detached awareness', 'आध्यात्मिक — अनासक्त जागरूकता'), text: bi('Loves fully without claiming the partner; as complete alone as together. Rare — one or two charts in a hundred. The Gita calls it sthita-prajna.', 'साथी पर अधिकार जताए बिना पूरा प्रेम; अकेले भी उतना ही पूर्ण जितना साथ। दुर्लभ — सौ में एक-दो कुंडली। गीता इसे स्थितप्रज्ञ कहती है।') },
]

// ── Rin (karmic debt) kinds ──

export type RinKind = 'service' | 'transformation' | 'loss' | 'node' | 'guru' | 'children' | 'partner'
export const RIN_KIND: Record<RinKind, Bi> = {
  service: bi('service (6th)', 'सेवा (छठा)'),
  transformation: bi('transformation (8th)', 'रूपांतरण (आठवां)'),
  loss: bi('letting go (12th)', 'छोड़ना (बारहवां)'),
  node: bi('unfinished desire (Rahu)', 'अधूरी इच्छा (राहु)'),
  guru: bi('to a teacher (9th)', 'गुरु के प्रति (नवां)'),
  children: bi('to a child (5th)', 'संतान के प्रति (पांचवां)'),
  partner: bi('to the partner (D9 7th)', 'साथी के प्रति (नवांश सातवां)'),
}

// ── Classical maturity ages of the grahas ──

export const MATURITY: { id: Nine; age: number }[] = [
  { id: 'Ju', age: 16 }, { id: 'Su', age: 22 }, { id: 'Mo', age: 24 }, { id: 'Ve', age: 25 }, { id: 'Ma', age: 28 },
  { id: 'Me', age: 32 }, { id: 'Sa', age: 36 }, { id: 'Ra', age: 42 }, { id: 'Ke', age: 48 },
]

// ── The eight forms of marriage (classical) ──

export const EIGHT_MARRIAGES: { name: Bi; text: Bi }[] = [
  { name: bi('Brahma', 'ब्राह्म'), text: bi('the daughter given to a learned, well-conducted groom by invitation', 'विद्वान, सदाचारी वर को आमंत्रित कर कन्या देना') },
  { name: bi('Daiva', 'दैव'), text: bi('given to the priest of a sacrifice', 'यज्ञ कराने वाले पुरोहित को कन्या देना') },
  { name: bi('Arsha', 'आर्ष'), text: bi('given in exchange for a token gift of cattle', 'गाय-बैल के प्रतीक दान के बदले कन्या देना') },
  { name: bi('Prajapatya', 'प्राजापत्य'), text: bi('"walk dharma together" — the blessing of the arranged marriage', '"साथ मिलकर धर्म का पालन करो" — व्यवस्थित विवाह का आशीर्वाद') },
  { name: bi('Gandharva', 'गांधर्व'), text: bi('by mutual love — today\'s love or court marriage', 'आपसी प्रेम से — आज का प्रेम या कोर्ट विवाह') },
  { name: bi('Asura', 'आसुर'), text: bi('the bride bought with wealth', 'धन देकर वधू लेना') },
  { name: bi('Rakshasa', 'राक्षस'), text: bi('by force or abduction — the news still carries it', 'बल या अपहरण से — आज भी खबरों में दिखता है') },
  { name: bi('Paishacha', 'पैशाच'), text: bi('by deceit — the lowest form', 'छल से — सबसे निम्न रूप') },
]

// ── Class notes, by topic ──

export const NOTES: { id: string; title: Bi; items: Bi[] }[] = [
  {
    id: 'what', title: bi('What marriage is', 'विवाह क्या है'), items: [
      bi('Marriage is a bond of karma (karma bandhan): two souls\' karmas get tied together. The gathbandhan — the knot of the sari\'s end and the stole, with a coin and rice inside — is that bond.', 'विवाह कर्मों का बंधन है: दो आत्माओं के कर्म आपस में जुड़ जाते हैं। गठबंधन — साड़ी के पल्लू और दुपट्टे की गांठ, भीतर सिक्का और चावल — वही बंधन है।'),
      bi('It is the journey from "I" to "we". It has milestones, never a destination; if the journey stops anywhere, the trouble starts — that is where divorce begins.', 'यह "मैं" से "हम" की यात्रा है। इसमें पड़ाव आते हैं, मंजिल कभी नहीं; जहां यात्रा रुकी, वहीं परेशानी शुरू — तलाक वहीं से शुरू होता है।'),
      bi('Say "soul partner" and everyone knows it can only be the life partner — the subconscious knows it from childhood.', '"आत्मिक साथी" कहते ही सब जानते हैं कि वह केवल जीवन साथी हो सकता है — अवचेतन मन यह बचपन से जानता है।'),
      bi('Grihastha is the base of the other three ashramas: knowledge, food, children, creation all come from it. That is why it is the hardest, and nearly everyone goes through it.', 'गृहस्थ बाकी तीन आश्रमों का आधार है: ज्ञान, भोजन, संतान, सृष्टि सब इसी से आते हैं। इसलिए यह सबसे कठिन है, और लगभग सबको इससे गुजरना है।'),
      bi('Why lagna and the 7th: the soul is the lagna, and the 7th stands facing it. The 4th (leaving the parental home for a woman), 2nd (new family), 8th (mangalya) and 5th (relationship) are read too.', 'लग्न और सातवां क्यों: आत्मा लग्न है, और सातवां उसके सामने खड़ा है। चौथा (स्त्री के लिए मायका छोड़ना), दूसरा (नया परिवार), आठवां (मांगल्य) और पांचवां (रिश्ता) भी पढ़े जाते हैं।'),
      bi('Marriage changes the soul: identity breaks, ego collapses, no one is the same again — for man and woman alike. The partner sees flaws that even parents and siblings never saw.', 'विवाह आत्मा को बदलता है: पहचान टूटती है, अहंकार ढहता है, कोई पहले जैसा नहीं रहता — पुरुष और स्त्री दोनों। साथी वे कमियां देखता है जो माता-पिता और भाई-बहन ने भी नहीं देखीं।'),
    ],
  },
  {
    id: 'sukh', title: bi('Happiness, joy and peace', 'सुख, खुशी और शांति'), items: [
      bi('Sukh is internal peace; it is permanent. Happiness (khushi) is momentary. Marriage does not give sukh even to the most ideal couple, because dependency enters — and where there is dependency, one\'s own sukh is not.', 'सुख भीतरी शांति है; वह स्थायी है। खुशी क्षणिक है। सबसे आदर्श जोड़े को भी विवाह सुख नहीं देता, क्योंकि निर्भरता आ जाती है — और जहां निर्भरता है, वहां अपना सुख नहीं।'),
      bi('Being happy at the partner\'s achievements is emotional bonding, a basic need — not sukh.', 'साथी की उपलब्धि पर खुश होना भावनात्मक जुड़ाव है, बुनियादी जरूरत — सुख नहीं।'),
      bi('An unmarried person in a family never looks incomplete: stable, calm, clear, self-sufficient, turned inward.', 'परिवार में अविवाहित व्यक्ति कभी अधूरा नहीं लगता: स्थिर, शांत, स्पष्ट, आत्मनिर्भर, भीतर की ओर।'),
    ],
  },
  {
    id: 'promise', title: bi('Promise before event', 'घटना से पहले वचन'), items: [
      bi('First ask: is marriage in the destiny at all (promise)? Only then: when (event). Transit has nothing to do with promise.', 'पहले पूछें: क्या भाग्य में विवाह है भी (वचन)? उसके बाद: कब (घटना)। वचन से गोचर का कोई लेना-देना नहीं।'),
      bi('Promise combinations are 5000–6000 years old: benefic planets and benefic houses connected in D1 and in D9 — promised; everything malefic in both — trouble.', 'वचन के योग 5000–6000 साल पुराने हैं: शुभ ग्रह और शुभ भाव D1 और नवांश में जुड़े हों — वचन है; दोनों में सब पापी — गड़बड़।'),
      bi('Every chart has a marriage yoga; not every soul has come to take the grihastha exam. A yoga is a probability: it may fruit or not.', 'हर कुंडली में विवाह योग होता है; हर आत्मा गृहस्थ की परीक्षा देने नहीं आई। योग एक संभावना है: फल दे भी सकता है, नहीं भी।'),
      bi('Take two charts born at the same time and place: one marries, one does not. The difference is the energy, not the combination. Check whether the question itself is right for the chart.', 'एक ही समय और स्थान पर जन्मी दो कुंडलियां लें: एक का विवाह होता है, एक का नहीं। फर्क ऊर्जा का है, योग का नहीं। देखें कि प्रश्न ही इस कुंडली के लिए सही है या नहीं।'),
      bi('Do not run to set combinations. Gajakesari appears in six of ten charts and fruits only when well placed; combinations must be read for today.', 'तय योगों की ओर न भागें। गजकेसरी दस में से छह कुंडलियों में मिलता है और अच्छी स्थिति में ही फल देता है; योगों को आज के समय के हिसाब से पढ़ना होगा।'),
      bi('Parashara praised 1-5-9 and feared 3-6-11. Today, without networking, competition, credit and the ability to fight, life is hard: a 6th-house Rahu or Mars is good. Collect ten charts of each and compare the lives.', 'पाराशर ने 1-5-9 की प्रशंसा की और 3-6-11 से सावधान किया। आज नेटवर्किंग, प्रतियोगिता, साख और लड़ने की क्षमता के बिना जीवन कठिन है: छठे का राहु या मंगल अच्छा है। दोनों के दस-दस चार्ट लेकर जीवन मिलाएं।'),
    ],
  },
  {
    id: 'alone', title: bi('The soul\'s time alone', 'आत्मा का अकेलापन'), items: [
      bi('A delay means the soul is still meant to live on its own. A partner comes for only two reasons: the time of living alone has ended, or a karma (birth, debt) has to be completed.', 'विलंब का अर्थ है कि आत्मा को अभी स्वतंत्र जीना है। साथी केवल दो कारणों से आता है: अकेले रहने का समय खत्म हो गया, या कोई कर्म (जन्म, ऋण) पूरा करना है।'),
      bi('The soul is the lagna. The end of its loneliness comes when the lagna is activated in some way; a lagna or lagna-lord dasha can give any event of life.', 'आत्मा लग्न है। अकेलेपन का अंत तब होता है जब किसी तरह लग्न सक्रिय होता है; लग्न या लग्नेश की दशा जीवन की कोई भी घटना दे सकती है।'),
      bi('Find the planet most prominent for marriage and confirm it everywhere: D1, D9, dasha, sarvashtakavarga and the 7th lord\'s bhinnashtakavarga. When the loneliness is read right, everything lines up.', 'विवाह के लिए सबसे प्रमुख ग्रह खोजें और हर जगह पुष्टि करें: D1, नवांश, दशा, सर्वाष्टकवर्ग और सप्तमेश का भिन्नाष्टकवर्ग। अकेलापन सही पढ़ा जाए तो सब कुछ एक लाइन में आ जाता है।'),
      bi('The 5th is realisation, relationship and followers: when the soul\'s loneliness ends, the follower who comes is the life partner.', 'पांचवां अनुभूति, रिश्ता और अनुयायी है: जब आत्मा का अकेलापन खत्म होता है, जो अनुयायी आता है वह जीवन साथी है।'),
      bi('Why does a partner come — lust, unfinished karma, unfinished desire? Ask before you predict. Is it social duty, desire, pressure, or the end of being alone?', 'साथी क्यों आता है — वासना, अधूरा कर्म, अधूरी इच्छा? भविष्यवाणी से पहले पूछें। यह सामाजिक कर्तव्य है, इच्छा है, दबाव है, या अकेलेपन का अंत?'),
    ],
  },
  {
    id: 'exam', title: bi('The grihastha exam', 'गृहस्थ की परीक्षा'), items: [
      bi('Marriage is an exam of maturity, not a punishment. Delay, problems or break-ups are not proof of the exam.', 'विवाह परिपक्वता की परीक्षा है, दंड नहीं। विलंब, समस्या या टूटना परीक्षा का प्रमाण नहीं।'),
      bi('Do not assume the lagna must be strong and a malefic must sit in the 7th to pass. Check: a strong lagna takes the initiative, a strong 7th brings the partner, and the two should complement, not compete.', 'यह न मानें कि पास होने के लिए लग्न बली और सातवें में पापी चाहिए। जांचें: बली लग्न पहल करता है, बली सातवां साथी लाता है, और दोनों एक-दूसरे के पूरक हों, प्रतिद्वंद्वी नहीं।'),
      bi('Passing: honesty, kindness, viveka (Mercury\'s reasoning).', 'पास होना: ईमानदारी, दया, विवेक (बुध का तर्क)।'),
      bi('Trap of the spiritual ego: "I am a seeker, my partner will not understand" — bypassing the partner. With this the native fails.', 'आध्यात्मिक अहंकार का जाल: "मैं साधक हूं, साथी नहीं समझेगा" — साथी को किनारे करना। इससे जातक फेल होता है।'),
      bi('Trap of fear: fear of being alone, of losing independence, and compromise addiction — giving in on everything until the self is lost.', 'डर का जाल: अकेले होने का डर, स्वतंत्रता खोने का डर, और समझौते की लत — हर बात पर झुकते-झुकते अपनी पहचान खो देना।'),
      bi('Not every break-up is karma-rin, not every problem is the exam, not every loneliness is vairagya. The real exam is in staying together.', 'हर टूटना कर्म ऋण नहीं, हर समस्या परीक्षा नहीं, हर अकेलापन वैराग्य नहीं। असली परीक्षा साथ निभाने में है।'),
      bi('Desire is not the exam. Entering the exam under the pressure of desire rarely brings success; check acceptance, compromise and dedication.', 'इच्छा परीक्षा नहीं है। इच्छा के दबाव में परीक्षा में उतरना कम ही सफल होता है; स्वीकार्यता, समझौता और समर्पण जांचें।'),
    ],
  },
  {
    id: 'rin', title: bi('Karma bond and karma debt', 'कर्म बंधन और कर्म ऋण'), items: [
      bi('Every marriage is a karma bond. Not every marriage is a debt (rin). The debt is towards marriage itself, sometimes towards one person, and comes from past lives.', 'हर विवाह कर्म बंधन है। हर विवाह ऋण नहीं। ऋण विवाह के प्रति होता है, कभी किसी एक व्यक्ति के प्रति, और पूर्व जन्म से आता है।'),
      bi('Bottom line of a debt relationship: "I cannot leave." Confusion (marry or not), compulsion, or obsessive passion — all say the same.', 'ऋण वाले रिश्ते की जड़: "मैं छोड़ नहीं पा रहा।" उलझन (करूं या नहीं), मजबूरी, या जुनूनी लगाव — सब यही कहते हैं।'),
      bi('Signs: bitterness, guilt, blame, an emotional cord that stays after separation, the relationship as a burden, exhaustion.', 'संकेत: कड़वाहट, अपराधबोध, दोषारोपण, अलग होने के बाद भी बना भावनात्मक धागा, रिश्ता बोझ, थकान।'),
      bi('Basic principle: Rahu with Venus or Rahu on the 7th; the 6th, 7th, 8th heavily active; the D9 7th reflected; Ketu inactive. A Rahu-Saturn period keeps triggering the marriage — many proposals come.', 'मूल सिद्धांत: राहु शुक्र के साथ या राहु सातवें पर; छठा, सातवां, आठवां भारी सक्रिय; नवांश का सातवां प्रतिबिंबित; केतु निष्क्रिय। राहु-शनि की अवधि बार-बार विवाह को छेड़ती है — रिश्ते बहुत आते हैं।'),
      bi('The debt closes when the suffering completes, or when one accepts responsibility: Saturn with the 2nd or 4th, Saturn linked to the 8th, and the 5th (realisation) and 9th (an understanding one can accept, not a forced one) activated.', 'ऋण तब बंद होता है जब कष्ट पूरा हो, या जब कोई जिम्मेदारी स्वीकार कर ले: शनि दूसरे या चौथे के साथ, शनि आठवें से जुड़ा, और पांचवां (अनुभूति) व नवां (स्वीकार करने योग्य समझ, जबरदस्ती की नहीं) सक्रिय।'),
      bi('When the debt ends the relationship ends: if the person came only for this debt, the body leaves; if other debts remain, separation, divorce or silence.', 'ऋण खत्म होने पर रिश्ता खत्म: अगर व्यक्ति केवल इसी ऋण के लिए आया था तो शरीर छूटता है; अन्य ऋण बाकी हों तो अलगाव, तलाक या बातचीत बंद।'),
      bi('If a debt is confirmed, no remedy works for that relationship. Read both charts; the problem in one chart often sits in the other.', 'ऋण की पुष्टि हो जाए तो उस रिश्ते के लिए कोई उपाय काम नहीं करता। दोनों कुंडलियां पढ़ें; एक की समस्या अक्सर दूसरी में बैठी होती है।'),
      bi('Short ties after marriage: some people of past lives come, take their part and leave. Free will lies in the boundary — friendship within limits is not wrong; crossing it knowingly adds debt instead of clearing it.', 'विवाह के बाद के छोटे रिश्ते: पूर्व जन्म के कुछ लोग आते हैं, अपना हिस्सा लेकर चले जाते हैं। स्वतंत्र इच्छा सीमा में है — मर्यादा में मित्रता गलत नहीं; जानबूझकर उसे लांघना ऋण चुकाने के बजाय बढ़ाता है।'),
      bi('Some issues start before the dasha: a dasha needs a platform; a period ten years away can already be at work.', 'कुछ समस्याएं दशा से पहले शुरू हो जाती हैं: दशा को मंच चाहिए; दस साल बाद की अवधि अभी से काम कर सकती है।'),
    ],
  },
  {
    id: 'venus', title: bi('Venus in marriage', 'विवाह में शुक्र'), items: [
      bi('Venus does not give sukh in marriage; it gives experiences — good, bad or neutral. Ask any couple who ran a Venus period after marriage.', 'विवाह में शुक्र सुख नहीं देता; अनुभव देता है — अच्छे, बुरे या सम। विवाह के बाद शुक्र की अवधि चला चुके किसी भी जोड़े से पूछ लें।'),
      bi('Read Venus this way only after marriage. Before marriage the same Venus gives quite different results; it changes within two months of the wedding.', 'शुक्र को इस तरह केवल विवाह के बाद पढ़ें। विवाह से पहले वही शुक्र बिल्कुल अलग फल देता है; शादी के दो महीने के भीतर बदल जाता है।'),
      bi('Venus is the event organiser: it builds the stage for experiences between two souls. It drowns you so deep in the relationship that you cannot tell whether you are bound to the partner or to your own feelings.', 'शुक्र आयोजक है: दो आत्माओं के अनुभवों का मंच बनाता है। रिश्ते में इतना डुबो देता है कि समझ नहीं आता आप साथी से बंधे हैं या अपनी भावनाओं से।'),
      bi('It works on three levels only: physical, emotional, and ego / identity / expectations. That is the bridge between two souls.', 'यह केवल तीन स्तरों पर काम करता है: शारीरिक, भावनात्मक, और अहं / पहचान / अपेक्षाएं। यही दो आत्माओं के बीच का पुल है।'),
      bi('Its design: excitement brings restlessness, satisfaction brings boredom, protection brings suffocation. These are not afflictions; they are its framework.', 'इसकी बनावट: उत्साह के साथ बेचैनी, संतोष के साथ ऊब, सुरक्षा के साथ घुटन। ये दोष नहीं; यही इसका ढांचा है।'),
      bi('The real exam is Venus\'s: not "how much love do you get" but "can you stay inside that love all your life?" Failing shows as comparison, wanting more, and a partner who seems half-hearted.', 'असली परीक्षा शुक्र की है: "कितना प्रेम मिल रहा है" नहीं, बल्कि "क्या आप जीवन भर उस प्रेम के भीतर रह सकते हैं?" फेल होना तुलना, और अधिक की चाह, और आधे मन का लगता साथी बनकर दिखता है।'),
      bi('What Venus exposes: attachment (obsession), incompleteness, the list of expectations, the style of dependency. One is never as exposed as in marriage.', 'शुक्र क्या उजागर करता है: आसक्ति (जुनून), अपूर्णता, अपेक्षाओं की सूची, निर्भरता का ढंग। विवाह जितना कोई और चीज उजागर नहीं करती।'),
      bi('Experiences become pain only when no lesson is taken. Food sustains the body; overeaten it becomes poison. Venus is always the journey from bhoga to moksha.', 'अनुभव तभी पीड़ा बनते हैं जब उनसे सीख न ली जाए। भोजन शरीर पालता है; ज्यादा खाओ तो जहर। शुक्र हमेशा भोग से मोक्ष की यात्रा है।'),
      bi('It feels like sukh only when Jupiter supports Venus: the experiences get a meaning, understanding stays, peace comes — though passion softens.', 'यह सुख जैसा तभी लगता है जब गुरु शुक्र का साथ दे: अनुभवों को अर्थ मिलता है, समझ बनी रहती है, शांति आती है — हालांकि जुनून हल्का पड़ता है।'),
      bi('No marriage muhurta while Venus is set (combust), even when Jupiter is excellent — every other muhurta can be fixed, not the wedding.', 'शुक्र अस्त हो तो विवाह का मुहूर्त नहीं निकलता, गुरु कितना ही अच्छा हो — बाकी सब मुहूर्त निकल जाते हैं, शादी का नहीं।'),
    ],
  },
  {
    id: 'jupiter', title: bi('Jupiter in marriage', 'विवाह में गुरु'), items: [
      bi('Venus starts the marriage; Jupiter makes it meaningful. The journey from "I" to "we" is the journey from Venus to Jupiter.', 'शुक्र विवाह शुरू करवाता है; गुरु उसे सार्थक बनाता है। "मैं" से "हम" की यात्रा शुक्र से गुरु की यात्रा है।'),
      bi('Jupiter shares values and purpose, is the base of ethics, gives the wisdom to forgive and a long-term vision of the relationship.', 'गुरु मूल्य और उद्देश्य साझा करता है, नैतिकता का आधार है, क्षमा करने का विवेक और रिश्ते की लंबी दृष्टि देता है।'),
      bi('With a good Jupiter, debates become development and every problem brings the couple closer. Closeness without depth makes one bored, then dry.', 'अच्छे गुरु के साथ बहस विकास बनती है और हर समस्या जोड़े को पास लाती है। गहराई के बिना निकटता पहले ऊब, फिर सूखापन देती है।'),
      bi('Illusion: "a strong Jupiter makes a good marriage". Check exalted-Jupiter charts with a weak Venus after seven years of marriage — responsible, ideal, and "I cannot feel the connection".', 'भ्रम: "बली गुरु अच्छा विवाह देता है"। कमजोर शुक्र वाले उच्च गुरु के चार्ट विवाह के सात साल बाद देखें — जिम्मेदार, आदर्श, और "मैं जुड़ाव महसूस नहीं कर पाती"।'),
      bi('It takes about seven years for two karmas to intertwine; only then do the effects show prominently.', 'दो कर्मों के आपस में गुंथने में लगभग सात साल लगते हैं; उसके बाद ही असर साफ दिखते हैं।'),
    ],
  },
  {
    id: 'moon', title: bi('The Moon in marriage', 'विवाह में चंद्र'), items: [
      bi('In marriage the Moon is the mirror of emotional insecurity and instability; the soul has to be freed from it, and this is tested.', 'विवाह में चंद्र भावनात्मक असुरक्षा और अस्थिरता का दर्पण है; आत्मा को उससे मुक्त होना है, और इसकी परीक्षा होती है।'),
      bi('The 7th is the house of reflection — how I find myself in the other — and it is the other\'s field, where one\'s own word does not run: dependency on the other is high in all its matters.', 'सातवां प्रतिबिंब का भाव है — मैं स्वयं को दूसरे में कैसे खोजता हूं — और यह दूसरे का क्षेत्र है, जहां अपना बस नहीं चलता: इसके हर विषय में दूसरे पर निर्भरता अधिक है।'),
      bi('The Moon is insecure when afflicted by Rahu, Ketu or Saturn, debilitated, weak in 6/8/12, or hemmed by malefics.', 'चंद्र असुरक्षित है जब राहु, केतु या शनि से पीड़ित, नीच, 6/8/12 में दुर्बल, या पाप कर्तरी में हो।'),
      bi('Tied to the 7th (in it, with its lord, aspecting it, or in the D9 7th), every pre-marriage insecurity moves into the marriage: doubt, emotional dependence, fear of abandonment, mood-swing decisions, testing the partner.', 'सातवें से जुड़ा हो (उसमें, उसके स्वामी के साथ, उस पर दृष्टि, या नवांश के सातवें में) तो विवाह से पहले की हर असुरक्षा विवाह में आ जाती है: शक, भावनात्मक निर्भरता, छोड़े जाने का डर, मूड में फैसले, साथी की परीक्षा।'),
      bi('The insecure person is not looking for love but for assurance — and no assurance satisfies insecurity. The partner is a mirror, not a healer.', 'असुरक्षित व्यक्ति प्रेम नहीं, आश्वासन खोजता है — और कोई आश्वासन असुरक्षा को संतुष्ट नहीं करता। साथी दर्पण है, इलाज करने वाला नहीं।'),
      bi('Moon insecurity does not make the marriage unstable; it makes it a search — for the mother: nurture and care. Read the mother imprint, especially in women.', 'चंद्र की असुरक्षा विवाह को अस्थिर नहीं बनाती; उसे एक खोज बना देती है — मां की: पोषण और देखभाल। मातृ छाप पढ़ें, विशेषकर स्त्रियों में।'),
      bi('A Moon not tied to the 7th keeps the marriage stable one way or another; one tied strongly to it shows its instability so openly that even the neighbours know.', '7वें से न जुड़ा चंद्र विवाह को किसी न किसी तरह स्थिर रखता है; मजबूती से जुड़ा चंद्र अपनी अस्थिरता इतनी खुलकर दिखाता है कि पड़ोसी भी जानते हैं।'),
      bi('A waxing Moon in its own sign rushes towards fullness: it can give an early marriage before the native has settled.', 'अपनी राशि में शुक्ल पक्ष का चंद्र पूर्णिमा की ओर दौड़ता है: जातक के स्थिर होने से पहले ही जल्दी विवाह दे सकता है।'),
      bi('A self-sufficient Moon (in 4, 9 or 12 with Saturn balancing it, or a strong waxing Moon) does not fear loneliness and does not make relationships a need. Alone it can keep one unmarried; it needs support for that.', 'आत्मनिर्भर चंद्र (4, 9 या 12 में शनि से संतुलित, या बली शुक्ल चंद्र) अकेलेपन से नहीं डरता और रिश्तों को जरूरत नहीं बनाता। अकेला भी अविवाहित रख सकता है; उसके लिए सहारा चाहिए।'),
    ],
  },
  {
    id: 'saturnMoon', title: bi('Saturn and the Moon', 'शनि और चंद्र'), items: [
      bi('The Moon is the inner child, Saturn the inner adult. A balanced adult handles the child with some discipline; a harsh adult frightens it.', 'चंद्र भीतर का बच्चा है, शनि भीतर का वयस्क। संतुलित वयस्क बच्चे को थोड़े अनुशासन से संभाल लेता है; कठोर वयस्क उसे डरा देता है।'),
      bi('Saturn stabilises the Moon when it is exalted, in its own or a friendly sign, not hemmed, not with Rahu: emotional maturity — cries less, panics less, stays in the relationship.', 'शनि चंद्र को स्थिर करता है जब उच्च, स्वराशि या मित्र राशि में हो, पाप कर्तरी में न हो, राहु के साथ न हो: भावनात्मक परिपक्वता — कम रोना, कम घबराना, रिश्ते में टिके रहना।'),
      bi('Saturn suppresses when debilitated, with Rahu, pressed in 6/8/12, or the Moon is very weak: strong outside, broken inside; intimacy feared; the marriage runs on a practical platform.', 'शनि दबाता है जब नीच, राहु के साथ, 6/8/12 में दबा हुआ, या चंद्र बहुत कमजोर: बाहर मजबूत, भीतर टूटा; निकटता से डर; विवाह व्यावहारिक मंच पर चलता है।'),
      bi('Saturn-Moon (vish yoga) is not always bad: well placed the native matures early; afflicted it gives emotional deprivation.', 'शनि-चंद्र (विष योग) हमेशा बुरा नहीं: अच्छी स्थिति में जातक जल्दी परिपक्व होता है; पीड़ित हो तो भावनात्मक वंचना देता है।'),
      bi('Love comes late: "I like you" runs long before "I love you". Trust is slow, the self opens slowly, guarded — friendship first, then distance, then attraction.', 'प्रेम देर से आता है: "मुझे तुम पसंद हो" बहुत लंबा चलता है "मैं तुमसे प्रेम करता हूं" से पहले। भरोसा धीमा, स्वयं को खोलना धीमा, सतर्क — पहले दोस्ती, फिर दूरी, फिर आकर्षण।'),
      bi('The first relationship stays half — a lesson. Stability in love comes after about 28–35. It can come earlier only with a strong Jupiter, a stable Venus and a well-placed Saturn.', 'पहला रिश्ता अधूरा रहता है — एक सीख। प्रेम में स्थिरता लगभग 28–35 के बाद। पहले तभी जब गुरु बली, शुक्र स्थिर और शनि अच्छी स्थिति में हो।'),
      bi('Guidance: an arranged marriage suits it — both are mentally prepared to give and take time; or a love that grew slowly. An overnight "I love you" should not turn into marriage; forced or early marriages do not hold.', 'मार्गदर्शन: व्यवस्थित विवाह उपयुक्त — दोनों समय देने-लेने के लिए मानसिक रूप से तैयार रहते हैं; या धीरे-धीरे बढ़ा प्रेम। रातों-रात का "प्रेम" विवाह में नहीं बदलना चाहिए; जबरदस्ती या समय से पहले के विवाह नहीं टिकते।'),
      bi('Saturn-Moon in or on the 7th: the marriage runs on responsibility, low romance, very controlled emotions. Such people live on duties.', 'शनि-चंद्र सातवें में या उस पर: विवाह जिम्मेदारी पर चलता है, रोमांस कम, भावनाएं बहुत नियंत्रित। ऐसे लोग कर्तव्यों पर जीते हैं।'),
    ],
  },
  {
    id: 'unmarried', title: bi('When marriage may not come', 'जब विवाह न आए'), items: [
      bi('Being unmarried is not always a condition; it can be the soul\'s own decision — not society\'s, not the family\'s, not even the person\'s.', 'अविवाहित होना हमेशा कोई स्थिति नहीं; यह आत्मा का अपना निर्णय हो सकता है — समाज का नहीं, परिवार का नहीं, व्यक्ति का भी नहीं।'),
      bi('The 7th with no struggle and no attachment: not afflicted, not active, its lord isolated — the need for marriage is never felt.', 'न संघर्ष न आसक्ति वाला सातवां: पीड़ित नहीं, सक्रिय नहीं, स्वामी अलग-थलग — विवाह की जरूरत कभी महसूस नहीं होती।'),
      bi('Jupiter-Ketu linked at a high level (together and well placed, 1-7 aspect, nakshatra exchange, 12th active): the soul feels complete before any relationship — not vairagya, independence.', 'गुरु-केतु ऊंचे स्तर पर जुड़े (साथ और अच्छी स्थिति में, 1-7 दृष्टि, नक्षत्र परिवर्तन, बारहवां सक्रिय): आत्मा किसी रिश्ते से पहले ही स्वयं को पूर्ण मानती है — वैराग्य नहीं, स्वतंत्रता।'),
      bi('The same yoga at a lower level gives marriage after marriage: Jupiter expands, Ketu says "not complete yet".', 'यही योग निचले स्तर पर विवाह के बाद विवाह देता है: गुरु बढ़ाता है, केतु कहता है "अभी पूरा नहीं हुआ"।'),
      bi('Unmarried when Ketu cuts Jupiter, Venus is weak, the 7th is stable and Saturn gives patience. Repeated relationships when Jupiter is strong but Ketu gives dissatisfaction, Venus is active, Rahu links the 5th or 7th and the Moon is insecure.', 'अविवाहित जब केतु गुरु को काटे, शुक्र दुर्बल, सातवां स्थिर और शनि धैर्य दे। बार-बार रिश्ते जब गुरु बली पर केतु असंतोष दे, शुक्र सक्रिय, राहु पांचवें या सातवें से जुड़ा और चंद्र असुरक्षित।'),
      bi('A hyperactive 5th with a silent 7th: many affairs, followers of the opposite sex, but nothing materialises — jumping from one relationship to the next.', 'अति सक्रिय पांचवां और शांत सातवां: कई प्रेम संबंध, विपरीत लिंग के अनुयायी, पर कुछ साकार नहीं — एक रिश्ते से दूसरे पर कूदना।'),
      bi('Dasha pattern: marriage dashas come, proposals come, and every one is rejected — the subconscious says "this road is not mine".', 'दशा का ढर्रा: विवाह की दशाएं आती हैं, रिश्ते आते हैं, और हर एक ठुकराया जाता है — अवचेतन कहता है "यह रास्ता मेरा नहीं"।'),
      bi('The first question for such charts: does being alone shrink the ego or grow it? If it shrinks, an unmarried life is likely; if it grows, the exam is still due.', 'ऐसी कुंडलियों का पहला प्रश्न: अकेले रहने से अहंकार घटता है या बढ़ता है? घटता है तो अविवाहित जीवन संभव; बढ़ता है तो परीक्षा अभी बाकी है।'),
      bi('Possessiveness is a key ingredient: at zero the marriage runs only on duty; with healthy possessiveness the feelings, hurts, expectations and desire are born.', 'अधिकार भाव एक मुख्य तत्व है: शून्य हो तो विवाह केवल कर्तव्य पर चलता है; स्वस्थ अधिकार भाव से ही भावनाएं, चोट, अपेक्षाएं और इच्छा जन्म लेती हैं।'),
    ],
  },
  {
    id: 'abuse', title: bi('Abuse, speech and what is hidden', 'दुर्व्यवहार, वाणी और छिपी बातें'), items: [
      bi('For abuse — physical, verbal or sexual — the karaka is Mars: it makes one curse, shout, raise a hand, and pushes towards unnatural or forced intimacy. A later class refined it: a debilitated Mars alone is not abuse; it needs an aspect and a malefic connection to the 7th.', 'दुर्व्यवहार के लिए — शारीरिक, मौखिक या यौन — कारक मंगल है: वही गाली, चिल्लाना, हाथ उठाना करवाता है, और अप्राकृतिक या जबरन निकटता की ओर धकेलता है। बाद की कक्षा ने इसे सुधारा: केवल नीच मंगल दुर्व्यवहार नहीं; दृष्टि और सातवें से पापी संबंध चाहिए।'),
      bi('Verbal and psychological abuse — including what is said behind one\'s back — is worse than physical abuse.', 'मौखिक और मानसिक दुर्व्यवहार — पीठ पीछे कही बातें भी — शारीरिक दुर्व्यवहार से बुरा है।'),
      bi('Read what the troubled Mars aspects: the lagna is the body, the 2nd is speech, the 10th is career.', 'देखें कि पीड़ित मंगल किस पर दृष्टि डालता है: लग्न शरीर है, दूसरा वाणी है, दसवां करियर।'),
      bi('A Moon in a fire sign with Mars in a water sign gives emotional abuse; a retrograde or afflicted Mercury tied in gives taunts like molten lead — the past dug up, the first spouse compared.', 'अग्नि राशि का चंद्र और जल राशि का मंगल भावनात्मक दुर्व्यवहार देता है; जुड़ा हुआ वक्री या पीड़ित बुध पिघले सीसे जैसे ताने देता है — पुरानी बातें, पहले साथी से तुलना।'),
      bi('Ketu in the 8th (mangalya), especially in a Venus sign: something is hidden at the marriage — what is hidden is something already broken.', 'आठवें (मांगल्य) में केतु, विशेषकर शुक्र की राशि में: विवाह में कुछ छिपाया जाता है — जो छिपता है वह पहले से भंग हुई कोई चीज है।'),
      bi('The 3rd from the 7th is the partner\'s arms and shoulders; malefics there point to the partner\'s right side, hands, nerves.', 'सातवें से तीसरा साथी की भुजाएं और कंधे हैं; वहां पापी ग्रह साथी के दाहिने भाग, हाथ, नसों की ओर संकेत करते हैं।'),
      bi('The 7th lord with the Sun: marriage done to change one\'s identity — the name, the social standing. Identity changes by itself as a by-product; chasing it brings pain.', 'सूर्य के साथ सप्तमेश: अपनी पहचान बदलने के लिए विवाह — नाम, सामाजिक स्थान। पहचान अपने आप बदलती है; उसके पीछे भागना पीड़ा देता है।'),
      bi('Lords of the kama houses (3rd and 7th) in the 11th: expectations from marriage are very high.', 'काम भावों (तीसरे और सातवें) के स्वामी ग्यारहवें में: विवाह से अपेक्षाएं बहुत ऊंची।'),
      bi('Obsession vs attachment: Moon, Mars and Saturn together with Rahu in the 5th give an obsession — one sorry and the native finds every road back.', 'जुनून बनाम लगाव: चंद्र, मंगल और शनि साथ और पांचवें में राहु जुनून देते हैं — एक माफी और जातक लौटने के सारे रास्ते खोज लेता है।'),
    ],
  },
  {
    id: 'timing', title: bi('Timing', 'समय निर्धारण'), items: [
      bi('Use the classical ripening ages of the grahas as anchors; Ketu with Venus brings three strong relationships: the first almost a marriage, the second marries or nearly does, then the third.', 'ग्रहों की शास्त्रीय परिपक्वता की आयु को आधार बनाएं; शुक्र के साथ केतु तीन मजबूत रिश्ते लाता है: पहला लगभग विवाह, दूसरा विवाह या लगभग, फिर तीसरा।'),
      bi('Each year of life activates one house, counted from the lagna: the 40th year the 4th, the 43rd the 7th, the 46th the 10th, then round again every twelve years.', 'जीवन का हर वर्ष लग्न से गिनकर एक भाव को सक्रिय करता है: 40वां वर्ष चौथा, 43वां सातवां, 46वां दसवां, फिर हर बारह साल में फिर से।'),
      bi('When Saturn and Jupiter both see or cross the 7th (double transit) the marriage is confirmed — inside a promised chart and a supporting dasha.', 'जब शनि और गुरु दोनों सातवें को देखें या उससे गुजरें (दोहरा गोचर) तो विवाह पक्का — वचन वाली कुंडली और साथ देती दशा के भीतर।'),
      bi('Saturn moves about one degree a month: if it is to give marriage while passing over a natal point, it does so within a few degrees, not over two and a half years.', 'शनि लगभग एक अंश प्रति माह चलता है: किसी जन्म बिंदु पर से गुजरते हुए विवाह देना हो तो कुछ अंशों के भीतर देता है, ढाई साल तक नहीं।'),
      bi('Jupiter transiting the 8th from itself makes the match, breaks it, and makes it again.', 'अपने से आठवें में गोचर करता गुरु रिश्ता कराता है, तुड़वाता है, और फिर से कराता है।'),
      bi('Legal process (divorce): Jupiter, the 6th or the 10th activated; Saturn gives the decision, the judgement. Even a mutual divorce takes months — the papers follow the transit.', 'कानूनी प्रक्रिया (तलाक): गुरु, छठा या दसवां सक्रिय; शनि निर्णय देता है। आपसी तलाक में भी महीने लगते हैं — कागज गोचर के साथ आते हैं।'),
      bi('Month and date come later from the finer degrees, and the day from the Moon.', 'महीना और तारीख बाद में बारीक अंशों से, और दिन चंद्र से निकलता है।'),
      bi('A Moon tied to the marriage takes about ten years to stabilise after the wedding.', 'विवाह से जुड़े चंद्र को शादी के बाद स्थिर होने में लगभग दस साल लगते हैं।'),
    ],
  },
  {
    id: 'method', title: bi('How to read a marriage', 'विवाह कैसे पढ़ें'), items: [
      bi('Lagna, then the 2nd, 4th, 5th, 7th, 8th, 9th; the 7th lord\'s place; aspects on the 7th and on the 7th lord; connect the dots with D9; then dasha; then transit.', 'लग्न, फिर दूसरा, चौथा, पांचवां, सातवां, आठवां, नवां; सप्तमेश की स्थिति; सातवें और सप्तमेश पर दृष्टियां; नवांश से बिंदु जोड़ें; फिर दशा; फिर गोचर।'),
      bi('Read the 7th lord, the 7th sign and the 7th nakshatra; nakshatras exchange just as planets do.', 'सप्तमेश, सातवीं राशि और सातवें का नक्षत्र पढ़ें; ग्रहों की तरह नक्षत्रों का भी परिवर्तन होता है।'),
      bi('Do not see only the 7th and its lord: Venus, Jupiter, the Moon, Saturn and Rahu shape every marriage wherever they sit. Mars, the other marriage karaka, gives the fire and the power equation (see Mars in marriage).', 'केवल सातवां और उसका स्वामी न देखें: शुक्र, गुरु, चंद्र, शनि और राहु हर विवाह को आकार देते हैं, कहीं भी बैठे हों। मंगल, विवाह का दूसरा कारक, आग और शक्ति का समीकरण देता है (विवाह में मंगल देखें)।'),
      bi('Read energy, not significations: ask why a planet sits where it sits and what it wants done. One nakshatra lord can be turning all nine planets.', 'कारकत्व नहीं, ऊर्जा पढ़ें: पूछें कि ग्रह वहां क्यों बैठा है और क्या करवाना चाहता है। एक नक्षत्र स्वामी नौ के नौ ग्रहों को घुमा सकता है।'),
      bi('Within thirty seconds of a chart opening you should see who sits where, what is exchanged, which sign, house and nakshatra. D9 is for confirming.', 'कुंडली खुलने के तीस सेकंड में दिख जाना चाहिए कि कौन कहां बैठा है, क्या परिवर्तन है, कौन सी राशि, भाव और नक्षत्र। नवांश पुष्टि के लिए है।'),
      bi('Look at the mind-set before and after the wedding: marriage changes it; read the personality traits, not only the lagna.', 'शादी से पहले और बाद की मानसिकता देखें: विवाह उसे बदलता है; केवल लग्न नहीं, व्यक्तित्व के गुण पढ़ें।'),
      bi('Match-making is not only the eight kutas: for a match, check the other chart\'s Venus, Jupiter and Saturn against what this chart needs. Good matching takes days, not five minutes.', 'मिलान केवल अष्टकूट नहीं: मिलान में दूसरी कुंडली के शुक्र, गुरु और शनि को इस कुंडली की जरूरत से मिलाएं। अच्छा मिलान दिनों में होता है, पांच मिनट में नहीं।'),
      bi('Do not follow the teacher\'s quick predictions as a technique: a structure and a skeleton can be taught; bones and muscle come from practice and sadhana.', 'गुरु की त्वरित भविष्यवाणियों को तकनीक की तरह न अपनाएं: ढांचा और कंकाल सिखाया जा सकता है; हड्डी और मांस अभ्यास और साधना से आते हैं।'),
      bi('Do not say what you see unless the person can hear it; guide only those who will listen. Rejecting unsuitable matches for months is sometimes the guidance.', 'जो दिखे वह तभी कहें जब सामने वाला सुन सके; मार्गदर्शन केवल उन्हें जो सुनेंगे। कभी-कभी महीनों तक अनुपयुक्त रिश्ते ठुकराना ही मार्गदर्शन है।'),
      bi('Do not judge a chart no one can confirm — an ex-partner\'s chart brought by the other side. One side\'s story is not the truth: people tell it as the wronged one.', 'ऐसी कुंडली पर निर्णय न दें जिसकी कोई पुष्टि न कर सके — दूसरी ओर से लाई गई पूर्व साथी की कुंडली। एक पक्ष की कहानी सच नहीं: लोग उसे पीड़ित बनकर सुनाते हैं।'),
      bi('A Moon in Saturn\'s sign aspected by Mars shows a victim posture — the native presents as the one who was wronged.', 'शनि की राशि का चंद्र, मंगल की दृष्टि में, पीड़ित की मुद्रा दिखाता है — जातक स्वयं को सताया हुआ दिखाता है।'),
    ],
  },
  {
    id: 'children', title: bi('After marriage: children', 'विवाह के बाद: संतान'), items: [
      bi('Marriage and children are tied together: children are read right after marriage, one point at a time, chart by chart.', 'विवाह और संतान आपस में जुड़े हैं: संतान विवाह के ठीक बाद पढ़ी जाती है, एक-एक बिंदु, कुंडली दर कुंडली।'),
      bi('New patterns to read: couples who marry but want no child; eggs and sperm frozen in the healthy years so that a child can come after forty; IVF.', 'पढ़ने के नए ढर्रे: दंपति जो विवाह करते हैं पर संतान नहीं चाहते; स्वस्थ उम्र में अंडाणु और शुक्राणु संरक्षित ताकि चालीस के बाद संतान हो सके; आईवीएफ।'),
      bi('Santan sukh has several forms: children who are alive but do not care; a father posted far away and living apart from wife and child; or a child who does not survive (balarishta).', 'संतान सुख के कई रूप हैं: संतान जीवित पर पूछती नहीं; पिता का तबादला दूर, पत्नी और बच्चे से अलग; या संतान जो नहीं बचती (बालारिष्ट)।'),
      bi('Jupiter is the jiva karaka and the karaka of progeny; Venus is the seed. A planetary war between them pointed to conception trouble in both partners.', 'गुरु जीव कारक और संतान का कारक है; शुक्र बीज है। उनके बीच ग्रह युद्ध ने दोनों साथियों में गर्भधारण की कठिनाई दिखाई।'),
      bi('When conception will not happen: take medical help, or fix a muhurta for the attempt — a muhurta can bypass these problems. Confirm everything in D7.', 'जब गर्भधारण न हो: चिकित्सा सहायता लें, या प्रयास के लिए मुहूर्त निकालें — मुहूर्त इन बाधाओं को पार कर सकता है। सब कुछ सप्तांश में पक्का करें।'),
    ],
  },
  {
    id: 'ahead', title: bi('Topics set for later classes', 'आगे की कक्षाओं के विषय'), items: [
      bi('Mars dosha and its cancellation; Mars-Jupiter in marriage; the Saturn-Moon-Rahu trine; a hyperactive 5th with a quiet 7th in depth.', 'मंगल दोष और उसका भंग; विवाह में मंगल-गुरु; शनि-चंद्र-राहु त्रिकोण; अति सक्रिय पांचवां और शांत सातवां विस्तार से।'),
      bi('The D1-D9-D7 matrix; where one meets the partner; live-in relationships; single women and delayed marriage in women; relatives in the chart; eclipses; the deities a chart points to.', 'D1-D9-D7 का मैट्रिक्स; साथी कहां मिलेगा; लिव-इन संबंध; अकेली स्त्रियां और स्त्रियों में विवाह में देरी; कुंडली में रिश्तेदार; ग्रहण; कुंडली जिन देवताओं की ओर संकेत करे।'),
      bi('Love vs arranged marriage, love affairs and whether they lead to marriage, stability of a love, break-ups and returns, profiling several relationships from one chart.', 'प्रेम बनाम व्यवस्थित विवाह, प्रेम संबंध और क्या वे विवाह तक जाते हैं, प्रेम की स्थिरता, ब्रेकअप और वापसी, एक कुंडली से कई रिश्तों का खाका।'),
      bi('Divorce and its causes, second and third marriages, hidden marriages, post-marital and extra-marital ties, physical / emotional / sexual abuse in depth.', 'तलाक और उसके कारण, दूसरा-तीसरा विवाह, छिपे विवाह, विवाह के बाद और बाहर के रिश्ते, शारीरिक / भावनात्मक / यौन दुर्व्यवहार विस्तार से।'),
      bi('Brahmacharya age at marriage, match-making in full, and then children.', 'विवाह के समय ब्रह्मचर्य की आयु, पूरा मिलान, और फिर संतान।'),
    ],
  },
]

// ── Anonymised cases from the classes ──

export const CASES: { title: Bi; text: Bi }[] = [
  {
    title: bi('Delay to the mid-forties', 'चालीस के मध्य तक विलंब'),
    text: bi('A man near forty, three near-marriages behind him (one ended very badly). Rahu was the prominent marriage planet: in the 2nd sign from the 7th lord, aspected by the planet in the 7th, aspecting the 7th, vargottama; the 7th lord\'s bhinnashtakavarga gave Rahu\'s house the most points. The 46th year activates the 10th, whose lord ties to the 7th; Rahu\'s dasha had just begun and Rahu would transit the 5th then. Ketu with Venus explained the three relationships. Prediction: a strong marriage window from 46.', 'चालीस के पास एक पुरुष, पीछे तीन लगभग-विवाह (एक बहुत बुरी तरह टूटा)। विवाह का प्रमुख ग्रह राहु था: सप्तमेश से दूसरी राशि में, सातवें में बैठे ग्रह की दृष्टि में, सातवें पर दृष्टि, वर्गोत्तम; सप्तमेश के भिन्नाष्टक ने राहु के भाव को सबसे अधिक अंक दिए। 46वां वर्ष दसवें को सक्रिय करता है, जिसका स्वामी सातवें से जुड़ा है; राहु की दशा अभी शुरू हुई थी और तब राहु पांचवें से गोचर करेगा। शुक्र के साथ केतु ने तीन रिश्ते समझाए। भविष्यवाणी: 46 से विवाह की मजबूत अवधि।'),
  },
  {
    title: bi('Desire that does not let marriage happen', 'इच्छा जो विवाह नहीं होने देती'),
    text: bi('A woman of forty-one, Leo lagna, Sun and Ketu in the 3rd, Moon and Rahu in the 9th, Jupiter in the 6th, Venus in the 2nd: she knows the occult and will challenge any astrologer. The lagna lord sits with Ketu — the soul does not let itself join; her desires (a very high-status, protective partner) block the marriage. The class stopped: without confirming facts, any logic can be made to fit.', 'इकतालीस की एक स्त्री, सिंह लग्न, तीसरे में सूर्य-केतु, नवें में चंद्र-राहु, छठे में गुरु, दूसरे में शुक्र: गूढ़ विद्या जानती है और हर ज्योतिषी को चुनौती देगी। लग्नेश केतु के साथ — आत्मा जुड़ने नहीं देती; उसकी इच्छाएं (बहुत ऊंचे पद का, रक्षक साथी) विवाह रोकती हैं। कक्षा रुक गई: तथ्य पक्के किए बिना कोई भी तर्क फिट किया जा सकता है।'),
  },
  {
    title: bi('Transit that makes and breaks', 'गोचर जो बनाता और तोड़ता है'),
    text: bi('A Cancer-lagna woman, Jupiter–Venus running, Saturn crossing natal Saturn. Saturn had passed the sensitive degrees long ago — it gave a relationship, not a marriage. Jupiter entering the lagna would aspect Saturn by trine, but it transits the 8th from natal Jupiter: the match is made, broken once, and made again. Advice to the friend who asked: control the feelings.', 'कर्क लग्न की एक स्त्री, गुरु–शुक्र चल रहा, शनि जन्म के शनि पर से गुजर रहा। शनि संवेदनशील अंश बहुत पहले पार कर चुका था — उसने रिश्ता दिया, विवाह नहीं। लग्न में आता गुरु त्रिकोण से शनि को देखेगा, पर जन्म के गुरु से आठवें में गोचर करेगा: रिश्ता बनेगा, एक बार टूटेगा, फिर बनेगा। पूछने वाले मित्र को सलाह: भावनाओं पर नियंत्रण।'),
  },
  {
    title: bi('Love marriage, abuse, an obsession', 'प्रेम विवाह, दुर्व्यवहार, एक जुनून'),
    text: bi('A Sagittarius-lagna woman: love marriage, physical, emotional and sexual abuse from the husband and in-laws, divorce filed to teach him a lesson. Lagna lord in the 3rd, 7th lord in the 2nd (8th from itself), Moon with Saturn in Scorpio, Mars in its own Scorpio, the 8th lord with them, Rahu in the 5th giving stubbornness in relationships. The husband (Mars) is calling again in the Venus–Jupiter period. The soul promised grihastha but could not pass the exam; one sorry and she would find every road back.', 'धनु लग्न की एक स्त्री: प्रेम विवाह, पति और ससुराल से शारीरिक, भावनात्मक और यौन दुर्व्यवहार, सबक सिखाने के लिए तलाक दायर। लग्नेश तीसरे में, सप्तमेश दूसरे में (अपने से आठवां), वृश्चिक में चंद्र-शनि, अपनी वृश्चिक में मंगल, आठवें का स्वामी उनके साथ, पांचवें में राहु रिश्तों में जिद देता। शुक्र–गुरु अवधि में पति (मंगल) फिर से संपर्क कर रहा है। आत्मा ने गृहस्थ का वचन दिया पर परीक्षा पास नहीं कर पाई; एक माफी और वह लौटने के सारे रास्ते खोज लेगी।'),
  },
  {
    title: bi('Marriage to change identity', 'पहचान बदलने के लिए विवाह'),
    text: bi('An arranged marriage at Mars–Sun; she returned home within months in Mars–Moon (Moon in the 6th under Saturn\'s 10th aspect); divorce two years later in Rahu–Saturn — Saturn gives the judgement. The 7th lord sits with the Sun (identity); the lagna lord is in the 12th from itself (every transformation uncomfortable); Ketu in the 8th in Libra (something hidden: the groom\'s untold tremor of the right hand — Mars and Saturn in the 3rd from the 7th). The 3rd and 7th lords in the 11th: very high expectations. Now she chases a position — an identity crisis; guidance: let identity come as a by-product.', 'मंगल–सूर्य में व्यवस्थित विवाह; मंगल–चंद्र में कुछ ही महीनों में घर लौटी (छठे में चंद्र पर शनि की दसवीं दृष्टि); दो साल बाद राहु–शनि में तलाक — शनि निर्णय देता है। सप्तमेश सूर्य के साथ (पहचान); लग्नेश अपने से बारहवें (हर रूपांतरण असहज); तुला में आठवें केतु (कुछ छिपा: वर के दाहिने हाथ का अनकहा कंपन — सातवें से तीसरे में मंगल-शनि)। तीसरे और सातवें के स्वामी ग्यारहवें में: बहुत ऊंची अपेक्षाएं। अब वह पद के पीछे भाग रही है — पहचान का संकट; मार्गदर्शन: पहचान को उप-उत्पाद की तरह आने दें।'),
  },
  {
    title: bi('A karma bond that ended', 'एक कर्म बंधन जो पूरा हुआ'),
    text: bi('A couple in their forties; the husband died suddenly. Her lagna was his 10th (karma); her lagna lord sat in his lagna sign; his lagna was her D9 lagna, and her lagna lord sat in Leo with Venus, Saturn, Jupiter and Rahu, pressing Jupiter quiet. His chart showed karma with her but no debt; hers showed karma and debt. His 7th lord in the 12th aspected the 9th where Jupiter and Ketu sat; he left in Ketu–Rahu with Saturn in the finer period, while she ran Venus–Saturn–Saturn. When the karma with someone completes, the one who came only for it leaves.', 'चालीस के आसपास का एक दंपति; पति की अचानक मृत्यु। उसका लग्न पति का दसवां (कर्म) था; उसका लग्नेश पति की लग्न राशि में; पति का लग्न उसका नवांश लग्न था, और उसका लग्नेश सिंह में शुक्र, शनि, गुरु और राहु के साथ, गुरु को शांत करता हुआ। पति के चार्ट में उसके साथ कर्म था पर ऋण नहीं; उसके चार्ट में कर्म और ऋण दोनों। पति का सप्तमेश बारहवें से नवें को देखता था जहां गुरु-केतु थे; वे केतु–राहु में, सूक्ष्म में शनि के साथ गए, जबकि उसकी शुक्र–शनि–शनि चल रही थी। जिसके साथ कर्म पूरा होता है, जो केवल उसके लिए आया था वह चला जाता है।'),
  },
  {
    title: bi('A debt of service, twice', 'सेवा का ऋण, दो बार'),
    text: bi('A Capricorn-lagna woman running an NGO for girls under twelve. Debilitated Mars in the 7th in Punarvasu (the same experience repeats), the 7th lord Moon in the 8th in Magha, Ketu in the 9th in Hasta — Moon and Ketu exchange nakshatras. Mars aspects the lagna (body), the 2nd (speech) and the 10th (career): both marriages abusive, verbal taunts from a retrograde Mercury. The 5th and 9th lords sit in the 6th: the debt is service. Whenever she marries her judgement goes blind (Moon in the 8th in D1, Sun in the 8th in D9). Guidance: Mahadev\'s shelter and bhakti; no remedy for the marriage.', 'मकर लग्न की एक स्त्री जो बारह साल से कम की बच्चियों के लिए संस्था चलाती है। सातवें में पुनर्वसु का नीच मंगल (वही अनुभव दोहराता), सप्तमेश चंद्र आठवें में मघा में, नवें में हस्त का केतु — चंद्र और केतु नक्षत्र बदलते हैं। मंगल लग्न (शरीर), दूसरे (वाणी) और दसवें (करियर) को देखता है: दोनों विवाह दुर्व्यवहार वाले, वक्री बुध से ताने। पांचवें और नवें के स्वामी छठे में: ऋण सेवा का है। जब भी वह विवाह करती है उसका विवेक अंधा हो जाता है (D1 में आठवें चंद्र, नवांश में आठवें सूर्य)। मार्गदर्शन: महादेव की शरण और भक्ति; विवाह के लिए कोई उपाय नहीं।'),
  },
  {
    title: bi('Early marriage from a rushing Moon', 'दौड़ते चंद्र से जल्दी विवाह'),
    text: bi('A man married at about twenty-four: a waxing Moon in its own sign, not tied to the 7th, rushing to fullness — the marriage came before he had settled. Saturn retrograde in Virgo with retrograde Mars in the 5th, aspecting the 7th: the delay did not come, the souring did; insecurity turned into aggression ("why did you marry me off so early"). It took about ten years for the Moon to stabilise.', 'लगभग चौबीस में विवाहित एक पुरुष: अपनी राशि में शुक्ल चंद्र, सातवें से न जुड़ा, पूर्णिमा की ओर दौड़ता — वह स्थिर होने से पहले ही विवाह आ गया। पांचवें में कन्या का वक्री शनि वक्री मंगल के साथ, सातवें को देखता: विलंब नहीं आया, खटास आई; असुरक्षा आक्रामकता बनी ("इतनी जल्दी शादी क्यों करा दी")। चंद्र को स्थिर होने में लगभग दस साल लगे।'),
  },
  {
    title: bi('Jupiter–Ketu: complete and alone', 'गुरु–केतु: पूर्ण और अकेला'),
    text: bi('A man in his mid-thirties, exalted retrograde Jupiter with Ketu in the lagna, Saturn with Rahu in the 7th in its own sign. By common rules the marriage could not be stopped. But Ketu dominated: most planets in Ketu\'s nakshatras, Saturn pouring its energy into Ketu. A long relationship ended when Ketu–Jupiter ran; illness since his teens, a dutiful family that has stopped pressing; he serves in a temple and wants no one. Read the energy, not the textbook.', 'पैंतीस के आसपास एक पुरुष, लग्न में उच्च वक्री गुरु केतु के साथ, सातवें में अपनी राशि का शनि राहु के साथ। सामान्य नियमों से विवाह रोका नहीं जा सकता। पर केतु हावी था: अधिकतर ग्रह केतु के नक्षत्रों में, शनि अपनी ऊर्जा केतु में डालता। केतु–गुरु चली तो लंबा रिश्ता खत्म; किशोरावस्था से बीमारी, परिवार जिसने दबाव डालना छोड़ दिया; वह मंदिर में सेवा करता है और किसी को नहीं चाहता। ऊर्जा पढ़ें, किताब नहीं।'),
  },
  {
    title: bi('A dutiful partner, an empty bed', 'कर्तव्यनिष्ठ साथी, खाली मन'),
    text: bi('A professional man with a strong, aspecting Jupiter and a weak Venus: an ideal husband to everyone, and a wife who says "I cannot feel the connection, I don\'t know why". Separate sessions told one story, joint sessions another; the guilt and suppression on her side came from his chart, not hers.', 'बली, दृष्टि डालते गुरु और दुर्बल शुक्र वाला एक पेशेवर पुरुष: सबके लिए आदर्श पति, और पत्नी कहती है "मैं जुड़ाव महसूस नहीं कर पाती, पता नहीं क्यों"। अलग-अलग बैठकों में एक कहानी, साथ में दूसरी; उसकी ओर का अपराधबोध और दमन उसकी नहीं, पति की कुंडली से आया।'),
  },
  {
    title: bi('Three years of trying', 'तीन साल की कोशिश'),
    text: bi('A Leo-lagna woman married three years, with Venus and Jupiter within a degree in the 3rd (Jupiter winning, in its own nakshatra), Ketu in the 9th and Mars in the 12th. She is anxious about conception and a mother who is unwell. The war pointed to trouble on both sides — the husband\'s count and her cycle. Guidance: medical help, or a muhurta fixed for the attempt.', 'तीन साल से विवाहित सिंह लग्न की एक स्त्री, तीसरे में शुक्र और गुरु एक अंश के भीतर (गुरु जीतता, अपने नक्षत्र में), नवें में केतु और बारहवें में मंगल। वह गर्भधारण और अस्वस्थ मां को लेकर चिंतित है। युद्ध ने दोनों ओर कठिनाई दिखाई — पति की ओर से और उसके मासिक चक्र में। मार्गदर्शन: चिकित्सा सहायता, या प्रयास के लिए मुहूर्त।'),
  },
]

export const HOMEWORK: Bi[] = [
  bi('Collect charts of married people you know well. Mark the Venus periods that ran after the wedding and ask: experiences, or sukh?', 'जिन विवाहित लोगों को आप अच्छे से जानते हैं उनकी कुंडलियां इकट्ठी करें। शादी के बाद चली शुक्र की अवधियां चिह्नित करें और पूछें: अनुभव, या सुख?'),
  bi('Take five Saturn-Moon charts: love or arranged, and when did "I love you" finally come?', 'शनि-चंद्र की पांच कुंडलियां लें: प्रेम या व्यवस्थित, और "प्रेम" आखिर कब आया?'),
  bi('Find early-death cases (under sixty) in couples and check: whose karma, whose debt, which dasha.', 'दंपतियों में समय से पहले मृत्यु (साठ से कम) के उदाहरण खोजें और जांचें: किसका कर्म, किसका ऋण, कौन सी दशा।'),
  bi('Find Jupiter-Ketu charts and decide first who cuts whom; then match unmarried, married, or married again.', 'गुरु-केतु की कुंडलियां खोजें और पहले तय करें कि कौन किसे काटता है; फिर अविवाहित, विवाहित या फिर से विवाहित मिलाएं।'),
  bi('For every case, write the mind-set before the wedding and after it.', 'हर उदाहरण में शादी से पहले और बाद की मानसिकता लिखें।'),
]
