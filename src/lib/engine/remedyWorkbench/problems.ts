// ─────────────────────────────────────────────────────────────
//  src/lib/engine/remedyWorkbench/problems.ts
//  Remedies by problem (career, finance, property, marriage, health,
//  legal), as taught: what to read first, then the deity for each
//  kind of trouble. Also how to hand a remedy over, the minimum-days
//  rule, temple direction, court-case houses, Mangal balancing, and
//  — from the notes of the shrap class — the doshas, snake dreams
//  and addiction.
//  Chart-driven parts: minimum days per house, Jupiter's hold on
//  blessings, the lending warning, and dosha indications.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { GrahaData } from '@/types/astrology'
import { fill } from '@/lib/engine/lang'
import { bi, type Bi, type RemedyGraha } from '@/lib/engine/remedyWorkbench/knowledge'
import { DUSTHANA, ORD, aspectsSign, houseOf, type ChartCtx } from '@/lib/engine/remedyWorkbench/util'

export type ProblemAreaId = 'career' | 'finance' | 'property' | 'marriage' | 'health' | 'legal'
export type DoshaId = 'pitru' | 'matru' | 'sarpa' | 'guru' | 'brahmin' | 'stri'
export type DoshaLevel = 'likely' | 'hint' | 'clear'

interface ProblemRow { problem: Bi; deity: Bi; remedy: Bi }
interface ProblemArea { id: ProblemAreaId; title: Bi; check: Bi[]; rows: ProblemRow[]; notes: Bi[] }

const row = (problem: Bi, deity: Bi, remedy: Bi): ProblemRow => ({ problem, deity, remedy })

export const PROBLEM_AREAS: ProblemArea[] = [
  {
    id: 'career',
    title: bi('Career', 'करियर'),
    check: [
      bi('Houses: 10, 6, 2, 11, 5, 9 and always the lagna; the 3rd (does the person have the strength for effort, or want to earn sitting down?) and the 7th.', 'भाव: 10, 6, 2, 11, 5, 9 और हमेशा लग्न; 3रा (मेहनत की शक्ति है या बैठे-बैठे कमाना चाहते हैं?) और 7वां।'),
      bi('Vargas: D9, D10, D2. D6 only on a prashna chart. With Jaimini: the AmK, karakamsha and arudha lagna.', 'वर्ग: D9, D10, D2। D6 केवल प्रश्न कुंडली पर। जैमिनी से: अमात्यकारक, कारकांश और आरूढ़ लग्न।'),
      bi('Government work: always read the Sun. A private job does not need it the same way.', 'सरकारी काम: हमेशा सूर्य देखें। प्राइवेट नौकरी में उतना जरूरी नहीं।'),
      bi('Each career has its own remedy: a doctor\'s practice, a lawyer, a teacher and a politician are not given the same thing.', 'हर करियर का अपना उपाय: डॉक्टर की प्रैक्टिस, वकील, शिक्षक और नेता को एक ही उपाय नहीं दिया जाता।'),
    ],
    rows: [
      row(bi('No authority, promotion, government job, leadership or recognition; boss gives no support; failing interviews', 'अधिकार, पदोन्नति, सरकारी नौकरी, नेतृत्व या सम्मान नहीं; बॉस का साथ नहीं; बार-बार इंटरव्यू में असफल'), bi('Surya Narayan (Vishnu)', 'सूर्य नारायण (विष्णु)'), bi('Dhyana: red, chariot of seven horses, two hands holding lotuses, radiant. Om Ghrinih Suryaya Namah 108 or 1,000; Aditya Gayatri, Aditya Hridaya, Surya Sukta, arghya. Daan: jaggery, wheat, copper, red cloth. Seva: father and guru; full respect to colleagues and staff. The 12-step Surya Namaskar; Bhastrika (surya-bhedan) only if fit — not with lung trouble, blood pressure, in pregnancy or old age. At least 90 days.', 'ध्यान: रक्त वर्ण, सात घोड़ों का रथ, दो हाथों में कमल, तेजस्वी। ॐ घृणि सूर्याय नमः 108 या 1,000; आदित्य गायत्री, आदित्य हृदय, सूर्य सूक्त, अर्घ्य। दान: गुड़, गेहूं, तांबा, लाल वस्त्र। सेवा: पिता और गुरु की; सहकर्मियों और कर्मचारियों को पूरा सम्मान। 12 चरण वाला सूर्य नमस्कार; भस्त्रिका (सूर्य भेदन) तभी जब पूरी तरह स्वस्थ हों — फेफड़े, रक्तचाप, गर्भावस्था या वृद्धावस्था में नहीं। कम से कम 90 दिन।')),
      row(bi('Interview not clearing, business not starting, documents stuck, approval / tender / order not coming', 'इंटरव्यू पास नहीं, व्यापार शुरू नहीं, कागज अटके, अनुमति / टेंडर / ऑर्डर नहीं'), bi('Ganesha', 'गणेश'), bi('Ganesha mantras or the Atharvashirsha.', 'गणेश मंत्र या अथर्वशीर्ष।')),
      row(bi('Blocked by competition, a court, enemies or office politics; no confidence; an unknown fear', 'प्रतियोगिता, कोर्ट, शत्रु या ऑफिस राजनीति से रुकावट; आत्मविश्वास नहीं; अनजाना डर'), bi('Hanuman', 'हनुमान'), bi('Hanuman remedies — e.g. chana dal and jaggery. At least 40 days.', 'हनुमान जी के उपाय — जैसे चने की दाल और गुड़। कम से कम 40 दिन।')),
      row(bi('Career keeps breaking, no decisions, heavy stress, no direction', 'करियर बार-बार टूटता, निर्णय नहीं, बहुत तनाव, दिशा नहीं'), bi('Shiva', 'शिव'), bi('Rudrabhishek, Shiva Mahimna or Rudrashtakam (Namamishan…) — or do the abhishek while reading them. One thin, unbroken stream — a shringi is best; not a bucket at once. Mahimna is long, Rudrashtakam short. Very heavy trouble: Mahamrityunjaya japa.', 'रुद्राभिषेक, शिव महिम्न या रुद्राष्टकम (नमामीशम्…) — या इन्हें पढ़ते हुए अभिषेक। एक पतली, अटूट धारा — श्रृंगी सबसे अच्छी; एक साथ बाल्टी नहीं। महिम्न लंबा, रुद्राष्टकम छोटा। बहुत भारी परेशानी: महामृत्युंजय जप।')),
      row(bi('A career that runs on speech: lawyer, teacher, professor, writer, speaker, actor, consultant, physician, psychiatrist', 'वाणी पर चलने वाला करियर: वकील, शिक्षक, प्रोफेसर, लेखक, वक्ता, अभिनेता, सलाहकार, चिकित्सक, मनोचिकित्सक'), bi('Saraswati', 'सरस्वती'), bi('Om Aim Saraswatyai Namah, or her stotra (Ya Kundendu…). Medha daan: copies and stationery to students; teach if you can.', 'ॐ ऐं सरस्वत्यै नमः, या उनका स्तोत्र (या कुन्देन्दु…)। मेधा दान: विद्यार्थियों को कॉपी और स्टेशनरी; हो सके तो पढ़ाएं।')),
      row(bi('Career not stable: changing jobs or industries again and again', 'करियर स्थिर नहीं: बार-बार नौकरी या क्षेत्र बदलना'), bi('Vishnu', 'विष्णु'), bi('Vishnu Sahasranama; Ekadashi.', 'विष्णु सहस्रनाम; एकादशी।')),
      row(bi('Office politics, hidden enemies, false allegations, harassment', 'ऑफिस राजनीति, छिपे शत्रु, झूठे आरोप, उत्पीड़न'), bi('Durga', 'दुर्गा'), bi('Argala stotra, Kilak, Devi Kavach, Ratri Sukta.', 'अर्गला स्तोत्र, कीलक, देवी कवच, रात्रि सूक्त।')),
      row(bi('A politician losing elections; any career where defeat must be avoided', 'चुनाव हारता नेता; कोई भी करियर जिसमें हार से बचना हो'), bi('Bagalamukhi; Aparajita', 'बगलामुखी; अपराजिता'), bi('90% of politicians go to Bagalamukhi. The Vijaya Sukta of the Atharva Veda (23 mantras, each 4–5 lines). Aparajita mantra or stotra (long) for repeated interview failure or an important meeting — keep doing it. The Trailokya-vijaya kavach (Brahmanda Purana, chapters 30–35, 37 shlokas).', '90% नेता बगलामुखी जी के पास जाते हैं। अथर्ववेद का विजय सूक्त (23 मंत्र, हर एक 4–5 पंक्ति)। बार-बार इंटरव्यू में असफलता या महत्वपूर्ण बैठक के लिए अपराजिता मंत्र या स्तोत्र (लंबा) — करते रहें। त्रैलोक्य विजय कवच (ब्रह्मांड पुराण, अध्याय 30–35, 37 श्लोक)।')),
    ],
    notes: [
      bi('A Shiva path done by playing a recording does not count: you have to do it yourself. Listen only to learn the pronunciation.', 'रिकॉर्डिंग चलाकर शिव पाठ नहीं होता: खुद करना होता है। केवल उच्चारण सीखने के लिए सुनें।'),
      bi('Shiva Panchakshara stotra (built from Namah Shivaya) can be read any time and fulfils wishes well. Every remedy is for your own ends, so be humble and surrender.', 'शिव पंचाक्षर स्तोत्र (नमः शिवाय से बना) कभी भी पढ़ सकते हैं, मनोकामना अच्छे से पूरी करता है। हर उपाय अपने स्वार्थ के लिए है, इसलिए विनम्र रहें और समर्पण करें।'),
      bi('Shiva Mahimna (sung by the gandharva Pushpadanta) is very good when falsely accused, for example of theft.', 'शिव महिम्न (गंधर्व पुष्पदंत का गाया) झूठे आरोप में, जैसे चोरी के, बहुत अच्छा है।'),
      bi('The teacher does not prescribe fasts, as few know how to keep one. A fast runs by Hindu time, sunrise to sunrise, and is broken (parana) at the next sunrise; on nirjala Ekadashi, no water until about three hours after the next sunrise. If health needs it, eat once, with rock salt.', 'शिक्षक व्रत नहीं बताते, क्योंकि कम लोग ठीक से रख पाते हैं। व्रत हिंदू समय से, सूर्योदय से सूर्योदय तक, और पारण अगले सूर्योदय पर; निर्जला एकादशी में अगले सूर्योदय के लगभग तीन घंटे बाद तक जल नहीं। स्वास्थ्य के लिए जरूरी हो तो एक बार, सेंधा नमक के साथ।'),
      bi('A drooling mouth while talking points to a weak Sun.', 'बोलते समय मुंह से थूक निकलना कमजोर सूर्य का संकेत है।'),
      bi('Gandharva Vishvavasu has a strong remedy for getting a wife and for quarrels between husband and wife; the teacher would not give it on a public platform.', 'गंधर्वराज विश्वावसु का पत्नी प्राप्ति और पति-पत्नी के झगड़ों के लिए प्रबल उपाय है; शिक्षक ने इसे सार्वजनिक मंच पर नहीं दिया।'),
    ],
  },
  {
    id: 'finance',
    title: bi('Money and business', 'धन और व्यापार'),
    check: [
      bi('Business expansion: read Mars (initiative, risk, effort, strategy) — 90% will say Jupiter, but Jupiter has no role in running a business. Jupiter is accounting and the karaka of money.', 'व्यापार विस्तार: मंगल देखें (पहल, जोखिम, मेहनत, रणनीति) — 90% लोग गुरु बताएंगे, पर व्यापार चलाने में गुरु की भूमिका नहीं। गुरु हिसाब-किताब और धन का कारक है।'),
      bi('Debt running long, interest on interest: read Saturn. A chance of wrong financial advice: read Jupiter — then tell the person not to invest on anyone\'s advice.', 'लंबा कर्ज, ब्याज पर ब्याज: शनि देखें। गलत वित्तीय सलाह की संभावना: गुरु देखें — तब व्यक्ति से कहें किसी की सलाह पर निवेश न करें।'),
      bi('By dasha: Jupiter, Mercury, or Mercury–Moon either way round → wrong agreements or decisions; Ketu → wrong decisions; Saturn → interest grows, debt drags and is delayed; Rahu → risk-taking; Mars → expansion.', 'दशा से: गुरु, बुध, या बुध–चंद्र (किसी भी क्रम में) → गलत अनुबंध या निर्णय; केतु → गलत निर्णय; शनि → ब्याज बढ़ता, कर्ज खिंचता और देर होती; राहु → जोखिम; मंगल → विस्तार।'),
    ],
    rows: [
      row(bi('Salary is fine and the EMI goes, but the loan never ends (paying the principal down from savings)', 'वेतन ठीक, किस्त जाती है, पर लोन खत्म नहीं होता (बचत से मूलधन चुकाना)'), bi('Vishnu', 'विष्णु'), bi('Vishnu Sahasranama, with Vishnu\'s abhishek — for savings to grow.', 'विष्णु सहस्रनाम, विष्णु के अभिषेक के साथ — बचत बढ़ने के लिए।')),
      row(bi('Business cash flow drying up', 'व्यापार में नकदी का प्रवाह सूखना'), bi('Kubera', 'कुबेर'), bi('The Kubera yantra — you will see it in every good establishment, especially jewellers.', 'कुबेर यंत्र — हर अच्छे प्रतिष्ठान, खासकर ज्वेलर्स के यहां दिखेगा।')),
      row(bi('Regular, daily income', 'नियमित, रोज की आय'), bi('Lakshmi (Kanakadhara)', 'लक्ष्मी (कनकधारा)'), bi('Kanakadhara stotra — the form of Lakshmi with gold coins falling.', 'कनकधारा स्तोत्र — लक्ष्मी का वह रूप जिसमें सोने के सिक्के गिरते हैं।')),
      row(bi('Government recovery, tax issue, departmental notice or memo', 'सरकारी वसूली, कर संबंधी समस्या, विभागीय नोटिस या मेमो'), bi('Surya', 'सूर्य'), bi('Hold on to Surya Dev.', 'सूर्य देव को पकड़ें।')),
      row(bi('Money stuck in a court or with the government (e.g. tax refunds)', 'कोर्ट या सरकार में फंसा पैसा (जैसे कर वापसी)'), bi('Narasimha, Bagalamukhi, Durga', 'नरसिंह, बगलामुखी, दुर्गा'), bi('Durga Saptashati — the 3rd chapter again and again, and the 12th. Bagalamukhi is the trend today, but there are other ways too.', 'दुर्गा सप्तशती — तीसरा अध्याय बार-बार, और 12वां। आजकल बगलामुखी का चलन है, पर और रास्ते भी हैं।')),
    ],
    notes: [
      bi('These are general; they are not a prescription for any one person.', 'ये सामान्य हैं; किसी एक व्यक्ति के लिए नुस्खा नहीं।'),
    ],
  },
  {
    id: 'property',
    title: bi('Property and land', 'संपत्ति और भूमि'),
    check: [
      bi('Houses: 4, 2, 8, 11, 12, 10, 6, 3, 9 — in effect all of them. Vargas: D1, D4, D9.', 'भाव: 4, 2, 8, 11, 12, 10, 6, 3, 9 — लगभग सभी। वर्ग: D1, D4, D9।'),
      bi('Karakas: Mars is the main karaka of property; the Moon of the 4th house; Venus of luxury property; Mars and Saturn of agricultural land; the Sun of government land or acquisition; the 8th house of inheritance.', 'कारक: संपत्ति का मुख्य कारक मंगल; 4थे भाव का चंद्र; विलासी संपत्ति का शुक्र; खेती की जमीन के मंगल और शनि; सरकारी जमीन या अधिग्रहण का सूर्य; विरासत का 8वां भाव।'),
      bi('Cannot get a property: the 4th and 11th, Mars, Saturn, Rahu, D4, transit and dasha. Stuck in papers or stops just before the sale: Mercury, the 11th, transit, Rahu. Occupied: the 6th, Mars, Saturn, Rahu, D30, D4, and the legal action. Inheritance: the 8th and 2nd, the Sun, the ancestors in the chart, D4, D6. Then decide whether a remedy is due at all.', 'संपत्ति नहीं मिल रही: 4था और 11वां, मंगल, शनि, राहु, D4, गोचर और दशा। कागजों में अटकी या बिकते-बिकते रुकी: बुध, 11वां, गोचर, राहु। कब्जा: 6वां, मंगल, शनि, राहु, D30, D4, और कानूनी कार्यवाही। विरासत: 8वां और 2रा, सूर्य, कुंडली में पितर, D4, D6। फिर तय करें कि उपाय बनता भी है या नहीं।'),
      bi('A vastu complaint: read the 4th house, and the 6th, 8th and 12th from the 4th — that is enough.', 'वास्तु की शिकायत: 4था भाव, और 4थे से 6, 8 और 12 देखें — इतना काफी है।'),
    ],
    rows: [
      row(bi('Property not coming, deals breaking again and again, a land dispute or controversy', 'संपत्ति नहीं मिल रही, सौदे बार-बार टूटते, जमीन का विवाद'), bi('Varaha', 'वराह'), bi('Varaha is the avatar who lifted the earth. Om Namo Bhagavate Varahaya, 108 times (or more, by intensity); Varaha stuti; serve the earth through nature — planting and caring for trees (some have grown whole forests on barren land). At least 40 days.', 'वराह पृथ्वी के उद्धार का अवतार हैं। ॐ नमो भगवते वराहाय, 108 बार (या तीव्रता के अनुसार अधिक); वराह स्तुति; प्रकृति के द्वारा पृथ्वी की सेवा — पेड़ लगाना और उनकी देखभाल (कुछ लोगों ने बंजर जमीन पर पूरा जंगल बना दिया)। कम से कम 40 दिन।')),
      row(bi('Registry, documentation, inheritance or family property', 'रजिस्ट्री, कागजात, विरासत या पारिवारिक संपत्ति'), bi('Vishnu', 'विष्णु'), bi('Vishnu Sahasranama, his mantra, Ekadashi.', 'विष्णु सहस्रनाम, उनका मंत्र, एकादशी।')),
      row(bi('A court case on the land, or construction stopped', 'जमीन पर कोर्ट केस, या निर्माण रुका'), bi('Shiva', 'शिव'), bi('Rudrashtakam; abhishek daily.', 'रुद्राष्टकम; रोज अभिषेक।')),
      row(bi('Illegal occupation; a fraud builder', 'अवैध कब्जा; धोखेबाज बिल्डर'), bi('Hanuman', 'हनुमान'), bi('Hanuman remedies.', 'हनुमान जी के उपाय।')),
      row(bi('Forceful occupation, political pressure, the land mafia', 'जबरन कब्जा, राजनीतिक दबाव, भू-माफिया'), bi('Narasimha', 'नरसिंह'), bi('The Ugram Viram Narasimha mantra or the Narasimha Kavach.', 'उग्रं वीरं नरसिंह मंत्र या नरसिंह कवच।')),
      row(bi('A family property fight in court; a hidden conspiracy over property', 'कोर्ट में पारिवारिक संपत्ति की लड़ाई; संपत्ति को लेकर छिपा षड्यंत्र'), bi('Durga', 'दुर्गा'), bi('Devi Kavach.', 'देवी कवच।')),
      row(bi('Registry, approval, permission or a government file stuck', 'रजिस्ट्री, अनुमति, स्वीकृति या सरकारी फाइल अटकी'), bi('Ganapati', 'गणपति'), bi('Ganapati Atharvashirsha, his mantra, or Uchchhishta Ganapati remedies.', 'गणपति अथर्वशीर्ष, उनका मंत्र, या उच्छिष्ट गणपति के उपाय।')),
      row(bi('Ancestral property trouble', 'पैतृक संपत्ति की समस्या'), bi('Vishnu; the Pitrs', 'विष्णु; पितर'), bi('Vishnu Sahasranama; pitru karma — tarpan and shraddha; or donate bricks.', 'विष्णु सहस्रनाम; पितृ कर्म — तर्पण और श्राद्ध; या ईंटों का दान।')),
    ],
    notes: [
      bi('Ask whether the person has already done remedies, and which. Wrong remedies can build a shield that stops yours from reaching them: then balance first (Ishta devata, Dharma devata), and only then the main remedy. Changes show even while balancing — if it is done properly and told properly.', 'पूछें कि व्यक्ति ने पहले कोई उपाय किए हैं क्या, और कौन-से। गलत उपाय ऐसा कवच बना देते हैं कि आपका उपाय पहुंचता ही नहीं: तब पहले संतुलन (इष्ट देवता, धर्म देवता), फिर मुख्य उपाय। संतुलन के दौरान भी बदलाव दिखते हैं — अगर ठीक से किया जाए और ठीक से बताया जाए।'),
      bi('A Brahmin of the Shandilya gotra who lights the samidha and has Agni worshipped first makes a havan 50% good already — if he truly lives it (no meat, no drink), and keeps brahmacharya through the days of the havan.', 'शांडिल्य गोत्र का ब्राह्मण, जो समिधा जलाए और पहले अग्नि पूजा करवाए, हवन को पहले ही 50% अच्छा कर देता है — अगर वह सच में वैसा जीवन जीता हो (मांस, मदिरा नहीं), और हवन के दिनों में ब्रह्मचर्य रखे।'),
      bi('Kathavachaks can be given Vedavyasa\'s mantra (Vyasa is a title, like Indra), with its viniyoga, nyasa, dhyana, yantra and a Mrityunjaya-samput form. Do not write such mantras down from class — read them from a book and ask first.', 'कथावाचकों को वेदव्यास का मंत्र दिया जा सकता है (व्यास एक उपाधि है, इंद्र की तरह), उसके विनियोग, न्यास, ध्यान, यंत्र और मृत्युंजय संपुट रूप के साथ। ऐसे मंत्र कक्षा से लिखें नहीं — पुस्तक से पढ़ें और पहले पूछें।'),
    ],
  },
  {
    id: 'marriage',
    title: bi('Marriage', 'विवाह'),
    check: [
      bi('Houses: 1, 2, 4, 5, 7, 8, 9, 11, 12. Venus first — how much marital happiness is there at all.', 'भाव: 1, 2, 4, 5, 7, 8, 9, 11, 12। पहले शुक्र — वैवाहिक सुख है भी या नहीं।'),
      bi('Vargas: D9, D7, D30. Not D6 — only on a prashna chart, where it comes out accurate. Jaimini: upapada lagna, darakaraka, atmakaraka, navamsha lagna.', 'वर्ग: D9, D7, D30। D6 नहीं — केवल प्रश्न कुंडली पर, वहां सटीक आता है। जैमिनी: उपपद लग्न, दारकारक, आत्मकारक, नवांश लग्न।'),
      bi('Divorce: the 6th, 8th, 12th. An extra-marital affair: Venus, Rahu, also Mercury and Saturn. Sexual trouble: the 8th, 7th, Venus and Mars, D9 and D3.', 'तलाक: 6, 8, 12। विवाहेतर संबंध: शुक्र, राहु, साथ में बुध और शनि। यौन समस्या: 8वां, 7वां, शुक्र और मंगल, D9 और D3।'),
      bi('First see whether the chart supports a stable marriage. If it does not, even 108 days of remedy will make no difference.', 'पहले देखें कि कुंडली स्थिर विवाह का साथ देती है या नहीं। न दे तो 108 दिन का उपाय भी फर्क नहीं डालेगा।'),
    ],
    rows: [
      row(bi('Marriage not happening, delayed, or wanting a good partner', 'विवाह नहीं हो रहा, देरी, या अच्छा साथी चाहिए'), bi('Gauri–Shankar', 'गौरी–शंकर'), bi('Om Gauri Shankaraya Namah 108; Shiva Mahimna; the Uma–Maheshwar stotra during abhishek (or a tied-knot puja of Shiva). Daan: white cloth, milk, rice; serve your grandparents or an elderly couple. Any puja here: at least 90 days. (Girls keep 16 Mondays for a good husband.)', 'ॐ गौरीशंकराय नमः 108; शिव महिम्न; अभिषेक के समय उमा–महेश्वर स्तोत्र (या गठबंधन करके शिव पूजा)। दान: सफेद वस्त्र, दूध, चावल; दादा-दादी या किसी बुजुर्ग दंपति की सेवा। यहां हर पूजा: कम से कम 90 दिन। (लड़कियां अच्छे पति के लिए 16 सोमवार रखती हैं।)')),
      row(bi('Very long delay', 'बहुत लंबी देरी'), bi('Katyayani', 'कात्यायनी'), bi('The Katyayani mantra, 108 a day at least, started on a Friday (for girls); Durga Saptashati; help any girl.', 'कात्यायनी मंत्र, रोज कम से कम 108, शुक्रवार से शुरू (लड़कियों के लिए); दुर्गा सप्तशती; किसी भी लड़की की मदद।')),
      row(bi('Mutual respect gone', 'आपसी सम्मान में कमी'), bi('Sita–Ram', 'सीता–राम'), bi('Sita–Ram puja; Ram Raksha stotra.', 'सीता–राम पूजा; राम रक्षा स्तोत्र।')),
      row(bi('An unstable marriage, or one spoiled by money trouble', 'अस्थिर विवाह, या पैसों की परेशानी से बिगड़ा'), bi('Lakshmi–Narayan', 'लक्ष्मी–नारायण'), bi('Lakshmi–Narayan remedies.', 'लक्ष्मी–नारायण के उपाय।')),
      row(bi('Stagnant after 5–10 years: a communication gap, no emotional closeness, though it looks fine outside', '5–10 साल बाद ठहराव: संवाद की कमी, भावनात्मक निकटता नहीं, बाहर से ठीक दिखता'), bi('Krishna', 'कृष्ण'), bi('Om Klim Krishnaya Namah, or the Madhurashtakam.', 'ॐ क्लीं कृष्णाय नमः, या मधुराष्टकम।')),
      row(bi('A third person, in-laws or a mother interfering; an unknown fear', 'तीसरे व्यक्ति, ससुराल या मां का दखल; अनजाना डर'), bi('Hanuman (also Durga for fear)', 'हनुमान (डर में दुर्गा भी)'), bi('Hanuman is very effective — to get a marriage done, done right, and to set it right again. For fear in married life, Durga Saptashati too.', 'हनुमान जी बहुत प्रभावी — विवाह करवाने, सही करवाने और फिर से ठीक करने में। वैवाहिक जीवन के डर में दुर्गा सप्तशती भी।')),
      row(bi('Domestic violence', 'घरेलू हिंसा'), bi('Narasimha', 'नरसिंह'), bi('Narasimha remedies.', 'नरसिंह के उपाय।')),
      row(bi('A match that keeps breaking just before it is made', 'रिश्ता बनते-बनते बार-बार टूटना'), bi('Ganapati', 'गणपति'), bi('Ganapati remedies.', 'गणपति के उपाय।')),
      row(bi('Husband and wife fighting again and again', 'पति-पत्नी का बार-बार झगड़ा'), bi('Vishnu', 'विष्णु'), bi('Vishnu Sahasranama — peace stays in the house.', 'विष्णु सहस्रनाम — घर में शांति बनी रहती है।')),
      row(bi('No children', 'संतान नहीं'), bi('Gopal', 'गोपाल'), bi('Santan Gopal mantra, Laddu Gopal. Lalita Sahasranama has a separate rule — ask first.', 'संतान गोपाल मंत्र, लड्डू गोपाल। ललिता सहस्रनाम का अलग नियम है — पहले पूछें।')),
    ],
    notes: [
      bi('Living apart from parents or not sharing money are practical conflicts: give a practical answer, not a remedy.', 'माता-पिता से अलग रहना या पैसा साझा न करना व्यावहारिक झगड़े हैं: उपाय नहीं, व्यावहारिक हल दें।'),
      bi('A spouse\'s health is better read under health.', 'जीवनसाथी का स्वास्थ्य स्वास्थ्य में देखना बेहतर है।'),
    ],
  },
  {
    id: 'health',
    title: bi('Health', 'स्वास्थ्य'),
    check: [
      bi('All houses, and always 1, 6, 8, 12, 3, 5 — not only the 6th house, its lord or its planets, as everyone does. Vargas: D30 and D6 (Jagannath Hora gives D6).', 'सभी भाव, और हमेशा 1, 6, 8, 12, 3, 5 — केवल 6वां भाव, उसका स्वामी या उसमें बैठे ग्रह नहीं, जैसा सब करते हैं। वर्ग: D30 और D6 (जगन्नाथ होरा में D6 मिलता है)।'),
      bi('Make your own diagnosis first: connect the complaint to a planet, since when and what. The astrological and the medical diagnosis come out the same nearly always; when doctors cannot find it, you can suggest one more test.', 'पहले अपना निदान बनाएं: शिकायत को ग्रह से जोड़ें, कब से और क्या। ज्योतिषीय और चिकित्सीय निदान लगभग हमेशा एक ही आते हैं; जब डॉक्टर न पकड़ पाएं तो एक और जांच सुझा सकते हैं।'),
      bi('Health that keeps failing: first the lagna is weak, then past-life merit is weak — and then ask whether a remedy will work at all.', 'बार-बार बिगड़ता स्वास्थ्य: पहले लग्न कमजोर, फिर पूर्व पुण्य कमजोर — फिर पूछें कि उपाय काम करेगा भी या नहीं।'),
    ],
    rows: [
      row(bi('Any health problem, recovery or surgery', 'कोई भी स्वास्थ्य समस्या, स्वस्थ होना या सर्जरी'), bi('Dhanvantari', 'धन्वंतरि'), bi('The Dhanvantari mantra 108; his stotra or kavach. Donate medicines, help patients, give some service in a hospital. At least 40 days.', 'धन्वंतरि मंत्र 108; उनका स्तोत्र या कवच। दवाइयों का दान, रोगियों की मदद, अस्पताल में कोई सेवा। कम से कम 40 दिन।')),
      row(bi('Chronic disease', 'पुराना रोग'), bi('Shiva (Mahamrityunjaya)', 'शिव (महामृत्युंजय)'), bi('Mahamrityunjaya or the Mritasanjivani mantra or stotra; Rudrabhishek. A Mahamrityunjaya anushthan costs at least ₹50,000 in any city, takes 7 days and 5 Brahmins — or have it done in a temple.', 'महामृत्युंजय या मृतसंजीवनी मंत्र या स्तोत्र; रुद्राभिषेक। महामृत्युंजय अनुष्ठान किसी भी शहर में कम से कम ₹50,000, 7 दिन और 5 ब्राह्मण — या मंदिर में करवाएं।')),
      row(bi('Heart, eyes, immunity', 'हृदय, आंखें, रोग प्रतिरोधक क्षमता'), bi('Surya', 'सूर्य'), bi('Surya Namaskar, Aditya Hridaya, arghya, his mantra.', 'सूर्य नमस्कार, आदित्य हृदय, अर्घ्य, उनका मंत्र।')),
      row(bi('Mental stress, anxiety, insomnia (Moon); women\'s problems and bleeding (mostly Moon and Mars)', 'मानसिक तनाव, चिंता, अनिद्रा (चंद्र); स्त्रियों की समस्याएं और रक्तस्राव (अधिकतर चंद्र और मंगल)'), bi('Shiva; Hanuman', 'शिव; हनुमान'), bi('Shiva or Hanuman remedies.', 'शिव या हनुमान जी के उपाय।')),
      row(bi('Recovery after surgery not going well', 'सर्जरी के बाद ठीक होने में परेशानी'), bi('Vishnu', 'विष्णु'), bi('Vishnu remedies.', 'विष्णु के उपाय।')),
      row(bi('On a deathbed, ICU, ventilator', 'मृत्यु शय्या, आईसीयू, वेंटिलेटर'), bi('Mritasanjivani', 'मृतसंजीवनी'), bi('Recite it, or have the person hear it: if life is left, they come out of the ICU. A decision comes within 5 days — sometimes 2 — depending on the faith with which it is read and heard.', 'पाठ करें, या व्यक्ति को सुनाएं: अगर जीवन बचा है तो वे आईसीयू से बाहर आते हैं। 5 दिन में निर्णय आ जाता है — कभी 2 दिन में — पढ़ने और सुनने की श्रद्धा पर निर्भर।')),
    ],
    notes: [
      bi('There are 108 kinds of pranayama, each tied to a kind of illness; know them and give them too.', '108 प्रकार के प्राणायाम हैं, हर एक किसी रोग से जुड़ा; इन्हें जानें और दें भी।'),
      bi('Health problems are genetic, from birth, lifestyle, infection, cancer, neurological, autoimmune, mental, cardiac, organ, fertility, accident and surgery.', 'स्वास्थ्य समस्याएं: आनुवंशिक, जन्म से, जीवनशैली, संक्रमण, कैंसर, तंत्रिका, स्व-प्रतिरक्षी, मानसिक, हृदय, अंग, प्रजनन, दुर्घटना और सर्जरी।'),
    ],
  },
  {
    id: 'legal',
    title: bi('Court cases', 'कोर्ट केस'),
    check: [
      bi('The 6th is the dispute and the 12th its result. Add the 7th for a partnership dispute or money that comes through a court; the 4th for land; the 8th for ancestral property; the 2nd for the amount.', '6वां विवाद और 12वां उसका परिणाम। साझेदारी का विवाद या कोर्ट से आने वाला पैसा हो तो 7वां; जमीन हो तो 4था; पैतृक संपत्ति हो तो 8वां; राशि के लिए 2रा।'),
      bi('Planets: the Sun for the government, Jupiter for legality, Mercury for papers, Mars for land and fights, Saturn for delay. Saturn alone is not a court case. D6 for legal matters: its lagna, 6th house and 6th lord.', 'ग्रह: सरकार के लिए सूर्य, कानून के लिए गुरु, कागजात के लिए बुध, जमीन और झगड़े के लिए मंगल, देरी के लिए शनि। अकेला शनि कोर्ट केस नहीं है। कानूनी मामलों के लिए D6: उसका लग्न, 6वां भाव और षष्ठेश।'),
      bi('With both the 6th and 12th lords afflicted, neither the fight nor the result comes cleanly. The money from a court is read from the house that owns the matter (for ancestral property, the 12th from the 8th) — not always the 7th.', '6वें और 12वें दोनों स्वामी पीड़ित हों तो न लड़ाई साफ होती है न परिणाम। कोर्ट से आने वाला पैसा उस भाव से देखें जिसका मामला है (पैतृक संपत्ति में 8वें से 12वां) — हमेशा 7वां नहीं।'),
    ],
    rows: [
      row(bi('Any court case', 'कोई भी कोर्ट केस'), bi('Hanuman; Bagalamukhi', 'हनुमान; बगलामुखी'), bi('Hanuman first. When no strong remedy is due, give just one Hanuman remedy.', 'पहले हनुमान जी। जब प्रबल उपाय न बनता हो तो केवल एक हनुमान उपाय दें।')),
      row(bi('A GST or tax case where you were caught by someone else\'s fraud', 'किसी और की धोखाधड़ी में फंसा जीएसटी या कर का केस'), bi('Bhairav; Kali', 'भैरव; काली'), bi('Kal Bhairav Ashtakam — chanted, not only heard; a proper puja, not only darshan. Do not change what has been started (e.g. an offering on Sundays at a Bhairav temple). If you did not commit the fraud, it will not settle under the table: you have to fight.', 'काल भैरव अष्टकम — बोलकर, केवल सुनकर नहीं; विधि से पूजा, केवल दर्शन नहीं। जो शुरू किया है उसे न बदलें (जैसे भैरव मंदिर में रविवार का चढ़ावा)। धोखा आपने नहीं किया तो टेबल के नीचे से नहीं सुलझेगा: लड़ना पड़ेगा।')),
      row(bi('A divorce stuck in court for years', 'वर्षों से कोर्ट में अटका तलाक'), bi('— (settlement)', '— (समझौता)'), bi('Ask first what the person wants — the divorce or to save the marriage; never decide for them. Try to save a marriage where a family has formed, unless both have truly let go. Once the time to save it is gone, help them out of it. Such a case often ends out of court, when an elder common to both families sits them down.', 'पहले पूछें व्यक्ति क्या चाहता है — तलाक या विवाह बचाना; उनके लिए खुद तय न करें। जहां परिवार बन चुका हो वहां विवाह बचाने की कोशिश करें, जब तक दोनों मन से छोड़ न चुके हों। बचाने का समय निकल जाए तो उन्हें इससे बाहर निकालें। ऐसा केस अक्सर कोर्ट के बाहर खत्म होता है, जब दोनों परिवारों का कोई साझा बुजुर्ग बैठाकर समझाता है।')),
    ],
    notes: [
      bi('A long case runs as long as your karma is bound with the other side; it is there to be suffered and learnt from.', 'लंबा केस तब तक चलता है जब तक आपका कर्म दूसरे पक्ष से बंधा है; वह भोगने और सीखने के लिए है।'),
      bi('Exalted Mars in the 4th gives comfort but does not let go easily — more trouble before the property comes. A debilitated Moon means less than was asked for.', '4थे में उच्च का मंगल सुख देता है पर आसानी से नहीं छोड़ता — संपत्ति आने से पहले अधिक परेशानी। नीच का चंद्र मतलब जितना मांगा उससे कम।'),
    ],
  },
]

/** How to hand a remedy over. */
export const REMEDY_GIVING: Bi[] = [
  bi('First make your own diagnosis; the general lists only say what is possible.', 'पहले अपना निदान बनाएं; सामान्य सूचियां केवल यह बताती हैं कि क्या संभव है।'),
  bi('Minimum days for a house (example: the 6th): if a planet sits there, take its nakshatra number × 6; if none, take the house where the 6th lord sits × 6 (or the lord\'s nakshatra number × 6). Make an even result odd (5, 7, 9, 11…). If nothing makes sense, give at least 42 days.', 'किसी भाव के न्यूनतम दिन (उदाहरण: 6वां): वहां ग्रह बैठा हो तो उसकी नक्षत्र संख्या × 6; न हो तो षष्ठेश जिस भाव में बैठा है × 6 (या स्वामी की नक्षत्र संख्या × 6)। सम संख्या को विषम करें (5, 7, 9, 11…)। कुछ समझ न आए तो कम से कम 42 दिन।'),
  bi('Behavioural remedies are for life.', 'व्यवहार वाले उपाय जीवन भर के लिए हैं।'),
  bi('Daily remedies (abhishek, flowers at a temple) carry no fault for you. A mantra or path does: give it with its full vidhi — how, what, in what order. That cuts half the fault; if they then take the sankalp and do not do it, the other half comes to you, because you gave it with a silent sankalp to free them. Like Ashwatthama\'s brahmastra that he could not call back — the guru dosha reaches you within 90 days.', 'रोज के उपाय (अभिषेक, मंदिर में फूल) में आपको दोष नहीं। मंत्र या पाठ में लगता है: पूरी विधि के साथ दें — कैसे, क्या, किस क्रम में। इससे आधा दोष कटता है; फिर वे संकल्प लेकर न करें तो बाकी आधा आप पर आता है, क्योंकि आपने मौन संकल्प से उन्हें छुड़ाने के लिए दिया। अश्वत्थामा के ब्रह्मास्त्र की तरह जिसे वह लौटा नहीं सका — गुरु दोष 90 दिन में पहुंचता है।'),
  bi('When you are higher in sadhana and connect with the client, their mistakes show up in you as a disturbed routine, stress or unease. To give remedies along with astrology you must be in spiritual practice yourself; otherwise stick to the daily behaviour remedies, which act late.', 'जब आप साधना में ऊपर हों और व्यक्ति से जुड़ें, तो उसकी गलतियां आपमें बिगड़ी दिनचर्या, तनाव या बेचैनी बनकर दिखती हैं। ज्योतिष के साथ उपाय देने हैं तो खुद अध्यात्म में रहना होगा; वरना रोज के व्यवहार वाले उपाय बताएं, जिनका फल देर से आता है।'),
  bi('Results come by the intensity of the problem and the devotion. Do not scatter across many deities: the person who did Gayatri, Argala, Hanuman Chalisa and Shiva together only made the gods "fight" over who will do the work — choose one.', 'परिणाम समस्या की तीव्रता और भक्ति से आते हैं। कई देवताओं में न बिखरें: जिसने गायत्री, अर्गला, हनुमान चालीसा और शिव एक साथ किए, उसने देवताओं को आपस में "लड़ा" दिया कि काम कौन करेगा — एक चुनें।'),
  bi('Interview tomorrow (no time for 40 days): leave home in the right hora from the chart (Sun, Jupiter…), and on the way offer a whole coconut at a Hanuman temple — do not break it.', 'कल इंटरव्यू (40 दिन का समय नहीं): कुंडली से सही होरा में घर से निकलें (सूर्य, गुरु…), और रास्ते में हनुमान मंदिर में पूरा नारियल चढ़ाएं — फोड़ें नहीं।'),
  bi('A frightening dream you fear may come true: offer a coconut with dakshina to Shiva and pray that the dream stays a dream and never comes again — once is enough. If you doubt their devotion, have them add your name ("X told me to do this") — then you must trust yourself.', 'डरावना सपना जिसके सच होने का डर हो: शिव जी पर दक्षिणा के साथ नारियल चढ़ाएं और प्रार्थना करें कि सपना सपना ही रहे और दोबारा न आए — एक बार काफी। उनकी भक्ति पर संदेह हो तो आपका नाम जुड़वाएं ("फलां ने यह करने को कहा") — तब आपको खुद पर भरोसा होना चाहिए।'),
  bi('A child\'s exam: the mother does the Neel Saraswati stotra, or plays it to the child. On exam day leave 15 minutes early and visit the temple the chart shows — water to Shiva, fruit to Ram, one red hibiscus to the Devi; a blue lotus to Shiva, Vishnu or Ram if you find one. Take the direction from the house of that kind of study (2, 4, 5 or 9). Neel Saraswati also helps memory and retention.', 'बच्चे की परीक्षा: मां नील सरस्वती स्तोत्र करें, या बच्चे को सुनाएं। परीक्षा के दिन 15 मिनट पहले निकलें और कुंडली वाले मंदिर जाएं — शिव जी पर जल, राम जी को फल, देवी को एक लाल गुड़हल; नील कमल मिले तो शिव, विष्णु या राम को। दिशा उस पढ़ाई के भाव से (2, 4, 5 या 9)। नील सरस्वती स्मरण शक्ति में भी मदद करती है।'),
  bi('When Jupiter is weak (in 6/8/12, debilitated, retrograde or combust) blessings still come — later or with more work — so a 40-day remedy becomes 108 days. First check that a remedy is due at all; only then look at the blessings.', 'जब गुरु कमजोर हो (6/8/12 में, नीच, वक्री या अस्त) तब भी आशीर्वाद आता है — देर से या अधिक मेहनत से — इसलिए 40 दिन का उपाय 108 दिन का हो जाता है। पहले देखें कि उपाय बनता भी है; उसके बाद आशीर्वाद देखें।'),
  bi('During a remedy given for a number of days, keep off meat and alcohol.', 'कुछ दिनों के लिए दिए उपाय के दौरान मांस और मदिरा से दूर रहें।'),
  bi('Never take a mantra from any YouTube channel and start; read it from a book and ask first.', 'किसी भी यूट्यूब चैनल से मंत्र उठाकर शुरू न करें; पुस्तक से पढ़ें और पहले पूछें।'),
]

/** Temple direction. */
export const DIRECTION_RULES: Bi[] = [
  bi('Give the direction the deity faces (east-, north-, south- or west-facing murti), not a temple in that direction from the house — they will only keep searching maps.', 'देवता का मुख किस दिशा में है वह बताएं (पूर्व, उत्तर, दक्षिण या पश्चिम मुखी मूर्ति), घर से उस दिशा का मंदिर नहीं — वे बस नक्शे में ढूंढते रह जाएंगे।'),
  bi('Use only the four directions. From the chart: lagna = east, 7th = west, 4th = north, 10th = south. A planet in the house gives a direction too, but it may be a corner (south-west, agneya, ishan) that is hard to find.', 'केवल चार दिशाएं लें। कुंडली से: लग्न = पूर्व, 7वां = पश्चिम, 4था = उत्तर, 10वां = दक्षिण। भाव में बैठा ग्रह भी दिशा देता है, पर वह कोण हो सकता है (नैऋत्य, आग्नेय, ईशान) जो ढूंढना कठिन है।'),
  bi('When nothing is clear, take the lagna\'s direction: east.', 'जब कुछ स्पष्ट न हो, लग्न की दिशा लें: पूर्व।'),
]

/** Mangal matching and the Venus–Rahu yoga. */
export const MATCH_RULES: Bi[] = [
  bi('A manglik is balanced by Saturn or Rahu in the other chart — in the lagna, 12th or 6th: e.g. Rahu in the boy\'s 6th, or Saturn in his lagna, wherever the girl\'s Mars sits (1, 4, 7, 8, 12). The same holds the other way round.', 'मांगलिक का संतुलन दूसरी कुंडली में शनि या राहु से — लग्न, 12वें या 6ठे में: जैसे लड़के के 6ठे में राहु, या उसके लग्न में शनि, लड़की का मंगल कहीं भी हो (1, 4, 7, 8, 12)। उल्टा भी यही नियम।'),
  bi('Over 28 — today even 26–27 — there is no need to check Mars: manglik dosha is about maturity, a short temper and fights that end in divorce.', '28 के ऊपर — आज 26–27 भी — मंगल देखने की जरूरत नहीं: मांगलिक दोष परिपक्वता, छोटे गुस्से और तलाक तक जाने वाले झगड़ों का है।'),
  bi('A very strong manglik (read Mars in the 8th) can mean the death of the husband or wife within seven years; another yoga, from the Sun, shows the father-in-law or father dying within seven years — even before the wedding.', 'बहुत तीव्र मांगलिक (8वें का मंगल देखें) पति या पत्नी की सात साल में मृत्यु दिखा सकता है; सूर्य से बनने वाला दूसरा योग ससुर या पिता की सात साल में मृत्यु दिखाता है — विवाह से पहले भी।'),
  bi('Never ask about a death directly: ask "how is your father\'s health?"', 'मृत्यु के बारे में सीधे कभी न पूछें: पूछें "पिताजी की तबीयत कैसी है?"'),
  bi('Venus–Rahu shows up in a rapist\'s chart and in a billionaire\'s; the rest of the chart decides which. In Capricorn it is good; in Gemini it makes a person obsessive who does not show it.', 'शुक्र–राहु बलात्कारी की कुंडली में भी मिलेगा और अरबपति की में भी; बाकी कुंडली तय करती है कौन-सा। मकर में अच्छा; मिथुन में व्यक्ति को जुनूनी बनाता है जो दिखाता नहीं।'),
  bi('For a girl with Venus–Rahu in a Capricorn 7th and Mars with Ketu in the lagna: marry her to a Saturn, Rahu or Jupiter chart — e.g. a boy with Saturn in Cancer, falling on her lagna.', 'जिस लड़की के मकर 7वें में शुक्र–राहु और लग्न में मंगल–केतु हो: उसका विवाह शनि, राहु या गुरु प्रधान कुंडली से करें — जैसे लड़के का शनि कर्क में, जो उसके लग्न पर पड़े।'),
]

/** Peepal, Mool shanti, havan and lending — from class answers. */
export const PRACTICE_NOTES: Bi[] = [
  bi('Peepal: the 33 crore devatas live in it, and so do ghosts, pishachas, yakshas and gandharvas; it also gives the most oxygen. A lamp under it in the evening on Amavasya, with dakshina to a Brahmin, is a common remedy; the time depends on what you are doing. Panjiri at its roots for the ants. It can come in the remedy of any planet and in pitru dosha.', 'पीपल: इसमें 33 कोटि देवताओं का वास है, और भूत, पिशाच, यक्ष, गंधर्वों का भी; यह सबसे अधिक ऑक्सीजन भी देता है। अमावस्या की शाम इसके नीचे दीपक, ब्राह्मण को दक्षिणा के साथ, आम उपाय है; समय इस पर निर्भर कि आप क्या कर रहे हैं। जड़ में चींटियों के लिए पंजीरी। किसी भी ग्रह के उपाय और पितृ दोष में आ सकता है।'),
  bi('Alum on a betel leaf buried at a peepal\'s root (a social-media remedy) only kills the tree — put alum at the root of any potted plant and it dies.', 'पान के पत्ते पर फिटकरी पीपल की जड़ में दबाना (सोशल मीडिया का उपाय) केवल पेड़ को मारता है — किसी भी गमले के पौधे की जड़ में फिटकरी डालें, पौधा मर जाता है।'),
  bi('Never nurture a peepal that has grown in your house wall: either the house survives or the peepal. (Notes.)', 'घर की दीवार में उगे पीपल को कभी न पालें: या तो घर बचेगा या पीपल। (नोट्स)'),
  bi('Mool shanti: a child born in Mool should have it within 27 days; if missed, it can be done later, but only when the Moon is again in the birth nakshatra (and in the birth month). Until then work keeps getting stuck, and the father is affected too.', 'मूल शांति: मूल में जन्मे बच्चे की 27 दिन में होनी चाहिए; छूट जाए तो बाद में, पर केवल जब चंद्र फिर जन्म नक्षत्र में हो (और जन्म के मास में)। तब तक काम अटकते रहते हैं, और पिता पर भी असर आता है।'),
  bi('A small havan kund, the size of a bowl with a handle, is fine at home for 11, 21 or 51 ahutis — a daily Gayatri havan, say. The kund must match the scale of the havan. (Notes.)', 'घर में कटोरी जितना, हत्थे वाला छोटा हवन कुंड 11, 21 या 51 आहुतियों के लिए ठीक है — जैसे रोज का गायत्री हवन। कुंड हवन के अनुसार होना चाहिए। (नोट्स)'),
  bi('Jupiter, Mars or Rahu in the 6th all make Lakshmi yogas — for the person you lend to. Such a person should not lend: the money does not come back. Rahu in the 6th also makes it hard to get money back.', '6ठे में गुरु, मंगल या राहु सब लक्ष्मी योग बनाते हैं — उसके लिए जिसे आप उधार देते हैं। ऐसे व्यक्ति को उधार नहीं देना चाहिए: पैसा लौटता नहीं। 6ठे का राहु भी पैसा वापस लेना कठिन करता है।'),
  bi('Gauri–Shankar has a common mantra; otherwise worship Shiva with a tied knot (gathbandhan).', 'गौरी–शंकर का साझा मंत्र है; नहीं तो गठबंधन करके शिव पूजा करें।'),
  bi('Ketu in Magha (several planets there): the Pitrs\' unfinished karma — building things for the family and not enjoying them; the throne. Serving a lame or disabled person (food, or money for food) and darshan on the way help.', 'मघा में केतु (कई ग्रह वहां): पितरों के अधूरे कर्म — परिवार के लिए बनाकर छोड़ देना, उसका आनंद न ले पाना; सिंहासन। किसी लंगड़े या दिव्यांग व्यक्ति की सेवा (भोजन, या भोजन के लिए पैसा) और रास्ते के मंदिर के दर्शन मदद करते हैं।'),
  bi('Keep your room clean and ordered.', 'अपना कमरा साफ और व्यवस्थित रखें।'),
  bi('On a prashna, the lagna is the person asking and the Moon the question in their mind; never read a prashna from the arudha lagna. "Will my position stay?" — the 5th house, its lord and the Moon. Colleagues and team: the 3rd and the 5th, with Saturn.', 'प्रश्न में लग्न पूछने वाला और चंद्र उसके मन का प्रश्न; प्रश्न को कभी आरूढ़ लग्न से न पढ़ें। "पद बना रहेगा?" — 5वां भाव, उसका स्वामी और चंद्र। सहकर्मी और टीम: 3रा और 5वां, शनि के साथ।'),
]

/** From the notes of the shrap class (not in the recordings). */
export interface DoshaKb { id: DoshaId; name: Bi; looks: Bi; effects: Bi; remedies: Bi }
export const DOSHA_KB: DoshaKb[] = [
  { id: 'pitru', name: bi('Pitru dosha', 'पितृ दोष'), looks: bi('The Sun, the 9th house and its lord: Sun debilitated, combust or on the Rahu–Ketu axis (Surya–Rahu grahan yoga); a malefic 9th; the 9th lord afflicted by Rahu, Ketu or Saturn — repeated in D9.', 'सूर्य, 9वां भाव और उसका स्वामी: सूर्य नीच, अस्त या राहु–केतु अक्ष पर (सूर्य–राहु ग्रहण योग); पाप ग्रहों से भरा 9वां; नवमेश राहु, केतु या शनि से पीड़ित — D9 में दोहराया।'), effects: bi('Work starts and breaks; no support from the father; fortune opens very late; trouble with children; everything slow.', 'काम शुरू होकर टूटता; पिता का साथ नहीं; भाग्य बहुत देर से खुलता; संतान की परेशानी; सब धीमा।'), remedies: bi('Pitru Gayatri; tarpan on Amavasya or in Pitru Paksha (Gaya most powerful; Ujjain, Badrinath, the pond at Hastinapur); Surya arghya daily; Surya Gayatri, Gayatri. Until tarpan can be arranged: Pitru Gayatri with Surya worship.', 'पितृ गायत्री; अमावस्या या पितृ पक्ष में तर्पण (गया सबसे प्रबल; उज्जैन, बद्रीनाथ, हस्तिनापुर का कुंड); रोज सूर्य अर्घ्य; सूर्य गायत्री, गायत्री। तर्पण की व्यवस्था तक: पितृ गायत्री और सूर्य उपासना।') },
  { id: 'matru', name: bi('Matru dosha', 'मातृ दोष'), looks: bi('The Moon, the 4th house and its lord: Moon debilitated, on the node axis or waning; the 4th lord debilitated or afflicted; malefics in or on the 4th.', 'चंद्र, 4था भाव और उसका स्वामी: चंद्र नीच, राहु–केतु अक्ष पर या कृष्ण पक्ष का; चतुर्थेश नीच या पीड़ित; 4थे में या उस पर पाप ग्रह।'), effects: bi('Emotional confusion, chronic low mood, no peace at home, repeated moves, the mother\'s poor health — often blamed on vastu.', 'भावनात्मक भ्रम, लगातार उदासी, घर में शांति नहीं, बार-बार घर बदलना, माता का खराब स्वास्थ्य — अक्सर वास्तु पर डाल दिया जाता है।'), remedies: bi('Durga Saptashati; Shiva abhishek; seva at old-age homes or widow ashrams; tarpan for the female ancestors too — especially if the 5th is involved.', 'दुर्गा सप्तशती; शिव अभिषेक; वृद्धाश्रम या विधवा आश्रम में सेवा; स्त्री पितरों का भी तर्पण — खासकर 5वां जुड़ा हो तो।') },
  { id: 'sarpa', name: bi('Sarpa dosha', 'सर्प दोष'), looks: bi('Rahu in the 5th, the 5th lord afflicted by Rahu, confirmed by the 5th house of D7. Not the commercial "kaal sarp" with its thousands of variants, which every second chart would fit.', '5वें में राहु, पंचमेश राहु से पीड़ित, D7 के 5वें भाव से पुष्टि। व्यावसायिक "काल सर्प" नहीं, जिसके हजारों प्रकार हर दूसरी कुंडली पर बैठ जाते हैं।'), effects: bi('Miscarriages, children\'s health, the line not continuing, in severe cases children not surviving; snake dreams; unexplained fear.', 'गर्भपात, बच्चों का स्वास्थ्य, वंश न बढ़ना, गंभीर में बच्चे न बचना; सांप के सपने; बेवजह डर।'), remedies: bi('Nag Panchami puja; Mahamrityunjaya japa; Rudrabhishek; Anant Nag puja. Place: Sati Vat in Ujjain (the class: that is the place for it), Gaya, Badrinath.', 'नाग पंचमी पूजा; महामृत्युंजय जप; रुद्राभिषेक; अनंत नाग पूजा। स्थान: उज्जैन में सती वट (कक्षा: इसका स्थान वही है), गया, बद्रीनाथ।') },
  { id: 'guru', name: bi('Guru dosha', 'गुरु दोष'), looks: bi('Jupiter badly afflicted or with Rahu; the 5th afflicted; the 9th lord weak — in D1 and the vargas.', 'गुरु बहुत पीड़ित या राहु के साथ; 5वां पीड़ित; नवमेश कमजोर — D1 और वर्गों में।'), effects: bi('Breaks in education, clashes with teachers, no true guru, wrong guidance again and again, knowledge without respect.', 'पढ़ाई में रुकावट, शिक्षकों से टकराव, सच्चा गुरु नहीं, बार-बार गलत मार्गदर्शन, ज्ञान है पर सम्मान नहीं।'), remedies: bi('Water and tend a peepal; serve a true teacher; Shiva or Rudra abhishek on Thursdays; take a guru mantra from an authentic teacher.', 'पीपल में जल और उसकी देखभाल; सच्चे शिक्षक की सेवा; गुरुवार को शिव या रुद्र अभिषेक; प्रामाणिक गुरु से गुरु मंत्र।') },
  { id: 'brahmin', name: bi('Brahmin dosha', 'ब्राह्मण दोष'), looks: bi('As guru dosha, with the Sun read alongside Jupiter and the 9th; listed separately in Nadi texts.', 'गुरु दोष जैसा, गुरु और 9वें के साथ सूर्य भी देखें; नाड़ी ग्रंथों में अलग लिखा।'), effects: bi('As guru dosha.', 'गुरु दोष जैसा।'), remedies: bi('As guru dosha.', 'गुरु दोष जैसे।') },
  { id: 'stri', name: bi('Stri / Kanya dosha', 'स्त्री / कन्या दोष'), looks: bi('Venus badly afflicted, with Rahu — in D1, confirmed in the vargas.', 'शुक्र बहुत पीड़ित, राहु के साथ — D1 में, वर्गों से पुष्टि।'), effects: bi('Broken engagements or marriages, no marriage at all, endless disputes involving women.', 'टूटी सगाई या विवाह, विवाह ही नहीं, स्त्रियों से जुड़े अंतहीन विवाद।'), remedies: bi('Kanya pujan — girls under 12: feed them properly, give clothes or gifts; respect every woman in your life.', 'कन्या पूजन — 12 वर्ष से छोटी कन्याएं: ठीक से भोजन, वस्त्र या उपहार; जीवन की हर स्त्री का सम्मान।') },
]

export const DOSHA_NOTES: Bi[] = [
  bi('BPHS names only pitru and sarpa dosha; the others come from Nadi and other texts. The teacher: the main shraps are really two or three — pitru, sarpa and the mother\'s; beyond that one can find a "dosha" for every planet, which is what others have done.', 'बृहत् पाराशर में केवल पितृ और सर्प दोष; बाकी नाड़ी और अन्य ग्रंथों से। शिक्षक: मुख्य श्राप असल में दो-तीन हैं — पितृ, सर्प और मातृ; उसके आगे हर ग्रह का "दोष" निकाला जा सकता है, जो दूसरों ने किया है।'),
  bi('D1 must show it first; the vargas only confirm. A dosha seen in a child\'s chart is checked in the parents\' charts.', 'पहले D1 में दिखना चाहिए; वर्ग केवल पुष्टि करते हैं। बच्चे की कुंडली में दिखा दोष माता-पिता की कुंडली में जांचा जाता है।'),
  bi('Tarpan follows the tithi: in a hurry, Amavasya; otherwise wait for Pitru Paksha.', 'तर्पण तिथि से होता है: जल्दी हो तो अमावस्या; नहीं तो पितृ पक्ष।'),
]

/** From the notes: summary table of key remedies (weak planets and problems). Some rows are not said this way in the recordings. */
export const NOTES_SUMMARY: { problem: Bi; deity: Bi; mantra: Bi; duration: Bi }[] = [
  { problem: bi('Weak Sun / authority', 'कमजोर सूर्य / अधिकार'), deity: bi('Surya + Vishnu / Ram', 'सूर्य + विष्णु / राम'), mantra: bi('Aditya Hridaya', 'आदित्य हृदय'), duration: bi('40–90 days', '40–90 दिन') },
  { problem: bi('Weak Moon', 'कमजोर चंद्र'), deity: bi('Shiva + Devi', 'शिव + देवी'), mantra: bi('—', '—'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Weak Mars', 'कमजोर मंगल'), deity: bi('Hanuman', 'हनुमान'), mantra: bi('—', '—'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Weak Mercury', 'कमजोर बुध'), deity: bi('Vishnu + Ganesha', 'विष्णु + गणेश'), mantra: bi('—', '—'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Weak Jupiter', 'कमजोर गुरु'), deity: bi('Vishnu', 'विष्णु'), mantra: bi('Vishnu Sahasranama', 'विष्णु सहस्रनाम'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Weak Venus', 'कमजोर शुक्र'), deity: bi('Lakshmi', 'लक्ष्मी'), mantra: bi('Sri Suktam', 'श्री सूक्त'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Weak Saturn', 'कमजोर शनि'), deity: bi('Shani Dev', 'शनि देव'), mantra: bi('—', '—'), duration: bi('Lifelong (behaviour)', 'जीवन भर (व्यवहार)') },
  { problem: bi('Weak Rahu', 'कमजोर राहु'), deity: bi('Shiva + Bhairav', 'शिव + भैरव'), mantra: bi('—', '—'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Weak Ketu', 'कमजोर केतु'), deity: bi('Ganesha', 'गणेश'), mantra: bi('Ganapati Atharvashirsha', 'गणपति अथर्वशीर्ष'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Money in general', 'धन सामान्य'), deity: bi('Lakshmi', 'लक्ष्मी'), mantra: bi('Sri Suktam + Mahalakshmi mantra', 'श्री सूक्त + महालक्ष्मी मंत्र'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Money not staying', 'धन टिकता नहीं'), deity: bi('Vishnu', 'विष्णु'), mantra: bi('Vishnu Sahasranama', 'विष्णु सहस्रनाम'), duration: bi('1 year', '1 वर्ष') },
  { problem: bi('Business stagnant', 'व्यापार ठप'), deity: bi('Ganesha', 'गणेश'), mantra: bi('Om Gam Ganapataye Namah', 'ॐ गं गणपतये नमः'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Heavy debt', 'भारी कर्ज'), deity: bi('Shiva', 'शिव'), mantra: bi('Rina Mochaka Mangala Stotra', 'ऋणमोचक मंगल स्तोत्र'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Court case', 'कोर्ट केस'), deity: bi('Bagalamukhi', 'बगलामुखी'), mantra: bi('Devi worship', 'देवी उपासना'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Property dispute', 'संपत्ति विवाद'), deity: bi('Varaha', 'वराह'), mantra: bi('Om Namo Bhagavate Varahaya', 'ॐ नमो भगवते वराहाय'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Illegal occupation', 'अवैध कब्जा'), deity: bi('Hanuman / Narasimha', 'हनुमान / नरसिंह'), mantra: bi('Narasimha mantra', 'नरसिंह मंत्र'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Marriage not happening', 'विवाह नहीं हो रहा'), deity: bi('Gauri–Shankar', 'गौरी–शंकर'), mantra: bi('Om Gauri Shankaraya Namah', 'ॐ गौरीशंकराय नमः'), duration: bi('90 days', '90 दिन') },
  { problem: bi('Very long marriage delay', 'विवाह में बहुत देरी'), deity: bi('Katyayani', 'कात्यायनी'), mantra: bi('Katyayani mantra', 'कात्यायनी मंत्र'), duration: bi('90 days', '90 दिन') },
  { problem: bi('Marital fights', 'दांपत्य कलह'), deity: bi('Vishnu', 'विष्णु'), mantra: bi('Vishnu Sahasranama', 'विष्णु सहस्रनाम'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Threat of divorce', 'तलाक का खतरा'), deity: bi('Durga / Hanuman', 'दुर्गा / हनुमान'), mantra: bi('Durga Saptashati', 'दुर्गा सप्तशती'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Career – authority', 'करियर – अधिकार'), deity: bi('Surya', 'सूर्य'), mantra: bi('Aditya Hridaya + Surya Namaskar', 'आदित्य हृदय + सूर्य नमस्कार'), duration: bi('90 days', '90 दिन') },
  { problem: bi('Career – blocked by fear', 'करियर – डर से रुका'), deity: bi('Hanuman', 'हनुमान'), mantra: bi('Hanuman Chalisa', 'हनुमान चालीसा'), duration: bi('40 days', '40 दिन') },
  { problem: bi('Career – no direction', 'करियर – दिशा नहीं'), deity: bi('Shiva', 'शिव'), mantra: bi('Rudrashtakam / abhishek', 'रुद्राष्टकम / अभिषेक'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Career – competition / election', 'करियर – प्रतियोगिता / चुनाव'), deity: bi('Bagalamukhi', 'बगलामुखी'), mantra: bi('Vijaya Sukta', 'विजय सूक्त'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Speech career', 'वाणी का करियर'), deity: bi('Saraswati', 'सरस्वती'), mantra: bi('Om Aim Saraswatyai Namah', 'ॐ ऐं सरस्वत्यै नमः'), duration: bi('40+ days', '40+ दिन') },
  { problem: bi('Health in general', 'स्वास्थ्य सामान्य'), deity: bi('Dhanvantari', 'धन्वंतरि'), mantra: bi('Dhanvantari mantra', 'धन्वंतरि मंत्र'), duration: bi('40 days', '40 दिन') },
  { problem: bi('Chronic disease', 'पुराना रोग'), deity: bi('Shiva', 'शिव'), mantra: bi('Mahamrityunjaya', 'महामृत्युंजय'), duration: bi('Extended', 'लंबी अवधि') },
  { problem: bi('ICU / near death', 'आईसीयू / मृत्यु के निकट'), deity: bi('—', '—'), mantra: bi('Mritasanjivani stotra', 'मृतसंजीवनी स्तोत्र'), duration: bi('5 days', '5 दिन') },
  { problem: bi("Child's exam", 'बच्चे की परीक्षा'), deity: bi('By the chart', 'कुंडली अनुसार'), mantra: bi('Neel Saraswati', 'नील सरस्वती'), duration: bi('Exam period', 'परीक्षा के दिनों में') },
  { problem: bi('Bad dreams', 'बुरे सपने'), deity: bi('Shiva', 'शिव'), mantra: bi('Own prayer', 'अपनी प्रार्थना'), duration: bi('Once', 'एक बार') },
]

/** From the notes: snake dreams. */
export const SNAKE_DREAMS: Bi[] = [
  bi('A snake dream is not sarpa dosha by itself: it is the ancestors communicating — thinking of you, reminding you of a forgotten promise, wanting a task done, or angry over an unpaid debt.', 'सांप का सपना अपने आप में सर्प दोष नहीं: यह पितरों का संदेश है — वे आपको याद कर रहे हैं, भूला वादा याद दिला रहे हैं, कोई काम करवाना चाहते हैं, या अधूरे ऋण से नाराज हैं।'),
  bi('A white snake is the ancestors\' blessing; bitten by a white snake — a big financial gain is coming. A black snake may be a malefic influence.', 'सफेद सांप पितरों का आशीर्वाद है; सफेद सांप काटे — बड़ा धन लाभ आने वाला है। काला सांप पाप प्रभाव हो सकता है।'),
]

/** From the notes: addiction. */
export const ADDICTION: Bi[] = [
  bi('Four main houses: the 12th (escape), 5th (craving), 6th (habit), 8th (secrecy, obsession, self-destruction); then the 2nd (what enters the mouth), 9th (morals) and 11th (desire).', 'चार मुख्य भाव: 12वां (पलायन), 5वां (लालसा), 6ठा (आदत), 8वां (गोपनीयता, जुनून, आत्म-विनाश); फिर 2रा (जो मुंह में जाता है), 9वां (नैतिकता) और 11वां (इच्छा)।'),
  bi('Rahu is the main addiction planet (intoxicants, smoke, obsession). Moon: emotional comfort. Venus: alcohol, luxury, sex. Saturn: long habits, fear — the hardest to break. Mercury: gaming, apps, trading, gambling. Mars: violence when intoxicated. Afflicted Jupiter: excess.', 'राहु मुख्य नशे का ग्रह (नशीले पदार्थ, धुआं, जुनून)। चंद्र: भावनात्मक सहारा। शुक्र: शराब, विलास, काम। शनि: लंबी आदतें, डर — छुड़ाना सबसे कठिन। बुध: गेमिंग, ऐप, ट्रेडिंग, जुआ। मंगल: नशे में हिंसा। पीड़ित गुरु: अति।'),
  bi('Rahu–Venus: very high desires, alcohol, living above one\'s means. Rahu–Mercury: gaming, internet, dating apps, day trading. Rahu–Mars: the most dangerous when intoxicated. Rahu–Saturn (Capricorn): almost impossible to break — only self-discipline works.', 'राहु–शुक्र: बहुत ऊंची इच्छाएं, शराब, हैसियत से ऊपर का जीवन। राहु–बुध: गेमिंग, इंटरनेट, डेटिंग ऐप, डे ट्रेडिंग। राहु–मंगल: नशे में सबसे खतरनाक। राहु–शनि (मकर): छुड़ाना लगभग असंभव — केवल आत्म-अनुशासन काम करता है।'),
  bi('It switches on in Rahu dasha nearly always, or in Venus, Saturn or Mercury dasha by type. Check D9 and D30. Children and adults follow the same frame — only the form changes.', 'यह लगभग हमेशा राहु दशा में, या प्रकार से शुक्र, शनि या बुध दशा में सक्रिय होता है। D9 और D30 देखें। बच्चे और बड़े एक ही ढांचे पर — केवल रूप बदलता है।'),
  bi('Remedy the planet behind it — a Rahu remedy nearly always; Bhairav, Shiva or Hanuman by the dasha lord. The parent or spouse does it, not the addict.', 'जिस ग्रह से है उसका उपाय — राहु का लगभग हमेशा; दशा स्वामी के अनुसार भैरव, शिव या हनुमान। उपाय माता-पिता या जीवनसाथी करें, नशा करने वाला नहीं।'),
  bi('A child who cannot focus: Neel Saraswati — for focus, study and leaving bad company. In a dasha of the 1st, 11th, 3rd or 12th house the mind will be elsewhere anyway.', 'ध्यान न लगने वाला बच्चा: नील सरस्वती — ध्यान, पढ़ाई और गलत संगत छुड़ाने के लिए। 1, 11, 3 या 12 भाव की दशा में मन वैसे भी कहीं और रहेगा।'),
]

// ── Chart-driven checks ─────────────────────────────────────

export interface WorkbenchProblemArea { id: ProblemAreaId; title: string; check: string[]; rows: { problem: string; deity: string; remedy: string }[]; notes: string[] }
export interface WorkbenchHouseDays { house: number; basis: string; days: number[] }
export interface WorkbenchDosha { id: DoshaId; name: string; level: DoshaLevel; signs: string[]; looks: string; effects: string; remedies: string }

export interface WorkbenchProblems {
  areas: WorkbenchProblemArea[]
  days: WorkbenchHouseDays[]
  jupiter: { weak: boolean; why: string[]; note: string }
  lending: string | null
  doshas: WorkbenchDosha[]
  doshaNotes: string[]
  giving: string[]
  direction: string[]
  match: string[]
  practice: string[]
  snakeDreams: string[]
  addiction: string[]
  summary: { problem: string; deity: string; mantra: string; duration: string }[]
}

const odd = (n: number) => (n % 2 === 0 ? n + 1 : n)

function houseDays(ctx: ChartCtx, h: number): WorkbenchHouseDays {
  const { t, gName, hi } = ctx
  const occ = ctx.occupants(h)
  if (occ.length) {
    const parts = occ.map(id => ({ id, n: (ctx.grahas.get(id)?.nakshatraIndex ?? 0) + 1 }))
    return {
      house: h,
      basis: parts.map(p => fill(t(bi('{p} in nakshatra {n} × {h}', '{p} नक्षत्र {n} × {h}')), { p: gName(p.id), n: p.n, h })).join('; '),
      days: parts.map(p => odd(p.n * h)),
    }
  }
  const lord = ctx.lordOf(h)
  const lh = ctx.house(lord)
  const ln = (ctx.grahas.get(lord)?.nakshatraIndex ?? 0) + 1
  return {
    house: h,
    basis: fill(t(bi('Empty; lord {p} in the {lh} house × {h}, or its nakshatra {n} × {h}', 'खाली; स्वामी {p} {lh} भाव में × {h}, या उसका नक्षत्र {n} × {h}')), { p: gName(lord), lh: ORD(lh, hi), n: ln, h }),
    days: [odd(lh * h), odd(ln * h)],
  }
}

export function buildProblemDesk(ctx: ChartCtx): WorkbenchProblems {
  const { t, gName, chart } = ctx
  const g = (id: RemedyGraha) => ctx.grahas.get(id)
  const sameSign = (a: RemedyGraha, b: RemedyGraha) => Boolean(g(a) && g(b) && g(a)!.rashi === g(b)!.rashi)
  const onAxis = (id: RemedyGraha) => sameSign(id, 'Ra') || sameSign(id, 'Ke')
  const heavy = (h: number) => {
    const occ = ctx.occupants(h).filter(p => p === 'Sa' || p === 'Ra' || p === 'Ke')
    const sa = g('Sa')
    if (sa && aspectsSign('Sa', sa.rashi, ctx.signOfHouse(h)) && !occ.includes('Sa')) occ.push('Sa')
    return occ
  }
  const lordHit = (h: number): string | null => {
    const l = ctx.lordOf(h)
    const lg = g(l)
    if (!lg) return null
    if (lg.dignity === 'debilitated') return fill(t(bi('{h} lord {p} debilitated', '{h} भाव का स्वामी {p} नीच')), { h: ORD(h, ctx.hi), p: gName(l) })
    const w = (['Ra', 'Ke', 'Sa'] as RemedyGraha[]).filter(m => m !== l && sameSign(l, m))
    if (w.length) return fill(t(bi('{h} lord {p} with {m}', '{h} भाव का स्वामी {p} {m} के साथ')), { h: ORD(h, ctx.hi), p: gName(l), m: w.map(gName).join(', ') })
    return null
  }
  const heavyNote = (h: number) => {
    const m = heavy(h)
    return m.length ? fill(t(bi('{m} on the {h} house', '{h} भाव पर {m}')), { m: m.map(gName).join(', '), h: ORD(h, ctx.hi) }) : null
  }

  const d9 = (chart.vargas?.D9 ?? chart.vargas?.d9 ?? []) as GrahaData[]
  const d9Of = (id: string) => d9.find(x => x.id === id)
  const d7 = (chart.vargas?.D7 ?? chart.vargas?.d7 ?? []) as GrahaData[]
  const d7Lagna = chart.vargaLagnas?.D7

  const signs: Record<DoshaId, string[]> = { pitru: [], matru: [], sarpa: [], guru: [], brahmin: [], stri: [] }
  const push = (id: DoshaId, s: string | null) => { if (s) signs[id].push(s) }

  // Pitru
  const su = g('Su')
  if (su?.dignity === 'debilitated') push('pitru', t(bi('Sun debilitated', 'सूर्य नीच')))
  if (onAxis('Su')) push('pitru', t(bi('Sun on the Rahu–Ketu axis (grahan yoga)', 'सूर्य राहु–केतु अक्ष पर (ग्रहण योग)')))
  push('pitru', heavyNote(9))
  push('pitru', lordHit(9))
  const su9 = d9Of('Su')
  if (su9 && signs.pitru.length && (d9.some(x => (x.id === 'Ra' || x.id === 'Ke') && x.rashi === su9.rashi) || su9.rashi === 7)) push('pitru', t(bi('Repeats in D9: Sun afflicted there too', 'D9 में दोहराया: वहां भी सूर्य पीड़ित')))
  // Matru
  const mo = g('Mo')
  if (mo?.dignity === 'debilitated') push('matru', t(bi('Moon debilitated', 'चंद्र नीच')))
  if (onAxis('Mo')) push('matru', t(bi('Moon on the Rahu–Ketu axis', 'चंद्र राहु–केतु अक्ष पर')))
  push('matru', heavyNote(4))
  push('matru', lordHit(4))
  if (mo && su && signs.matru.length) {
    const elong = (((mo.lonSidereal - su.lonSidereal) % 360) + 360) % 360
    if (elong > 180) push('matru', t(bi('Born in the waning fortnight (Krishna paksha)', 'कृष्ण पक्ष में जन्म')))
  }
  // Sarpa
  if (ctx.house('Ra') === 5) push('sarpa', t(bi('Rahu in the 5th', '5वें में राहु')))
  const l5 = ctx.lordOf(5)
  if (l5 !== 'Ra' && sameSign(l5, 'Ra')) push('sarpa', fill(t(bi('5th lord {p} with Rahu', 'पंचमेश {p} राहु के साथ')), { p: gName(l5) }))
  const ra7 = d7.find(x => x.id === 'Ra')
  if (signs.sarpa.length && ra7 && d7Lagna && houseOf(ra7.rashi, d7Lagna) === 5) push('sarpa', t(bi('Confirmed in D7: Rahu in its 5th', 'D7 से पुष्टि: उसके 5वें में राहु')))
  // Guru
  const ju = g('Ju')
  if (onAxis('Ju')) push('guru', t(bi('Jupiter with Rahu or Ketu', 'गुरु राहु या केतु के साथ')))
  if (ju?.dignity === 'debilitated') push('guru', t(bi('Jupiter debilitated', 'गुरु नीच')))
  if (signs.guru.length) { push('guru', heavyNote(5)); push('guru', lordHit(9)) }
  // Brahmin = guru + Sun
  if (signs.guru.length && (su?.dignity === 'debilitated' || onAxis('Su'))) signs.brahmin.push(...signs.guru, t(bi('Sun afflicted as well', 'सूर्य भी पीड़ित')))
  // Stri
  const ve = g('Ve')
  if (sameSign('Ve', 'Ra')) push('stri', t(bi('Venus with Rahu', 'शुक्र राहु के साथ')))
  if (ve?.dignity === 'debilitated') push('stri', t(bi('Venus debilitated', 'शुक्र नीच')))
  if (ve?.isCombust && signs.stri.length) push('stri', t(bi('Venus combust', 'शुक्र अस्त')))

  const doshas: WorkbenchDosha[] = DOSHA_KB.map(d => {
    const s = signs[d.id]
    const level: DoshaLevel = s.length >= 2 ? 'likely' : s.length === 1 ? 'hint' : 'clear'
    return { id: d.id, name: t(d.name), level, signs: s, looks: t(d.looks), effects: t(d.effects), remedies: t(d.remedies) }
  })

  // Jupiter's hold on blessings
  const why: string[] = []
  if (ju) {
    const jh = ctx.house('Ju')
    if (DUSTHANA.has(jh)) why.push(fill(t(bi('In the {h} house', '{h} भाव में')), { h: ORD(jh, ctx.hi) }))
    if (ju.dignity === 'debilitated') why.push(t(bi('Debilitated', 'नीच')))
    if (ju.isRetro) why.push(t(bi('Retrograde', 'वक्री')))
    if (ju.isCombust) why.push(t(bi('Combust', 'अस्त')))
  }
  const weak = why.length > 0
  const jupiter = {
    weak,
    why,
    note: weak
      ? t(bi('Blessings still come, but later or with more work: stretch a 40-day remedy to 108 days.', 'आशीर्वाद फिर भी आता है, पर देर से या अधिक मेहनत से: 40 दिन का उपाय 108 दिन करें।'))
      : t(bi('Jupiter is not held back: the usual 40 days are enough.', 'गुरु रुका नहीं है: सामान्य 40 दिन काफी हैं।')),
  }

  const six = ctx.occupants(6).filter(p => p === 'Ju' || p === 'Ma' || p === 'Ra')
  const lending = six.length
    ? fill(t(bi('{p} in the 6th makes a Lakshmi yoga for whoever borrows from this person — advise against lending: the money tends not to come back.', '6ठे में {p} उधार लेने वाले के लिए लक्ष्मी योग बनाता है — उधार न देने की सलाह दें: पैसा अक्सर लौटता नहीं।')), { p: six.map(gName).join(', ') })
    : null

  return {
    areas: PROBLEM_AREAS.map(a => ({
      id: a.id, title: t(a.title), check: a.check.map(t),
      rows: a.rows.map(r => ({ problem: t(r.problem), deity: t(r.deity), remedy: t(r.remedy) })),
      notes: a.notes.map(t),
    })),
    days: Array.from({ length: 12 }, (_, i) => houseDays(ctx, i + 1)),
    jupiter,
    lending,
    doshas,
    doshaNotes: DOSHA_NOTES.map(t),
    giving: REMEDY_GIVING.map(t),
    direction: DIRECTION_RULES.map(t),
    match: MATCH_RULES.map(t),
    practice: PRACTICE_NOTES.map(t),
    snakeDreams: SNAKE_DREAMS.map(t),
    addiction: ADDICTION.map(t),
    summary: NOTES_SUMMARY.map(r => ({ problem: t(r.problem), deity: t(r.deity), mantra: t(r.mantra), duration: t(r.duration) })),
  }
}
