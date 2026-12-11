// House-topic snapshot and travel/deva/misc tables for Miscellaneous Prashnas. Pure.
import type { GrahaId, Rashi } from '@/types/astrology'
import type { EngineLang } from './lang'
type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })
export const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
export interface HouseTopicRow { id: string; topic: T; h1: T; h4: T; h7: T; h10: T }
export const HOUSE_TOPIC_ROWS: HouseTopicRow[] = [
  { id: 'agriculture', topic: t("Agriculture", "कृषि"), h1: t("farmer", "किसान"), h4: t("land", "भूमि"), h7: t("cultivation", "खेती"), h10: t("harvest/crops", "फसल/उपज") },
  { id: 'buying', topic: t("Buying", "क्रय"), h1: t("buyer", "क्रेता"), h4: t("commodity", "वस्तु"), h7: t("seller", "विक्रेता"), h10: t("price", "मूल्य") },
  { id: 'buyingProperty', topic: t("Buying property", "संपत्ति क्रय"), h1: t("buyer", "क्रेता"), h4: t("property", "संपत्ति"), h7: t("seller", "विक्रेता"), h10: t("price of property", "संपत्ति मूल्य") },
  { id: 'buyingVehicle', topic: t("Buying vehicle", "यान क्रय"), h1: t("querist", "प्रश्नकर्ता"), h4: t("vehicle", "यान"), h7: t("seller", "विक्रेता"), h10: t("price of vehicle", "यान मूल्य") },
  { id: 'dairy', topic: t("Dairy", "दुग्धशाला"), h1: t("farmer", "किसान"), h4: t("animals", "पशु"), h7: t("dairy upkeep/feeding", "रखरखाव/चारा"), h10: t("yield", "उपज") },
  { id: 'death', topic: t("Death", "मरण"), h1: t("querist", "प्रश्नकर्ता"), h4: t("nature of death", "मरण स्वभाव"), h7: t("cremation", "अंतिम संस्कार"), h10: t("things yet to be done", "शेष कार्य") },
  { id: 'directions', topic: t("Directions", "दिशाएँ"), h1: t("East", "पूर्व"), h4: t("North", "उत्तर"), h7: t("West", "पश्चिम"), h10: t("South", "दक्षिण") },
  { id: 'disputes', topic: t("Disputes", "विवाद"), h1: t("querist", "प्रश्नकर्ता"), h4: t("battlefield of opponent", "प्रतिपक्षी का रणक्षेत्र"), h7: t("opponent", "प्रतिपक्षी"), h10: t("battlefield of querist", "प्रश्नकर्ता का रणक्षेत्र") },
  { id: 'food', topic: t("Food", "भोजन"), h1: t("host", "मेजबान"), h4: t("food served", "परोसा भोजन"), h7: t("hunger/appetite", "क्षुधा"), h10: t("guest", "अतिथि") },
  { id: 'rent', topic: t("Gains from property (rent)", "संपत्ति से लाभ (किराया)"), h1: t("owner", "स्वामी"), h4: t("property", "संपत्ति"), h7: t("tenant", "किरायेदार"), h10: t("rent or revenue", "किराया/आय") },
  { id: 'kingdom', topic: t("Getting kingdom / position / employment", "राज्य/पद/नौकरी प्राप्ति"), h1: t("physical efforts", "शारीरिक प्रयास"), h4: t("help, friends, relatives", "सहायता, मित्र, कुटुंब"), h7: t("attempts at home", "गृह प्रयास"), h10: t("advantages or gains", "लाभ") },
  { id: 'illness', topic: t("Illness", "रोग"), h1: t("doctor", "चिकित्सक"), h4: t("treatment", "उपचार"), h7: t("disease", "रोग"), h10: t("patient", "रोगी") },
  { id: 'journey', topic: t("Journey", "यात्रा"), h1: t("comfortable", "सुख"), h4: t("outcome", "फल"), h7: t("place visited", "गंतव्य"), h10: t("objective", "उद्देश्य") },
  { id: 'lease', topic: t("Lease of land", "भूमि पट्टा"), h1: t("lessor", "पट्टादाता"), h4: t("profits", "लाभ"), h7: t("lessee", "पट्टेदार"), h10: t("production", "उत्पादन") },
  { id: 'litigation', topic: t("Litigation", "मुकदमा"), h1: t("querist", "प्रश्नकर्ता"), h4: t("judgement", "निर्णय"), h7: t("opponent", "प्रतिपक्षी"), h10: t("authority", "प्राधिकरण") },
  { id: 'lost', topic: t("Lost property", "नष्ट संपत्ति"), h1: t("person who has lost", "हानि वाला"), h4: t("property", "संपत्ति"), h7: t("thief", "चोर"), h10: t("authority (police)", "प्राधिकरण (पुलिस)") },
  { id: 'marriage', topic: t("Marriage", "विवाह"), h1: t("querist", "प्रश्नकर्ता"), h4: t("spouse", "जीवनसाथी"), h7: t("—", "—"), h10: t("—", "—") },
  { id: 'missing', topic: t("Missing person", "लापता व्यक्ति"), h1: t("missing person", "लापता"), h4: t("state of happiness", "सुख अवस्था"), h7: t("way", "मार्ग"), h10: t("—", "—") },
  { id: 'movement', topic: t("Movement of business place", "व्यवसाय स्थान परिवर्तन"), h1: t("querist", "प्रश्नकर्ता"), h4: t("present place of business", "वर्तमान व्यवसाय स्थान"), h7: t("future place", "भविष्य स्थान"), h10: t("business", "व्यवसाय") },
  { id: 'partnership', topic: t("Partnership", "साझेदारी"), h1: t("querist", "प्रश्नकर्ता"), h4: t("partner", "साझेदार"), h7: t("—", "—"), h10: t("—", "—") },
  { id: 'return', topic: t("Return of traveller", "यात्री की वापसी"), h1: t("traveller", "यात्री"), h4: t("state of happiness", "सुख अवस्था"), h7: t("way", "मार्ग"), h10: t("—", "—") },
  { id: 'selling', topic: t("Selling property", "संपत्ति विक्रय"), h1: t("seller", "विक्रेता"), h4: t("property", "संपत्ति"), h7: t("buyer", "क्रेता"), h10: t("price of property", "संपत्ति मूल्य") },
]
export const MISC_COMBOS: Array<{ id: string; title: T; text: T }> = [
  { id: 'womb', title: t("Baby in the womb", "गर्भस्थ शिशु"), text: t("See 12H and 12L. Movable Lagna — yes; fixed Lagna — no.", "12 भाव और 12ेश देखें। चर लग्न — हाँ; स्थिर लग्न — नहीं।") },
  { id: 'book', title: t("Writing a book", "पुस्तक लेखन"), text: t("3, 5, 10 houses and lords.", "3, 5, 10 भाव और स्वामी।") },
  { id: 'writings', title: t("Gains from writings", "लेखन से लाभ"), text: t("3, 5, 10 H/L and 11 H/L.", "3, 5, 10 भाव/स्वामी और 11 भाव/स्वामी।") },
  { id: 'temple', title: t("Temple construction", "मंदिर निर्माण"), text: t("Combination of Jupiter and Sun.", "गुरु और सूर्य का योग।") },
  { id: 'suspension', title: t("Suspension in a job", "नौकरी से निलंबन"), text: t("4H and 4L.", "4 भाव और 4ेश।") },
  { id: 'prosperity', title: t("Parent's death ceremonies / prosperity", "पितृ कर्म / समृद्धि"), text: t("9L/Sun in own or movable sign/navamsha, or well placed and well aspected by benefics; otherwise not.", "नवमेश/सूर्य स्व या चर राशि/नवांश में, या शुभ दृष्टि सहित सुस्थित; अन्यथा नहीं।") },
  { id: 'leaves', title: t("Beetle leaves presented", "परोसे गए पान के पत्ते"), text: t("Condition of leaves counted from top. Cut or damaged leaf shows affliction to that bhava.", "ऊपर से गिने पत्तों की दशा। कटा/क्षतिग्रस्त पत्र उस भाव की पीड़ा।") },
  { id: 'met', title: t("Person met by querist", "मार्ग में मिले व्यक्ति"), text: t("Strong planets in 7H (way) and kendras show number; on the way sex, caste, type of persons met.", "7 भाव (मार्ग) और केंद्रों में बलवान ग्रह संख्या दें; मार्ग पर लिंग, जाति, प्रकार।") },
  { id: 'power', title: t("Political power", "राजनीतिक शक्ति"), text: t("LL/10L in the nakshatra of Sun, Moon or Mars.", "लग्नेश/10ेश सूर्य, चंद्र या मंगल के नक्षत्र में।") },
]
export const DEVA_HOUSES: Array<{ h: number; text: T }> = [
  { h: 1, text: t("Idol, sanctum, divine power to bless, structure, divine presence", "मूर्ति, गर्भगृह, आशीर्वाद शक्ति, संरचना, दिव्य उपस्थिति") },
  { h: 2, text: t("Temple wealth, ornaments, finances, trustees and accountants", "मंदिर धन, आभूषण, वित्त, न्यासी और लेखा") },
  { h: 3, text: t("Prasad/food, cooks, temple servants", "प्रसाद/भोजन, रसोइये, मंदिर सेवक") },
  { h: 4, text: t("Chariots/animals, enclosure, temple properties, divine presence", "रथ/पशु, प्रांगण, मंदिर संपत्ति, दिव्य उपस्थिति") },
  { h: 5, text: t("Deity powers and numbers; mantras and hymn recitation", "देवता शक्ति और संख्या; मंत्र और स्तोत्र पाठ") },
  { h: 6, text: t("Thefts, disputes, enemies, dirt, evil spirits, abhichara", "चोरी, विवाद, शत्रु, मलिनता, भूत-प्रेत, अभिचार") },
  { h: 7, text: t("Lamp/flame, devotees, public image, decoration, jewellery on the deity", "दीप/ज्योति, भक्त, लोक छवि, अलंकरण, देव आभूषण") },
  { h: 8, text: t("Obstacles, unnatural events, accidents, image damage; offerings (2nd from 7th)", "बाधा, अस्वाभाविक घटना, दुर्घटना, छवि क्षति; भेंट (7 से 2)") },
  { h: 9, text: t("Fortune/glory of temple; religious functions; main administrators", "मंदिर भाग्य/गौरव; धार्मिक अनुष्ठान; मुख्य प्रशासक") },
  { h: 10, text: t("Routine worship, processions, religious duties, priests", "नित्य पूजा, शोभायात्रा, धार्मिक कर्तव्य, पुजारी") },
  { h: 11, text: t("Gains, following, fulfilment of temple aims", "लाभ, अनुयायी, मंदिर उद्देश्यों की सिद्धि") },
  { h: 12, text: t("Expenses, losses, foreign influence, liberation themes", "व्यय, हानि, विदेशी प्रभाव, मोक्ष विषय") },
]
export const TRAVEL_WEEKDAY: Array<{ vara: number; indication: T; good: string; bad: string }> = [
  { vara: 0, indication: t("Obstacles/accidents", "बाधा/दुर्घटना"), good: 'N', bad: 'E' },
  { vara: 1, indication: t("Gains through female; danger to position", "स्त्री से लाभ; पद संकट"), good: 'S', bad: 'N,W' },
  { vara: 2, indication: t("Illness; danger from fire", "रोग; अग्नि संकट"), good: 'E', bad: 'S' },
  { vara: 3, indication: t("New acquaintances; auspicious", "नए परिचय; शुभ"), good: 'W', bad: 'N' },
  { vara: 4, indication: t("Gain of money; victory; auspicious", "धन लाभ; विजय; शुभ"), good: 'W', bad: 'E,N' },
  { vara: 5, indication: t("Gain of wealth, woman, ornaments, pleasures", "धन, स्त्री, आभूषण, सुख लाभ"), good: 'N', bad: 'E' },
  { vara: 6, indication: t("Failure; loss of wealth; diseases", "विफलता; धन हानि; रोग"), good: 'S', bad: 'W' },
]
export const TRAVEL_TITHI_DIR: Record<number, string> = { 1: 'E', 6: 'E', 11: 'E', 2: 'S', 7: 'S', 12: 'S', 3: 'W', 8: 'W', 13: 'W', 5: 'N', 10: 'N', 15: 'N' }
export const PLANET_DIR: Partial<Record<GrahaId, string>> = { Su: 'E', Mo: 'NW', Ma: 'S', Me: 'N', Ju: 'NE', Ve: 'SE', Sa: 'W', Ra: 'SW' }
export const DIKSHULA: Array<{ nak: number; avoid: string }> = [
  { nak: 17, avoid: 'E' },
  { nak: 24, avoid: 'SE' },
  { nak: 3, avoid: 'S' },
  { nak: 11, avoid: 'SW' },
  { nak: 7, avoid: 'W' },
  { nak: 12, avoid: 'NW' },
  { nak: 21, avoid: 'N' },
  { nak: 0, avoid: 'NE' },
]
/** Yogini residence by tithi 1–15 (both pakshas). Amavasya (30) uses 8 → NE. */
export const YOGINI_DIR: Record<number, string> = {
  1: 'E', 9: 'E', 3: 'SE', 11: 'SE', 5: 'S', 13: 'S', 4: 'SW', 12: 'SW',
  6: 'W', 14: 'W', 7: 'NW', 15: 'NW', 2: 'N', 10: 'N', 8: 'NE',
}
export const BODY_NAK: Array<{ id: string; label: T; nak: number }> = [
  { id: 'head', label: t("Head", "सिर"), nak: 2 },
  { id: 'forehead', label: t("Forehead", "ललाट"), nak: 3 },
  { id: 'eyebrow', label: t("Eyebrow", "भ्रू"), nak: 4 },
  { id: 'ear', label: t("Ear", "कर्ण"), nak: 5 },
  { id: 'temple', label: t("Temple", "शंखस्थल"), nak: 6 },
  { id: 'chin', label: t("Chin", "चिबुक"), nak: 7 },
  { id: 'teeth', label: t("Teeth", "दंत"), nak: 8 },
  { id: 'neck', label: t("Neck", "ग्रीवा"), nak: 9 },
  { id: 'rtShoulder', label: t("Right shoulder", "दायाँ स्कंध"), nak: 10 },
  { id: 'ltShoulder', label: t("Left shoulder", "बायाँ स्कंध"), nak: 11 },
  { id: 'hand', label: t("Hand", "हस्त"), nak: 12 },
  { id: 'finger', label: t("Finger", "अँगुली"), nak: 13 },
  { id: 'nail', label: t("Nail", "नख"), nak: 14 },
  { id: 'chest', label: t("Chest", "वक्ष"), nak: 15 },
  { id: 'heart', label: t("Heart", "हृदय"), nak: 16 },
  { id: 'nipple', label: t("Nipple", "स्तन"), nak: 17 },
  { id: 'stomach', label: t("Stomach", "उदर"), nak: 18 },
  { id: 'rtAbdomen', label: t("Right abdomen", "दायाँ उदर"), nak: 19 },
  { id: 'ltAbdomen', label: t("Left abdomen", "बायाँ उदर"), nak: 20 },
  { id: 'navel', label: t("Navel", "नाभि"), nak: 21 },
  { id: 'hip', label: t("Hip", "नितंब"), nak: 22 },
  { id: 'privates', label: t("Private parts", "गुह्यांग"), nak: 23 },
  { id: 'rtThigh', label: t("Right thigh", "दायाँ ऊरु"), nak: 24 },
  { id: 'ltThigh', label: t("Left thigh", "बायाँ ऊरु"), nak: 25 },
  { id: 'knee', label: t("Knee", "जानु"), nak: 26 },
  { id: 'shank', label: t("Shank", "जंघा"), nak: 0 },
  { id: 'foot', label: t("Foot", "पाद"), nak: 1 },
]
export const POLICY: Array<{ planets: GrahaId[]; method: T; name: T }> = [
  { planets: ['Ju', 'Ve'], method: t("Persuasion", "समझाना-बुझाना"), name: t("Saam", "साम") },
  { planets: ['Mo'], method: t("Bribe / gratification", "प्रलोभन / दान"), name: t("Daam", "दाम") },
  { planets: ['Su', 'Ma'], method: t("Force", "बल"), name: t("Dand", "दंड") },
  { planets: ['Me', 'Sa', 'Ra'], method: t("Threat / split", "भय / भेद"), name: t("Bhed", "भेद") },
]
export const SIGN_DIR: Record<number, string> = { 1: 'E', 2: 'S', 3: 'W', 4: 'N', 5: 'E', 6: 'S', 7: 'W', 8: 'N', 9: 'E', 10: 'S', 11: 'W', 12: 'N' }
export const DIR_LABEL: Record<string, T> = {
  E: t("East", "पूर्व"),
  S: t("South", "दक्षिण"),
  W: t("West", "पश्चिम"),
  N: t("North", "उत्तर"),
  NE: t("North-East", "ईशान"),
  SE: t("South-East", "आग्नेय"),
  SW: t("South-West", "नैरृत्य"),
  NW: t("North-West", "वायव्य"),
}
