// ─────────────────────────────────────────────────────────────
//  rules/bhava34.ts — chapter 3, book pages 433–442:
//  the 3rd house (siblings, their number, livelihood, the 3rd
//  lord in the twelve houses) and the 4th house (home, comfort
//  and sorrow, houses owned, adoption, learning, the 4th lord).
// ─────────────────────────────────────────────────────────────

import { SIGN_LORD, bi, type Bi, type BjGraha } from '../common'
import { DUSTHANA, KENDRA, N, type BjRule, type BjTopic, type RCtx } from './ctx'

const b = bi
const r = (id: string, en: string, hi: string, test?: (x: RCtx) => boolean, tone: BjRule['tone'] = 'good'): BjRule => ({ id, text: b(en, hi), tone, test })
const EVEN = [2, 4, 6, 8, 10, 12]
const ord = (i: number) => `${i}${['st', 'nd', 'rd'][i - 1] ?? 'th'}`

export const SIBLINGS: BjTopic = {
  id: 'siblings',
  part: 'bhava',
  title: b('The 3rd house: brothers and sisters', 'तृतीय भाव: भाई-बहन'),
  pages: '433–435',
  intro: b('The 3rd house shows mainly brothers and sisters: the 11th the elder ones, the 3rd the younger.', 'तृतीय भाव से प्रधानतः भाई-बहनों का विचार; ग्यारहवें से बड़े भाई और बड़ी बहन का, एवं तृतीय से छोटे भाई-बहनों का।'),
  notes: [
    b('To judge brothers use: (1) the 3rd house, (2) its lord, (3) Mars, (4) planets related to the 3rd, (5) the navamsha lord of the planet in the 3rd, (6) planets related to Mars, (7) planets joining the 3rd lord, (8) the 11th lord, (9) planets in the 11th and their placement, (10) the 11th house navamsha and its lord, (11) the 11th lord\'s placement and relations, (12) the relation and aspects of the 11th and Mars.', 'भाई के संबंध में विचार: (1) तृतीय स्थान से, (2) तृतीयेश से, (3) मंगल से, (4) तृतीय से संबंधित ग्रह से, (5) तृतीयस्थ के नवांशपति से, (6) मंगल के संबंधी ग्रहों से, (7) तृतीयेश के साथ योग करने वाले ग्रहों से, (8) एकादशेश से, (9) एकादशस्थ ग्रह तथा उसकी स्थिति से, (10) एकादश स्थान के नवांश तथा उसके स्वामी की स्थिति से, (11) एकादशेश की स्थिति तथा संबंध से, (12) एकादश और मंगल के संबंध तथा दृष्टि से।'),
    b('Number of siblings: as many younger as planets in the 2nd and 3rd, as many elder as planets in the 11th and 12th; with none there, count the planets aspecting them. Own-sign planets there, or the house lord aspecting, add to the number. Another way: count the planets with the 3rd lord, with Mars, aspecting the 3rd lord and in the 3rd. In enemy signs, debilitated or combust they give short-lived siblings; in friend\'s signs, exalted or moolatrikona, long-lived.', 'भ्रातृसंख्या: द्वितीय तथा तृतीय में जितने ग्रह उतने अनुज, और एकादश तथा द्वादश में जितने ग्रह उतने ज्येष्ठ भ्राता। इन स्थानों में ग्रह न हों तो इन पर जितने ग्रहों की दृष्टि हो उतने अग्रज और अनुज। स्वक्षेत्री ग्रह या उन भावों पर अपने स्वामी की दृष्टि से भ्रातृसंख्या में वृद्धि। दूसरी विधि: जितने ग्रह तृतीयेश के साथ, मंगल के साथ, तृतीयेश पर दृष्टि रखने वाले और तृतीयस्थ हों उतनी भ्रातृसंख्या। ये ग्रह शत्रुगृही, नीच, अस्तगत हों तो भाई अल्पायु; मित्रगृही, उच्च या मूलत्रिकोण के हों तो दीर्घायु।'),
    b('A malefic in the 3rd is good in itself but not for siblings.', 'तृतीय स्थान में पापग्रह का रहना अच्छा है, पर भ्रातृ-सुख के लिए अच्छा नहीं।'),
  ],
  rules: [
    r('sb1', 'A benefic in the 3rd: happiness from siblings.', 'तृतीय स्थान में शुभग्रह रहने से भाई-बहन का सुख।', (x) => x.occ(3).some(x.isBen)),
    r('sb2', 'A benefic aspecting the 3rd.', 'तृतीय भाव पर शुभग्रह की दृष्टि।', (x) => x.aspectors(3).some(x.isBen)),
    r('sb3', 'A strong 3rd lord.', 'तृतीयेश के बली होने से।', (x) => x.strong(x.lord(3))),
    r('sb4', 'Benefics on both sides of the 3rd, in the 2nd and 4th.', 'तृतीय भाव के दोनों ओर द्वितीय और चतुर्थ में शुभग्रहों के रहने से।', (x) => x.occ(2).some(x.isBen) && x.occ(4).some(x.isBen)),
    r('sb5', 'Benefics aspecting the 3rd lord.', 'तृतीयेश पर शुभग्रहों की दृष्टि रहने से।', (x) => x.benefics.some((g) => x.aspectsP(g, x.lord(3)))),
    r('sb6', 'An exalted 3rd lord.', 'तृतीयेश के उच्च होने से।', (x) => x.exalted(x.lord(3))),
    r('sb7', 'Benefics with the 3rd lord.', 'तृतीयेश के साथ शुभग्रहों के रहने से।', (x) => x.benefics.some((g) => x.conj(g, x.lord(3)))),
    r('sb8', 'The 3rd lord or Mars in an even sign (Taurus, Cancer, Virgo, Scorpio, Capricorn, Pisces): many brothers and sisters.', 'तृतीयेश या मंगल के युग्म — सम राशि वृष, कर्क, कन्या, वृश्चिक, मकर और मीन — में रहने से कई भाई-बहनों का सुख।', (x) => EVEN.includes(x.s(x.lord(3))) || EVEN.includes(x.s('Ma'))),
    r('sb9', 'The 3rd lord and Mars in the 12th aspected by malefics, or Mars in the 3rd aspected by malefics, or a malefic in the 3rd aspected by malefics, or malefics on both sides of the 3rd lord, or malefics in the 2nd and 4th: loss of a sibling.', 'तृतीयेश और मंगल 12वें में हों और उन पर पापग्रहों की दृष्टि हो, अथवा मंगल तृतीय में पापग्रहों से दृष्ट हो, या पापग्रह तृतीय में पापग्रहों से दृष्ट हो, या तृतीयेश के आगे-पीछे पापग्रह हों, या द्वितीय और चतुर्थ में पापग्रह हों तो भाई-बहन की मृत्यु।', (x) => (x.lordIn(3) === 12 && x.inH('Ma', 12) && x.touched('Ma', x.malefics)) || (x.inH('Ma', 3) && x.malefics.some((g) => x.aspectsP(g, 'Ma'))) || x.hemmedMal(x.lord(3)) || (x.occ(2).some(x.isMal) && x.occ(4).some(x.isMal)), 'bad'),
    r('sb10', 'The 3rd lord or Mars in the 3rd, 6th or 12th unaspected by benefics: no happiness from brothers.', 'तृतीयेश या मंगल 3, 6, 12 में हो और शुभग्रह से दृष्ट न हो तो भाई का सुख नहीं।', (x) => [3, 6, 12].includes(x.lordIn(3)) && !x.benefics.some((g) => x.aspectsP(g, x.lord(3))), 'bad'),
    r('sb11', 'The 3rd lord with Rahu or Ketu in the 6th, 8th or 12th: lack of brothers\' happiness.', 'तृतीयेश राहु या केतु के साथ 6, 8, 12 में हो तो भ्रातृ-सुख का अभाव।', (x) => DUSTHANA.includes(x.lordIn(3)) && (x.conj(x.lord(3), 'Ra') || x.conj(x.lord(3), 'Ke')), 'bad'),
    r('sb12', 'A malefic 11th lord, or malefics in the 11th unaspected by benefics: no happiness from an elder brother.', 'ग्यारहवें का स्वामी पापग्रह हो या उस भाव में पापग्रह बैठे हों और शुभग्रह से दृष्ट न हों तो बड़े भाई का सुख नहीं।', (x) => x.isMal(x.lord(11)) || (x.occ(11).some(x.isMal) && !x.aspectors(11).some(x.isBen)), 'bad'),
    r('sb13', 'The lagna lord and 3rd lord friends, or both in good houses: love among brothers and sisters.', 'लग्नेश और तृतीयेश परस्पर मित्र हों तो भाई-बहनों का परस्पर प्रेम; लग्नेश और तृतीयेश शुभभावगत हों तो भी भाइयों में परस्पर प्रेम।', (x) => x.lord(1) === x.lord(3) || ![6, 8, 12].includes(x.lordIn(1)) && ![6, 8, 12].includes(x.lordIn(3))),
    r('sb14', 'Mercury, the Moon, Mars and Jupiter in the 3rd or 11th from the lagna and its lord: more brothers; Ketu there: more sisters.', 'लग्न और लग्नेश से 3, 11 में बुध, चंद्र, मंगल और गुरु स्थित हों तो अधिक भाई तथा केतु स्थित हो तो बहनें अधिक।', (x) => (['Me', 'Mo', 'Ma', 'Ju'] as BjGraha[]).some((g) => x.inH(g, 3, 11)) || x.inH('Ke', 3, 11)),
    r('sb15', 'The 3rd lord with a benefic in a kendra: happiness from brothers.', 'तृतीयेश शुभग्रह से युक्त 1, 4, 7, 10 में हो तो भाइयों का सुख।', (x) => x.inH(x.lord(3), ...KENDRA) && x.benefics.some((g) => x.conj(g, x.lord(3)))),
    r('sb16', 'As many siblings as the number of the sign of the 3rd lord\'s navamsha.', 'तृतीयेश जितनी संख्यक राशि के नवांश में गया हो उतनी भाई-बहनों की संख्या।', (x) => x.d9(x.lord(3)) !== undefined),
    r('sb17', 'As many sisters as female planets in the 9th, as many brothers as male planets there.', 'नवम भाव में जितने स्त्रीग्रह हों उतनी बहनें और जितने पुरुषग्रह हों उतने भाई।', (x) => x.occ(9).length > 0),
    r('sb18', 'As many siblings as the navamsha number of the planet in the 3rd.', 'तृतीय भाव में गए ग्रह के नवांश की संख्या जितनी हो उतने भाई-बहन।', (x) => x.occ(3).some((g) => x.d9(g) !== undefined)),
    r('sb19', 'The 3rd lord and Mars in the 6th, 8th or 12th: without brothers.', 'तृतीयेश और मंगल 6, 8, 12 में हों तो भ्रातृहीन।', (x) => DUSTHANA.includes(x.lordIn(3)) && x.inH('Ma', ...DUSTHANA), 'bad'),
    r('sb20', 'A malefic in or aspecting the 3rd: loss of brothers.', 'तृतीय भाव में पापग्रह हो अथवा पापग्रह से दृष्ट हो तो भ्रातृ हानि।', (x) => x.occ(3).some(x.isMal) || x.aspectors(3).some(x.isMal), 'bad'),
    r('sb21', 'The karaka of brothers (Mars) hemmed by malefics, or malefics fully aspecting the 3rd: no brother.', 'भ्रातृकारक ग्रह पापग्रहों के बीच हो या तीसरे भाव पर पापग्रहों की पूर्ण दृष्टि हो तो भाई का अभाव।', (x) => x.hemmedMal('Ma') || x.aspectors(3).filter(x.isMal).length >= 2, 'bad'),
  ],
  derive: (x) => {
    const younger = [2, 3].reduce((n, h) => n + x.occ(h).length, 0)
    const elder = [11, 12].reduce((n, h) => n + x.occ(h).length, 0)
    const l3 = x.lord(3)
    const second = new Set<BjGraha>([...x.all.filter((g) => g !== l3 && x.conj(g, l3)), ...x.all.filter((g) => g !== 'Ma' && x.conj(g, 'Ma')), ...x.all.filter((g) => x.aspectsP(g, l3)), ...x.occ(3)])
    const n3 = x.d9(l3)
    const female = x.occ(9).filter((g) => g === 'Mo' || g === 'Ve').length
    const male = x.occ(9).filter((g) => g === 'Su' || g === 'Ma' || g === 'Ju').length
    const by3 = x.occ(3).filter((g) => x.d9(g) !== undefined).map((g) => b(`${N(g).en} ${x.d9(g)}`, `${N(g).hi} ${x.d9(g)}`))
    return [
      ...(n3 ? [b(`By the 3rd lord's navamsha sign: ${n3}.`, `तृतीयेश के नवांश की राशि-संख्या से: ${n3}।`)] : []),
      ...(female + male ? [b(`By the planets in the 9th: ${female} sister(s), ${male} brother(s).`, `नवम के ग्रहों से: ${female} बहन, ${male} भाई।`)] : []),
      ...(by3.length ? [b(`By the navamsha number of the planets in the 3rd: ${by3.map((v) => v.en).join(', ')}.`, `तृतीयस्थ ग्रहों के नवांश की संख्या से: ${by3.map((v) => v.hi).join(', ')}।`)] : []),
      b(`By the 2nd and 3rd: ${younger || 'none, so count aspects'} younger; by the 11th and 12th: ${elder || 'none, so count aspects'} elder.`, `द्वितीय-तृतीय से अनुज: ${younger || 'ग्रह नहीं, दृष्टि गिनें'}; एकादश-द्वादश से अग्रज: ${elder || 'ग्रह नहीं, दृष्टि गिनें'}।`),
      b(`By the second method (with the 3rd lord, with Mars, aspecting the 3rd lord, in the 3rd): ${second.size}.`, `दूसरी विधि (तृतीयेश के साथ, मंगल के साथ, तृतीयेश को देखने वाले, तृतीयस्थ) से: ${second.size}।`),
    ]
  },
}

const LIVELIHOOD: Record<BjGraha, Bi | null> = {
  Su: b('Doctoring, medicine or the drug trade; trade in gold, pearls, woollens, ghee, jaggery and sugar; by one view also grass, wood and grain; fond of lawsuits.', 'डॉक्टरी, वैद्यक या दवाओं के व्यापार से एवं सोना, मोती, ऊनी वस्त्र, घी, गुड़, चीनी आदि वस्तुओं के व्यापार से; एक मत से घास, लकड़ी और अनाज का व्यापारी भी; मुक़दमा लड़ने में अभिरुचि।'),
  Mo: b('Trade in conch, pearls, coral; clay toys, cement, lime, sand, bricks; farming; a liquor, oil or cloth shop.', 'शंख, मोती, प्रवाल आदि पदार्थों के व्यापार से, मिट्टी के खिलौने, सीमेंट, चूना, बालू, ईंट आदि के व्यापार से, खेती, शराब की दुकान, तेल की दुकान एवं वस्त्र की दुकान से।'),
  Ma: b('Trade in realgar, orpiment, antimony; guns, cannon and swords; soldiering; goldsmith, blacksmith, carpenter; work in an electrical plant or with machines.', 'मैनसिल, हरताल, सुरमा प्रभृति पदार्थों के व्यापार से, बंदूक, तोप, तलवार के व्यापार से या सैनिक वृत्ति से, सुनार, लुहार, बढ़ई आदि के पेशे द्वारा एवं बिजली के कारखाने में नौकरी करके अथवा मशीनों के कार्य द्वारा।'),
  Me: b('Clerk, writer, poet, painter, bookbinder, teacher, astrologer, bookseller, instrument maker, editor, proofreader, translator, lawyer; by another view soap, incense, garlands and paper toys.', 'क्लर्क, लेखक, कवि, चित्रकार, जिल्दसाज़, शिक्षक, ज्योतिषी, पुस्तक विक्रेता, यंत्रनिर्माणकर्ता, संपादक, संशोधक, अनुवादक और वकील के पेशे द्वारा; मतांतर से साबुन, अगरबत्ती, पुष्पमालाएँ, कागज़ के खिलौने आदि बनाने के कार्यों द्वारा।'),
  Ju: b('Teacher, priest of rites, preacher, professor, judge, lawyer, barrister, attorney; may trade in salt, gold and minerals; by some, in elephants and horses.', 'शिक्षक, अनुष्ठान करने वाला, धर्मोपदेशक, प्रोफ़ेसर, न्यायाधीश, वकील, बैरिस्टर और मुख़्तार आदि के पेशे द्वारा; लवण, सुवर्ण एवं खनिज पदार्थों का व्यापारी भी; किसी के मत से हाथी, घोड़ों का व्यापार।'),
  Ve: b('Trade in silver, iron, gold, cows, buffaloes, elephants, horses, milk, curd, jaggery, perfumes, diamonds, rubies and gems; by another view cinema, drama acting and liquor.', 'चाँदी, लोहा, सोना, गाय, भैंस, हाथी, घोड़ा, दूध, दही, गुड़, सुगंधित चीज़ें एवं हीरा, माणिक्य आदि मणियों के व्यापार से; मतांतर से सिनेमा, नाटक आदि में पार्ट खेलने और शराब के व्यापार से भी।'),
  Sa: b('Peon, postman, messenger and work on the road; theft, violence, service; press, farming, gardening, temple service and envoy\'s work.', 'चपरासी, पोस्टमैन, हलकारा तथा जिनको रास्ते में चलना-फिरना पड़े वैसा काम, चोरी, हिंसा, नौकरी आदि; प्रेस, खेती, बागवानी, मंदिर में नौकरी और दूत का कार्य।'),
  Ra: null,
  Ke: null,
}

const score = (x: RCtx, g: BjGraha) => (x.exalted(g) ? 4 : x.own(g) ? 3 : x.friendSign(g) ? 2 : x.debil(g) ? -1 : x.enemySign(g) ? 0 : 1)

export const LIVELIHOOD_TOPIC: BjTopic = {
  id: 'livelihood',
  part: 'career',
  title: b('Livelihood', 'आजीविका विचार'),
  pages: '435–437',
  intro: b('Livelihood is also judged from the 3rd. One view: take the strongest of the lagna, the Moon and the Sun; the lord of the navamsha of the 10th from it shows the livelihood by its nature. Some judge it from the nature of the sign on the 10th.', 'तृतीय स्थान से आजीविका का भी विचार। किसी का मत है कि लग्न, चंद्रमा और सूर्य — इन तीनों में से जो अधिक बलवान हो, उससे दसवें स्थान के नवांशाधिपति के स्वरूप, गुण, धर्म के अनुसार आजीविका ज्ञात करें। कुछ लोग दशम स्थान की राशि के स्वभाव से आजीविका निर्णय करते हैं।'),
  notes: (['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as BjGraha[]).map((g) => b(`${N(g).en}: ${LIVELIHOOD[g]!.en}`, `${N(g).hi}: ${LIVELIHOOD[g]!.hi}`)),
  rules: [],
  derive: (x) => {
    const refs: Array<{ label: Bi; house: number; s: number }> = [
      { label: b('the lagna', 'लग्न'), house: 1, s: score(x, x.lord(1)) },
      { label: b('the Moon', 'चंद्रमा'), house: x.h('Mo'), s: score(x, 'Mo') },
      { label: b('the Sun', 'सूर्य'), house: x.h('Su'), s: score(x, 'Su') },
    ]
    const best = refs.reduce((a, c) => (c.s > a.s ? c : a))
    const tenth = x.from(best.house, 10)
    const lord10 = x.lord(tenth)
    const nav = x.d9(lord10)
    if (!nav) return []
    const k = SIGN_LORD[nav]
    const text = LIVELIHOOD[k]
    return [
      b(`Strongest of the three: ${best.label.en}. Its 10th lord is ${N(lord10).en}, in the navamsha of ${N(k).en}.`, `तीनों में बली: ${best.label.hi}। उससे दशमेश ${N(lord10).hi}, ${N(k).hi} के नवांश में।`),
      ...(text ? [b(`Livelihood by ${N(k).en}: ${text.en}`, `${N(k).hi} से आजीविका: ${text.hi}`)] : []),
    ]
  },
}

const THIRD_LORD_IN: Bi[] = [
  b('Talkative, lustful, a servant, cruel, hates his own people, of little wealth, turns on his brothers late in life, quarrelsome.', 'वावदूक, लंपट, सेवक, क्रूरप्रकृति, स्वजनों से द्वेष करने वाला, अल्पधनी, भाइयों से अंतिम अवस्था में शत्रुता करने वाला और झगड़ालू।'),
  b('A beggar, poor, short-lived, against kin; if the 2nd lord is a benefic, strong, fortunate, honoured and famous in the family.', 'भिक्षुक, धनहीन, अल्पायु, बंधुविरोधी; द्वितीयेश शुभ ग्रह हो तो बलवान, भाग्यवान, देशमान्य और कुल में प्रसिद्ध।'),
  b('Friends with good people, religious, gains from the state; a benefic 3rd lord: happy with kin, strong, respected; a cruel one: troubles brothers, a servant.', 'सज्जनों से मित्रता करने वाला, धार्मिक, राज्य से लाभान्वित; शुभग्रह तृतीयेश हो तो बंधु-बांधवों से सुखी, बलवान, मान्य और क्रूर ग्रह हो तो भाइयों को कष्टदायक, सेवक।'),
  b('Gives comfort to the paternal uncle, opposes the parents, ill-famed, greedy and wastes wealth.', 'काका को सुख देने वाला, माता-पिता के साथ विरोध करने वाला, अकीर्तिवान, लालची और धननाश करने वाला।'),
  b('Helpful, long-lived, good sons, happy with brothers, intelligent, helps friends and leads his community.', 'परोपकारी, दीर्घायु, सुपुत्रवान, भाइयों के सुख से समन्वित, बुद्धिमान, मित्रों की सहायता देने वाला और जाति में प्रमुख।'),
  b('Against kin, eye disease, a landowner, a comfort to brothers, respected.', 'बंधु-विरोधी, नेत्ररोगी, ज़मींदार, भाइयों को सुखदायक और मान्य।'),
  b('A benefic 3rd lord: husband of a very beautiful, fortunate wife, happy with her, pleasure-loving and lucky; a malefic one: husband of an unfaithful wife, of low deeds.', 'शुभ ग्रह तृतीयेश हो तो अति रूपवती, सौभाग्यवती स्त्री का पति, स्त्री से सुखी, विलासी और भाग्यवान; पापग्रह तृतीयेश हो तो व्यभिचारिणी स्त्री का पति और नीच कर्मरत।'),
  b('A cruel 3rd lord: trouble to brothers, loss of friends, conflict with kin; a benefic one: ordinary comfort from brothers, loves friends, respected in his community.', 'क्रूर ग्रह तृतीयेश हो तो भाइयों को कष्ट, मित्रों की हानि, बांधवों से विरोध; शुभग्रह हो तो भाइयों से सामान्य सुख, मित्रों से प्रेम और जाति में प्रतिष्ठा।'),
  b('A cruel 3rd lord: overcomes kin, hates friends, insulted by brothers, an ordinary life; a benefic one: meritorious, honoured by brothers and friends.', 'क्रूर ग्रह तृतीयेश हो तो बंधुजित, मित्रों का द्वेषी, भाइयों द्वारा अपमानित और साधारण जीवन; शुभग्रह हो तो पुण्यात्मा, भाइयों से सम्मानित और मित्रों से मान्य।'),
  b('Honoured by the state, fortunate, with excellent kin, famous.', 'राजमान्य, भाग्यशाली, उत्तम बंधु-बांधवों सहित और यशस्वी।'),
  b('Excellent kin, dear to the ruler, happy, rich and industrious.', 'श्रेष्ठ बंधुवाला, राजप्रिय, सुखी, धनी और उद्योगशील।'),
  b('Against friends, lives far from kin, abroad, of strange nature.', 'मित्रों का विरोधी, बांधवों से दूर रहने वाला, प्रवासी और विचित्र प्रकृतिवाला।'),
]

export const THIRD_LORD: BjTopic = {
  id: 'third-lord',
  part: 'bhava',
  title: b('The 3rd lord in the twelve houses', 'द्वादश भावों में तृतीयेश का फल'),
  pages: '437–438',
  rules: THIRD_LORD_IN.map((text, i) => ({ id: `tl${i + 1}`, text: b(`In the ${ord(i + 1)}: ${text.en}`, `${i + 1} भाव में: ${text.hi}`), test: (x: RCtx) => x.lordIn(3) === i + 1 })),
}

const MALE: BjGraha[] = ['Su', 'Ma', 'Ju']
const FEMALE: BjGraha[] = ['Mo', 'Ve']

export const HOME: BjTopic = {
  id: 'home',
  part: 'bhava',
  title: b('The 4th house: home, parents and comfort', 'चतुर्थ भाव: मकान, माता-पिता और सुख'),
  pages: '438–440',
  notes: [
    b('A benefic aspect on or a benefic in the 4th: comfort of a house. A strong male 4th lord: full happiness from the father, weak: little; a strong female 4th lord: full happiness from the mother, weak: little. With a strong Moon, as many friends as benefics aspecting the lagna lord.', 'चतुर्थ भाव पर शुभग्रहों की दृष्टि होने से या इस स्थान में शुभग्रहों के रहने से मकान का सुख। चतुर्थेश पुरुषग्रह बली हो तो पिता का पूर्ण सुख और निर्बल हो तो अल्पसुख; चतुर्थेश स्त्रीग्रह बली हो तो माता का सुख पूर्ण, निर्बल हो तो अल्प। चंद्रमा बली हो तथा लग्नेश को जितने शुभ ग्रह देखते हों उतने ही मित्र।'),
    b('The Moon, Mercury and Venus aspecting the 4th: a garden; Jupiter joined or aspecting: a temple; Mercury: a painted mansion; Mars: a brick house; Saturn: a house of cement and iron.', 'चतुर्थ स्थान पर चंद्र, बुध और शुक्र की दृष्टि हो तो बाग़-बगीचा; बृहस्पति से युत या दृष्ट होने से मंदिर; बुध से रंगीन महल; मंगल से पक्का मकान और शनि से सीमेंट और लोहे युक्त मकान का सुख।'),
    b('In the karakamsha chart: the Moon with Venus, Rahu with Saturn, Ketu with Mars, or an exalted planet in the 4th gives a fine house; Jupiter there a wooden house, the Sun a thatched hut, Mercury a plain clean house.', 'कारकांश कुंडली में चतुर्थ स्थान में चंद्र-शुक्र का योग हो, राहु-शनि का योग हो, केतु-मंगल का योग हो अथवा उच्च राशि का ग्रह हो तो श्रेष्ठ मकान; चौथे में गुरु हो तो लकड़ी का मकान, सूर्य हो तो फूस की कुटिया एवं बुध हो तो साधारण स्वच्छ मकान।'),
    b('Of the lagna lord, 2nd lord and 4th lord, as many as sit in the 1st, 4th, 5th, 7th, 9th or 10th, so many houses one owns; exalted, moolatrikona and own-sign planets count three, two and one and a half times.', 'लग्नेश, धनेश और चतुर्थेश — इन तीनों में जितने ग्रह 1, 4, 5, 7, 9, 10 स्थानों में गए हों उतने ही घरों का स्वामी; उच्च, मूलत्रिकोणी और स्वक्षेत्री में क्रमशः तिगुने, दूने और डेढ़ गुने।'),
  ],
  rules: [
    r('hm1', 'A strong male 4th lord: full happiness from the father.', 'चतुर्थेश पुरुषग्रह बली हो तो पिता का पूर्ण सुख।', (x) => MALE.includes(x.lord(4)) && x.strong(x.lord(4))),
    r('hm2', 'A weak male 4th lord: little happiness from the father.', 'चतुर्थेश पुरुषग्रह निर्बल हो तो पिता का अल्पसुख।', (x) => MALE.includes(x.lord(4)) && x.weak(x.lord(4)), 'bad'),
    r('hm3', 'A strong female 4th lord: full happiness from the mother.', 'चतुर्थेश स्त्रीग्रह बली हो तो माता का सुख पूर्ण।', (x) => FEMALE.includes(x.lord(4)) && x.strong(x.lord(4))),
    r('hm4', 'A weak female 4th lord: little happiness from the mother.', 'चतुर्थेश स्त्रीग्रह निर्बल हो तो माता का सुख अल्प।', (x) => FEMALE.includes(x.lord(4)) && x.weak(x.lord(4)), 'bad'),
    r('hm5', 'A benefic in the lagna and benefics aspecting the 4th and the lagna: happy.', 'लग्न में शुभ ग्रह हो तथा चतुर्थ और लग्न पर शुभग्रहों की दृष्टि हो तो सुखी।', (x) => x.occ(1).some(x.isBen) && x.aspectors(4).some(x.isBen) && x.aspectors(1).some(x.isBen)),
    r('hm6', 'Five planets in their own signs: very happy.', 'पाँच ग्रह स्वराशियों के हों तो परम सुखी।', (x) => x.all.filter((g) => x.own(g)).length >= 5),
    r('hm7', 'The lagna lord and 4th lord, and the lagna and 4th, joined or aspected by malefics: unhappy; otherwise happy.', 'लग्नेश और चतुर्थेश तथा लग्न और चतुर्थ पापग्रह से युत या दृष्ट हों तो दुःखी, अन्यथा सुखी।', (x) => x.touched(x.lord(1), x.malefics) && x.touched(x.lord(4), x.malefics) && x.touchedH(1, x.malefics) && x.touchedH(4, x.malefics), 'bad'),
    r('hm8', 'Mercury, Rahu and the Sun in the 5th, Mars in the 4th and Saturn in the 8th: unhappy.', 'पंचम में बुध, राहु और सूर्य, चौथे में भौम और आठवें में शनि हो तो दुःखी।', (x) => x.inH('Me', 5) && x.inH('Ra', 5) && x.inH('Su', 5) && x.inH('Ma', 4) && x.inH('Sa', 8), 'bad'),
    r('sy1', 'Comfort: Jupiter aspecting the 4th lord.', 'सुख योग: चतुर्थेश को गुरु देखता हो।', (x) => x.aspectsP('Ju', x.lord(4))),
    r('sy2', 'Comfort: a benefic sign on the 4th with a benefic in it.', 'सुख योग: चतुर्थ स्थान में शुभग्रह की राशि तथा शुभग्रह स्थित हो।', (x) => x.isBen(x.lord(4)) && x.occ(4).some(x.isBen)),
    r('sy3', 'Comfort: the 4th lord between benefics.', 'सुख योग: चतुर्थेश शुभग्रहों के मध्य में।', (x) => x.hemmedBen(x.lord(4))),
    r('sy4', 'Comfort: a strong Jupiter with the 4th lord.', 'सुख योग: बलवान गुरु चतुर्थेश से युत।', (x) => x.strong('Ju') && x.conj('Ju', x.lord(4))),
    r('sy5', 'Comfort: the 4th lord with a benefic in houses 1, 4, 7, 10, 5 or 9.', 'सुख योग: चतुर्थेश शुभग्रह से युत होकर 1, 4, 7, 10, 5, 9 में।', (x) => [1, 4, 5, 7, 9, 10].includes(x.lordIn(4)) && x.benefics.some((g) => x.conj(g, x.lord(4)))),
    r('sy6', 'Comfort: the lagna lord exalted or in its own sign.', 'सुख योग: लग्नेश उच्च या स्वराशि में।', (x) => x.exalted(x.lord(1)) || x.own(x.lord(1))),
    r('sy7', 'Comfort: the lagna lord in a friend\'s drekkana, or joined or aspected by benefics.', 'सुख योग: लग्नेश मित्रग्रह के द्रेष्काण में हो अथवा शुभग्रहों से दृष्ट या युत हो।', (x) => x.touched(x.lord(1), x.benefics)),
    r('sy8', 'Comfort: the Moon between benefics.', 'सुख योग: चंद्रमा शुभग्रहों के मध्य में।', (x) => x.hemmedBen('Mo')),
    r('sy9', 'Comfort: the 4th lord in a benefic\'s navamsha in the 2nd, 3rd, 6th, 10th or 11th.', 'सुख योग: सुखेश शुभग्रह की राशि के नवांश में हो और वह 2, 3, 6, 10, 11 वें स्थान में हो।', (x) => [2, 3, 6, 10, 11].includes(x.lordIn(4)) && ['Ju', 'Ve', 'Me', 'Mo'].includes(SIGN_LORD[x.d9(x.lord(4)) ?? 1])),
    r('dk1', 'Sorrow: a malefic in the lagna.', 'दुःख योग: लग्न में पापग्रह।', (x) => x.occ(1).some(x.isMal), 'bad'),
    r('dk2', 'Sorrow: a malefic in the 4th and a weak Jupiter.', 'दुःख योग: चतुर्थ स्थान में पापग्रह हो और गुरु अल्पबली हो।', (x) => x.occ(4).some(x.isMal) && x.weak('Ju'), 'bad'),
    r('dk3', 'Sorrow: the 4th lord joined by a malefic; even the rich are unhappy.', 'दुःख योग: चतुर्थेश पापग्रह से युत हो तो धनी व्यक्ति भी दुःखी।', (x) => x.malefics.some((g) => x.conj(g, x.lord(4))), 'bad'),
    r('dk4', 'Sorrow: the 4th lord in a malefic\'s navamsha joined by the Sun and Mars.', 'दुःख योग: चतुर्थेश पापग्रह के नवांश में सूर्य, मंगल से युत।', (x) => x.conj(x.lord(4), 'Su') && x.conj(x.lord(4), 'Ma'), 'bad'),
    r('dk5', 'Sorrow: the Sun and Mars debilitated or in malefic signs in the 4th.', 'दुःख योग: सूर्य, मंगल नीच या पापग्रह की राशि के होकर चतुर्थ में।', (x) => x.inH('Su', 4) && x.inH('Ma', 4), 'bad'),
    r('dk6', 'Sorrow: the 8th lord in the 11th.', 'दुःख योग: अष्टमेश 11वें भाव में।', (x) => x.lordIn(8) === 11, 'bad'),
    r('dk7', 'Sorrow: Saturn in the lagna, Rahu in the 8th and Mars in the 6th.', 'दुःख योग: लग्न में शनि, आठवें राहु, छठे में भौम।', (x) => x.inH('Sa', 1) && x.inH('Ra', 8) && x.inH('Ma', 6), 'bad'),
    r('dk8', 'Sorrow: the Moon between malefics.', 'दुःख योग: पापग्रहों के मध्य में चंद्रमा।', (x) => x.hemmedMal('Mo'), 'bad'),
    r('dk9', 'Sorrow: the lagna lord in the 12th, a malefic in the 10th and the Moon with Mars anywhere.', 'दुःख योग: लग्नेश बारहवें में, पापग्रह दसवें में और चंद्र-मंगल का योग किसी भी स्थान में।', (x) => x.lordIn(1) === 12 && x.occ(10).some(x.isMal) && x.conj('Mo', 'Ma'), 'bad'),
    r('gr1', 'The lagna lord in the 4th and the 4th lord in the lagna: gain of a house.', 'लग्नेश चतुर्थ भाव में और चतुर्थेश लग्न में हो तो गृहलाभ।', (x) => x.lordIn(1) === 4 && x.lordIn(4) === 1),
    r('gr2', 'A strong 4th lord in a kendra joined or aspected by a benefic, or the navamsha lord of the 4th lord\'s dispositor in a kendra: gain of a house.', 'चतुर्थेश बलवान होकर 1, 4, 7, 10 में शुभ ग्रह से दृष्ट या युत हो अथवा चतुर्थेश जिस राशि में हो उस राशि के स्वामी का नवांशाधिपति 1, 4, 7, 10 में हो तो घर का लाभ।', (x) => (x.strong(x.lord(4)) && x.inH(x.lord(4), ...KENDRA) && x.touched(x.lord(4), x.benefics)) || (() => { const d = SIGN_LORD[x.s(x.lord(4))]; const n = x.d9(d); return !!n && x.inH(SIGN_LORD[n], ...KENDRA) })()),
    r('gr3', 'The 2nd and 11th lords in the 4th and the 4th lord in the 11th or 10th: a house with wealth.', 'धनेश और लाभेश चतुर्थ भाव में हों तथा चतुर्थेश लाभ भाव या दशम में हो तो धन-सहित घर।', (x) => x.lordIn(2) === 4 && x.lordIn(11) === 4 && [10, 11].includes(x.lordIn(4))),
    r('gr4', 'The lagna lord and 4th lord both in the 4th, joined or aspected by benefics: a house comes suddenly.', 'लग्नेश और चतुर्थेश दोनों चतुर्थ भाव में शुभग्रहों से दृष्ट या युत हों तो घर का लाभ अकस्मात्।', (x) => x.lordIn(1) === 4 && x.lordIn(4) === 4 && x.touchedH(4, x.benefics)),
  ],
  derive: (x) => {
    let n = 0
    for (const h of [1, 2, 4]) {
      const l = x.lord(h)
      if ([1, 4, 5, 7, 9, 10].includes(x.h(l))) n += x.exalted(l) ? 3 : x.dignity(l) === 'moolatrikona' ? 2 : x.own(l) ? 1.5 : 1
    }
    return n ? [b(`Houses owned by the book's count: about ${n}.`, `पुस्तक की गणना से घरों का स्वामी: लगभग ${n}।`)] : []
  },
}

export const ADOPTION_LEARNING: BjTopic = {
  id: 'adoption-learning',
  part: 'bhava',
  title: b('Adoption and learning', 'दत्तक योग और विद्या'),
  pages: '440–441',
  notes: [
    b('Some judge learning from the 4th and intellect from the 5th; the two are closely tied. From the 10th, learning that brings honour and success in high university examinations.', 'किसी का मत है कि चतुर्थ से विद्या का और पंचम से बुद्धि का विचार करना चाहिए; विद्या और बुद्धि में घनिष्ठ संबंध है। दशम से विद्याजनित यश तथा विश्वविद्यालयों की उच्च परीक्षाओं में उत्तीर्णता का विचार।'),
  ],
  rules: [
    r('ad1', 'Adoption: a malefic in Cancer or Leo.', 'दत्तक योग: कर्क या सिंह राशि में पापग्रह।', (x) => x.malefics.some((g) => x.inS(g, 4, 5)), 'mixed'),
    r('ad2', 'Adoption: the Moon or Sun joined or aspected by malefics.', 'दत्तक योग: चंद्रमा या रवि पापग्रहों से युत या दृष्ट।', (x) => x.touched('Mo', x.malefics.filter((g) => g !== 'Su')) || x.touched('Su', x.malefics.filter((g) => g !== 'Mo')), 'mixed'),
    r('ad3', 'Adoption: malefics in the 4th and 10th.', 'दत्तक योग: चतुर्थ और दशम स्थान में पापग्रह।', (x) => x.occ(4).some(x.isMal) && x.occ(10).some(x.isMal), 'mixed'),
    r('ad4', 'Adoption: Aries, Leo, Sagittarius or Capricorn on the 4th or 10th.', 'दत्तक योग: मेष, सिंह, धनु और मकर में से किसी राशि का चतुर्थ या दशम भाव में जाना।', (x) => [1, 5, 9, 10].includes(x.signOf(4)) || [1, 5, 9, 10].includes(x.signOf(10)), 'mixed'),
    r('ad5', 'Adoption: malefics in the 4th from the Moon.', 'दत्तक योग: चंद्रमा से चतुर्थ स्थान में पापग्रह।', (x) => x.malefics.some((g) => x.rel('Mo', g) === 4), 'mixed'),
    r('ad6', 'Adoption: malefics in the 9th or 10th from the Sun.', 'दत्तक योग: रवि से नवम या दशम स्थान में पापग्रह।', (x) => x.malefics.some((g) => [9, 10].includes(x.rel('Su', g))), 'mixed'),
    r('ad7', 'Adoption: the Moon or Sun joined by planets in enemy signs.', 'दत्तक योग: चंद्र अथवा रवि के शत्रुक्षेत्रीय ग्रहों से युत होने से।', (x) => x.all.some((g) => x.enemySign(g) && (x.conj(g, 'Mo') || x.conj(g, 'Su'))), 'mixed'),
    r('vd1', 'The 5th lord from the lagna (or the Moon) with Mercury, Jupiter and Venus in houses 1, 4, 5, 7, 9 or 10: learned.', 'चंद्र-लग्न एवं जन्मलग्न से पंचम स्थान का स्वामी बुध, गुरु और शुक्र के साथ 1, 4, 5, 7, 9, 10 स्थानों में बैठा हो तो विद्वान।', (x) => [1, 4, 5, 7, 9, 10].includes(x.lordIn(5)) && (['Me', 'Ju', 'Ve'] as BjGraha[]).some((g) => x.conj(g, x.lord(5)))),
    r('vd2', 'The 4th lord in the 4th, or benefics aspecting or in the 4th: learned and modest.', 'चतुर्थ स्थान में चतुर्थेश हो अथवा शुभग्रहों की दृष्टि हो या वहाँ शुभग्रह स्थित हो तो विद्याविनयी।', (x) => x.lordIn(4) === 4 || x.touchedH(4, x.benefics)),
    r('vd3', 'The 4th lord in the 6th, 8th or 12th, with or aspected by a malefic, or in a malefic\'s sign: lack of learning.', 'चतुर्थेश 6, 8, 12 में हो या पापग्रह के साथ हो या पापग्रह से दृष्ट हो अथवा पापराशिगत हो तो विद्या का अभाव।', (x) => DUSTHANA.includes(x.lordIn(4)) || x.touched(x.lord(4), x.malefics), 'bad'),
  ],
}

const FOURTH_LORD_IN: Bi[] = [
  b('Devoted to the father, hostile to the paternal uncle, famous by the father\'s name, brings fame to the family, respected.', 'पितृभक्त, काका से बैर करने वाला, पिता के नाम से प्रसिद्धि पाने वाला, कुटुंब की ख्याति करने वाला और मान्य।'),
  b('Deprived of the father\'s wealth, against the family, quarrelsome, little happiness.', 'पिता के धन से वंचित, कुटुंबविरोधी, झगड़ालू और अल्पसुखी।'),
  b('Troubles the father, quarrels with the mother, harsh with relatives, famous through his children.', 'पिता को कष्ट देने वाला, माता से झगड़ा करने वाला, कुटुंबियों के साथ रूखा व्यवहार करने वाला और अपनी संतान द्वारा प्रसिद्धि पाने वाला।'),
  b('Honoured by the ruler and the father, enjoys the father\'s wealth, follows his dharma, dutiful, full of wealth and grain, happy.', 'राजा तथा पिता से सम्मान पाने वाला, पिता के धन का उपभोग करने वाला, स्वधर्मरत, कर्तव्यनिष्ठ, धन-धान्य से परिपूर्ण और सुखी।'),
  b('Long-lived, honoured by the state, has sons, happy, learned, sharp, enjoys wealth earned by the father.', 'दीर्घायु, राजमान्य, पुत्रवान, सुखी, विद्वान, कुशाग्रबुद्धि और पिता द्वारा अर्जित धन से आनंद लेने वाला।'),
  b('Saves wealth, valiant, affectionate; a cruel 4th lord here: hostile to the father, misuses his wealth, has vices.', 'धनसंचयकर्ता, पराक्रमी, स्नेही; चतुर्थेश क्रूर ग्रह होकर छठे में हो तो पिता से बैर करने वाला, पिता के धन का दुरुपयोग करने वाला और व्यसनी।'),
  b('A cruel 4th lord: against the father-in-law, deprived of in-laws\' comfort; a benefic one: gains wealth and honour from in-laws, full marital happiness.', 'क्रूरग्रह चतुर्थेश हो तो ससुर का विरोधी, ससुराल के सुख से वंचित; शुभग्रह चतुर्थेश हो तो ससुराल से धन-मान प्राप्त करने वाला और स्त्री-सुख से पूर्ण।'),
  b('A cruel 4th lord: sickly, poor, does wrong, short-lived, unhappy; a gentle one: medium life, generally healthy, high-minded.', 'क्रूर स्वभाव का चतुर्थेश हो तो रोगी, दरिद्री, दुष्कर्मकर्ता, अल्पायु, दुःखी; सौम्य ग्रह हो तो मध्यमायु, सामान्यतः स्वस्थ और उच्च विचार का।'),
  b('Learned, keeps good company, devoted to the father, righteous, goes on pilgrimage.', 'विद्वान, सत्संगति में रहने वाला, पिता का परम भक्त, धर्मात्मा और तीर्थस्थानों की यात्रा करने वाला।'),
  b('A malefic 4th lord: the father leaves the mother for another wife; a benefic one: the father marries again without leaving the first.', 'चतुर्थेश पापग्रह हो तो पिता जातक की माता को त्यागकर अन्य स्त्री से विवाह करने वाला; शुभग्रह हो तो पिता प्रथम स्त्री को बिना त्याग किए अन्य स्त्री से विवाह करने वाला।'),
  b('Serves the father, rich, lives away, respected, lives in joy.', 'पिता की सेवा करने वाला, धनी, प्रवासी, लोकमान्य और आनंदपूर्वक जीवन व्यतीत करने वाला।'),
  b('Lives abroad, ordinary comfort from parents, deprived of home comfort, or owns two or three houses in life.', 'विदेशवासी, माता-पिता का सामान्य सुख पाने वाला और गृह-सुख से वंचित अथवा जीवन में दो-तीन घरों का मालिक।'),
]

export const FOURTH_LORD: BjTopic = {
  id: 'fourth-lord',
  part: 'bhava',
  title: b('The 4th lord in the twelve houses', 'द्वादश भावों में चतुर्थेश का फल'),
  pages: '441–442',
  notes: [
    b('A cruel 4th lord in the 11th or 12th points to doubtful parentage (shown for study, not checked). A strong gentle 4th lord in the 4th, 5th or 7th: happy in every way.', 'चतुर्थेश क्रूर ग्रह होकर ग्यारहवें और बारहवें में हो तो जारज योग (केवल अध्ययन हेतु, जाँचा नहीं जाता)। बली, सौम्य ग्रह चतुर्थेश चौथे, पाँचवें और सातवें में हो तो जीवन में सब प्रकार से सुखी।'),
  ],
  rules: [
    ...FOURTH_LORD_IN.map((text, i) => ({ id: `fl${i + 1}`, text: b(`In the ${ord(i + 1)}: ${text.en}`, `${i + 1} भाव में: ${text.hi}`), test: (x: RCtx) => x.lordIn(4) === i + 1 })),
    r('fl13', 'A strong, gentle 4th lord in the 4th, 5th or 7th: happy in every way.', 'बली, सौम्य ग्रह चतुर्थेश चौथे, पाँचवें और सातवें भाव में हो तो जीवन में सब प्रकार से सुखी।', (x) => x.isBen(x.lord(4)) && x.strong(x.lord(4)) && [4, 5, 7].includes(x.lordIn(4))),
  ],
}
