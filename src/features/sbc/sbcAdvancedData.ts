// SBC advanced panel: props, tab ids, direction / prashna / prediction tables (English and Hindi).

import type { SBCCell, SBCGrahaInput, SBCAnalysisExtended, TithiInfo } from '@/lib/engine/sarvatobhadra'
import { NAKSHATRA_NAMES as NAKSHATRA_EN } from '@/types/astrology'
import type { GrahaId } from '@/types/astrology'
import { GRAHA_HI, NAKSHATRA_HI } from '@/i18n/jyotish'
import { DIRECTIONS_HI, PREDICT_MODES_HI, PRASHNA_CATEGORIES_HI } from '@/features/sbc/sbc/advancedHi'

export interface Props {
  grid:        SBCCell[][]
  transitRaw:  SBCGrahaInput[]
  natalGrahas: SBCGrahaInput[]
  analysis:    SBCAnalysisExtended | null
  tithi?:      TithiInfo | null
  transitDate: string
  isMobile:    boolean
}

export type AdvTab = 'prashna' | 'fivefold' | 'directions' | 'predict' | 'vedhamap'

export type PredictMode = 'lost' | 'disease' | 'travel' | 'court'

// ── Constants ─────────────────────────────────────────────────

export const PLANET_EN: Record<string, string> = {
  Su:'Sun', Mo:'Moon', Ma:'Mars', Me:'Mercury', Ju:'Jupiter',
  Ve:'Venus', Sa:'Saturn', Ra:'Rahu', Ke:'Ketu',
}

/** Nakshatra → direction in the SBC grid */
export const NAK_DIRECTION: Record<number, string> = {
  0:'NW', 1:'NW', 2:'NW',
  3:'N',  4:'N',  5:'N',
  6:'NE', 7:'NE', 8:'NE',
  9:'E',  10:'E', 11:'E', 12:'E',
  13:'SE',14:'SE',15:'SE',16:'SE',
  17:'S', 18:'S', 19:'S', 20:'S',
  21:'SW',22:'SW',23:'SW',24:'SW',
  25:'W', 26:'W',
}

export interface DirInfo {
  name:     string
  sanskrit: string
  deity:    string
  element:  string
  color:    string
  icon:     string
  general:  string[]
  benefic:  string[]
  malefic:  string[]
  bestFor:  string[]
  avoidFor: string[]
}

export const DIRECTIONS_EN: Record<string, DirInfo> = {
  N: {
    name:'North', sanskrit:'Uttara', deity:'Kubera', element:'Water',
    color:'#22c55e', icon:'⬆',
    general:['Wealth & prosperity zone',"Mercury's direction",'Liquid gains, business'],
    benefic:['Financial windfalls','Career growth','New opportunities'],
    malefic:['Loss of wealth','Business disputes','Missed chances'],
    bestFor:['Starting a business','Financial decisions','Career matters','Wealth accumulation'],
    avoidFor:['Spiritual matters','Rest/sleep'],
  },
  NE: {
    name:'NorthEast', sanskrit:'Ishanya', deity:'Ishana (Shiva)', element:'Water+Ether',
    color:'#DAA520', icon:'↗',
    general:['Most auspicious direction',"Jupiter's primary zone",'Divinity, grace, knowledge'],
    benefic:['Divine blessings','Wisdom and clarity','Quick recovery','Success in anything'],
    malefic:['Very rare — even difficult planets here lose power','Confusion only if center weak'],
    bestFor:['Spiritual practice','Education','Health matters','Any new beginning','Puja/meditation'],
    avoidFor:['Storing heavy items','Toilets/bathrooms (Vastu)'],
  },
  E: {
    name:'East', sanskrit:'Purva', deity:'Indra (Sun)', element:'Fire+Air',
    color:'#f59e0b', icon:'➡',
    general:['New beginnings & sunrise',"Sun's direction",'Health, vitality, fame'],
    benefic:['New start succeeds','Recovery from illness','Recognition & promotion'],
    malefic:['Blocked new beginnings','Health setbacks','Loss of reputation'],
    bestFor:['Starting ventures','Health queries','Career recognition','Birth/new projects'],
    avoidFor:['Endings/closures','Ancestral rites'],
  },
  SE: {
    name:'SouthEast', sanskrit:'Agneya', deity:'Agni (Fire God)', element:'Fire',
    color:'#ef4444', icon:'↘',
    general:['Fire element zone','Mars & Venus combination','Energy, passion, disputes'],
    benefic:['Controlled passion','Good digestion','Romantic success'],
    malefic:['Take care with accidents and burns','Legal disputes','Inflammation-type health issues'],
    bestFor:['Passion projects','Kitchen/cooking','Athletic endeavors'],
    avoidFor:['Legal matters (if difficult)','Peace & harmony'],
  },
  S: {
    name:'South', sanskrit:'Dakshina', deity:'Yama', element:'Earth',
    color:'#94a3b8', icon:'⬇',
    general:['Saturn\'s natural direction','Endings and karma','Discipline & ancestral karma'],
    benefic:['Completion of long tasks','Ancestral blessings','Spiritual depth'],
    malefic:['Big obstacles and delays','Long-running health worries','Plans that may not work out'],
    bestFor:['Spiritual practices','Renunciation','Ending bad habits','Ancestral rites'],
    avoidFor:['Starting new ventures','Health matters','Financial decisions'],
  },
  SW: {
    name:'SouthWest', sanskrit:'Nairutya', deity:'Niritti (Rahu)', element:'Earth',
    color:'#7c3aed', icon:'↙',
    general:['Rahu\'s influence zone','Stability, hidden matters','Underground/secret things'],
    benefic:['Grounding & stability','Occult knowledge','Revealed secrets'],
    malefic:['Hidden enemies emerge','Betrayal & deception','Depression & heaviness'],
    bestFor:['Occult research','Real estate queries','Uncovering secrets'],
    avoidFor:['Starting new ventures','Public matters','Transparent dealings'],
  },
  W: {
    name:'West', sanskrit:'Paschima', deity:'Varuna (Saturn)', element:'Water',
    color:'#3b82f6', icon:'⬅',
    general:['Setting sun — completion','Saturn\'s secondary zone','Results, harvest, fulfillment'],
    benefic:['Fruits of past effort','Children & creativity','Eventual success'],
    malefic:['Delays but not denial','Past karma demanding payment'],
    bestFor:['Completing projects','Receiving results','Children\'s matters','Investment returns'],
    avoidFor:['Quick results','Aggressive action'],
  },
  NW: {
    name:'NorthWest', sanskrit:'Vayavya', deity:'Vayu (Wind God)', element:'Air',
    color:'#a78bfa', icon:'↖',
    general:['Air element — movement','Moon & Mercury zone','Travel, change, instability'],
    benefic:['Successful travel','Good communication','Networking & trade'],
    malefic:['Restlessness & instability','Scattered energy','Frequent changes'],
    bestFor:['Travel questions','Job change queries','Communication/networking'],
    avoidFor:['Stability matters','Long-term commitments'],
  },
}

/** 27 nakshatra classical vedha pairs (each afflicts the listed nakshatras) */
export const VEDHA_PAIRS: Record<number, number[]> = {
  0: [16,18],   // Ashwini ↔ Jyeshtha, Moola
  1: [15,17],   // Bharani ↔ Vishakha, Jyeshtha
  2: [14,19],   // Krittika ↔ Swati, Purva Ashadha
  3: [13,20],   // Rohini ↔ Chitra, Uttara Ashadha
  4: [12,21],   // Mrigashira ↔ Hasta, Shravana
  5: [11,22],   // Ardra ↔ Uttara Phalguni, Dhanishtha
  6: [10,23],   // Punarvasu ↔ Purva Phalguni, Shatabhisha
  7: [9,24],    // Pushya ↔ Magha, Purva Bhadrapada
  8: [8,25],    // Ashlesha ↔ Ashlesha (self), Uttara Bhadrapada (exception)
  9: [7,25],    // Magha ↔ Pushya, Uttara Bhadrapada
  10: [6,26],   // Purva Phalguni ↔ Punarvasu, Revati
  11: [5,0],    // Uttara Phalguni ↔ Ardra, Ashwini
  12: [4,1],    // Hasta ↔ Mrigashira, Bharani
  13: [3,2],    // Chitra ↔ Rohini, Krittika
  14: [2,26],   // Swati ↔ Krittika, Revati
  15: [1,25],   // Vishakha ↔ Bharani, Uttara Bhadrapada
  16: [0,24],   // Anuradha ↔ Ashwini, Purva Bhadrapada
  17: [0,23],   // Jyeshtha ↔ Ashwini, Shatabhisha
  18: [0,22],   // Moola ↔ Ashwini, Dhanishtha
  19: [2,21],   // Purva Ashadha ↔ Krittika, Shravana
  20: [3,20],   // Uttara Ashadha ↔ Rohini, (self-row)
  21: [4,19],   // Shravana ↔ Mrigashira, Purva Ashadha
  22: [5,18],   // Dhanishtha ↔ Ardra, Moola
  23: [6,17],   // Shatabhisha ↔ Punarvasu, Jyeshtha
  24: [7,16],   // Purva Bhadrapada ↔ Pushya, Anuradha
  25: [8,15],   // Uttara Bhadrapada ↔ Ashlesha, Vishakha
  26: [9,14],   // Revati ↔ Magha, Swati
}

/** Question category to ideal direction for positive answer */
export const PRASHNA_CATEGORIES_EN = [
  { id:'business',    label:'Business/Career',   icon:'', idealDir:['N','NE'],   sigPlanet:'Ju',  description:'Will this venture/job succeed?' },
  { id:'health',      label:'Health/Recovery',    icon:'', idealDir:['E','NE'],   sigPlanet:'Su',  description:'Will the patient recover?' },
  { id:'marriage',    label:'Marriage/Relationship',icon:'',idealDir:['E','NE'],  sigPlanet:'Ve',  description:'Will this relationship succeed?' },
  { id:'finance',     label:'Wealth/Finance',     icon:'', idealDir:['N','NE'],   sigPlanet:'Ju',  description:'Will there be financial gain?' },
  { id:'travel',      label:'Journey/Travel',     icon:'', idealDir:['NW','NE'],  sigPlanet:'Mo',  description:'Will the journey be safe/successful?' },
  { id:'property',    label:'Property/Real Estate',icon:'',idealDir:['SW','N'],   sigPlanet:'Sa',  description:'Is this property deal favorable?' },
  { id:'court',       label:'Legal/Court Case',   icon:'', idealDir:['E','NE'],   sigPlanet:'Su',  description:'Will I win the case?' },
  { id:'education',   label:'Education/Exam',     icon:'', idealDir:['NE','N'],   sigPlanet:'Ju',  description:'Will I pass/succeed in studies?' },
  { id:'spiritual',   label:'Spiritual/Liberation',icon:'',idealDir:['NE','N'],   sigPlanet:'Ju',  description:'Is this spiritual path right for me?' },
  { id:'lost',        label:'Lost Object/Person', icon:'', idealDir:['all'],      sigPlanet:'Mo',  description:'Where is the lost item/person?' },
]

/** Prediction mode configs */
export const PREDICT_MODES_EN: Record<PredictMode, {
  label: string; icon: string; color: string
  sigPlanets: string[]
  positiveDir: string[]
  negativeDir: string[]
  method: string[]
}> = {
  lost: {
    label:'Lost Object/Person', icon:'', color:'#f59e0b',
    sigPlanets:['Mo','Me'],
    positiveDir:['N','NE','E'],
    negativeDir:['S','SW'],
    method:[
      'Moon = direction to search (Moon\'s nakshatra direction from grid)',
      'Mercury = nature of object (communication=documents, mobile; business=files)',
      'Saturn in South = buried/hidden underground',
      'Mars = stolen by force, look East/SE',
      'Rahu = lost in foreign/unfamiliar place; check NW/SW',
      'Venus = jewelry/luxury item; check safe/bedroom area',
      'Jupiter = sacred/educational item; check NE corner',
    ],
  },
  disease: {
    label:'Disease Prognosis', icon:'', color:'#ef4444',
    sigPlanets:['Su','Mo','Ju'],
    positiveDir:['E','NE'],
    negativeDir:['S','SW','SE'],
    method:[
      'Sun = vitality; Sun in E/NE = recovery assured',
      'Jupiter = healing; Jupiter in NE = divine cure',
      'Moon = mind/emotions; Moon in good position = patient cooperates',
      'Saturn in S/SW with vedha = chronic/long-term illness',
      'Mars in SE = fever, inflammation, surgery needed',
      'Rahu/Ketu vedha = mysterious diagnosis, misdiagnosis risk',
      'Multiple helpful planets positive = early recovery; difficult planets = prolonged',
    ],
  },
  travel: {
    label:'Journey Safety', icon:'', color:'#22c55e',
    sigPlanets:['Mo','Me','Ju'],
    positiveDir:['NE','N','NW'],
    negativeDir:['S','SW','SE'],
    method:[
      'Moon in NW = safe comfortable journey',
      'Jupiter in NE = divine protection; journey auspicious',
      'Mercury in N = smooth journey, good connections',
      'Mars in SE or SW with vedha (a blocking influence) asks for extra care; delay if you can',
      'Saturn in S = delays, cancellations, heavy journey',
      'Rahu in NW = journey happens but unexpected experiences',
      'No vedha + helpful planets positive = proceed with confidence',
    ],
  },
  court: {
    label:'Court Case Outcome', icon:'', color:'#a78bfa',
    sigPlanets:['Su','Ju','Ma'],
    positiveDir:['E','NE','N'],
    negativeDir:['S','SW'],
    method:[
      'Sun (querent) stronger than opponent = victory',
      'Jupiter in NE = justice prevails, court favorable',
      'Mars in querent\'s favor direction = aggressive victory',
      'Saturn in S/opponent\'s direction = opponent faces delays',
      'Mercury in N = settlement/negotiation more likely than verdict',
      'Rahu/Ketu vedha on opponent\'s nakshatra = opponent disadvantaged',
      'Moon positive = emotional/family court favorable',
    ],
  },
}

// ── Display tables in the page language ──────────────────────

export function buildTables(hi: boolean) {
  if (!hi) {
    return {
      DIRECTIONS: DIRECTIONS_EN,
      PRASHNA_CATEGORIES: PRASHNA_CATEGORIES_EN,
      PREDICT_MODES: PREDICT_MODES_EN,
      PLANET_NAME: PLANET_EN,
      NAKSHATRA_NAMES: NAKSHATRA_EN as readonly string[],
      nakShort: (i: number) => NAKSHATRA_EN[i]?.split(' ')[0] ?? '',
    }
  }
  const DIRECTIONS = Object.fromEntries(
    Object.entries(DIRECTIONS_EN).map(([k, v]) => [k, { ...v, ...DIRECTIONS_HI[k] }]),
  ) as Record<string, DirInfo>
  const PRASHNA_CATEGORIES = PRASHNA_CATEGORIES_EN.map((c) => ({ ...c, ...PRASHNA_CATEGORIES_HI[c.id] }))
  const PREDICT_MODES = Object.fromEntries(
    Object.entries(PREDICT_MODES_EN).map(([k, v]) => [k, { ...v, ...PREDICT_MODES_HI[k] }]),
  ) as typeof PREDICT_MODES_EN
  const PLANET_NAME = Object.fromEntries(Object.keys(PLANET_EN).map((k) => [k, GRAHA_HI[k as GrahaId] ?? PLANET_EN[k]])) as Record<string, string>
  return {
    DIRECTIONS,
    PRASHNA_CATEGORIES,
    PREDICT_MODES,
    PLANET_NAME,
    NAKSHATRA_NAMES: NAKSHATRA_HI,
    nakShort: (i: number) => NAKSHATRA_HI[i] ?? '',
  }
}

export const TABLES_EN = buildTables(false)

export const TABLES_HI = buildTables(true)

export function tables(hi: boolean) {
  return hi ? TABLES_HI : TABLES_EN
}
