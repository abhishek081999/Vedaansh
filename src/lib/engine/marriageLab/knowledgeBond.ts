// ─────────────────────────────────────────────────────────────
//  src/lib/engine/marriageLab/knowledgeBond.ts
//  Marriage lab, third set of classes: why marriages hold, separate
//  or end. The three energies (Moon emotion, Venus affection, Saturn
//  stability), trigger planets vs the root, the three-stage stability
//  read, the support systems, how the Moon and Venus collapse, the
//  one thread that keeps a marriage, Saturn's cycle through a
//  marriage, transit triggers, second marriages and the "other
//  influence". English + Hindi. Cases are anonymised. Pure.
//  Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { bi, type Bi } from '@/lib/engine/remedyWorkbench/knowledge'

export type EnergyId = 'Mo' | 'Ve' | 'Sa'
export const ENERGY_ORDER: EnergyId[] = ['Mo', 'Ve', 'Sa']

/** The three energies that make, keep and break a marriage. */
export const ENERGY: Record<EnergyId, { name: Bi; holds: Bi; breaks: Bi }> = {
  Mo: {
    name: bi('Emotion', 'भावना'),
    holds: bi('emotional connection, missing each other, empathy', 'भावनात्मक जुड़ाव, एक-दूसरे की कमी खलना, सहानुभूति'),
    breaks: bi('silent emotional disconnect, then not understanding, then loneliness in the marriage', 'चुपचाप भावनात्मक दूरी, फिर न समझ पाना, फिर विवाह में अकेलापन'),
  },
  Ve: {
    name: bi('Affection', 'स्नेह'),
    holds: bi('attraction, love, comfort — the rasa of the relationship', 'आकर्षण, प्रेम, सुख — रिश्ते का रस'),
    breaks: bi('the rasa dries up before its time instead of turning into roles and care', 'रस समय से पहले सूख जाता है, भूमिकाओं और देखभाल में नहीं बदलता'),
  },
  Sa: {
    name: bi('Stability', 'स्थिरता'),
    holds: bi('responsibility, duty, endurance, commitment', 'जिम्मेदारी, कर्तव्य, सहनशक्ति, प्रतिबद्धता'),
    breaks: bi('responsibility is dropped — "I will not carry this"', 'जिम्मेदारी छोड़ दी जाती है — "मैं यह नहीं उठाऊंगा"'),
  },
}

/** The four support systems that carry an imbalanced marriage through. */
export const SUPPORT: Record<'Sa' | 'Ju' | 'Ma' | 'Ra', Bi> = {
  Sa: bi('Saturn: duty and endurance — it rubs you hard but keeps the structure standing.', 'शनि: कर्तव्य और सहनशक्ति — खूब रगड़ता है पर ढांचा खड़ा रखता है।'),
  Ju: bi('Jupiter: wisdom and harmony — the spiritual marriage that survives a weak Moon and Venus.', 'गुरु: विवेक और सामंजस्य — आध्यात्मिक विवाह जो कमजोर चंद्र-शुक्र में भी टिकता है।'),
  Ma: bi('Mars: direct communication and persistence — the senapati, not only the quarreller.', 'मंगल: सीधा संवाद और डटे रहना — सेनापति, केवल झगड़ालू नहीं।'),
  Ra: bi('Rahu: unconventional problem-solving — sama, dana, danda, bheda to save the house.', 'राहु: अपरंपरागत समाधान — घर बचाने के लिए साम, दाम, दंड, भेद।'),
}

/** Saturn's cycle through a marriage, in years from the wedding. */
export const SATURN_PHASES: { from: number; to: number; name: Bi; text: Bi }[] = [
  { from: 3, to: 5, name: bi('Reality check', 'सच्चाई की जांच'), text: bi('the first test of the relationship — relocation, money, family, emotional support; it comes even to the best couples', 'रिश्ते की पहली परीक्षा — स्थान-परिवर्तन, पैसा, परिवार, भावनात्मक सहारा; सबसे अच्छे जोड़ों को भी आती है') },
  { from: 7, to: 8.5, name: bi('First Saturn phase', 'शनि का पहला चरण'), text: bi('problems that began earlier come to the surface; most troubled marriages show it here', 'पहले शुरू हुई समस्याएं सतह पर आती हैं; ज्यादातर परेशान विवाह यहीं दिखते हैं') },
  { from: 14, to: 15.5, name: bi('Second phase', 'दूसरा चरण'), text: bi('a shaken structure that got six more years can end here', 'हिला हुआ ढांचा जिसे छह साल और मिले, यहां खत्म हो सकता है') },
  { from: 21, to: 22.5, name: bi('Third phase', 'तीसरा चरण'), text: bi('some marriages end in their twenty-first or twenty-second year', 'कुछ विवाह इक्कीसवें-बाईसवें साल में खत्म होते हैं') },
  { from: 28, to: 30, name: bi('Saturn returns', 'शनि की वापसी'), text: bi('the full cycle: Saturn audits the structure once more', 'पूरा चक्र: शनि एक बार फिर ढांचे का हिसाब लेता है') },
]

/** How a marriage keeps going on one thread. */
export const THREADS: Record<EnergyId, Bi> = {
  Mo: bi('the Moon\'s empathy', 'चंद्र की सहानुभूति'),
  Ve: bi('Venus\'s affection', 'शुक्र का स्नेह'),
  Sa: bi('Saturn\'s duty — children, parents, "what will people say"', 'शनि का कर्तव्य — बच्चे, माता-पिता, "लोग क्या कहेंगे"'),
}

// ── Class notes ──

export const NOTES_BOND: { id: string; title: Bi; items: Bi[] }[] = [
  {
    id: 'roots',
    title: bi('Why marriages break: the root and the trigger', 'विवाह क्यों टूटते हैं: जड़ और ट्रिगर'),
    items: [
      bi('A relationship breaks in three places: emotion (the Moon), affection and attraction (Venus), and stability — responsibility and commitment (Saturn).', 'रिश्ता तीन जगह टूटता है: भावना (चंद्र), स्नेह और आकर्षण (शुक्र), और स्थिरता — जिम्मेदारी और प्रतिबद्धता (शनि)।'),
      bi('Any two of the three imbalanced: separation is near certain. All three: divorce. One alone strains the marriage but rarely ends it.', 'तीन में से कोई दो असंतुलित: अलगाव लगभग तय। तीनों: तलाक। अकेला एक विवाह पर दबाव डालता है पर शायद ही खत्म करता है।'),
      bi('The Sun, Mercury, Mars and Rahu (and Ketu) are trigger points: they speed things up — ego, communication, abusive words — but alone they never cause a divorce. If a chart seems to divorce through the Sun or Mercury, the energy has not been found yet.', 'सूर्य, बुध, मंगल और राहु (और केतु) ट्रिगर हैं: वे गति बढ़ाते हैं — अहं, संवाद, कटु शब्द — पर अकेले कभी तलाक नहीं कराते। अगर कुंडली सूर्य या बुध से तलाक दिखाए, तो ऊर्जा अभी पकड़ी नहीं गई।'),
      bi('In 99% of divorces the cause is the Moon and Venus; Mars, Rahu, Saturn, Ketu and the Sun stay triggers — once the Moon and Venus are gone from a marriage, only the trigger is left, the day the volcano bursts.', '99% तलाकों में कारण चंद्र और शुक्र होते हैं; मंगल, राहु, शनि, केतु और सूर्य ट्रिगर रहते हैं — विवाह से चंद्र-शुक्र गए तो बस ट्रिगर बचता है, जिस दिन ज्वालामुखी फटे।'),
      bi('What brings a marriage also ends it: separation or divorce runs in almost the same planets as the wedding. The dasha pattern changes; the planets stay.', 'जो विवाह लाता है वही उसे खत्म भी करता है: अलगाव या तलाक लगभग उन्हीं ग्रहों में होता है जिनमें शादी हुई। दशा का ढर्रा बदलता है; ग्रह वही रहते हैं।'),
      bi('Every planet that gives struggle also gives strength: Saturn, Mars, the Sun, Mercury can each become the root of a separation, and each can hold a marriage together.', 'संघर्ष देने वाला हर ग्रह मजबूती भी देता है: शनि, मंगल, सूर्य, बुध हर कोई अलगाव की जड़ बन सकता है, और हर कोई विवाह को बांधे भी रख सकता है।'),
      bi('A divorce always involves legalities, mutual or contested; very few end in words alone. The 9th makes a marriage legal, the 6th takes it to court; the 10th, 2nd and 8th join in.', 'तलाक में कानूनी प्रक्रिया हमेशा आती है, सहमति से हो या झगड़े से; बहुत कम बातों में खत्म होते हैं। नवां विवाह को वैध करता है, छठा अदालत ले जाता है; दसवां, दूसरा और आठवां भी जुड़ते हैं।'),
      bi('Looking at the 6th, 7th, 8th, 12th or 4th alone will not conclude it; read them with the three energies and the conclusion comes.', 'केवल छठा, सातवां, आठवां, बारहवां या चौथा देखकर निष्कर्ष नहीं आता; उन्हें तीन ऊर्जाओं के साथ पढ़ें तो निष्कर्ष आता है।'),
    ],
  },
  {
    id: 'energyFirst',
    title: bi('Energy first, dasha last', 'पहले ऊर्जा, दशा अंत में'),
    items: [
      bi('Do not reverse-calculate from the dasha. Find why the marriage happened and why it broke; the dasha then follows by itself, and the date from the dasha.', 'दशा से उल्टा हिसाब न लगाएं। पहले पकड़ें कि विवाह क्यों हुआ और क्यों टूटा; दशा फिर अपने आप आती है, और दशा से तारीख।'),
      bi('The same planet gives and takes within its own dasha. Find the reason it gives; the next four chapters follow — if it gives for this reason, it will take for this reason.', 'एक ही ग्रह अपनी दशा में देता भी है, छीनता भी है। देने का कारण पकड़ें; आगे की चार कहानियां अपने आप आती हैं — इस कारण से दे रहा है तो इसी कारण से छीनेगा।'),
      bi('Dashas and planets are trigger points; the cause hides further back, often before the wedding itself. If a marriage is to end, the reasons for its end are made before it begins.', 'दशाएं और ग्रह ट्रिगर हैं; कारण पीछे छिपा है, अक्सर शादी से भी पहले। अगर विवाह को खत्म होना है, तो उसके खत्म होने के कारण शादी से पहले बन जाते हैं।'),
      bi('Do not look only at the current dasha or two or three years back; ask when the trouble began and read the energy from there backwards.', 'केवल चालू दशा या दो-तीन साल पीछे न देखें; पूछें परेशानी कब शुरू हुई और वहां से ऊर्जा पीछे की ओर पढ़ें।'),
      bi('Planets first, nakshatras later: if a planet does not explain it, then ask which energy its nakshatra releases. Leaning on nakshatras everywhere builds dependence.', 'पहले ग्रह, फिर नक्षत्र: ग्रह से बात न खुले तब देखें उसका नक्षत्र कौन सी ऊर्जा छोड़ रहा है। हर जगह नक्षत्र का सहारा निर्भरता बनाता है।'),
      bi('Planets in one house make a mixed juice: the dispositor and the significators blend, and one planet can absorb another (Mercury absorbing Venus works above its own size).', 'एक भाव के कई ग्रह मिला-जुला रस बनाते हैं: राशि स्वामी और कारक घुल जाते हैं, और एक ग्रह दूसरे को सोख सकता है (शुक्र को सोखने वाला बुध अपनी हैसियत से बड़ा काम करता है)।'),
      bi('Two cross-checks the class used to show it, not to practise: the house-by-house matrix of one planet, and shadbala, ashtakavarga and the vargas. The lagna chart alone should tell the whole story.', 'कक्षा में समझाने के लिए दो जांचें दिखाई गईं, अभ्यास के लिए नहीं: एक ग्रह का भाव-दर-भाव जाल, और षड्बल, अष्टकवर्ग व वर्ग। अकेली लग्न कुंडली पूरी कहानी कहे।'),
    ],
  },
  {
    id: 'stability',
    title: bi('Will it last? The three-stage read', 'क्या टिकेगा? तीन चरण का पाठ'),
    items: [
      bi('Stage 1, D1: the matrix of Venus, the Moon, Saturn and Jupiter — their balance and dynamics, no matter which houses they rule or sit in. They rule six signs between them; the 5th, 7th and 8th rarely all fall outside them.', 'चरण 1, D1: शुक्र, चंद्र, शनि और गुरु का जाल — उनका संतुलन और गतिशीलता, चाहे किसी भी भाव के स्वामी हों या कहीं बैठे हों। ये छह राशियों के स्वामी हैं; पांचवां, सातवां, आठवां शायद ही सब इनसे बाहर गिरें।'),
      bi('Stage 2, D1: the 7th house, the 7th lord and Venus — what relation they form.', 'चरण 2, D1: सातवां भाव, सप्तमेश और शुक्र — उनके बीच क्या संबंध बनता है।'),
      bi('Stage 3, D9: the same two reads again — to confirm a good D1, or to see whether a bad D1 improves.', 'चरण 3, नवांश: वही दोनों पाठ फिर — अच्छे D1 की पुष्टि, या देखें कि बुरा D1 सुधरता है या नहीं।'),
      bi('Then the tough periods: Mars-Rahu dashas trigger struggle and separation; Saturn gives responsibilities and also distance; Jupiter and Venus give harmony and wisdom when well placed — badly placed, there is no remedy for it.', 'फिर कठिन अवधियां: मंगल-राहु की दशाएं संघर्ष और अलगाव छेड़ती हैं; शनि जिम्मेदारी भी देता है और दूरी भी; गुरु और शुक्र अच्छे हों तो सामंजस्य और विवेक — बुरे हों तो उसका उपाय नहीं।'),
      bi('If the Moon and Venus are both imbalanced, the marriage needs Saturn, Jupiter, Mars and Rahu as support; if those are sound, it survives.', 'चंद्र और शुक्र दोनों असंतुलित हों तो विवाह को शनि, गुरु, मंगल और राहु का सहारा चाहिए; वे ठीक हों तो विवाह बच जाता है।'),
      bi('Mars-Rahu struggle is needed in every marriage — a silent struggle comes after the wedding even after ten years of courtship. It develops the stability of Saturn and Jupiter; through it Venus and the Moon settle. Mars, Rahu, Jupiter and Saturn together in the 7th do not mean divorce: a good marriage, with endurance.', 'मंगल-राहु का संघर्ष हर विवाह में जरूरी है — दस साल के प्रेम के बाद भी शादी के बाद एक मौन संघर्ष आता है। यही शनि-गुरु की स्थिरता विकसित करता है; इसी से शुक्र और चंद्र टिकते हैं। सातवें में मंगल, राहु, गुरु और शनि साथ होना तलाक नहीं: अच्छा विवाह, सहनशीलता के साथ।'),
      bi('A Mars in the 7th can keep a marriage going through persistence; even Mars with Rahu does. Mars\'s core energy is clarity and stability — a senapati is not only a fighter. Rahu holds deep attraction and the greatest power to transform.', 'सातवें का मंगल डटे रहने से विवाह चला सकता है; मंगल-राहु भी। मंगल की मूल ऊर्जा स्पष्टता और स्थिरता है — सेनापति केवल लड़ाका नहीं होता। राहु में गहरा आकर्षण और बदलने की सबसे बड़ी क्षमता है।'),
      bi('Sun-Mercury in the 7th is not "two marriages for sure". Tough planets on the 7th often make a very mature partnership with clear communication, after the struggle.', 'सातवें में सूर्य-बुध का अर्थ "दो शादी पक्की" नहीं। सातवें के कठोर ग्रह संघर्ष के बाद अक्सर बहुत परिपक्व साझेदारी और साफ संवाद देते हैं।'),
    ],
  },
  {
    id: 'collapse',
    title: bi('How the Moon and Venus collapse — and the one thread', 'चंद्र और शुक्र कैसे ढहते हैं — और एक डोर'),
    items: [
      bi('The Moon collapses slowly, silently: first an emotional disconnect you do not notice — the person you missed you miss less, their absence stops mattering. The partner notices before you do.', 'चंद्र धीरे-धीरे, चुपचाप ढहता है: पहले एक भावनात्मक दूरी जो पता भी नहीं चलती — जिसकी कमी खलती थी वह कम खलती है, उसकी अनुपस्थिति से फर्क नहीं पड़ता। साथी को आपसे पहले पता चलता है।'),
      bi('Then not understanding the partner, or not being able to; then the most dangerous stage, loneliness in marriage — "under one roof, yet not one". Moon-Rahu or Moon-Saturn, an afflicted Moon, or a Moon period with a hard transit show it.', 'फिर साथी को न समझना, या न समझ पाना; फिर सबसे खतरनाक अवस्था, विवाह में अकेलापन — "एक छत के नीचे, फिर भी एक नहीं"। चंद्र-राहु या चंद्र-शनि, पीड़ित चंद्र, या कठोर गोचर के साथ चंद्र की अवधि इसे दिखाती है।'),
      bi('Venus has to collapse — attraction and physical intimacy end at some point and turn into roles, responsibilities and care. The question is whether it collapses naturally or before its time, in a critical window.', 'शुक्र को ढहना ही है — आकर्षण और शारीरिक निकटता किसी बिंदु पर खत्म होकर भूमिकाओं, जिम्मेदारियों और देखभाल में बदलती है। प्रश्न यह है कि वह स्वाभाविक रूप से ढहता है या समय से पहले, किसी नाजुक समय में।'),
      bi('Love lasts a year or two, three, at most about six; then it diverts — always downward — into roles, responsibility and duties. Expectations and both people\'s energies change after some years; that is natural.', 'प्रेम एक-दो साल, तीन, ज्यादा से ज्यादा लगभग छह साल रहता है; फिर वह हमेशा नीचे की ओर — भूमिकाओं, जिम्मेदारी और कर्तव्यों में — मुड़ जाता है। कुछ सालों बाद दोनों की अपेक्षाएं और ऊर्जा बदलती हैं; यह स्वाभाविक है।'),
      bi('Saturn is the face; the Moon and Venus are the culprits. Remedying Saturn because its face shows does not reach the cause.', 'शनि चेहरा है; दोषी चंद्र और शुक्र हैं। चेहरा शनि का दिखे इसलिए शनि का उपाय करना कारण तक नहीं पहुंचता।'),
      bi('A strong Saturn will not let it break: it will test you, rub you hard, and still keep the support standing. Saturn asks for commitment in return for the roles it gives.', 'बली शनि टूटने नहीं देगा: परीक्षा लेगा, खूब रगड़ेगा, और फिर भी सहारा खड़ा रखेगा। जो भूमिका शनि देता है उसके बदले वह प्रतिबद्धता मांगता है।'),
      bi('If the Moon and Venus are collapsing and Saturn\'s transit presses them at the same time, the whole structure can fall within those two and a half years, foundation and all.', 'चंद्र और शुक्र ढह रहे हों और उसी समय शनि का गोचर उन्हें दबाए, तो उन ढाई सालों में पूरा ढांचा नींव समेत गिर सकता है।'),
      bi('One thread saved keeps the cart moving: the Moon\'s empathy, Venus\'s affection, or Saturn\'s duty — in 90% of cases it is Saturn\'s duty (children, parents, society). All three gone: it is over.', 'एक डोर बची तो गाड़ी चलती रहती है: चंद्र की सहानुभूति, शुक्र का स्नेह, या शनि का कर्तव्य — 90% मामलों में शनि का कर्तव्य (बच्चे, माता-पिता, समाज)। तीनों गए तो खत्म।'),
      bi('The spiritual marriage: a weak Moon and a weak Venus, yet the marriage runs well — a strong Jupiter saves it, usually with Saturn supporting the Moon and Jupiter supporting Venus; wisdom and maturity grow with time.', 'आध्यात्मिक विवाह: चंद्र कमजोर, शुक्र कमजोर, फिर भी विवाह अच्छा चलता है — बली गुरु बचाता है, प्रायः शनि चंद्र को और गुरु शुक्र को सहारा देता है; समय के साथ विवेक और परिपक्वता आती है।'),
      bi('Marriages taken on for duty with a weak Saturn usually have a weak Jupiter too: there is no wisdom to carry the responsibility.', 'कमजोर शनि के साथ कर्तव्य के लिए किए विवाहों में प्रायः गुरु भी कमजोर होता है: जिम्मेदारी उठाने का विवेक ही नहीं।'),
    ],
  },
  {
    id: 'saturnCycle',
    title: bi('Saturn through a marriage, and transit triggers', 'विवाह में शनि का चक्र, और गोचर के ट्रिगर'),
    items: [
      bi('Saturn completes a cycle in about 30 years and touches a marriage in four phases: about the 7th–8th year, the 14th–15th, the 21st–22nd and the 28th–30th. In each it turns analytical about the structure: it supports a weak Moon-Venus, or shows the way to end it.', 'शनि लगभग 30 साल में चक्र पूरा करता है और विवाह को चार चरणों में छूता है: लगभग 7–8वां साल, 14–15वां, 21–22वां और 28–30वां। हर चरण में वह ढांचे का हिसाब लेता है: कमजोर चंद्र-शुक्र को सहारा देता है, या खत्म करने का रास्ता दिखाता है।'),
      bi('More than three in four troubled marriages show their problems in the 7th–8th year, even if the trouble began in the 2nd or 4th. With some support the marriage gets another six or seven years and may end in the 14th–15th.', 'चार में से तीन से ज्यादा परेशान विवाह अपनी समस्याएं 7–8वें साल में दिखाते हैं, भले परेशानी दूसरे-चौथे साल शुरू हुई हो। कुछ सहारा मिले तो विवाह को छह-सात साल और मिलते हैं और 14–15वें में खत्म हो सकता है।'),
      bi('The reality check of the 3rd–5th year comes to every couple, however good the bond — relocation, money, the wife\'s family, a friend\'s betrayal; it marks the move from the first stage of attraction into maturity.', 'तीसरे-पांचवें साल की सच्चाई की जांच हर जोड़े को आती है, बंधन कितना भी अच्छा हो — स्थान-परिवर्तन, पैसा, पत्नी का परिवार, किसी मित्र का धोखा; यह आकर्षण के पहले चरण से परिपक्वता में जाने का निशान है।'),
      bi('In transit only two matter for a marriage: Saturn tests and expects patience; Jupiter brings wisdom. Watch them over the 7th, over the imbalanced energy, or over the running dasha lords — by occupation or aspect.', 'गोचर में विवाह के लिए दो ही मायने रखते हैं: शनि परीक्षा लेता है और धैर्य चाहता है; गुरु विवेक लाता है। उन्हें सातवें पर, असंतुलित ऊर्जा पर, या चल रहे दशा स्वामियों पर देखें — स्थिति या दृष्टि से।'),
      bi('A malefic transit on the Moon or Venus, on Saturn (support lost), on Jupiter, or on the 7th and its lord triggers. A transit on top of a dasha trigger is a double trigger.', 'चंद्र या शुक्र पर, शनि पर (सहारा गया), गुरु पर, या सातवें और उसके स्वामी पर पापी गोचर ट्रिगर करता है। दशा के ट्रिगर पर गोचर हो तो दोहरा ट्रिगर।'),
      bi('When the life phase, the dasha and the transit press together and no support reaches in that window, nobody can save it. Some leave and come back — that is support arriving in time.', 'जब जीवन का चरण, दशा और गोचर एक साथ दबाएं और उस समय कोई सहारा न पहुंचे, तो कोई नहीं बचा सकता। कुछ लोग जाकर लौट आते हैं — वह समय पर पहुंचा सहारा है।'),
      bi('The South Indian re-marriage after fifty years: the karmic bond of marriage is complete — debts to ancestors and children paid — and the couple move towards a soul bond and liberation.', 'पचास साल बाद दक्षिण भारतीय पुनर्विवाह: विवाह का कार्मिक बंधन पूरा — पितरों और संतान के ऋण चुके — और जोड़ा आत्मिक बंधन और मुक्ति की ओर बढ़ता है।'),
    ],
  },
  {
    id: 'secondMarriage',
    title: bi('Second marriages and the "other influence"', 'दूसरा विवाह और "दूसरा प्रभाव"'),
    items: [
      bi('The 7th and its lord never change, so the energy of marriage stays at one level across marriages. What differs is how that same energy is used — one planet, two people, two energies (one aggressive and mature, the next calm, composed and manipulative).', 'सातवां और उसका स्वामी कभी नहीं बदलते, इसलिए हर विवाह में विवाह की ऊर्जा एक स्तर पर रहती है। फर्क यह है कि वही ऊर्जा कैसे काम लेती है — एक ग्रह, दो लोग, दो ऊर्जाएं (एक आक्रामक और परिपक्व, अगला शांत, संयत और चालाक)।'),
      bi('The second partner is usually read from the 9th and its lord, and confirmed in D9 by the 9th lord\'s condition — but catch the energy, not the lordship.', 'दूसरा साथी प्रायः नवें और उसके स्वामी से पढ़ा जाता है, और नवांश में नवमेश की स्थिति से पुष्टि — पर स्वामित्व नहीं, ऊर्जा पकड़ें।'),
      bi('A second marriage shows through the cycle, not a single combination: a semi-cyclic relationship pattern repeats until the lesson is learned. A combination that does not show in every chart is of no use.', 'दूसरा विवाह किसी एक योग से नहीं, चक्र से दिखता है: अर्ध-चक्रीय रिश्ता तब तक दोहराता है जब तक सीख न मिले। जो योग हर कुंडली में न मिले वह किसी काम का नहीं।'),
      bi('Every chart has three or four houses with a high share of free will. Where a debilitated planet rules the 7th, the same planet is the destructive and the constructive support — the astrologer can only guide which way it goes.', 'हर कुंडली में तीन-चार भाव ऐसे होते हैं जहां स्वतंत्र इच्छा का हिस्सा ज्यादा होता है। जहां नीच ग्रह सातवें का स्वामी हो, वही ग्रह विनाशक और रचनात्मक दोनों सहारा है — ज्योतिषी बस दिशा दिखा सकता है।'),
      bi('Venus in a Rahu nakshatra or with Rahu: the option of an "other influence" — an affair — comes to the partner; Rahu is the other influence, and is self-sufficient to bring it.', 'शुक्र राहु के नक्षत्र में या राहु के साथ: साथी के पास "दूसरे प्रभाव" — संबंध — का विकल्प आता है; राहु ही दूसरा प्रभाव है, और उसे लाने में स्वयं समर्थ।'),
      bi('Venus-Rahu and Venus-Mars repeat their action: they keep trying to come back into the relationship, and they bring some form of cheating at some level — not always in the marriage itself (a broken engagement, a betrayal before the wedding).', 'शुक्र-राहु और शुक्र-मंगल अपनी क्रिया दोहराते हैं: बार-बार रिश्ते में लौटने की कोशिश करते हैं, और किसी न किसी स्तर पर धोखा लाते हैं — हमेशा विवाह में नहीं (टूटी सगाई, शादी से पहले विश्वासघात)।'),
      bi('A workplace affair: the Moon, ruling the 3rd, in the 10th with Mars, Mercury and Saturn, its dispositor in the 6th — the office as the setting of the other influence.', 'कार्यस्थल का संबंध: तीसरे का स्वामी चंद्र दसवें में मंगल, बुध और शनि के साथ, उसका राशि स्वामी छठे में — दफ्तर दूसरे प्रभाव का मंच।'),
    ],
  },
]

// ── Anonymised cases ──

export const CASES_BOND: { title: Bi; text: Bi }[] = [
  {
    title: bi('Two marriages, one hurry', 'दो विवाह, एक जल्दबाजी'),
    text: bi('A woman married twice. The 4th and 7th lord sits in the 8th; the 7th and its lord are afflicted; Venus is mixed in D1 with a debilitated dispositor and afflicted in D9, where the Moon and Venus stand 6/8. Saturn aspects both. The first marriage was an elopement in a Venus-Mercury period and lasted about seven years; the second came in a hurry and runs into in-law interference. The Moon in Magha carries Ketu\'s energy — she guides herself and walks in the wrong direction; the rasa she seeks will be hard to find in either marriage.', 'एक स्त्री के दो विवाह। चौथे और सातवें का स्वामी आठवें में; सातवां और उसका स्वामी पीड़ित; D1 में शुक्र मिला-जुला, उसका राशि स्वामी नीच, और नवांश में पीड़ित, जहां चंद्र और शुक्र 6/8 हैं। शनि दोनों को देखता है। पहला विवाह शुक्र-बुध की अवधि में भागकर हुआ और लगभग सात साल चला; दूसरा जल्दी में हुआ और ससुराल के दखल में फंसा है। मघा का चंद्र केतु की ऊर्जा लिए है — वह खुद को राह दिखाती है और गलत दिशा में जाती है; जो रस वह खोजती है वह किसी विवाह में आसानी से नहीं मिलेगा।'),
  },
  {
    title: bi('An arranged marriage and an office affair', 'व्यवस्थित विवाह और दफ्तर का संबंध'),
    text: bi('A woman in an arranged marriage made by her parents; married in a Saturn-Moon-Rahu period. Venus sits in Ardra, a Rahu nakshatra — a karmic attraction: she was very impressed at first, then confusion, then running from it. Mars and Venus both sit in Rahu and Saturn nakshatras. The husband\'s affair began within about a year; she suspected it about twenty months in, found proof soon after, and the divorce came about three years after the wedding in Saturn-Rahu. The Moon, ruling the 3rd, sits in the 10th with Mars, Mercury and Saturn: the other influence came from his workplace. The three energies all failed — a weak Saturn in Aquarius, Venus in Ardra, the Moon in the 10th.', 'एक स्त्री का माता-पिता द्वारा तय विवाह; शनि-चंद्र-राहु की अवधि में शादी। शुक्र आर्द्रा में, राहु का नक्षत्र — कार्मिक आकर्षण: पहले बहुत प्रभावित, फिर उलझन, फिर उससे भागना। मंगल और शुक्र दोनों राहु और शनि के नक्षत्रों में। पति का संबंध लगभग एक साल में शुरू हुआ; लगभग बीस महीने बाद शक, जल्दी ही प्रमाण, और शादी के लगभग तीन साल बाद शनि-राहु में तलाक। तीसरे का स्वामी चंद्र दसवें में मंगल, बुध और शनि के साथ: दूसरा प्रभाव उसके कार्यस्थल से आया। तीनों ऊर्जाएं विफल — कुंभ का कमजोर शनि, आर्द्रा का शुक्र, दसवें का चंद्र।'),
  },
  {
    title: bi('A quick marriage, a slow man', 'जल्दी विवाह, धीमा व्यक्ति'),
    text: bi('A man with Mars and Saturn in the lagna in Virgo; the Moon with the Sun and Rahu, aspected by Saturn, in Mrigashira; the 7th lord Jupiter retrograde in the 2nd (8th from its own house) in Swati, a Rahu nakshatra; Venus in its own sign in Krittika. A steady, slow person who married in a rush — Mrigashira runs after satisfaction it never finds, and the Rahu-touched 7th lord gave obsession. The Moon was weakest, Saturn weak too: the emotional disconnect came first, then Saturn dropped the responsibility. Venus was not the culprit. After the divorce one thread stayed — money and family — and only when that settled did it end. He later married a colleague.', 'एक पुरुष, लग्न कन्या में मंगल और शनि; चंद्र सूर्य और राहु के साथ, शनि की दृष्टि में, मृगशिरा में; सप्तमेश गुरु वक्री होकर दूसरे में (अपने भाव से आठवां), स्वाति में, राहु का नक्षत्र; शुक्र स्वराशि में कृत्तिका में। स्थिर, धीमा व्यक्ति जिसने जल्दी में शादी की — मृगशिरा उस संतोष के पीछे भागता है जो मिलता नहीं, और राहु से छुए सप्तमेश ने जुनून दिया। चंद्र सबसे कमजोर, शनि भी कमजोर: पहले भावनात्मक दूरी आई, फिर शनि ने जिम्मेदारी छोड़ दी। दोषी शुक्र नहीं था। तलाक के बाद भी एक डोर बची रही — पैसा और परिवार — और वह सुलझने पर ही बात खत्म हुई। बाद में उसने एक सहकर्मी से विवाह किया।'),
  },
  {
    title: bi('Saturn brings both husbands', 'शनि दोनों पति लाता है'),
    text: bi('A young woman married in a Rahu-Moon-Venus period; the match had first been refused, then the groom came back. Saturn sits retrograde and debilitated in the 12th, aspecting the 2nd, 6th and 9th — every relationship house it touches, and no relationship of hers (friends, family) is very stable. Venus is combust and with Rahu — unrealistic expectations, no rasa; the Moon is barely past the new Moon; the 7th lord Mars is debilitated in the 3rd and the support system is zero. A year later, in Rahu-Mars, rough speech ended it and she came home; a legal case followed. The 7th lord in the 3rd is also her free will — if she uses it, she can fight anything. A second marriage comes through Saturn again, karmic again: the cycle stops only when wisdom comes.', 'एक युवती का विवाह राहु-चंद्र-शुक्र की अवधि में; रिश्ता पहले मना हुआ, फिर वर लौटा। शनि वक्री और नीच होकर बारहवें में, दूसरे, छठे और नवें को देखता है — रिश्तों के हर भाव को छूता है, और उसका कोई रिश्ता (मित्र, परिवार) बहुत स्थिर नहीं। शुक्र अस्त और राहु के साथ — अवास्तविक अपेक्षाएं, कोई रस नहीं; चंद्र अमावस्या से बस बाहर; सप्तमेश मंगल तीसरे में नीच और सहारा शून्य। एक साल बाद राहु-मंगल में कटु वाणी से बात टूटी और वह घर आ गई; फिर कानूनी मामला। तीसरे का सप्तमेश उसकी स्वतंत्र इच्छा भी है — वह उसे काम में ले तो किसी भी चीज से लड़ सकती है। दूसरा विवाह फिर शनि से आता है, फिर कार्मिक: चक्र तभी रुकता है जब विवेक आता है।'),
  },
  {
    title: bi('Four hard planets in the 7th', 'सातवें में चार कठोर ग्रह'),
    text: bi('A woman with Mars, Rahu, Jupiter and Saturn together in the 7th — many astrologers had predicted a divorce. It never came. The struggle was real, mostly in the Rahu and Jupiter periods; through it the stability of Saturn and Jupiter grew, and the couple\'s communication became very clear. Love settled early into responsibility — and that was good for the marriage.', 'एक स्त्री, सातवें में मंगल, राहु, गुरु और शनि साथ — कई ज्योतिषियों ने तलाक बताया था। वह कभी नहीं आया। संघर्ष सच्चा था, ज्यादातर राहु और गुरु की अवधियों में; उसी से शनि-गुरु की स्थिरता बढ़ी, और दोनों का संवाद बहुत साफ हो गया। प्रेम जल्दी जिम्मेदारी में ढल गया — और यह विवाह के लिए अच्छा रहा।'),
  },
]

export const HOMEWORK_BOND: Bi[] = [
  bi('Take two charts — one marriage that runs well and one that broke. Find, at the energy level, why each married and why it held or broke. Only then match the dashas.', 'दो कुंडलियां लें — एक अच्छा चलता विवाह और एक टूटा हुआ। ऊर्जा के स्तर पर पकड़ें कि हर एक का विवाह क्यों हुआ और क्यों टिका या टूटा। उसके बाद ही दशाएं मिलाएं।'),
  bi('For each, name the relationship type — linear, parallel or cyclic; materialistic, emotional or soul — and the struggle in it.', 'हर एक के लिए रिश्ते का प्रकार बताएं — रैखिक, समानांतर या चक्रीय; भौतिक, भावनात्मक या आत्मिक — और उसमें संघर्ष।'),
  bi('In a broken marriage, mark which two of the three energies failed, which planet was the face and which the root, and what thread (if any) held it after.', 'टूटे विवाह में चिह्नित करें कि तीन में से कौन सी दो ऊर्जाएं विफल हुईं, कौन ग्रह चेहरा था और कौन जड़, और बाद में (यदि) कौन सी डोर बची रही।'),
  bi('For an unmarried chart, name the planets that will bring the marriage and the ones that will test it — then find them in the coming dashas.', 'अविवाहित कुंडली के लिए वे ग्रह बताएं जो विवाह लाएंगे और जो उसकी परीक्षा लेंगे — फिर उन्हें आने वाली दशाओं में खोजें।'),
]
