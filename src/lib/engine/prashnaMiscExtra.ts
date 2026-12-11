// Extended Deva planet rules + travel nak windows for Miscellaneous Prashnas. Pure.
import type { GrahaId } from '@/types/astrology'
import type { EngineLang } from './lang'
type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })
export const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)

export interface DevaPlanetRule {
  id: string
  houses: number[]
  planets: GrahaId[]
  dusthaLords?: boolean
  afflictedMoon?: boolean
  with9?: boolean
  mandi?: boolean
  result: T
}

export const DEVA_PLANET_RULES: DevaPlanetRule[] = [
  { id: 'idol-bless', houses: [1], planets: ["Ju", "Ve", "Me", "Mo"] as GrahaId[], result: t("Benefic on/aspecting 1H: deity able to bless devotees", "1 भाव पर शुभ/दृष्टि: देवता भक्तों को आशीर्वाद दे सके") },
  { id: 'idol-anger', houses: [1], planets: ["Su", "Ma", "Sa", "Ra", "Ke"] as GrahaId[], result: t("Malefic on/aspecting 1H: anger or displeasure of the deity", "1 भाव पर पाप/दृष्टि: देवता का कोप या अप्रसन्नता") },
  { id: 'idol-mars', houses: [1, 5, 8], planets: ["Ma"] as GrahaId[], result: t("Mars on 1/5/8: idol broken or damaged", "1/5/8 पर मंगल: मूर्ति टूटी या क्षतिग्रस्त") },
  { id: 'idol-sa', houses: [1, 5, 8], planets: ["Sa"] as GrahaId[], result: t("Saturn on 1/5/8: idol old; needs care and restoration", "1/5/8 पर शनि: मूर्ति पुरानी; संरक्षण/जीर्णोद्धार चाहिए") },
  { id: 'idol-ra', houses: [1, 5, 8], planets: ["Ra"] as GrahaId[], result: t("Rahu on 1/5/8: pollution due to creatures", "1/5/8 पर राहु: जीव-जंतु से प्रदूषण") },
  { id: 'idol-ke', houses: [1, 5, 8], planets: ["Ke"] as GrahaId[], result: t("Ketu on 1/5/8: evil spirits or abhichara", "1/5/8 पर केतु: प्रेत या अभिचार") },
  { id: 'idol-mandi', houses: [1, 5, 8], planets: [] as GrahaId[], mandi: true, result: t("Mandi on 1/5/8: curses of evil karmas from enemies", "1/5/8 पर मंदी: शत्रुकृत दुष्कर्म शाप") },
  { id: 'funds-mal', houses: [2], planets: ["Su", "Ma", "Sa", "Ra", "Ke"] as GrahaId[], result: t("Malefics on 2H: temple finances dwindling", "2 भाव पर पाप: मंदिर वित्त क्षीण") },
  { id: 'food-mal', houses: [3, 8], planets: ["Su", "Ma", "Sa", "Ra", "Ke"] as GrahaId[], result: t("Malefics on 3/8: food or offerings defective", "3/8 पर पाप: भोजन/भेंट दोषयुक्त") },
  { id: 'food-sa', houses: [3, 8], planets: ["Sa"] as GrahaId[], result: t("Saturn on 3/8: quantity of offering insufficient", "3/8 पर शनि: भेंट की मात्रा अपर्याप्त") },
  { id: 'food-ma', houses: [3, 8], planets: ["Ma"] as GrahaId[], result: t("Mars on 3/8: food burnt or stale", "3/8 पर मंगल: भोजन जला या बासी") },
  { id: 'food-nodes', houses: [3, 8], planets: ["Ra", "Ke"] as GrahaId[], mandi: true, result: t("Rahu/Ketu (or Mandi) on 3/8: insects, creatures or touch of evil persons in food", "3/8 पर राहु/केतु (या मंदी): भोजन में कीट/अशुभ स्पर्श") },
  { id: 'prop-sa', houses: [4], planets: ["Sa"] as GrahaId[], result: t("Saturn on 4H: temple in ruins", "4 भाव पर शनि: मंदिर जीर्ण") },
  { id: 'prop-fire', houses: [4], planets: ["Su", "Ma"] as GrahaId[], result: t("Sun or Mars on 4H: fire in the temple", "4 भाव पर सूर्य/मंगल: मंदिर में अग्नि") },
  { id: 'prop-evil', houses: [4], planets: ["Ra", "Ke"] as GrahaId[], mandi: true, result: t("Rahu/Ketu/Mandi on 4H: pollution or evil persons in temple affairs", "4 भाव पर राहु/केतु/मंदी: प्रदूषण या अशुभ जन") },
  { id: 'vehicle-mal', houses: [4], planets: ["Su", "Ma", "Sa", "Ra", "Ke"] as GrahaId[], result: t("Malefics affecting temple vehicles: neglected and not repaired", "मंदिर वाहन पर पाप: उपेक्षित, मरम्मत नहीं") },
  { id: 'theft-mal', houses: [6], planets: ["Su", "Ma", "Sa", "Ra", "Ke"] as GrahaId[], dusthaLords: true, result: t("Malefics or 6/8/12 lords on 6H: theft of temple property", "6 पर पाप या 6/8/12ेश: मंदिर संपत्ति चोरी") },
  { id: 'theft-ben', houses: [6], planets: ["Ju", "Ve", "Me", "Mo"] as GrahaId[], result: t("Benefics on 6H: no disputes, or disputes resolve amicably", "6 पर शुभ: विवाद नहीं, या शांति से सुलझे") },
  { id: 'lamp-sa', houses: [7], planets: ["Sa"] as GrahaId[], result: t("Saturn on 7H: oil in the lamp insufficient", "7 पर शनि: दीप में तेल अपर्याप्त") },
  { id: 'lamp-ma', houses: [7], planets: ["Ma"] as GrahaId[], result: t("Mars on 7H: lamp broken or damaged", "7 पर मंगल: दीप टूटा या क्षतिग्रस्त") },
  { id: 'lamp-nodes', houses: [7], planets: ["Ra", "Ke"] as GrahaId[], result: t("Rahu/Ketu on 7H: lamp is not clean", "7 पर राहु/केतु: दीप अशुद्ध") },
  { id: 'lamp-mandi', houses: [7], planets: [] as GrahaId[], mandi: true, result: t("Mandi on 7H: oil in the lamp contaminated", "7 पर मंदी: दीप तेल दूषित") },
  { id: 'lamp-mo', houses: [7], planets: ["Mo"] as GrahaId[], afflictedMoon: true, result: t("Afflicted Moon on 7H: oil impure or mixed", "7 पर पीड़ित चंद्र: तेल अशुद्ध या मिलावट") },
  { id: 'jewels-dust', houses: [7], planets: [] as GrahaId[], dusthaLords: true, result: t("6/8/12 lords on jewellery significations: theft of ornaments", "आभूषण संकेत पर 6/8/12ेश: आभूषण चोरी") },
  { id: 'jewels-9', houses: [7], planets: [] as GrahaId[], dusthaLords: true, with9: true, result: t("6/8/12 with 9H/9L: theft by temple managers", "6/8/12 के साथ 9/9ेश: प्रबंधकों द्वारा चोरी") },
  { id: 'admin-mal', houses: [9], planets: ["Su", "Ma", "Sa", "Ra", "Ke"] as GrahaId[], result: t("Malefics on 9H: administrators have questionable dealings", "9 पर पाप: प्रशासकों के संदिग्ध व्यवहार") },
  { id: 'priest-ben', houses: [10], planets: ["Ju", "Ve", "Me", "Mo"] as GrahaId[], result: t("Benefics on 10H: priests capable, sincere, devoted", "10 पर शुभ: पुजारी योग्य, निष्ठावान") },
  { id: 'priest-mal', houses: [10], planets: ["Su", "Ma", "Sa", "Ra", "Ke"] as GrahaId[], result: t("Malefics on 10H: priests lack devotion; routine puja improper", "10 पर पाप: पुजारियों में भक्ति कम; नित्य पूजा दोषपूर्ण") },
]
export const TRAVEL_NAK_AVOID_DAY: number[][] = [
  [11, 20, 25, 3, 15, 2],
  [18, 5, 17, 8],
  [12, 7, 0],
]
export const TRAVEL_NAK_AVOID_NIGHT: number[][] = [
  [4, 26, 13, 16],
  [10, 19, 24, 1, 9],
  [14, 6, 21, 22, 23],
]
export const TRAVEL_NAK_GOOD: number[] = [0, 4, 7, 12, 6, 16, 21, 22, 26]
export const TRAVEL_NAK_MEDIUM: number[] = [11, 20, 25]
export const TRAVEL_NAK_VARAHA: number[] = [0, 7, 12, 16]
