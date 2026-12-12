// ─────────────────────────────────────────────────────────────
//  src/lib/engine/remedyWorkbench/upay.ts
//  Roots, baths and daan for the nine grahas, Ganesha forms by
//  purpose, the Holika remedy, remedy areas, how to hand a remedy to
//  a client, the nadi count and the kinds of shrap.
//  The mantra texts themselves live in texts.ts.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { REMEDY_GRAHAS, bi, type Bi, type RemedyGraha } from '@/lib/engine/remedyWorkbench/knowledge'

export interface WorkbenchUpayRow { id: RemedyGraha; planet: string; root: string; daan: string; when: string }

export interface WorkbenchUpay {
  rows: WorkbenchUpayRow[]
  rootRules: string[]
  baths: { planet: string; method: string }[]
  daanRules: string[]
}

export interface UpayKb { root: Bi; daan: Bi; when: Bi }

export const UPAY_KB: Record<RemedyGraha, UpayKb> = {
  Su: {
    root: bi('Bel (bilva) root', 'बेल की जड़'),
    daan: bi('Wheat, red cloth, jaggery, red flowers, red sandal, copper, kesar, cow ghee (ruby if you can)', 'गेहूं, लाल वस्त्र, गुड़, लाल फूल, लाल चंदन, तांबा, केसर, गाय का घी (हो सके तो माणिक)'),
    when: bi('Sunday morning before 10 am, to a Brahmin', 'रविवार प्रातः 10 बजे से पहले, ब्राह्मण को'),
  },
  Mo: {
    root: bi('Khirni root', 'खिरनी की जड़'),
    daan: bi('Rice in a bamboo vessel, camphor, pearl, white cloth, a cow or bull, silver, cow ghee, white flowers, mishri, curd, conch', 'बांस के पात्र में चावल, कपूर, मोती, सफेद वस्त्र, गाय या बैल, चांदी, गाय का घी, सफेद फूल, मिश्री, दही, शंख'),
    when: bi('Evening, to a Brahmin', 'शाम को, ब्राह्मण को'),
  },
  Ma: {
    root: bi('Anantmool', 'अनंतमूल'),
    daan: bi('Coral, wheat, red masoor, a red bull if you can, jaggery, gold, red cloth, kaner flowers — placed in a small copper bowl', 'मूंगा, गेहूं, लाल मसूर, सामर्थ्य हो तो लाल बैल, गुड़, सोना, लाल वस्त्र, कनेर के फूल — तांबे की छोटी कटोरी में रखकर'),
    when: bi('Tuesday morning before 10 am', 'मंगलवार प्रातः 10 बजे से पहले'),
  },
  Me: {
    root: bi('Vidhara root', 'विधारा की जड़'),
    daan: bi('Green moong with skin, green bangles, a green saree and full shringar, given to the head of a kinnar community at their colony — they bless with their own mantras. Or green fodder to cows.', 'छिलके वाली हरी मूंग, हरी चूड़ियां, हरी साड़ी और पूरी श्रृंगार सामग्री, किन्नर समाज की मुखिया को उनकी बस्ती में जाकर — वे अपने मंत्रों से आशीर्वाद देती हैं। या गाय को हरा चारा।'),
    when: bi('Wednesday', 'बुधवार'),
  },
  Ju: {
    root: bi('Haridra (turmeric) root, bharangi or banana root', 'हरिद्रा (हल्दी) की जड़, भारंगी या केले की जड़'),
    daan: bi('Sugar, turmeric, chana dal or a yellow grain, in yellow cloth; gold and pukhraj if you can', 'शक्कर, हल्दी, चने की दाल या पीला अनाज, पीले कपड़े में; सामर्थ्य हो तो सोना और पुखराज'),
    when: bi('Thursday morning before 10 am', 'गुरुवार प्रातः 10 बजे से पहले'),
  },
  Ve: {
    root: bi('Arand (castor) root — the teacher could not recall a second one', 'अरंड मूल — एक और जड़ी का नाम गुरुजी को याद नहीं आया'),
    daan: bi('Fine white (muslin-like) cloth, a white horse, a calf only with its cow, silver, gold, rice, itr, flowers, cow ghee, milk. Simplest: rice kheer to a Brahmin, or offer it to Shiva.', 'महीन सफेद (मलमल जैसा) कपड़ा, सफेद घोड़ा, बछड़ा केवल उसकी गाय के साथ, चांदी, सोना, चावल, इत्र, फूल, गाय का घी, दूध। सबसे सरल: ब्राह्मण को चावल की खीर, या शिव जी पर चढ़ाएं।'),
    when: bi('Friday morning before 10 am', 'शुक्रवार प्रातः 10 बजे से पहले'),
  },
  Sa: {
    root: bi('Hatha jodi', 'हत्था जोड़ी'),
    daan: bi('Black urad, oil, black til, kulthi, a buffalo, iron (neelam if you can) — in black or dark blue cloth', 'काली उड़द, तेल, काला तिल, कुलथी, भैंस, लोहा (सामर्थ्य हो तो नीलम) — काले या गहरे नीले कपड़े में'),
    when: bi('Saturday evening or night', 'शनिवार शाम या रात'),
  },
  Ra: {
    root: bi('White sandal root', 'सफेद चंदन की जड़'),
    daan: bi('Gomed (the recording sounds like "wheat"), a horse, blue cloth, a blanket, black til, oil, iron', 'गोमेद (रिकॉर्डिंग में "गेहूं" जैसा सुनाई देता है), घोड़ा, नीला कपड़ा, कंबल, काला तिल, तेल, लोहा'),
    when: bi('Wednesday evening or night', 'बुधवार शाम या रात'),
  },
  Ke: {
    root: bi('Ashwagandha root', 'अश्वगंधा की जड़'),
    daan: bi('Til, oil, a blanket, dark (black or dark blue) flowers, kasturi', 'तिल, तेल, कंबल, गहरे (काले या गहरे नीले) फूल, कस्तूरी'),
    when: bi('Evening or night (Wednesday or Saturday)', 'शाम या रात (बुधवार या शनिवार)'),
  },
}

export const ROOT_RULES: Bi[] = [
  bi('For someone who cannot take a gem: wear the planet\'s root, or bathe with its herbs.', 'जो रत्न नहीं ले सकता: ग्रह की जड़ पहने, या उसकी औषधियों से स्नान करे।'),
  bi('Buying from a shop: bathe before you go, and the day before mentally say the sankalp that invites the herb for your work.', 'दुकान से लेना: नहाकर जाएं, और एक दिन पहले मन में वह संकल्प मंत्र करें जो औषधि को अपने काम के लिए आमंत्रित करता है।'),
  bi('Taking it from the plant: the evening before, pray to the plant, invite it and say the sankalp; bring the root the next day. Digging, the moment it is cut, and plants tied to spirits or snakes each have their own mantra (see Mantra texts). Most people will just buy it.', 'पौधे से लेना: एक दिन पहले शाम को पौधे से प्रार्थना, आह्वान और संकल्प; अगले दिन जड़ लाएं। खोदने, कटने के समय और भूत-प्रेत या सर्प से जुड़े पौधों के अपने मंत्र हैं (मंत्र पाठ देखें)। अधिकतर लोग दुकान से ही लेंगे।'),
  bi('Wear it on the planet\'s day in its own hora, on the right arm, tied in cloth of the planet\'s colour or in a tabeez. Rahu and Ketu: Wednesday or Saturday.', 'ग्रह के दिन उसी की होरा में, दाहिनी भुजा पर, ग्रह के रंग के कपड़े में बांधकर या ताबीज में। राहु-केतु: बुधवार या शनिवार।'),
  bi('Keep it on as long as the work or the dasha lasts.', 'जब तक काम या दशा चले तब तक पहनें।'),
  bi('A havan uses the wood; wearing needs the root.', 'हवन में लकड़ी लगती है; पहनने के लिए जड़ चाहिए।'),
]

export const BATHS: { id: RemedyGraha; method: Bi }[] = [
  { id: 'Su', method: bi('Majeeth, cardamom, ajmod, kesar, mulethi and red lotus soaked overnight in a copper vessel, poured into the morning bath. Start on a Sunday, consecrate the water with the Surya mantra first and keep saying it while bathing. Daily, it slowly eases a debilitated, afflicted or enemy-sign Sun.', 'मजीठ, इलायची, अजमोद, केसर, मुलेठी और लाल कमल रात भर तांबे के बर्तन में भिगोकर सुबह नहाने के पानी में। रविवार से शुरू करें, पहले सूर्य मंत्र से जल अभिमंत्रित करें और नहाते समय जपते रहें। रोज करने से नीच, पीड़ित या शत्रु राशि का सूर्य धीरे-धीरे शांत होता है।') },
  { id: 'Su', method: bi('Or on Sundays only: bel root, devdaru, red flowers (hibiscus) and kesar boiled in water, added to the bath, with the Surya mantra before and during. (One more herb in the recording is unclear.)', 'या केवल रविवार को: बेल की जड़, देवदारु, लाल फूल (गुड़हल) और केसर पानी में उबालकर नहाने के पानी में, पहले और नहाते समय सूर्य मंत्र। (रिकॉर्डिंग में एक औषधि अस्पष्ट है।)') },
  { id: 'Mo', method: bi('Panchagavya — cow ghee, milk, urine, curd and dung in small amounts — with shankhpushpi, white lotus and sphatik in the water. This is the inner-purification bath given before janeu or on returning to the faith; hard for most people.', 'पंचगव्य — गाय का घी, दूध, गोमूत्र, दही और गोबर थोड़ी मात्रा में — शंखपुष्पी, सफेद कमल और स्फटिक के साथ। यह अंतः शुद्धि का स्नान है जो जनेऊ से पहले या धर्म में लौटने पर कराया जाता है; अधिकतर लोगों के लिए कठिन।') },
  { id: 'Mo', method: bi('Or on Monday: khirni root, white sandal and a seep (shell) — panchagavya still goes in.', 'या सोमवार को: खिरनी की जड़, सफेद चंदन और सीप — पंचगव्य फिर भी डलेगा।') },
]

export const DAAN_RULES: Bi[] = [
  bi('Always add dakshina; daan without dakshina is incomplete.', 'दक्षिणा हमेशा रखें; बिना दक्षिणा दान अधूरा।'),
  bi('Every ghee in these lists is cow ghee, never buffalo.', 'इन सूचियों का हर घी गाय का है, भैंस का नहीं।'),
  bi('Morning daan before 10 am; Moon in the evening; Saturn, Rahu and Ketu in the evening or at night.', 'प्रातः का दान 10 बजे से पहले; चंद्र का शाम को; शनि, राहु और केतु का शाम या रात को।'),
  bi('Gem substitutes (uparatna) exist for daan and wearing — check a book for each.', 'दान और धारण के लिए उपरत्न होते हैं — हर एक को पुस्तक से देखें।'),
  bi('Planets have baths of their own too; the Sun and Moon baths are given here.', 'ग्रहों के अपने स्नान भी होते हैं; यहां सूर्य और चंद्र के दिए हैं।'),
]

/** Ganesha forms by purpose — names and uses only. */
export const GANESHA_FORMS: Bi[] = [
  bi('The mantra, the dhyana and even the form change with the problem; know which you need.', 'मंत्र, ध्यान और रूप समस्या के साथ बदलते हैं; पता हो कि कौन-सा चाहिए।'),
  bi('To become strong in mantra: a Ganapati mantra for mantra siddhi. To get a task done: another Ganapati mantra.', 'मंत्र में सिद्धि के लिए: गणपति का मंत्र-सिद्धि मंत्र। काम करवाने के लिए: गणपति का दूसरा मंत्र।'),
  bi('Three dhyanas: the formless (Ajam nirvikalpam), the remover of all obstacles (Sarva-vighna-haram), and Shuklambaradharam.', 'तीन ध्यान: निराकार (अजं निर्विकल्पं), सर्व विघ्न हरं, और शुक्लांबरधरं।'),
  bi('Mohan form — when no one at work listens, neither boss nor colleagues: its own dhyana and mantra. Where a mantra says "amuk", put the person\'s name.', 'मोहन रूप — जब ऑफिस में कोई बात न सुने, न बॉस न सहकर्मी: उसका अपना ध्यान और मंत्र। जहां मंत्र में "अमुक" आए वहां व्यक्ति का नाम।'),
  bi('The sindoor-red fierce Ganapati — when enemies create great trouble or you are stuck in an adverse situation.', 'सिंदूरी उग्र गणपति — जब शत्रु बहुत परेशान करें या आप विपरीत स्थिति में फंसे हों।'),
  bi('Sankatnashan stotra (Narada, the 12 names): about two minutes; gives vidya, dhan, children and moksha. Or the Atharvashirsha — only 16 mantras.', 'संकटनाशन स्तोत्र (नारद, 12 नाम): लगभग दो मिनट; विद्या, धन, पुत्र और मोक्ष देता है। या अथर्वशीर्ष — केवल 16 मंत्र।'),
  bi('Shiva Tandava stotra is another of the strong ones.', 'शिव तांडव स्तोत्र भी प्रबल स्तोत्रों में है।'),
]

export const FESTIVAL_REMEDIES: Bi[] = [
  bi('Holika dahan with gomati chakra: take 3 gomati chakras to a burning Holika, meditate on Shiva, say your wish in your mind, drop them in, then walk 7 parikramas still meditating on Shiva. The wish must suit your level — not "make me Adani".', 'होलिका दहन पर गोमती चक्र: जलती होलिका पर 3 गोमती चक्र, शिव जी का ध्यान, मन में अपनी इच्छा, उन्हें होलिका में डालें, फिर शिव ध्यान करते हुए 7 परिक्रमा। इच्छा अपने स्तर की हो — "अडानी बना दो" नहीं।'),
  bi('Only a properly established Holika: its pole set at the start of Phalgun, wood gathered with puja the night before, and puja again before the muhurta. Today this is mostly in temples.', 'केवल विधि से स्थापित होलिका: फाल्गुन लगते ही डंडा स्थापित, एक रात पहले पूजा के साथ लकड़ियां, और मुहूर्त से पहले फिर पूजा। आजकल यह अधिकतर मंदिरों में होता है।'),
  bi('Gomati chakra comes from the sea — white, round, with a chakra mark. Sort them: keep the ones with a clear chakra and a good size.', 'गोमती चक्र समुद्र से मिलता है — सफेद, गोल, चक्र के निशान वाला। छांटें: साफ चक्र और अच्छे आकार वाले रखें।'),
]

export const REMEDY_AREAS: Bi[] = [
  bi('First check whether the yoga for the thing exists at all; then the related mantra, path and kriya — and what the person can and cannot do.', 'पहले देखें कि उस चीज का योग बन भी रहा है या नहीं; फिर उससे जुड़े मंत्र, पाठ और क्रिया — और व्यक्ति क्या कर सकता है, क्या नहीं।'),
  bi('Career: getting a job, disliking the job, a bad boss or colleagues, changing jobs, a sudden loss of job, when the next one comes.', 'करियर: नौकरी मिलना, नौकरी अच्छी न लगना, बॉस या सहकर्मी खराब, नौकरी बदलना, अचानक छूटना, अगली कब मिलेगी।'),
  bi('Relationships: parents, siblings, friends, partner, husband and wife, children and parents.', 'संबंध: माता-पिता, भाई-बहन, मित्र, प्रेमी, पति-पत्नी, बच्चे और माता-पिता।'),
  bi('Health: external (skin, allergy) and internal (organs). The Vedas give a remedy for every organ.', 'स्वास्थ्य: बाहरी (त्वचा, एलर्जी) और भीतरी (अंग)। वेदों में हर अंग का उपाय दिया है।'),
  bi('Finance: is the situation fixable at all; loans and debt; buying land, a house or a vehicle. For heavy debt, a Mars remedy works well whatever dasha is running.', 'धन: स्थिति सुधर सकती है या नहीं; लोन और कर्ज; जमीन, घर या वाहन लेना। भारी कर्ज में मंगल का उपाय अच्छा चलता है, दशा कोई भी हो।'),
  bi('Legal battles; children\'s studies and company; marriage.', 'कानूनी लड़ाई; बच्चों की पढ़ाई और संगत; विवाह।'),
  bi('Addiction: the parent or spouse does the remedy, not the addict.', 'नशा: उपाय माता-पिता या पति/पत्नी करें, नशा करने वाला नहीं।'),
  bi('From the notes: getting a job → the 10th house; poor finances → 2nd and 11th; buying a house or land → 4th; a vehicle → 4th and 3rd.', 'नोट्स से: नौकरी → 10वां भाव; कमजोर आर्थिक स्थिति → 2रा और 11वां; घर या जमीन → 4था; वाहन → 4था और 3रा।'),
]

/** From the notes: remedy kinds by effort. */
export const REMEDY_LADDER: Bi[] = [
  bi('Daan — easy', 'दान — सरल'),
  bi('Herbal bath — easy to medium', 'औषधि स्नान — सरल से मध्यम'),
  bi('Wearing a root — easy', 'जड़ धारण — सरल'),
  bi('Mantra japa — medium (daily)', 'मंत्र जप — मध्यम (रोज)'),
  bi('Path / stotra — medium to hard (needs Sanskrit)', 'पाठ / स्तोत्र — मध्यम से कठिन (संस्कृत चाहिए)'),
  bi('Havan / yagya — hard', 'हवन / यज्ञ — कठिन'),
]

/** Health cases from the class (no names or birth details). */
export const HEALTH_CASES: { who: Bi; problem: Bi; planets: Bi; dasha: Bi; outlook: Bi }[] = [
  { who: bi('Child, born 2016', 'बच्चा, जन्म 2016'), problem: bi('Urinary incontinence from the nerves (the signal to the brain fails; doctors agreed)', 'नसों से मूत्र असंयम (मस्तिष्क तक संकेत नहीं पहुंचता; डॉक्टर भी सहमत)'), planets: bi('Moon afflicted', 'चंद्र पीड़ित'), dasha: bi('Jupiter–Mars', 'गुरु–मंगल'), outlook: bi('Recovers by 2028–29', '2028–29 तक ठीक') },
  { who: bi('Child, born 2018', 'बच्चा, जन्म 2018'), problem: bi('Late speech, stammering', 'देर से बोलना, हकलाना'), planets: bi('Mercury with Rahu', 'बुध राहु के साथ'), dasha: bi('Jupiter–Venus', 'गुरु–शुक्र'), outlook: bi('Recovery in 2–2.5 years', '2–2.5 वर्ष में सुधार') },
  { who: bi('Child, born 2018', 'बच्चा, जन्म 2018'), problem: bi('Autism spectrum', 'ऑटिज्म'), planets: bi('Mercury alone; Moon', 'बुध अकेला; चंद्र'), dasha: bi('Venus–Jupiter', 'शुक्र–गुरु'), outlook: bi('A remedy can help a lot', 'उपाय से काफी मदद') },
  { who: bi('Woman, born 1986', 'महिला, जन्म 1986'), problem: bi('Mars dasha starting; spinal injury', 'मंगल दशा शुरू; रीढ़ की चोट'), planets: bi('Mars tied to the 6th, 8th and 3rd', 'मंगल 6, 8 और 3 से जुड़ा'), dasha: bi('Mars starting', 'मंगल आरंभ'), outlook: bi('2–2.5 years of intense energy', '2–2.5 वर्ष तीव्र ऊर्जा') },
  { who: bi('Woman, born 1978', 'महिला, जन्म 1978'), problem: bi('Unmarried, health issues', 'अविवाहित, स्वास्थ्य समस्याएं'), planets: bi('Venus / 7th lord afflicted', 'शुक्र / सप्तमेश पीड़ित'), dasha: bi('Venus–Mercury', 'शुक्र–बुध'), outlook: bi('Advised not to marry', 'विवाह न करने की सलाह') },
]

/** The 108-day vow given for a child's health remedy. */
export const SANKALPA_RULES: Bi[] = [
  bi('Take the vow for 108 days without a break, in the morning (temples open by 5:30–5:45 am). Once you fix the time, keep the same time every day, even when crowds come later.', '108 दिन बिना टूटे संकल्प लें, सुबह के समय (मंदिर 5:30–5:45 तक खुल जाते हैं)। जो समय तय करें, रोज वही रखें, बाद में भीड़ हो तब भी।'),
  bi('Expect the vow to be tested: whenever you sit for a remedy, obstacles come to break the sankalp. In this case the teacher foretold sharp stomach pain on day 16 for the one doing it.', 'संकल्प की परीक्षा होगी: जब भी उपाय करने बैठते हैं, संकल्प तुड़वाने के लिए रुकावटें आती हैं। इस केस में शिक्षक ने करने वाले को 16वें दिन पेट में तेज दर्द बताया।'),
  bi('A difference shows from about day 21–22; the full 108 days must still be completed.', 'लगभग 21–22वें दिन से फर्क दिखने लगता है; फिर भी पूरे 108 दिन करने हैं।'),
  bi('Keep a little of the abhishek water in a kalash and give the child a drop or two through the day — it brings back sensation.', 'अभिषेक का थोड़ा जल कलश में रखें और दिन भर बच्चे को एक-दो बूंद देते रहें — इससे संवेदना लौटती है।'),
  bi('The 108 does not come from the chart. Every path, mantra, sukta and stotra has its own minimum count before it bears fruit — learn it from the texts.', '108 कुंडली से नहीं आता। हर पाठ, मंत्र, सूक्त और स्तोत्र की अपनी न्यूनतम संख्या है, तभी फल देता है — यह ग्रंथों से सीखें।'),
  bi('The mantra for this vow was given privately by call, not in class.', 'इस संकल्प का मंत्र कक्षा में नहीं, अलग से फोन पर दिया गया।'),
]

/** How the class read health cases. */
export const HEALTH_READING: Bi[] = [
  bi('The 6th house only switches an illness on, through the dasha. The diagnosis itself can come from any house and any planet — in the medical charts it sat in the lagna or elsewhere.', '6वां भाव केवल दशा से रोग को सक्रिय करता है। निदान किसी भी भाव और किसी भी ग्रह से बन सकता है — मेडिकल कुंडलियों में यह लग्न या कहीं और बैठा था।'),
  bi('Do not assume a good planet cannot hurt health: every planet has a shadow side. Exalted Jupiter in Cancer killed one person; today exalted planets give more negative results.', 'यह न मानें कि अच्छा ग्रह स्वास्थ्य नहीं बिगाड़ेगा: हर ग्रह का छाया पक्ष है। कर्क के उच्च गुरु ने एक व्यक्ति को मार दिया; आज उच्च के ग्रह अधिक नकारात्मक फल दे रहे हैं।'),
  bi('90% of people err with "Mercury is in Virgo, so it will do nothing". Find where the problem is actually coming from.', '90% लोग गलती करते हैं: "बुध कन्या में है, कुछ नहीं करेगा"। देखें कि समस्या आ कहां से रही है।'),
  bi('A problem from birth: read the dasha running at birth down to the 4th and 5th level — the planet sitting there is the one that triggered it.', 'जन्म से समस्या: जन्म के समय की दशा 4थे और 5वें स्तर तक देखें — वहां बैठा ग्रह ही उसे सक्रिय करने वाला है।'),
  bi('Look at D20 to tell whether the child brought the disease by its own past karma or through the parents. D1, D9, D30 and D6 then show the afflicted planet — in one case the Moon was afflicted in every one.', 'D20 से देखें कि बच्चा रोग अपने पूर्व कर्म से लाया या माता-पिता से। फिर D1, D9, D30 और D6 पीड़ित ग्रह दिखाते हैं — एक केस में चंद्र हर एक में पीड़ित था।'),
  bi('A disease from birth needs both parents\' charts: a shrap shows in the parents\' chart, not the child\'s. In the father\'s chart, the second child shows from the 3rd house of D7, and the dasha the father ran at the child\'s birth showed the same planet (Mercury).', 'जन्म से रोग हो तो माता-पिता दोनों की कुंडली चाहिए: श्राप माता-पिता की कुंडली में दिखता है, बच्चे की में नहीं। पिता की कुंडली में दूसरी संतान D7 के 3रे भाव से दिखती है, और बच्चे के जन्म पर पिता की चल रही दशा ने वही ग्रह (बुध) दिखाया।'),
  bi('Do not tell the parents which side it came from.', 'माता-पिता को यह न बताएं कि किसकी तरफ से आया है।'),
  bi('Any sensation needs a nerve: when the signal to the brain fails it is a nerve problem first and a muscle problem second. Nerves and signals are Mercury; the Sun is the spine.', 'हर संवेदना के लिए नस चाहिए: मस्तिष्क तक संकेत न पहुंचे तो पहले नस की समस्या है, मांसपेशी की बाद में। नसें और संकेत बुध हैं; सूर्य मेरुदंड है।'),
  bi('Mercury is a eunuch and needs company: alone it works at about 80%, and gives more trouble.', 'बुध नपुंसक है, उसे साथ चाहिए: अकेला लगभग 80% पर काम करता है और अधिक परेशानी देता है।'),
  bi('Autism, as taught: the Moon afflicted, Mercury damaged (maraka, kendradhipati dosha, alone), the 6th active, and a link between the 1st, 4th, 5th and 8th. As heard: Mars and the Sun are the physical brain, the Moon the mind, Mercury and Jupiter the intelligence that processes.', 'ऑटिज्म, जैसा पढ़ाया: चंद्र पीड़ित, बुध क्षतिग्रस्त (मारक, केंद्राधिपति दोष, अकेला), 6वां सक्रिय, और 1, 4, 5 और 8 भाव का संबंध। जैसा सुना: मंगल और सूर्य भौतिक मस्तिष्क, चंद्र मन, बुध और गुरु प्रक्रिया करने वाली बुद्धि।'),
  bi('A 12th-lord mahadasha starts healing. The planet whose dasha brought the trouble can also bring the recovery.', '12वें भाव के स्वामी की महादशा उपचार शुरू करवाती है। जिस ग्रह की दशा परेशानी लाई, वही ठीक भी करवा सकता है।'),
  bi('Start a remedy in a supporting dasha (the lagna lord\'s, or Jupiter\'s) and its blessing stays for life, even after that dasha ends.', 'सहायक दशा (लग्नेश या गुरु की) में उपाय शुरू करें तो उसका आशीर्वाद जीवन भर रहता है, वह दशा बीतने के बाद भी।'),
  bi('For a child, see whose puja suits the child — the mother\'s or the father\'s — and whether that parent will keep it up.', 'बच्चे के लिए देखें कि किसकी पूजा उसे लगेगी — मां की या पिता की — और क्या वह उसे निभा पाएंगे।'),
  bi('Check the birth time against a big event: a parent\'s death must show at once (a badly afflicted 9th or 3rd, an afflicted Sun, the 9th lord in the 12th, and a dasha that can kill). If it does not, the chart is wrong — logic found after the fact proves nothing.', 'बड़ी घटना से जन्म समय जांचें: माता-पिता की मृत्यु तुरंत दिखनी चाहिए (बहुत पीड़ित 9वां या 3रा, पीड़ित सूर्य, नवमेश 12वें में, और मारक दशा)। न दिखे तो कुंडली गलत है — घटना के बाद ढूंढा तर्क कुछ सिद्ध नहीं करता।'),
  bi('Shifting the date by a day or two will not fix the dasha when the Moon stays in one nakshatra for about a day and a half.', 'जब चंद्र लगभग डेढ़ दिन एक नक्षत्र में रहता है तो तारीख एक-दो दिन खिसकाने से दशा ठीक नहीं होती।'),
  bi('Most developmental problems show only after a year or a year and a half, unless sight or limbs are affected.', 'विकास से जुड़ी अधिकतर समस्याएं एक–डेढ़ साल बाद ही पता चलती हैं, जब तक दृष्टि या हाथ-पैर प्रभावित न हों।'),
]

/** From the notes: the vargas used for these cases. */
export const HEALTH_VARGAS: Bi[] = [
  bi('D1 — the main reading', 'D1 — मुख्य विश्लेषण'),
  bi('D6 — disease', 'D6 — रोग'),
  bi('D7 — children (the 3rd house for the second child)', 'D7 — संतान (दूसरी संतान के लिए 3रा भाव)'),
  bi('D9 — the planet\'s real strength', 'D9 — ग्रह का वास्तविक बल'),
  bi('D20 — own past karma or the parents\'', 'D20 — अपना पूर्व कर्म या माता-पिता का'),
  bi('D30 — difficulties and misfortunes', 'D30 — कठिनाइयां और दुर्भाग्य'),
  bi('D45 — the father (the happiness from him)', 'D45 — पिता (उनसे सुख)'),
]

/** From the notes: planets and the body, as used in these cases. */
export const BODY_MAP: { id: RemedyGraha; body: Bi }[] = [
  { id: 'Su', body: bi('Spine and spinal cord, the physical brain, the father', 'मेरुदंड, भौतिक मस्तिष्क, पिता') },
  { id: 'Mo', body: bi('Mind, emotions, blood, the mother, the left side', 'मन, भावनाएं, रक्त, माता, बायां भाग') },
  { id: 'Ma', body: bi('Muscles, cuts and bleeding', 'मांसपेशियां, कटना और रक्तस्राव') },
  { id: 'Me', body: bi('Nerves, signals, speech, skin', 'नसें, संकेत, वाणी, त्वचा') },
  { id: 'Ju', body: bi('Liver, fat, growth', 'यकृत, चर्बी, वृद्धि') },
  { id: 'Sa', body: bi('Bones, slow degeneration, chronic disease', 'हड्डियां, धीमा क्षय, पुराना रोग') },
  { id: 'Ra', body: bi('Unusual or unclear disease', 'असामान्य या अस्पष्ट रोग') },
  { id: 'Ke', body: bi('Mysterious and sudden disease, past karma', 'रहस्यमय और अचानक रोग, पूर्व कर्म') },
]

/** Topics the teacher set for later classes. */
export const COMING_TOPICS: Bi[] = [
  bi('Career, relationships, finance, health, legal, children, marriage — mantras, paths and kriyas for each', 'करियर, संबंध, धन, स्वास्थ्य, कानूनी, संतान, विवाह — हर एक के मंत्र, पाठ और क्रियाएं'),
  bi('Ramcharitmanas and Durga Saptashati prayogas — how to do them', 'रामचरितमानस और दुर्गा सप्तशती के प्रयोग — कैसे करें'),
  bi('Gomati chakra, cowrie, seepi and tantric herb remedies; Holi and Diwali tantric remedies', 'गोमती चक्र, कौड़ी, सीपी और तांत्रिक जड़ी-बूटियों के उपाय; होली और दिवाली के तांत्रिक उपाय'),
  bi('Full vidhan for mantras, paths and stotras (nyasa, chhanda, rishi, dhyana)', 'मंत्र, पाठ और स्तोत्र का पूरा विधान (न्यास, छंद, ऋषि, ध्यान)'),
  bi('Mapping each shrap to chart positions', 'हर श्राप को कुंडली की स्थिति से जोड़ना'),
]

export const CLIENT_RULES: Bi[] = [
  bi('Ask in order: is the person worthy of a remedy, can they do it, what kind can they do, can they read Sanskrit (for a path or stotra), and do they have the time?', 'क्रम से पूछें: व्यक्ति उपाय के लायक है, कर पाएगा, किस तरह का कर पाएगा, संस्कृत पढ़ पाएगा (पाठ या स्तोत्र के लिए), और समय है?'),
  bi('Give a path or stotra only when the person\'s Sanskrit is right; a mantra can be practised, a stotra is much harder.', 'पाठ या स्तोत्र तभी दें जब संस्कृत सही हो; मंत्र अभ्यास से हो जाता है, स्तोत्र बहुत कठिन।'),
  bi('A remedy does not change fate — except when dedication, time and devotion are all at 100%, with the vidhi followed and full shraddha. Then the teacher has seen fate change.', 'उपाय से भाग्य नहीं बदलता — सिवाय तब जब समर्पण, समय और भक्ति 100% हों, विधि का पालन और पूरी श्रद्धा हो। तब गुरुजी ने भाग्य बदलते देखा है।'),
  bi('Tell every client: no one should know why you are doing it. Never tell anyone the mantra. A path is visible — still don\'t say why ("I just feel like it").', 'हर व्यक्ति को कहें: किसी को पता न चले कि आप यह क्यों कर रहे हैं। मंत्र किसी को न बताएं। पाठ दिखता है — फिर भी कारण न बताएं ("बस मन कर रहा है")।'),
  bi('Your puja is yours alone. A room where puja is done with full devotion holds such energy that others cannot even stand there unless you allow them.', 'आपकी पूजा केवल आपकी। पूरी भक्ति से पूजा वाले कमरे में ऐसी ऊर्जा होती है कि आपकी अनुमति बिना दूसरा वहां खड़ा भी न रह सके।'),
  bi('In a troubling planet\'s dasha, its devata is better than its stotra; if you don\'t know the devata, use the planet\'s stotra.', 'कष्ट देने वाले ग्रह की दशा में उसके देवता उसके स्तोत्र से बेहतर; देवता पता न हो तो ग्रह का स्तोत्र।'),
  bi('Pick the temple\'s direction from the planet or nakshatra involved.', 'मंदिर की दिशा संबंधित ग्रह या नक्षत्र से तय करें।'),
  bi('Know hundreds of remedies for one problem: the right one surfaces from your inner consciousness at the time. You learn them by doing, not by reading.', 'एक समस्या के सैकड़ों उपाय जानें: सही उपाय उस समय भीतर से निकलता है। ये पढ़ने से नहीं, करने से याद होते हैं।'),
]

export const NADIS: Bi[] = [
  bi('The body has about 3.5 crore nadis; 72,000 are thick and move breath day and night.', 'शरीर में लगभग 3.5 करोड़ नाड़ियां हैं; 72,000 मोटी हैं और दिन-रात प्राण चलाती हैं।'),
  bi('700 of them are very narrow and carry the essence (rasa) of food through the body.', 'उनमें से 700 बहुत संकरी हैं और भोजन का रस पूरे शरीर में पहुंचाती हैं।'),
  bi('107 of those 700 meet at the navel — hence "all disease starts in the stomach".', 'उन 700 में से 107 नाभि पर मिलती हैं — इसीलिए "सारी बीमारियां पेट से"।'),
  bi('24 more have a role of their own; five go to each hand and foot, divided into vata, pitta and kapha.', '24 की अपनी भूमिका है; पांच-पांच हर हाथ और पैर में, वात, पित्त और कफ में बंटी।'),
  bi('Healing used to be by herbs or by mantras; there are stotras for every organ.', 'पहले इलाज जड़ी-बूटियों या मंत्रों से होता था; हर अंग के स्तोत्र हैं।'),
]

export const SHRAPS: Bi[] = [
  bi('Dev shrap — from gods', 'देव श्राप — देवताओं से'),
  bi('Rishi shrap — from sages', 'ऋषि श्राप — ऋषियों से'),
  bi('Pitru shrap — from ancestors', 'पितृ श्राप — पूर्वजों से'),
  bi('Matru shrap — from a mother', 'मातृ श्राप — माता से'),
  bi('Stri shrap — from a wronged woman', 'स्त्री श्राप — पीड़ित स्त्री से'),
  bi('Sarpa shrap — from the serpent', 'सर्प श्राप — सर्प से'),
  bi('Brahmin shrap', 'ब्राह्मण श्राप'),
  bi('Guru shrap — from a teacher', 'गुरु श्राप — गुरु से'),
  bi('Jati shrap — from a community', 'जाति श्राप — समाज से'),
]

export function buildUpay(t: (x: Bi) => string, gName: (id: string) => string): WorkbenchUpay {
  return {
    rows: REMEDY_GRAHAS.map(id => ({ id, planet: gName(id), root: t(UPAY_KB[id].root), daan: t(UPAY_KB[id].daan), when: t(UPAY_KB[id].when) })),
    rootRules: ROOT_RULES.map(t),
    baths: BATHS.map(b => ({ planet: gName(b.id), method: t(b.method) })),
    daanRules: DAAN_RULES.map(t),
  }
}
