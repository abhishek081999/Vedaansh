// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaMissingClass.ts
//  The missing-person class (Tajika / Neelakantha approach), kept apart
//  from the book chapter in prashnaTraveller.ts. Notes as taught, and the
//  class's checks run on the cast chart: the Lagna is the missing person's
//  body, the Lagna lord their significator, the Moon their present state
//  and what comes next. Every check is a pointer, never a verdict alone.
//  Pure, no React/DB/Redis.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES } from '@/types/astrology'
import { GRAHA_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { TAJIKA_SEVEN, exactWaitText, tajikaLink } from './tajika'
import { mookStrength } from './prashnaMook'
import { mobilityOf, riseOf, type Mobility } from './prashnaPrinciples'
import { RELATION_HOUSE, type TravellerChart } from './prashnaTraveller'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })
const P = (x: T, L: EngineLang) => (L === 'hi' ? x.hi : x.en)

// ── Notes, as taught ──────────────────────────────────────────

export interface MissingSection { id: string; title: string; intro?: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface RawSection { id: string; title: T; intro?: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: RawSection[] = [
  {
    id: 'roles', title: t('Lagna, Lagna lord and Moon', 'लग्न, लग्नेश और चंद्र'),
    intro: t('Missing person, health and theft are the three questions asked most in practice. Whoever asks, these three are read for the missing person. First make sure the person is really missing; why, the chart shows next.', 'लापता व्यक्ति, स्वास्थ्य और चोरी, व्यवहार में यही तीन प्रश्न सबसे अधिक आते हैं। पूछे कोई भी, ये तीनों लापता व्यक्ति के लिए पढ़े जाते हैं। पहले पक्का करें कि व्यक्ति सचमुच लापता है; क्यों, यह कुंडली आगे दिखाएगी।'),
    rows: [
      { term: t('Lagna', 'लग्न'), text: t('The missing person’s body and present state: is there strength left, is life struggling, can they still decide or act for themselves?', 'लापता व्यक्ति का शरीर और अभी की हालत: शरीर में दम बचा है या नहीं, जीवन संघर्ष में है क्या, क्या वह स्वयं निर्णय ले सकता है या कुछ कर सकता है?') },
      { term: t('Lagna lord', 'लग्नेश'), text: t('Their main significator: the direction to look in, and their activity. What are they doing, are they conscious, are they alive?', 'उसका मुख्य कारक: किस दिशा में मिलेगा, और उसकी गतिविधि। क्या कर रहा है, होश में है या नहीं, जीवित है या नहीं?') },
      { term: t('Moon', 'चंद्र'), text: t('Most important: their situation at the moment of the question, their state of mind, the events happening around them and what is about to happen.', 'सबसे महत्त्वपूर्ण: प्रश्न के क्षण उसकी स्थिति, मनःस्थिति, उसके साथ हो रही घटनाएँ और आगे क्या होने वाला है।') },
    ],
    points: [
      t('A disappearance can be a kidnapping, a detention, running away, getting lost, or a mental case wandering about. Being taken for organs is also kidnapping, only with a specific reason.', 'गायब होना अपहरण, हिरासत, भाग जाना, खो जाना, या मानसिक रोगी का इधर-उधर भटकना हो सकता है। अंगों के लिए उठा ले जाना भी अपहरण ही है, बस कारण विशेष है।'),
    ],
  },
  {
    id: 'houses', title: t('What each house shows', 'कौन सा भाव क्या दिखाता है'),
    rows: [
      { term: t('2nd', 'दूसरा'), text: t('The family and its mood now; whether the person reconnects with them (coming home is not the same as reconnecting); whether they come home alive; whether they have money to survive on the road.', 'परिवार और उसका अभी का माहौल; क्या वह परिवार से फिर जुड़ पाएगा (घर लौटना और जुड़ना एक नहीं); क्या जीवित घर लौटेगा; क्या रास्ते में जीने भर का पैसा है।') },
      { term: t('3rd', 'तीसरा'), text: t('Their activity where they are; changing place again and again, near or far; the road they took and its surroundings; siblings and friends; whether they are making an effort themselves and have courage left.', 'जहाँ है वहाँ उसकी गतिविधि; बार-बार जगह बदलना, पास या दूर; जिस रास्ते से गया और उसके आसपास; भाई-बहन और मित्र; क्या वह स्वयं प्रयास कर रहा है और हिम्मत बची है।') },
      { term: t('4th', 'चौथा'), text: t('Their own home, comfort and protection; whether they can reach home; whether they have facilities where they are staying now.', 'उसका अपना घर, सुख और सुरक्षा; क्या घर पहुँच पाएगा; अभी जहाँ रुका है वहाँ सुविधा मिल रही है या नहीं।') },
      { term: t('5th', 'पाँचवाँ'), text: t('Key when someone asks about their own child. Decisions, desires and mental behaviour. Tajika Neelakanthi calls it the house of return, but in practice it showed so in only one or two of fifty to a hundred cases.', 'जब कोई अपनी संतान के बारे में पूछे तब मुख्य। निर्णय, इच्छाएँ और मानसिक व्यवहार। ताजिक नीलकंठी इसे वापसी का भाव कहती है, पर व्यवहार में पचास-सौ में से एक-दो मामलों में ही ऐसा दिखा।') },
      { term: t('6th', 'छठा'), text: t('Disease, enemies, debt, struggle. Is the person under someone’s control? The Lagna lord in the 6th: possibly held by a third party. Influence leaves a person free to act; control does not, and the 6th is control. Also police, court cases, obstacles, injury and how much the body suffers.', 'रोग, शत्रु, ऋण, संघर्ष। क्या व्यक्ति किसी के नियंत्रण में है? लग्नेश छठे में: संभवतः किसी तीसरे के कब्ज़े में। प्रभाव में व्यक्ति अपना काम कर सकता है, नियंत्रण में नहीं, और छठा भाव नियंत्रण है। पुलिस, अदालती मामले, बाधाएँ, चोट और शरीर का कष्ट भी।') },
      { term: t('7th', 'सातवाँ'), text: t('The journey, whether kidnapped, lost or gone of their own accord: travel time and the road; the destination, or where the kidnappers took them; the distance from the querist; the people met on the way; relations.', 'यात्रा, चाहे अपहरण हुआ, खो गया या अपनी मर्ज़ी से गया: यात्रा का समय और रास्ता; गंतव्य, या अपहरणकर्ता कहाँ ले गए; पूछने वाले से दूरी; रास्ते में मिले लोग; संबंध।') },
      { term: t('8th', 'आठवाँ'), text: t('An accident or sudden event; being caught in trouble; danger to life; beating and injury; a sudden, unexpected change of place or situation.', 'दुर्घटना या अचानक घटना; किसी संकट में फँसना; जान का ख़तरा; मारपीट और चोट; जगह या स्थिति में अचानक, अप्रत्याशित बदलाव।') },
      { term: t('9th', 'नौवाँ'), text: t('A long distance, even abroad; pilgrimage; the luck of the matter; the purpose of the journey.', 'लंबी दूरी, विदेश भी; तीर्थ; विषय का भाग्य; यात्रा का उद्देश्य।') },
      { term: t('10th', 'दसवाँ'), text: t('Help from government and officers. The 6th shows whether the police get involved; the 10th whether, once involved, they help. Also whether the person left for some work and finished it, and whether a higher authority must step in. The Sun in the 10th is both authority and an official: read its sign, aspects, nakshatra and ithasala.', 'सरकार और अधिकारियों से सहायता। छठा बताता है पुलिस जुड़ेगी या नहीं; दसवाँ बताता है जुड़ने पर सहायता करेगी या नहीं। व्यक्ति किसी काम से गया और काम पूरा हुआ या नहीं, और क्या किसी ऊँचे अधिकारी के हस्तक्षेप की ज़रूरत है। दसवें में सूर्य अधिकार भी है और अधिकारी भी: उसकी राशि, दृष्टि, नक्षत्र और इत्थशाल पढ़ें।') },
      { term: t('11th', 'ग्यारहवाँ'), text: t('Whether the wish is fulfilled, the querist’s that the person comes back or the person’s own to return; how likely the reunion is; whether the family gets news of them, soon, late or never; whether you can connect with them.', 'इच्छा पूरी होगी या नहीं, पूछने वाले की कि व्यक्ति लौटे या व्यक्ति की अपनी लौटने की; पुनर्मिलन की संभावना कितनी; परिवार को उसकी ख़बर मिलेगी या नहीं, जल्दी, देर से या कभी नहीं; क्या आप उससे जुड़ पाएँगे।') },
      { term: t('12th', 'बारहवाँ'), text: t('Far from their own place: alone, hiding, separated. A hospital, jail, a dark closed room, or a shelter such as an ashram or homestay. Expense or loss, or flight abroad. The 12th never says whether the person is missing; it says how far and how separate they are. The planets show whether by choice or for another reason.', 'अपनी जगह से दूर: अकेला, छिपा, अलग। अस्पताल, जेल, अँधेरा बंद कमरा, या आश्रय जैसे आश्रम या होमस्टे। ख़र्च या हानि, या विदेश भाग जाना। बारहवाँ कभी नहीं बताता कि व्यक्ति लापता है या नहीं; यह बताता है वह कितना दूर और कितना अलग है। ग्रह बताते हैं कि अपनी मर्ज़ी से या किसी और कारण से।') },
    ],
  },
  {
    id: 'relation', title: t('Reading by relation', 'रिश्ते के अनुसार पढ़ना'),
    points: [
      t('The question is usually “our child, brother, father or mother is missing; will they come back?” Ask the relation first.', 'प्रश्न प्रायः यही होता है, “हमारा बच्चा, भाई, पिता या माँ लापता है; क्या लौटेगा?” पहले रिश्ता पूछें।'),
      t('Always read the Lagna, its lord and the Moon; they cannot be ignored. Then make the relation’s house the Lagna (bhāvāt bhāvam): child 5th, father 9th, mother 4th, maternal uncle 6th, and so on, and read every house meaning from there (3rd, 4th, 8th, 11th from the 5th…).', 'लग्न, लग्नेश और चंद्र सदा पढ़ें; इन्हें छोड़ नहीं सकते। फिर रिश्ते के भाव को लग्न बनाएँ (भावात् भावम्): संतान 5वाँ, पिता 9वाँ, माँ 4था, मामा 6ठा, आदि, और हर भाव का अर्थ वहाँ से पढ़ें (5वें से 3रा, 4था, 8वाँ, 11वाँ…)।'),
      t('Do not apply bhāvāt bhāvam to everything; use it when you are stuck. The 7th lord in the Lagna rule uses the praśna chart’s own 7th lord, not the derived chart’s.', 'हर बात में भावात् भावम् न लगाएँ; जब अटकें तब लगाएँ। “सप्तमेश लग्न में” नियम प्रश्न कुंडली का अपना सप्तमेश लेता है, निकाले गए चार्ट का नहीं।'),
      t('The Lagna sign can still show the frame of mind the question comes from, as in the earlier case of the mother asking about her daughter.', 'लग्न की राशि फिर भी बता सकती है कि प्रश्न किस मनःस्थिति से आया, जैसे पिछले उदाहरण में बेटी के बारे में पूछती माँ।'),
    ],
  },
  {
    id: 'mobility', title: t('Movable, fixed and dual Lagna', 'चर, स्थिर और द्विस्वभाव लग्न'),
    intro: t('Read from the praśna Lagna itself, not the derived house.', 'प्रश्न लग्न से ही पढ़ें, निकाले गए भाव से नहीं।'),
    rows: [
      { term: t('Movable (1, 4, 7, 10)', 'चर (1, 4, 7, 10)'), text: t('The place keeps changing: travel. Strong chances of return, and the situation is about to change; whether for better or worse, the rest decides. It does not promise a safe return.', 'जगह बार-बार बदल रही है: यात्रा। लौटने की प्रबल संभावना, और स्थिति बदलने वाली है; अच्छे के लिए या बुरे के लिए, बाक़ी बातें तय करेंगी। सकुशल वापसी का वचन नहीं।') },
      { term: t('Fixed (2, 5, 8, 11)', 'स्थिर (2, 5, 8, 11)'), text: t('Staying in one place. Possibly held: bound, seriously injured, or even dead, since it shows one place for a long time. Return is delayed and news comes late; the situation at the question holds.', 'एक ही जगह रुका। संभवतः बंधन में: हाथ-पाँव बँधे, गंभीर चोट, या मृत्यु भी, क्योंकि यह एक जगह और लंबा समय दिखाता है। वापसी में देर, ख़बर देर से; प्रश्न के समय की स्थिति बनी रहेगी।') },
      { term: t('Dual (3, 6, 9, 12)', 'द्विस्वभाव (3, 6, 9, 12)'), text: t('Nearby, or on the move: in transit between place A and place B (left home for one town, now on the road to the next). Unable to decide, which does not mean fully conscious; it can even be unconsciousness or death. A mix of travel and stay.', 'आसपास, या चलते हुए: जगह क और जगह ख के बीच रास्ते में (घर से एक शहर गया, अब अगले के रास्ते में)। निर्णय नहीं ले पा रहा, जिसका अर्थ पूरे होश में होना नहीं; बेहोशी या मृत्यु भी हो सकती है। यात्रा और ठहराव का मिश्रण।') },
    ],
    points: [
      t('A dual Lagna by degree: 0°–15° works like a fixed sign, 15°–30° like a movable one. (Later in the same class the reverse was said once; check with the teacher.)', 'द्विस्वभाव लग्न अंश से: 0°–15° स्थिर जैसा, 15°–30° चर जैसा। (उसी कक्षा में बाद में एक बार उल्टा कहा गया; शिक्षक से पुष्टि करें।)'),
      t('A movable sign does not mean the person surely returns; a fixed sign does not mean they never will. A safe return needs the Lagna lord, the Moon, the Lagna, the 4th, 7th and 11th in favour.', 'चर राशि का अर्थ यह नहीं कि व्यक्ति अवश्य लौटेगा; स्थिर का अर्थ यह नहीं कि कभी नहीं। सकुशल वापसी के लिए लग्नेश, चंद्र, लग्न, चौथा, सातवाँ और ग्यारहवाँ अनुकूल चाहिए।'),
    ],
  },
  {
    id: 'rise', title: t('How the Lagna sign rises', 'लग्न राशि का उदय'),
    rows: [
      { term: t('Prishthodaya', 'पृष्ठोदय'), text: t('1, 2, 4, 9, 10: Aries, Taurus, Cancer, Sagittarius, Capricorn.', '1, 2, 4, 9, 10: मेष, वृषभ, कर्क, धनु, मकर।') },
      { term: t('Shirshodaya', 'शीर्षोदय'), text: t('3, 5, 6, 7, 8, 11: Gemini, Leo, Virgo, Libra, Scorpio, Aquarius.', '3, 5, 6, 7, 8, 11: मिथुन, सिंह, कन्या, तुला, वृश्चिक, कुंभ।') },
      { term: t('Ubhayodaya', 'उभयोदय'), text: t('12: Pisces.', '12: मीन।') },
    ],
    points: [
      t('Used in the kidnapping and danger yogas (malefics on a prishthodaya Lagna). The rising alone never says death, kidnapping or a fight: a heart can fail on the road or in another city.', 'अपहरण और संकट के योगों में काम आता है (पृष्ठोदय लग्न पर पाप ग्रह)। केवल उदय से मृत्यु, अपहरण या झगड़ा नहीं कह सकते: रास्ते में या किसी दूसरे शहर में हृदय रुक सकता है।'),
    ],
  },
  {
    id: 'safe', title: t('Safe return', 'सकुशल वापसी'),
    points: [
      t('The Lagna lord in ithasala with the Lagna, the 10th, or a planet in the 10th. (The class called the 10th the house of coming back; many texts give the 4th. Confirm.)', 'लग्नेश का लग्न से, दसवें से, या दसवें में बैठे ग्रह से इत्थशाल। (कक्षा में दसवें को लौटने का भाव कहा; कई ग्रंथ चौथा देते हैं। पुष्टि करें।)'),
      t('The 7th lord in the Lagna: they come back on their own; only the time needs checking.', 'सप्तमेश लग्न में: व्यक्ति अपने आप लौटेगा; केवल समय देखना है।'),
      t('The Lagna lord in the 3rd or 9th in ithasala with a planet in the Lagna: already on the road home; the 3rd near, the 9th far and slower, but coming.', 'लग्नेश तीसरे या नौवें में, लग्न के किसी ग्रह से इत्थशाल: घर के रास्ते पर; तीसरा पास, नौवाँ दूर और धीमा, पर आएगा।'),
      t('A movable Lagna with the Moon in the 4th: back happily.', 'चर लग्न और चौथे में चंद्र: हँसी-ख़ुशी लौटेगा।'),
      t('Benefics in kendras with no malefic influence on them: safe and sound.', 'केंद्रों में शुभ ग्रह, उन पर कोई पाप प्रभाव नहीं: सही-सलामत।'),
      t('Jupiter or Venus in the 2nd or 3rd: back soon (2nd, meeting the family again; 3rd, the road). In the 4th: back after finishing their work.', 'दूसरे या तीसरे में गुरु या शुक्र: जल्दी लौटेगा (दूसरा, परिवार से फिर मिलना; तीसरा, रास्ता)। चौथे में: अपना काम पूरा करके लौटेगा।'),
      t('The Moon in the 7th: on the road, towards home. Before concluding, check the 7th sign’s mobility, the 7th lord’s strength, what influences the Moon, and any Moon–Lagna lord ithasala.', 'सातवें में चंद्र: रास्ते में, घर की ओर। निष्कर्ष से पहले देखें सातवीं राशि चर, स्थिर या द्विस्वभाव, सप्तमेश बली या दुर्बल, चंद्र पर किसका प्रभाव, और चंद्र–लग्नेश इत्थशाल।'),
      t('Sun, Mercury, Venus or Jupiter in the 4th or 11th: return and reconnection grow likely (11th, reconnecting).', '4 या 11 में सूर्य, बुध, शुक्र या गुरु: वापसी और फिर जुड़ने की संभावना बढ़ती है (11वाँ, जुड़ना)।'),
      t('Malefics in 3, 6, 11 with benefics in kendras: take it as coming back, and safely.', '3, 6, 11 में पाप और केंद्र में शुभ: मानकर चलें कि लौट रहा है, और सकुशल।'),
      t('The Moon with benefics, or under benefic influence: a safe return is possible.', 'चंद्र शुभ ग्रहों के साथ, या शुभ प्रभाव में: सकुशल वापसी संभव।'),
      t('These small rules say how they come back. Whether they come back, confirm first from the basic rules.', 'ये छोटे नियम बताते हैं कैसे लौटेगा। लौटेगा या नहीं, पहले मूल नियमों से पक्का करें।'),
    ],
  },
  {
    id: 'neelakantha', title: t('Special yogas of Prashna Tantra', 'प्रश्न तंत्र के विशेष योग'),
    points: [
      t('The 7th lord in the Lagna: they return of their own will. It turns up mostly where the person left by choice, like a son who went abroad to study and found work there.', 'सप्तमेश लग्न में: अपनी मर्ज़ी से लौटेगा। यह प्रायः वहीं दिखता है जहाँ व्यक्ति अपनी इच्छा से गया, जैसे पढ़ने विदेश गया बेटा जिसे वहीं नौकरी मिल गई।'),
      t('The Lagna lord in the 2nd or 8th in ithasala with a planet in the 10th: from the 2nd it is a 5–9 link, from the 8th a 3–11 link. The two read differently; the person may or may not return.', 'लग्नेश दूसरे या आठवें में, दसवें के ग्रह से इत्थशाल: दूसरे से यह 5–9 संबंध, आठवें से 3–11। दोनों का अर्थ अलग; व्यक्ति लौट भी सकता है, नहीं भी।'),
      t('The Lagna lord in the 12th with the Moon: certainly far from their place, and an event will make them communicate with you. That comes from the Moon, not from the 12th alone. If the Moon is itself the Lagna lord, see its ithasala with the Lagna or another planet.', 'लग्नेश बारहवें में चंद्र के साथ: निश्चय ही अपनी जगह से दूर, और कोई घटना उसे आपसे संपर्क कराएगी। यह चंद्र से आता है, केवल बारहवें से नहीं। चंद्र ही लग्नेश हो तो उसका लग्न या किसी और ग्रह से इत्थशाल देखें।'),
    ],
  },
  {
    id: 'delay', title: t('Delay in return', 'वापसी में देर'),
    points: [
      t('A fixed Lagna; a weak Lagna lord; malefic influence on the 7th or 8th or the 7th lord; malefic influence on the 4th.', 'स्थिर लग्न; दुर्बल लग्नेश; सातवें या आठवें या सप्तमेश पर पाप प्रभाव; चौथे पर पाप प्रभाव।'),
      t('A hard Saturn influence on the Moon; the 12th or its lord heavy on the Moon or the 4th; the Moon caught between malefics.', 'चंद्र पर शनि का कठोर प्रभाव; बारहवाँ या उसका स्वामी चंद्र या चौथे पर भारी; चंद्र पाप ग्रहों के बीच फँसा।'),
      t('A retrograde or combust Lagna lord also disturbs; but see the retrograde Lagna lord rule below.', 'वक्री या अस्त लग्नेश भी गड़बड़; पर नीचे वक्री लग्नेश का नियम देखें।'),
      t('These show delay but not always: check whether those malefics are in ithasala with a benefic, and by which aspect (5–9 friendly, 1–7 opposition).', 'ये देर दिखाते हैं पर सदा नहीं: देखें क्या उन पाप ग्रहों का किसी शुभ से इत्थशाल है, और किस दृष्टि से (5–9 मित्र, 1–7 विरोध)।'),
    ],
  },
  {
    id: 'place', title: t('Changed place without telling', 'बिना बताए जगह बदली'),
    points: [
      t('The 3rd (short travel) under malefic influence with no benefic protection: gone elsewhere, something is wrong.', 'तीसरा (छोटी यात्रा) पाप प्रभाव में, शुभ सुरक्षा नहीं: कहीं और चला गया, कुछ गड़बड़ है।'),
      t('An active 3rd itself means a change of place; the 3rd lord also active and linked to the Lagna lord makes it almost certain.', 'सक्रिय तीसरा भाव ही जगह बदलना है; तृतीयेश भी सक्रिय और लग्नेश से जुड़ा हो तो लगभग पक्का।'),
    ],
  },
  {
    id: 'captivity', title: t('Kidnapping, jail, detention, or hospital', 'अपहरण, जेल, हिरासत, या अस्पताल'),
    points: [
      t('Saturn and the 12th lead. Saturn in a malefic’s sign in a kendra or trikona under malefic influence; malefic influence on 6, 7, 8, 9 or 12; malefics in trikonas; malefic aspect on a prishthodaya Lagna; Saturn tied to 6, 8 or 12.', 'शनि और बारहवाँ मुख्य। शनि पाप राशि में केंद्र या त्रिकोण में पाप प्रभाव के साथ; 6, 7, 8, 9 या 12 पर पाप प्रभाव; त्रिकोण में पाप ग्रह; पृष्ठोदय लग्न पर पाप दृष्टि; शनि का 6, 8 या 12 से संबंध।'),
      t('A very bad Saturn influence on the Moon: struggle, injuries, the body not at ease. The 6th and 12th linked: separation, solitude, control, a closed place.', 'चंद्र पर शनि का बहुत बुरा प्रभाव: संघर्ष, चोटें, शरीर असहज। छठे और बारहवें का संबंध: अलगाव, अकेलापन, नियंत्रण, बंद जगह।'),
      t('A hospital gives the same yogas. The 6th far more prominent: held by someone. The 6th and 12th equally prominent: possibly a hospital, where a person is also under control, of doctors, medicines and sedatives. Example: went to another city for work, fell ill or had an attack, admitted unconscious, phone off.', 'अस्पताल में भी यही योग आते हैं। छठा कहीं अधिक प्रमुख: किसी के कब्ज़े में। छठा और बारहवाँ बराबर प्रमुख: संभवतः अस्पताल, जहाँ व्यक्ति डॉक्टरों, दवाओं और बेहोशी की दवा के नियंत्रण में होता है। उदाहरण: काम से दूसरे शहर गया, बीमार हुआ या दौरा पड़ा, बेहोश भर्ती, फ़ोन बंद।'),
    ],
  },
  {
    id: 'money-illness', title: t('Stuck for money, or ill', 'पैसे या बीमारी से अटका'),
    rows: [
      { term: t('2nd, 2nd lord', 'दूसरा, द्वितीयेश'), text: t('Money, the main factor. Clearly active and linked with the Moon: the first answer is that the person is stuck for money.', 'पैसा, मुख्य कारक। स्पष्ट सक्रिय और चंद्र से जुड़ा: पहला उत्तर यही कि व्यक्ति पैसे के कारण अटका है।') },
      { term: t('6th', 'छठा'), text: t('Robbed.', 'लूटा गया।') },
      { term: t('8th', 'आठवाँ'), text: t('Dropped or lost, like a sling bag with wallet and phone.', 'गिर गया या खो गया, जैसे बटुआ और फ़ोन वाला झोला।') },
      { term: t('12th', 'बारहवाँ'), text: t('Spent; nothing left.', 'ख़र्च कर दिया; कुछ नहीं बचा।') },
      { term: t('Kendras', 'केंद्र'), text: t('Malefic influence: financial loss.', 'पाप प्रभाव: आर्थिक हानि।') },
    ],
    points: [
      t('People who say all their money was stolen and they cannot get home are often a gang, outside petrol and gas pumps. Nobody remembers numbers now, so a lost phone and wallet leave a person stranded.', 'जो कहते हैं सारा पैसा चोरी हो गया, घर जाने का पैसा नहीं, वे प्रायः गिरोह होते हैं, पेट्रोल और गैस पंप के बाहर। आजकल किसी को नंबर याद नहीं रहते, इसलिए फ़ोन और बटुआ खोते ही व्यक्ति फँस जाता है।'),
      t('Ill in a controlled place: the 6th prominent, the 8th for something serious like an attack, the 12th for hospital. The Lagna lord tied to the 6th or 8th, an afflicted Moon and a weak 4th: ill, or seriously ill. An afflicted Saturn in the 9th: obstacles and illness on the journey.', 'नियंत्रित जगह में बीमार: छठा प्रमुख, गंभीर बात जैसे दौरे के लिए आठवाँ, अस्पताल के लिए बारहवाँ। लग्नेश छठे या आठवें से जुड़ा, पीड़ित चंद्र और दुर्बल चौथा: बीमार, या गंभीर बीमार। नौवें में पीड़ित शनि: यात्रा में बाधा और बीमारी।'),
    ],
  },
  {
    id: 'danger', title: t('Danger to life (read with great care)', 'जान का ख़तरा (बहुत सावधानी से)'),
    intro: t('Read these very carefully, or you will set a family weeping for nothing. The confirming death yogas come in a later class.', 'इन्हें बहुत सावधानी से पढ़ें, नहीं तो बिना कारण परिवार में रोना-पीटना मचा देंगे। मृत्यु की पुष्टि वाले योग अगली कक्षा में।'),
    points: [
      t('A prishthodaya Lagna under malefic aspect or influence with no benefic influence anywhere, and an afflicted Mercury in the 6th.', 'पृष्ठोदय लग्न पर पाप दृष्टि या प्रभाव, कहीं से शुभ प्रभाव नहीं, साथ में छठे में पीड़ित बुध।'),
      t('The Lagna lord or Moon very weak (combust, debilitated) in the 4th, 6th or 8th, in ithasala with the 8th lord, with no benefic protection.', 'लग्नेश या चंद्र चौथे, छठे या आठवें में बहुत दुर्बल (अस्त, नीच), अष्टमेश से इत्थशाल, कोई शुभ सुरक्षा नहीं।'),
      t('The 8th lord tied to the Lagna lord or Moon like husband and wife: together, or in 1–7 or 3–11 aspect.', 'अष्टमेश का लग्नेश या चंद्र से पति-पत्नी जैसा संबंध: साथ, या 1–7 या 3–11 दृष्टि में।'),
      t('A badly afflicted Saturn in the 8th; malefic influence on the Lagna, trikonas, kendras, 6th and 8th.', 'आठवें में बहुत पीड़ित शनि; लग्न, त्रिकोण, केंद्र, छठे और आठवें पर पाप प्रभाव।'),
    ],
  },
  {
    id: 'moon', title: t('The Moon and what afflicts it', 'चंद्र और उसकी पीड़ा'),
    rows: [
      { term: t('Good Moon', 'शुभ चंद्र'), text: t('Help, support and protection; news of the person comes; if in trouble, a way out.', 'सहायता, सहारा और सुरक्षा; व्यक्ति की ख़बर आएगी; संकट में हो तो निकलने का रास्ता।') },
      { term: t('Saturn', 'शनि'), text: t('Delay, obstacles, mental suffering, a disturbed mind.', 'देर, बाधाएँ, मानसिक कष्ट, अशांत मन।') },
      { term: t('Mars', 'मंगल'), text: t('Injury; a fight has happened.', 'चोट; लड़ाई-झगड़ा हुआ।') },
      { term: t('Rahu', 'राहु'), text: t('Hiding; the information that comes will be false; left under an illusion or someone’s persuasion.', 'छिपा बैठा है; जो ख़बर मिलेगी वह ग़लत होगी; किसी भ्रम या किसी के बहकावे में निकल गया।') },
      { term: t('Durdhara', 'दुरधरा'), text: t('Benefics on both sides of the Moon (the houses beside it, not with it): support from friends and people, protection from well-wishers, known people even in the police. Help comes even if the situation is not favourable.', 'चंद्र के दोनों ओर शुभ ग्रह (बगल के भावों में, साथ नहीं): मित्रों और लोगों से सहारा, शुभचिंतकों से सुरक्षा, पुलिस में भी पहचान वाले। स्थिति अनुकूल न हो तब भी सहायता मिलेगी।') },
      { term: t('Pāpa durdhara', 'पाप दुरधरा'), text: t('Malefics on both sides: the reverse. With the 6th and 8th involved, illness too, and the person’s independence compromised.', 'दोनों ओर पाप ग्रह: उल्टा फल। छठे और आठवें का प्रभाव हो तो बीमारी भी, और व्यक्ति की स्वतंत्रता में बाधा।') },
    ],
    points: [
      t('Not every detention is by force: friends may have kept them. A two-day hill-station trip becomes ten days with no network. The 4th will be good then, as they are there by choice and happy.', 'हर रुकावट ज़बरदस्ती नहीं: मित्रों ने रोक लिया हो सकता है। दो दिन का पहाड़ी सफ़र दस दिन का हो जाता है और वहाँ नेटवर्क ही नहीं। तब चौथा अच्छा होगा, क्योंकि व्यक्ति अपनी मर्ज़ी से वहाँ है और ख़ुश है।'),
    ],
  },
  {
    id: 'twelfth', title: t('Benefics in the 12th', 'बारहवें में शुभ ग्रह'),
    points: [
      t('In Tajika praśna: Sun, Mercury, Venus or Jupiter in the 12th (the Sun here as authority and support). The person may not come back: gone far and comfortable there; whoever went far stays far. Whether they communicate is another matter.', 'ताजिक प्रश्न में: बारहवें में सूर्य, बुध, शुक्र या गुरु (यहाँ सूर्य अधिकार और सहारे के रूप में)। व्यक्ति शायद न लौटे: दूर चला गया और वहाँ सुखी; जो दूर गया वह दूर ही रहेगा। संपर्क करेगा या नहीं, अलग बात।'),
      t('Benefics and malefics together there (with Rahu, Ketu, Saturn or Mars): conditional.', 'वहाँ शुभ और पाप दोनों (राहु, केतु, शनि या मंगल के साथ): सशर्त।'),
      t('Exception: a strong Lagna lord in ithasala with the Lagna and a Moon under benefic aspect: comfortable there, yet may return.', 'अपवाद: बली लग्नेश का लग्न से इत्थशाल और चंद्र पर शुभ दृष्टि: वहाँ सुखी, फिर भी लौट सकता है।'),
    ],
  },
  {
    id: 'pairs', title: t('Houses to read together', 'साथ पढ़ने वाले भाव'),
    rows: [
      { term: t('3rd + 7th', '3 + 7'), text: t('The 3rd is activity on the road, changing place and the person’s own effort to return; the 7th is the road’s quality (potholes or a four-lane expressway), comfort on the journey, the destination, people met and the distance from home. Example: Mars aspecting the 3rd lord, Saturn in the 3rd, a benefic in the 7th and an exalted Lagna lord: the place changed with delay and discomfort, but protection and comfort come.', 'तीसरा रास्ते की गतिविधि, जगह बदलना और लौटने का अपना प्रयास; सातवाँ रास्ते का स्तर (गड्ढे या चार लेन का एक्सप्रेसवे), यात्रा में सुख, गंतव्य, मिले लोग और घर से दूरी। उदाहरण: तृतीयेश पर मंगल की दृष्टि, तीसरे में शनि, सातवें में शुभ और उच्च लग्नेश: जगह बदली, देर और असुविधा के साथ, पर सुरक्षा और सुख मिलेगा।') },
      { term: t('4th strong, 12th weak', '4 बली, 12 दुर्बल'), text: t('May be far, but in a protected place.', 'दूर हो सकता है, पर सुरक्षित जगह में।') },
      { term: t('4th weak, 12th strong', '4 दुर्बल, 12 बली'), text: t('Gone far from home; home is left behind.', 'घर से दूर निकल गया; घर छूट गया।') },
      { term: t('Both weak', 'दोनों दुर्बल'), text: t('Home left behind, and uncomfortable too.', 'घर भी छूटा और असुविधा भी।') },
    ],
    points: [
      t('In missing cases always read the 3rd, 7th, 4th and 12th, the houses themselves as well as their lords, then the Lagna lord and the Moon.', 'लापता मामलों में सदा 3, 7, 4 और 12 पढ़ें, उनके स्वामियों के साथ भाव भी, फिर लग्नेश और चंद्र।'),
      t('A benefic and a malefic in one house (say the 4th): see their degrees and which is faster, and say which way it is changing, comfortable turning uncomfortable or the reverse. The querist usually comes two to four days late, so the chart shows the trend so far.', 'एक भाव में शुभ और पाप दोनों (जैसे चौथा): उनके अंश और कौन तेज़ है देखें, और बताएँ बदलाव किस ओर, सुख से असुविधा या उल्टा। पूछने वाला प्रायः दो-चार दिन बाद आता है, इसलिए कुंडली अब तक का रुझान दिखाती है।'),
    ],
  },
  {
    id: 'moving', title: t('Travelling now, or halted?', 'अभी यात्रा में, या रुका हुआ?'),
    rows: [
      { term: t('Movable', 'चर'), text: t('Moving and active; the old position has changed; coming quickly. If held (hospital, kidnap, jail, detained by police): the situation changes, and soon.', 'चलता और सक्रिय; पुरानी स्थिति बदल गई; तेज़ी से आ रहा। बंधन में हो (अस्पताल, अपहरण, जेल, पुलिस की हिरासत): स्थिति बदलेगी, और जल्दी।') },
      { term: t('Fixed', 'स्थिर'), text: t('Halted somewhere; somewhat late. If held: stays there for now.', 'कहीं रुका; कुछ देर से। बंधन में हो: अभी वहीं रहेगा।') },
      { term: t('Dual', 'द्विस्वभाव'), text: t('In transit; see the degree. If held: also see whether the person is confused, stay or go, get free or not.', 'रास्ते में; अंश देखें। बंधन में हो: यह भी देखें कि व्यक्ति स्वयं उलझन में तो नहीं, रुके या चले, छूटे या नहीं।') },
    ],
  },
  {
    id: 'retro', title: t('A retrograde Lagna lord', 'वक्री लग्नेश'),
    points: [
      t('It first looks like trouble, but retrogression is good in praśna. A retrograde Lagna lord with the Moon in the Lagna in ithasala with any retrograde planet: back very soon and safe.', 'पहले गड़बड़ लगता है, पर प्रश्न में वक्रत्व अच्छा है। वक्री लग्नेश और लग्न में चंद्र का किसी भी वक्री ग्रह से इत्थशाल: बहुत जल्दी और सकुशल लौटेगा।'),
      t('A retrograde planet’s nature is to come back to the position it held; the lost person wants to return to the same state. The Moon in the Lagna makes it quick; the Moon’s condition shows in what condition.', 'वक्री ग्रह का स्वभाव उसी स्थिति में लौटना है जहाँ वह था; खोया व्यक्ति उसी स्थिति में लौटना चाहता है। लग्न का चंद्र इसे जल्दी करता है; चंद्र की दशा बताती है किस हालत में।'),
      t('Retrograde does not guarantee a return. Saturn stays retrograde about 127–137 days, Mars up to about 90; whether they return when it turns direct needs the planet’s strength and house too.', 'वक्री होना वापसी का वचन नहीं। शनि लगभग 127–137 दिन वक्री रहता है, मंगल लगभग 90 दिन तक; मार्गी होने पर लौटेगा या नहीं, इसके लिए ग्रह का बल और भाव भी चाहिए।'),
    ],
  },
  {
    id: 'timing', title: t('Timing the return', 'वापसी का समय'),
    intro: t('First confirm that they return and in what condition. The detailed arithmetic comes later.', 'पहले पक्का करें कि लौटेगा और किस हालत में। विस्तृत गणना बाद में।'),
    points: [
      t('The strongest planet: how far it sits from the Lagna gives the time (the most common way).', 'सबसे बली ग्रह: वह लग्न से कितनी दूर है, उससे समय (सबसे सामान्य तरीका)।'),
      t('Movable sign: as counted. Fixed: double it (2 days become 4). Dual: three times.', 'चर राशि: जैसा गिना। स्थिर: दुगना (2 दिन के 4)। द्विस्वभाव: तीन गुना।'),
      t('A retrograde 7th lord: each retrograde planet gives a time band.', 'वक्री सप्तमेश: हर वक्री ग्रह एक समय-सीमा देता है।'),
      t('The Lagna lord’s degree and its ithasala with the Moon: when it perfects gives the exact time.', 'लग्नेश के अंश और चंद्र से उसका इत्थशाल: वह कब पूरा होगा, उससे सटीक समय।'),
      t('The Moon moving into a benefic sign is a pointer too; distance is secondary.', 'चंद्र का शुभ राशि में जाना भी संकेत; दूरी गौण।'),
    ],
  },
  {
    id: 'checklist', title: t('Checklist', 'जाँच-सूची'),
    points: [
      t('1. Ask the relation; derive its house, but keep the praśna Lagna central.', '1. रिश्ता पूछें; उसका भाव निकालें, पर प्रश्न लग्न केंद्र में रखें।'),
      t('2. Lagna: body and condition. Lagna lord: significator, direction, activity. Moon: the present and what comes next.', '2. लग्न: शरीर और हालत। लग्नेश: कारक, दिशा, गतिविधि। चंद्र: अभी और आगे।'),
      t('3. Lagna sign: movable, fixed or dual (by degree if dual); prishthodaya or not.', '3. लग्न राशि: चर, स्थिर या द्विस्वभाव (द्विस्वभाव हो तो अंश से); पृष्ठोदय है या नहीं।'),
      t('4. Safe return, delay, changed place, kidnap or jail or hospital, money or illness, danger.', '4. सकुशल वापसी, देर, जगह बदली, अपहरण या जेल या अस्पताल, पैसा या बीमारी, संकट।'),
      t('5. 3rd with 7th, 4th with 12th; benefics in the 12th.', '5. तीसरा सातवें के साथ, चौथा बारहवें के साथ; बारहवें में शुभ।'),
      t('6. The Moon’s afflictions (Saturn, Mars, Rahu); durdhara or pāpa durdhara.', '6. चंद्र की पीड़ा (शनि, मंगल, राहु); दुरधरा या पाप दुरधरा।'),
      t('7. A retrograde Lagna lord, retrograde planets and ithasala.', '7. वक्री लग्नेश, वक्री ग्रह और इत्थशाल।'),
      t('8. Timing last.', '8. समय सबसे अंत में।'),
    ],
  },
  {
    id: 'cases', title: t('Cases from class', 'कक्षा के उदाहरण'),
    points: [
      t('A question from three or four months earlier pointed to a water body; the body was found near a drain.', 'तीन-चार महीने पहले का प्रश्न जल-स्थान की ओर संकेत करता था; शव नाले के पास मिला।'),
      t('Cancer Lagna with its lord the Moon in the 8th: a shop had caught fire; the man handed his mother the important things, said “I’m coming”, and did not return. Read: the body would be found in two days, in the shop’s godown on the second or third floor. There were troubles at home. To be looked at again.', 'कर्क लग्न, उसका स्वामी चंद्र आठवें में: दुकान में आग लगी थी; व्यक्ति ने ज़रूरी सामान माँ को सौंपा, कहा “मैं आ रहा हूँ”, और नहीं लौटा। पढ़ा गया: दो दिन में शव मिलेगा, दुकान के गोदाम में दूसरी या तीसरी मंज़िल पर। घर में परेशानियाँ चल रही थीं। फिर से देखा जाएगा।'),
      t('A husband asked about his wife, who had left with their child (after the pandemic years).', 'एक पति ने अपनी पत्नी के बारे में पूछा, जो बच्चे को लेकर चली गई थी (महामारी के बाद के वर्षों में)।'),
    ],
  },
  {
    id: 'next', title: t('Next class, books and open points', 'अगली कक्षा, पुस्तकें और खुले प्रश्न'),
    points: [
      t('Next: the road and its surroundings (trees, thorns, expressway, potholes, village or farm road) from the 7th sign, by whether it is human, watery, quadruped or biped, worked on Pisces in the 7th; then the confirming death yogas. Directions, planet significations and sign elements carry over from the theft chapter.', 'अगली बार: रास्ता और उसका परिवेश (पेड़, काँटे, एक्सप्रेसवे, गड्ढे, गाँव या खेत की सड़क) सातवीं राशि से, वह मानव, जल, चतुष्पद या द्विपद है इससे, सातवें में मीन पर करके; फिर मृत्यु की पुष्टि वाले योग। दिशाएँ, ग्रहों के कारकत्व और राशियों के तत्व चोरी वाले अध्याय से आते हैं।'),
      t('Books: Neelakantha’s Prashna Tantra (the special yogas), Tajika Neelakanthi (the 5th as the house of return), and Deepak Kapoor’s praśna book (about 8 no-journey or no-return and about 101 safe-return combinations).', 'पुस्तकें: नीलकंठ का प्रश्न तंत्र (विशेष योग), ताजिक नीलकंठी (पाँचवाँ वापसी का भाव), और दीपक कपूर की प्रश्न पुस्तक (लगभग 8 यात्रा या वापसी नहीं, और लगभग 101 सकुशल वापसी के योग)।'),
      t('To confirm with the teacher: the 10th as the house of return; the dual-sign degree halves; whether the safe-return rule meant the 7th lord in the Lagna, or the Lagna lord or 7th lord there.', 'शिक्षक से पुष्टि करनी है: दसवाँ वापसी का भाव; द्विस्वभाव राशि के अंश के आधे; सकुशल वापसी का नियम सप्तमेश लग्न में था, या लग्नेश या सप्तमेश वहाँ।'),
      t('Collect missing-person charts from books and earlier classes for practice.', 'अभ्यास के लिए पुस्तकों और पिछली कक्षाओं से लापता व्यक्ति की कुंडलियाँ जुटाएँ।'),
    ],
  },
]

export function missingClassSections(L: EngineLang = 'en'): MissingSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, L),
    ...(s.intro ? { intro: P(s.intro, L) } : {}),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, L), text: P(r.text, L) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, L)) } : {}),
  }))
}

// ── The class's checks on the cast chart ─────────────────────

export type MissingTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface MissingItem { id: string; tone: MissingTone; text: string }
export type MissingGroupId = 'state' | 'safe' | 'delay' | 'place' | 'held' | 'money' | 'danger' | 'moon' | 'homeAway' | 'timing'
export interface MissingGroup { id: MissingGroupId; title: string; items: MissingItem[] }

export interface MissingClassReading {
  /** Movable: moving; fixed: halted; dual: by the rising degree (0–15° fixed-like, 15–30° movable-like). */
  state: 'moving' | 'halted' | 'transit-halted' | 'transit-moving'
  mobility: Mobility
  /** Pointers counted for a safe return and for delay. */
  safe: number
  delay: number
  /** Held somewhere: 'control' when the 6th leads, 'hospital' when the 6th and 12th are level. */
  held: 'control' | 'hospital' | null
  /** Danger yogas found; read with great care, never alone. */
  danger: number
  groups: MissingGroup[]
}

const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const lordOf = (r: Rashi): GrahaId => SIGN_LORD[r - 1]
const houseFrom = (from: Rashi, sign: Rashi) => ((sign - from + 12) % 12) + 1
const nth = (from: Rashi, n: number): Rashi => ((((from - 1 + n - 1) % 12) + 12) % 12 + 1) as Rashi
const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const NATURAL_MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const MALEFIC_SIGNS: Rashi[] = [1, 5, 8, 10, 11]
const KENDRA = [1, 4, 7, 10]
const TRIKONA = [1, 5, 9]
const MULT: Record<Mobility, number> = { movable: 1, fixed: 2, dual: 3 }
const ORD_HI = ['', 'पहले', 'दूसरे', 'तीसरे', 'चौथे', 'पाँचवें', 'छठे', 'सातवें', 'आठवें', 'नौवें', 'दसवें', 'ग्यारहवें', 'बारहवें']
const ordEn = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`

export function readMissingClass(c: TravellerChart, L: EngineLang = 'en'): MissingClassReading {
  const hi = L === 'hi'
  const s = (en: string, h: string) => (hi ? h : en)
  const N = (g: GrahaId) => (hi ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
  const names = (gs: GrahaData[]) => gs.map(g => N(g.id)).join(', ')
  const asc = c.ascRashi
  const ascDeg = (((c.ascDegree % 360) + 360) % 360) % 30
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const house = (g: GrahaData) => houseFrom(asc, g.rashi)
  const sign = (h: number) => nth(asc, h)
  const lordH = (h: number) => G.get(lordOf(sign(h)))
  const su = G.get('Su'), mo = G.get('Mo'), sa = G.get('Sa')
  const elong = su && mo ? Math.min(Math.abs(mo.lonSidereal - su.lonSidereal), 360 - Math.abs(mo.lonSidereal - su.lonSidereal)) : 180
  const isMal = (x: GrahaData): boolean => NATURAL_MALEFIC.has(x.id) || (x.id === 'Me' && nine.some(y => y.rashi === x.rashi && NATURAL_MALEFIC.has(y.id))) || (x.id === 'Mo' && elong < 12)
  const isBen = (x: GrahaData) => !isMal(x)
  const aspects = (g: GrahaData, target: Rashi) => g.rashi !== target && hasParasharaAspect(g.rashi, g.id, target)
  /** Planets in a sign or aspecting it. */
  const onSign = (target: Rashi, except?: GrahaId) => nine.filter(x => x.id !== except && (x.rashi === target || aspects(x, target)))
  const malOn = (target: Rashi, except?: GrahaId) => onSign(target, except).filter(isMal)
  const benOn = (target: Rashi, except?: GrahaId) => onSign(target, except).filter(isBen)
  const inH = (h: number) => nine.filter(x => house(x) === h)
  const link = (a?: GrahaData, b?: GrahaData) => (a && b && a.id !== b.id && TAJIKA_SEVEN.includes(a.id) && TAJIKA_SEVEN.includes(b.id) ? tajikaLink(a, b) : null)
  const ith = (a?: GrahaData, b?: GrahaData) => link(a, b)?.type === 'ithasala'
  /** Together, in Parashari aspect either way, or in Tajika contact. */
  const tied = (a?: GrahaData, b?: GrahaData) => !!a && !!b && a.id !== b.id && (a.rashi === b.rashi || aspects(a, b.rashi) || aspects(b, a.rashi) || (link(a, b)?.type ?? 'none') !== 'none')
  const strength = (g: GrahaData) => mookStrength(g, asc, c.d9?.[g.id])
  const weak = (g: GrahaData) => g.dignity === 'debilitated' || g.isCombust || [6, 8, 12].includes(house(g)) || strength(g) < 0
  const strong = (g: GrahaData) => !weak(g) && (['exalted', 'moolatrikona', 'own'].includes(g.dignity) || strength(g) >= 2)

  const ll = lordH(1)
  const groups: MissingGroup[] = []
  const add = (id: MissingGroupId, title: T, items: MissingItem[]) => { if (items.length) groups.push({ id, title: P(title, L), items }) }

  // ── State of the person now ──
  const mobility = mobilityOf(asc)
  const firstHalf = ascDeg < 15
  const state: MissingClassReading['state'] = mobility === 'movable' ? 'moving' : mobility === 'fixed' ? 'halted' : firstHalf ? 'transit-halted' : 'transit-moving'
  const st: MissingItem[] = []
  st.push(mobility === 'movable'
    ? { id: 'movable', tone: 'good', text: s('Movable Lagna: moving and active, the situation is changing; strong chances of return, coming quickly. If held, the hold changes soon.', 'चर लग्न: चलता और सक्रिय, स्थिति बदल रही है; लौटने की प्रबल संभावना, तेज़ी से। बंधन में हो तो वह जल्दी बदलेगा।') }
    : mobility === 'fixed'
      ? { id: 'fixed', tone: 'bad', text: s('Fixed Lagna: halted in one place; the situation at the question holds and return is delayed. If held, stays held for now.', 'स्थिर लग्न: एक जगह रुका; प्रश्न के समय की स्थिति बनी रहेगी और वापसी में देर। बंधन में हो तो अभी वहीं रहेगा।') }
      : { id: 'dual', tone: 'mixed', text: s(`Dual Lagna at ${Math.floor(ascDeg)}°: in transit between two places, unable to decide. ${firstHalf ? 'First half: leans fixed, more stay than movement.' : 'Second half: leans movable, more movement than stay.'} (The class once gave the halves the other way round.)`, `द्विस्वभाव लग्न ${Math.floor(ascDeg)}° पर: दो जगहों के बीच रास्ते में, निर्णय नहीं ले पा रहा। ${firstHalf ? 'पहला आधा: स्थिर की ओर, गति से अधिक ठहराव।' : 'दूसरा आधा: चर की ओर, ठहराव से अधिक गति।'} (कक्षा में एक बार आधे उल्टे बताए गए।)`) })
  const rise = riseOf(asc)
  st.push({ id: 'rise', tone: 'neutral', text: rise === 'prishto'
    ? s('Prishthodaya Lagna: watch for malefics on it in the kidnapping and danger checks.', 'पृष्ठोदय लग्न: अपहरण और संकट की जाँच में उस पर पाप ग्रह देखें।')
    : rise === 'shirsho' ? s('Shirshodaya Lagna.', 'शीर्षोदय लग्न।') : s('Ubhayodaya Lagna (Pisces): the outcome may go either way.', 'उभयोदय लग्न (मीन): फल किसी भी ओर जा सकता है।') })
  if (ll) st.push({ id: 'll', tone: weak(ll) ? 'bad' : strong(ll) ? 'good' : 'neutral', text: s(`Lagna lord ${N(ll.id)} (the person) in the ${ordEn(house(ll))}${ll.isRetro ? ', retrograde' : ''}${ll.isCombust ? ', combust' : ''}: ${weak(ll) ? 'weak' : strong(ll) ? 'strong' : 'middling'}.`, `लग्नेश ${N(ll.id)} (व्यक्ति) ${ORD_HI[house(ll)]} भाव में${ll.isRetro ? ', वक्री' : ''}${ll.isCombust ? ', अस्त' : ''}: ${weak(ll) ? 'दुर्बल' : strong(ll) ? 'बली' : 'मध्यम'}।`) })
  if (c.relation && c.relation !== 'self') {
    const rh = RELATION_HOUSE[c.relation]
    const rl = lordH(rh)
    if (rl) st.push({ id: 'relation', tone: 'neutral', text: s(`Asked by a relative: the ${ordEn(rh)} is the person too. Its lord ${N(rl.id)} sits in the ${ordEn(houseFrom(sign(rh), rl.rashi))} from it. Keep the praśna Lagna, its lord and the Moon central.`, `रिश्तेदार ने पूछा: ${ORD_HI[rh]} भाव भी वही व्यक्ति है। उसका स्वामी ${N(rl.id)} उससे ${ORD_HI[houseFrom(sign(rh), rl.rashi)]} में। प्रश्न लग्न, लग्नेश और चंद्र केंद्र में रखें।`) })
  }
  add('state', t('The person now', 'व्यक्ति अभी'), st)

  // ── Safe return ──
  const sf: MissingItem[] = []
  if (ll) {
    const hits = [...inH(1), ...inH(10)].filter(x => ith(ll, x))
    if (hits.length) sf.push({ id: 'll-1-10', tone: 'good', text: s(`Lagna lord in ithasala with ${names(hits)} in the Lagna or 10th: return.`, `लग्नेश का लग्न या दसवें के ${names(hits)} से इत्थशाल: वापसी।`) })
  }
  const l7 = lordH(7)
  if (l7 && house(l7) === 1) sf.push({ id: 'l7-lagna', tone: 'good', text: s(`7th lord ${N(l7.id)} in the Lagna: comes back on their own; only the time needs checking.`, `सप्तमेश ${N(l7.id)} लग्न में: अपने आप लौटेगा; केवल समय देखना है।`) })
  if (ll && [3, 9].includes(house(ll))) {
    const hits = inH(1).filter(x => ith(ll, x))
    if (hits.length) sf.push({ id: 'll-3-9', tone: 'good', text: s(`Lagna lord in the ${ordEn(house(ll))} in ithasala with ${names(hits)} in the Lagna: already on the road home${house(ll) === 3 ? ', not far' : ', far, so it takes time'}.`, `लग्नेश ${ORD_HI[house(ll)]} में, लग्न के ${names(hits)} से इत्थशाल: घर के रास्ते पर${house(ll) === 3 ? ', दूर नहीं' : ', दूर, इसलिए समय लगेगा'}।`) })
  }
  if (ll && [2, 8].includes(house(ll))) {
    const hits = inH(10).filter(x => ith(ll, x))
    if (hits.length) sf.push({ id: 'll-2-8', tone: 'mixed', text: s(`Lagna lord in the ${ordEn(house(ll))} in ithasala with ${names(hits)} in the 10th, a ${house(ll) === 2 ? '5–9' : '3–11'} link: may or may not return.`, `लग्नेश ${ORD_HI[house(ll)]} में, दसवें के ${names(hits)} से इत्थशाल, ${house(ll) === 2 ? '5–9' : '3–11'} संबंध: लौट भी सकता है, नहीं भी।`) })
  }
  if (ll && mo && house(ll) === 12 && ll.id !== 'Mo' && (ll.rashi === mo.rashi || ith(ll, mo))) sf.push({ id: 'll-12-moon', tone: 'mixed', text: s('Lagna lord in the 12th with the Moon: far from their place, but an event will make them get in touch.', 'लग्नेश बारहवें में चंद्र के साथ: अपनी जगह से दूर, पर कोई घटना उसे संपर्क कराएगी।') })
  if (mobility === 'movable' && mo && house(mo) === 4) sf.push({ id: 'movable-moon4', tone: 'good', text: s('Movable Lagna and the Moon in the 4th: back happily.', 'चर लग्न और चौथे में चंद्र: हँसी-ख़ुशी लौटेगा।') })
  const kBen = nine.filter(x => KENDRA.includes(house(x)) && isBen(x))
  if (kBen.length && kBen.every(x => malOn(x.rashi, x.id).length === 0)) sf.push({ id: 'kendra-ben', tone: 'good', text: s(`Benefics ${names(kBen)} in kendras with no malefic on them: safe and sound.`, `केंद्र में शुभ ${names(kBen)}, उन पर पाप नहीं: सही-सलामत।`) })
  const jv = nine.filter(x => (x.id === 'Ju' || x.id === 'Ve') && [2, 3, 4].includes(house(x)))
  for (const x of jv) sf.push({ id: `jv-${x.id}`, tone: 'good', text: house(x) === 4
    ? s(`${N(x.id)} in the 4th: comes back after finishing their work.`, `चौथे में ${N(x.id)}: अपना काम पूरा करके लौटेगा।`)
    : s(`${N(x.id)} in the ${ordEn(house(x))}: back soon.`, `${ORD_HI[house(x)]} में ${N(x.id)}: जल्दी लौटेगा।`) })
  if (mo && house(mo) === 7) {
    const m7 = mobilityOf(sign(7))
    const mt = { movable: s('movable', 'चर'), fixed: s('fixed', 'स्थिर'), dual: s('dual', 'द्विस्वभाव') }[m7]
    const moMal = malOn(mo.rashi, 'Mo').length, moBen = benOn(mo.rashi, 'Mo').length
    const tone: MissingTone = moMal && !moBen ? 'mixed' : 'good'
    sf.push({ id: 'moon7', tone, text: s(`Moon in the 7th: on the road towards home. The 7th is ${mt}; its lord is ${l7 ? (weak(l7) ? 'weak' : strong(l7) ? 'strong' : 'middling') : '—'}; the Moon has ${moBen ? 'benefic' : moMal ? 'malefic' : 'no'} influence${ll && ll.id !== 'Mo' && ith(ll, mo) ? ', and is in ithasala with the Lagna lord' : ''}.`,
      `सातवें में चंद्र: घर की ओर रास्ते में। सातवाँ ${mt} है; उसका स्वामी ${l7 ? (weak(l7) ? 'दुर्बल' : strong(l7) ? 'बली' : 'मध्यम') : '—'}; चंद्र पर ${moBen ? 'शुभ' : moMal ? 'पाप' : 'कोई'} प्रभाव${ll && ll.id !== 'Mo' && ith(ll, mo) ? ', और लग्नेश से इत्थशाल' : ''}।`) })
  }
  const r411 = nine.filter(x => ['Su', 'Me', 'Ve', 'Ju'].includes(x.id) && [4, 11].includes(house(x)))
  if (r411.length) sf.push({ id: 'four-eleven', tone: 'good', text: s(`${names(r411)} in the 4th or 11th: return and reconnection grow likely.`, `4 या 11 में ${names(r411)}: वापसी और जुड़ने की संभावना बढ़ती है।`) })
  const mal3611 = nine.filter(x => isMal(x) && [3, 6, 11].includes(house(x)))
  if (mal3611.length && kBen.length && !nine.some(x => isMal(x) && KENDRA.includes(house(x)))) sf.push({ id: 'upachaya', tone: 'good', text: s(`Malefics ${names(mal3611)} in 3, 6, 11 and benefics in kendras: coming back, and safely.`, `3, 6, 11 में पाप ${names(mal3611)} और केंद्र में शुभ: लौट रहा है, और सकुशल।`) })
  if (mo && benOn(mo.rashi, 'Mo').length && !malOn(mo.rashi, 'Mo').length) sf.push({ id: 'moon-ben', tone: 'good', text: s(`Moon with or under ${names(benOn(mo.rashi, 'Mo'))} and no malefic: a safe return is possible.`, `चंद्र ${names(benOn(mo.rashi, 'Mo'))} के साथ या प्रभाव में, पाप नहीं: सकुशल वापसी संभव।`) })
  if (ll && ll.isRetro && mo && house(mo) === 1) {
    const retro = nine.filter(x => x.isRetro && x.id !== 'Mo' && ith(mo, x))
    if (retro.length) sf.push({ id: 'retro-ll', tone: 'good', text: s(`Retrograde Lagna lord and the Moon in the Lagna in ithasala with retrograde ${names(retro)}: back very soon and safe.`, `वक्री लग्नेश और लग्न का चंद्र वक्री ${names(retro)} से इत्थशाल में: बहुत जल्दी और सकुशल।`) })
  }
  if (ll && ll.isRetro && !sf.some(x => x.id === 'retro-ll')) sf.push({ id: 'retro-ll-only', tone: 'mixed', text: s('Retrograde Lagna lord: turning back towards its own place; good in praśna, but it does not guarantee the return by itself.', 'वक्री लग्नेश: अपनी जगह की ओर लौटता हुआ; प्रश्न में शुभ, पर अकेले वापसी का वचन नहीं।') })
  add('safe', t('Return', 'वापसी'), sf)

  // ── Delay ──
  const dl: MissingItem[] = []
  if (mobility === 'fixed') dl.push({ id: 'fixed', tone: 'bad', text: s('Fixed Lagna.', 'स्थिर लग्न।') })
  if (ll && weak(ll)) dl.push({ id: 'll-weak', tone: 'bad', text: s(`Lagna lord ${N(ll.id)} weak${ll.isCombust ? ' and combust' : ''}.`, `लग्नेश ${N(ll.id)} दुर्बल${ll.isCombust ? ' और अस्त' : ''}।`) })
  const m78 = [...new Set([...malOn(sign(7)), ...malOn(sign(8)), ...(l7 ? malOn(l7.rashi, l7.id) : [])])]
  if (m78.length) dl.push({ id: 'mal-7-8', tone: 'bad', text: s(`Malefic influence (${names(m78)}) on the 7th, 8th or 7th lord.`, `सातवें, आठवें या सप्तमेश पर पाप प्रभाव (${names(m78)})।`) })
  const m4 = malOn(sign(4))
  if (m4.length) dl.push({ id: 'mal-4', tone: 'bad', text: s(`Malefic influence (${names(m4)}) on the 4th.`, `चौथे पर पाप प्रभाव (${names(m4)})।`) })
  const saMoon = !!sa && !!mo && (sa.rashi === mo.rashi || aspects(sa, mo.rashi))
  if (saMoon) dl.push({ id: 'sa-moon', tone: 'bad', text: s('Saturn on the Moon: delay, obstacles, a disturbed mind.', 'चंद्र पर शनि: देर, बाधाएँ, अशांत मन।') })
  const l12 = lordH(12)
  if (l12 && mo && l12.id !== 'Mo' && (l12.rashi === mo.rashi || aspects(l12, mo.rashi) || l12.rashi === sign(4) || aspects(l12, sign(4)))) dl.push({ id: 'l12', tone: 'bad', text: s(`12th lord ${N(l12.id)} bears on the Moon or the 4th.`, `द्वादशेश ${N(l12.id)} चंद्र या चौथे पर भारी।`) })
  if (mo) {
    const b2 = nine.filter(x => x.id !== 'Mo' && x.rashi === nth(mo.rashi, 2)), b12 = nine.filter(x => x.id !== 'Mo' && x.rashi === nth(mo.rashi, 12))
    if (b2.length && b12.length && b2.every(isMal) && b12.every(isMal)) dl.push({ id: 'papa-kartari', tone: 'bad', text: s(`Moon between malefics (${names([...b12, ...b2])}).`, `चंद्र पाप ग्रहों (${names([...b12, ...b2])}) के बीच।`) })
  }
  const eases = [...new Set([...m78, ...m4, ...(saMoon && sa ? [sa] : [])])].flatMap(m => nine.filter(b => isBen(b) && ith(m, b)).map(b => `${N(m.id)}–${N(b.id)}`))
  if (dl.length && eases.length) dl.push({ id: 'eases', tone: 'mixed', text: s(`But ${eases.join(', ')} ${eases.length > 1 ? 'are' : 'is'} in ithasala with a benefic: the delay may ease.`, `पर ${eases.join(', ')} का शुभ ग्रह से इत्थशाल: देर कम हो सकती है।`) })
  add('delay', t('Delay', 'देर'), dl)

  // ── Changed place ──
  const pl: MissingItem[] = []
  const m3 = malOn(sign(3)), b3 = benOn(sign(3))
  if (m3.length && !b3.length) pl.push({ id: 'mal-3', tone: 'bad', text: s(`The 3rd under ${names(m3)} with no benefic protection: gone elsewhere, something is wrong.`, `तीसरा ${names(m3)} के प्रभाव में, शुभ सुरक्षा नहीं: कहीं और चला गया, कुछ गड़बड़ है।`) })
  const l3 = lordH(3)
  if (l3 && ll && l3.id !== ll.id && tied(l3, ll)) pl.push({ id: 'l3-ll', tone: 'mixed', text: s(`3rd lord ${N(l3.id)} linked with the Lagna lord: a change of place is almost certain.`, `तृतीयेश ${N(l3.id)} लग्नेश से जुड़ा: जगह बदलना लगभग पक्का।`) })
  const m7now = malOn(sign(7)), b7 = benOn(sign(7))
  if (m3.length && b7.length) pl.push({ id: 'road', tone: 'mixed', text: s(`Trouble on the 3rd but ${names(b7)} on the 7th: the move came with delay or discomfort, but protection comes on the road.`, `तीसरे पर कष्ट पर सातवें पर ${names(b7)}: जगह बदली देर या असुविधा के साथ, पर रास्ते में सुरक्षा मिलेगी।`) })
  else if (m7now.length && !b7.length) pl.push({ id: 'road-bad', tone: 'bad', text: s(`The 7th (the road) under ${names(m7now)} only: an uncomfortable journey.`, `सातवाँ (रास्ता) केवल ${names(m7now)} के प्रभाव में: असुविधा भरी यात्रा।`) })
  add('place', t('Place and road', 'जगह और रास्ता'), pl)

  // ── Held: kidnap, jail, detention or hospital ──
  const hd: MissingItem[] = []
  if (sa && MALEFIC_SIGNS.includes(sa.rashi) && [...KENDRA, ...TRIKONA].includes(house(sa)) && malOn(sa.rashi, 'Sa').length) hd.push({ id: 'sa-sign', tone: 'bad', text: s('Saturn in a malefic’s sign in a kendra or trikona under malefic influence.', 'शनि पाप राशि में केंद्र या त्रिकोण में, पाप प्रभाव के साथ।') })
  const hMal = [6, 7, 8, 9, 12].filter(h => inH(h).some(isMal))
  if (hMal.length >= 2) hd.push({ id: 'mal-dusthana', tone: 'bad', text: s(`Malefics in the ${hMal.map(ordEn).join(', ')}.`, `${hMal.map(h => ORD_HI[h]).join(', ')} भाव में पाप ग्रह।`) })
  const tMal = nine.filter(x => isMal(x) && TRIKONA.includes(house(x)))
  if (tMal.length) hd.push({ id: 'mal-trikona', tone: 'bad', text: s(`Malefics ${names(tMal)} in trikonas.`, `त्रिकोण में पाप ${names(tMal)}।`) })
  if (rise === 'prishto' && nine.some(x => isMal(x) && aspects(x, asc))) hd.push({ id: 'prishto', tone: 'bad', text: s('Malefic aspect on a prishthodaya Lagna.', 'पृष्ठोदय लग्न पर पाप दृष्टि।') })
  if (sa && ([6, 8, 12].includes(house(sa)) || [6, 8, 12].some(h => aspects(sa, sign(h)) || lordH(h)?.rashi === sa.rashi))) hd.push({ id: 'sa-dusthana', tone: 'bad', text: s('Saturn tied to the 6th, 8th or 12th.', 'शनि का छठे, आठवें या बारहवें से संबंध।') })
  if (saMoon) hd.push({ id: 'sa-moon', tone: 'bad', text: s('Saturn on the Moon: struggle, maybe injury; the body is not at ease.', 'चंद्र पर शनि: संघर्ष, शायद चोट; शरीर असहज।') })
  const l6 = lordH(6)
  const sixTwelve = !!l6 && !!l12 && (house(l6) === 12 || house(l12) === 6 || l6.rashi === l12.rashi || (l6.id !== l12.id && aspects(l6, l12.rashi) && aspects(l12, l6.rashi)))
  if (sixTwelve) hd.push({ id: '6-12', tone: 'bad', text: s('The 6th and 12th linked: separation, control, a closed place.', 'छठे और बारहवें का संबंध: अलगाव, नियंत्रण, बंद जगह।') })
  const prom = (h: number, lord?: GrahaData) => inH(h).length + (ll && house(ll) === h ? 2 : 0) + (lord && (tied(lord, ll) || tied(lord, mo)) ? 1 : 0) + (mo && house(mo) === h ? 1 : 0)
  const p6 = prom(6, l6), p12 = prom(12, l12)
  let held: MissingClassReading['held'] = null
  if (hd.length >= 2) {
    held = p6 > p12 + 1 ? 'control' : p6 > 0 && p12 > 0 ? 'hospital' : p6 > p12 ? 'control' : null
    if (held) hd.push({ id: 'held', tone: 'mixed', text: held === 'control'
      ? s('The 6th leads the 12th: under someone’s control (detention or kidnap) rather than a hospital.', 'छठा बारहवें से आगे: अस्पताल से अधिक किसी के नियंत्रण में (हिरासत या अपहरण)।')
      : s('The 6th and 12th about level: a hospital is as likely as a detention.', 'छठा और बारहवाँ लगभग बराबर: अस्पताल की संभावना हिरासत जितनी।') })
  }
  if (ll && house(ll) === 6) hd.push({ id: 'll-6', tone: 'bad', text: s('Lagna lord in the 6th: possibly held by a third party.', 'लग्नेश छठे में: संभवतः किसी तीसरे के कब्ज़े में।') })
  add('held', t('Held somewhere?', 'कहीं बंधन में?'), hd)

  // ── Money or illness ──
  const mn: MissingItem[] = []
  const l2 = lordH(2)
  if (l2 && mo && l2.id !== 'Mo' && tied(l2, mo)) {
    const why = { 6: s(' It sits in the 6th: robbed.', ' वह छठे में: लूटा गया।'), 8: s(' It sits in the 8th: lost.', ' वह आठवें में: खो गया।'), 12: s(' It sits in the 12th: spent.', ' वह बारहवें में: ख़र्च हो गया।') }[house(l2)] ?? ''
    mn.push({ id: 'money', tone: 'mixed', text: s(`2nd lord ${N(l2.id)} linked with the Moon: first answer, stuck for money.${why}`, `द्वितीयेश ${N(l2.id)} चंद्र से जुड़ा: पहला उत्तर, पैसे के कारण अटका।${why}`) })
  }
  const l8 = lordH(8)
  const ll68 = !!ll && ([6, 8].includes(house(ll)) || tied(ll, l6) || tied(ll, l8))
  const moAff = !!mo && malOn(mo.rashi, 'Mo').length > 0 && benOn(mo.rashi, 'Mo').length === 0
  const fourWeak = malOn(sign(4)).length > 0 && benOn(sign(4)).length === 0
  if (ll68 && moAff && fourWeak) mn.push({ id: 'ill', tone: 'bad', text: s('Lagna lord tied to the 6th or 8th, an afflicted Moon and a weak 4th: ill, possibly seriously.', 'लग्नेश छठे या आठवें से जुड़ा, पीड़ित चंद्र और दुर्बल चौथा: बीमार, शायद गंभीर।') })
  if (sa && house(sa) === 9 && malOn(sa.rashi, 'Sa').length) mn.push({ id: 'sa-9', tone: 'bad', text: s('Afflicted Saturn in the 9th: obstacles and illness on the journey.', 'नौवें में पीड़ित शनि: यात्रा में बाधा और बीमारी।') })
  add('money', t('Money or illness', 'पैसा या बीमारी'), mn)

  // ── Danger (read with great care) ──
  const dg: MissingItem[] = []
  const me = G.get('Me')
  if (rise === 'prishto' && malOn(asc).length && !benOn(asc).length && me && house(me) === 6 && malOn(me.rashi, 'Me').length) dg.push({ id: 'prishto-me6', tone: 'bad', text: s('Prishthodaya Lagna under malefics only, with an afflicted Mercury in the 6th.', 'पृष्ठोदय लग्न पर केवल पाप प्रभाव, छठे में पीड़ित बुध।') })
  for (const x of [ll, mo]) {
    if (!x || !l8 || x.id === l8.id) continue
    const veryWeak = x.isCombust || x.dignity === 'debilitated'
    if ([4, 6, 8].includes(house(x)) && veryWeak && ith(x, l8) && !benOn(x.rashi, x.id).length) dg.push({ id: `weak-l8-${x.id}`, tone: 'bad', text: s(`${N(x.id)} very weak in the ${ordEn(house(x))} in ithasala with the 8th lord, with no benefic protection.`, `${N(x.id)} ${ORD_HI[house(x)]} में बहुत दुर्बल, अष्टमेश से इत्थशाल, कोई शुभ सुरक्षा नहीं।`) })
    const rel = houseFrom(x.rashi, l8.rashi)
    if ([1, 7, 3, 11].includes(rel) && link(x, l8)?.type !== 'none' && link(x, l8)) dg.push({ id: `l8-pair-${x.id}`, tone: 'bad', text: s(`8th lord ${N(l8.id)} joined to ${N(x.id)} like a couple (${rel === 1 ? 'together' : rel === 7 ? '1–7' : '3–11'}).`, `अष्टमेश ${N(l8.id)} ${N(x.id)} से पति-पत्नी जैसा जुड़ा (${rel === 1 ? 'साथ' : rel === 7 ? '1–7' : '3–11'})।`) })
  }
  if (sa && house(sa) === 8 && malOn(sa.rashi, 'Sa').length && !benOn(sa.rashi, 'Sa').length) dg.push({ id: 'sa-8', tone: 'bad', text: s('Badly afflicted Saturn in the 8th.', 'आठवें में बहुत पीड़ित शनि।') })
  add('danger', t('Danger: read with great care', 'संकट: बहुत सावधानी से'), dg)

  // ── The Moon ──
  const mm: MissingItem[] = []
  if (mo) {
    const affl = nine.filter(x => ['Sa', 'Ma', 'Ra'].includes(x.id) && (x.rashi === mo.rashi || aspects(x, mo.rashi)))
    const MEANS: Record<string, T> = {
      Sa: t('delay, obstacles, mental suffering', 'देर, बाधाएँ, मानसिक कष्ट'),
      Ma: t('injury, a fight', 'चोट, झगड़ा'),
      Ra: t('hiding, false information, gone under an illusion or someone’s persuasion', 'छिपा है, ग़लत ख़बर, भ्रम या बहकावे में गया'),
    }
    for (const x of affl) mm.push({ id: `moon-${x.id}`, tone: 'bad', text: s(`${N(x.id)} on the Moon: ${MEANS[x.id].en}.`, `चंद्र पर ${N(x.id)}: ${MEANS[x.id].hi}।`) })
    const b2 = nine.filter(x => x.id !== 'Mo' && x.rashi === nth(mo.rashi, 2)), b12 = nine.filter(x => x.id !== 'Mo' && x.rashi === nth(mo.rashi, 12))
    if (b2.length && b12.length && b2.every(isBen) && b12.every(isBen)) mm.push({ id: 'durdhara', tone: 'good', text: s(`Durdhara: ${names(b12)} and ${names(b2)} on either side of the Moon. Support from friends and well-wishers; help comes even if the situation is not favourable.`, `दुरधरा: चंद्र के दोनों ओर ${names(b12)} और ${names(b2)}। मित्रों और शुभचिंतकों से सहारा; स्थिति अनुकूल न हो तब भी सहायता।`) })
    else if (b2.length && b12.length && b2.every(isMal) && b12.every(isMal)) mm.push({ id: 'papa-durdhara', tone: 'bad', text: s(`Pāpa durdhara: ${names(b12)} and ${names(b2)} on either side of the Moon${[nth(mo.rashi, 2), nth(mo.rashi, 12)].some(r => [6, 8].includes(houseFrom(asc, r))) ? ', touching the 6th or 8th: illness too, and independence compromised' : ''}.`, `पाप दुरधरा: चंद्र के दोनों ओर ${names(b12)} और ${names(b2)}${[nth(mo.rashi, 2), nth(mo.rashi, 12)].some(r => [6, 8].includes(houseFrom(asc, r))) ? ', छठे या आठवें को छूते हुए: बीमारी भी, और स्वतंत्रता में बाधा' : ''}।`) })
    if (!affl.length && benOn(mo.rashi, 'Mo').length) mm.push({ id: 'moon-good', tone: 'good', text: s('A good Moon: help, protection and news come.', 'शुभ चंद्र: सहायता, सुरक्षा और ख़बर आएगी।') })
  }
  add('moon', t('The Moon', 'चंद्र'), mm)

  // ── Home and away: 4th with 12th, benefics in the 12th ──
  const hw: MissingItem[] = []
  const houseState = (h: number) => { const m = malOn(sign(h)).length, b = benOn(sign(h)).length; return m && !b ? 'weak' : b && !m ? 'strong' : 'mixed' }
  const h4 = houseState(4), h12 = houseState(12)
  if (h4 === 'strong' && h12 === 'weak') hw.push({ id: '4s-12w', tone: 'good', text: s('4th strong, 12th weak: may be far, but in a protected place.', 'चौथा बली, बारहवाँ दुर्बल: दूर हो सकता है, पर सुरक्षित जगह में।') })
  else if (h4 === 'weak' && h12 === 'strong') hw.push({ id: '4w-12s', tone: 'bad', text: s('4th weak, 12th strong: gone far from home; home is left behind.', 'चौथा दुर्बल, बारहवाँ बली: घर से दूर निकल गया; घर छूट गया।') })
  else if (h4 === 'weak' && h12 === 'weak') hw.push({ id: '4w-12w', tone: 'bad', text: s('4th and 12th both afflicted: home left behind, and uncomfortable too.', 'चौथा और बारहवाँ दोनों पीड़ित: घर भी छूटा और असुविधा भी।') })
  const ben12 = inH(12).filter(x => ['Su', 'Me', 'Ve', 'Ju'].includes(x.id))
  if (ben12.length) {
    const withMal = inH(12).some(x => ['Ra', 'Ke', 'Sa', 'Ma'].includes(x.id))
    const exception = !!ll && strong(ll) && inH(1).some(x => ith(ll, x)) && !!mo && benOn(mo.rashi, 'Mo').some(x => aspects(x, mo.rashi))
    hw.push({ id: 'ben-12', tone: withMal || exception ? 'mixed' : 'bad', text: withMal
      ? s(`${names(ben12)} in the 12th with a malefic: conditional.`, `बारहवें में ${names(ben12)} पाप ग्रह के साथ: सशर्त।`)
      : exception
        ? s(`${names(ben12)} in the 12th: comfortable far away, but a strong Lagna lord in ithasala with the Lagna and a Moon under benefic aspect say they may still return.`, `बारहवें में ${names(ben12)}: दूर सुखी, पर बली लग्नेश का लग्न से इत्थशाल और शुभ दृष्टि वाला चंद्र कहते हैं कि फिर भी लौट सकता है।`)
        : s(`${names(ben12)} in the 12th: gone far and comfortable there; may not come back.`, `बारहवें में ${names(ben12)}: दूर गया और वहाँ सुखी; शायद न लौटे।`) })
  }
  const four = inH(4), fb = four.filter(isBen), fm = four.filter(isMal)
  if (fb.length && fm.length) {
    const l = link(fb[0], fm[0])
    const trend = l && l.type !== 'none'
      ? s(` The faster ${N(l.fast)} is ${l.type === 'ithasala' ? 'applying to' : 'separating from'} ${N(l.slow)}: read the direction of change from it.`, ` तेज़ ${N(l.fast)} ${N(l.slow)} से ${l.type === 'ithasala' ? 'निकट आ रहा' : 'दूर जा रहा'}: बदलाव की दिशा इसी से पढ़ें।`)
      : ''
    hw.push({ id: 'four-mixed', tone: 'mixed', text: s(`The 4th holds ${names(fb)} and ${names(fm)}: comfort is changing one way or the other.${trend}`, `चौथे में ${names(fb)} और ${names(fm)}: सुख किसी एक ओर बदल रहा है।${trend}`) })
  }
  add('homeAway', t('Home and away', 'घर और दूरी'), hw)

  // ── Timing pointers ──
  const tm: MissingItem[] = []
  const seven = nine.filter(x => TAJIKA_SEVEN.includes(x.id))
  const best = [...seven].sort((a, b) => strength(b) - strength(a))[0]
  if (best) {
    const n = house(best)
    tm.push({ id: 'strongest', tone: 'neutral', text: s(`Strongest planet ${N(best.id)} is ${n} houses from the Lagna (counting the Lagna); ${mobility} Lagna, so ×${MULT[mobility]}: ${n * MULT[mobility]} units (days, weeks or months as the question suits).`, `सबसे बली ग्रह ${N(best.id)} लग्न से ${n} भाव पर (लग्न गिनकर); ${{ movable: 'चर', fixed: 'स्थिर', dual: 'द्विस्वभाव' }[mobility]} लग्न, इसलिए ×${MULT[mobility]}: ${n * MULT[mobility]} इकाई (प्रश्न के अनुसार दिन, सप्ताह या महीने)।`) })
  }
  if (ll && mo && ll.id !== 'Mo') {
    const l = link(ll, mo)
    if (l?.type === 'ithasala') tm.push({ id: 'll-moon', tone: 'good', text: l.perfected
      ? s('Lagna lord–Moon ithasala has just perfected: the time is now.', 'लग्नेश–चंद्र इत्थशाल अभी पूर्ण हुआ: समय अभी है।')
      : s(`Lagna lord–Moon ithasala perfects in ${exactWaitText(l.daysExact ?? l.daysAtCurrentSpeed ?? 0, L)}: the exact time.`, `लग्नेश–चंद्र इत्थशाल ${exactWaitText(l.daysExact ?? l.daysAtCurrentSpeed ?? 0, L)} में पूर्ण: सटीक समय।`) })
  }
  if (l7?.isRetro) tm.push({ id: 'l7-retro', tone: 'neutral', text: s(`7th lord ${N(l7.id)} retrograde: its retrograde spell gives a time band.`, `सप्तमेश ${N(l7.id)} वक्री: उसकी वक्र अवधि एक समय-सीमा देती है।`) })
  if (mo) {
    const next = nth(mo.rashi, 2)
    const nl = lordOf(next)
    if (['Ju', 'Ve', 'Me', 'Mo'].includes(nl)) tm.push({ id: 'moon-next', tone: 'good', text: s(`The Moon next enters a sign of ${N(nl)}, a benefic: a pointer for news.`, `चंद्र अगली बार ${N(nl)} की राशि में जाएगा, जो शुभ है: ख़बर का संकेत।`) })
  }
  add('timing', t('Timing pointers', 'समय के संकेत'), tm)

  return { state, mobility, safe: sf.filter(x => x.tone === 'good').length, delay: dl.filter(x => x.tone === 'bad').length, held, danger: dg.length, groups }
}
