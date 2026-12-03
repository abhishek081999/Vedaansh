// ─────────────────────────────────────────────────────────────
//  src/lib/readings/planets.ts
//  Planet panels (Planets workspace: Sun … Ketu) as sent by
//  POST /api/readings/planet.
//
//  Gold+ gets the analyzer result in full. Free gets the same shape
//  with only the fields its overview tab reads (FREE_FIELDS, with the
//  overview's own list limits); every other string is emptied and every
//  other list cut to [], so the panel renders unchanged and the Gold
//  sub-tabs never reach the browser. __tests__/ui/planetPanelsFree.test.tsx
//  renders each Free overview from both and requires identical HTML.
// ─────────────────────────────────────────────────────────────

import type { EngineLang } from '@/lib/engine/lang'
import { analyzeJupiter } from '@/lib/engine/jupiterAnalysis'
import { analyzeKetu } from '@/lib/engine/ketuAnalysis'
import { analyzeMars } from '@/lib/engine/marsAnalysis'
import { analyzeMercury } from '@/lib/engine/mercuryAnalysis'
import { analyzeMoonKalasManas } from '@/lib/engine/moonKalasManas'
import { analyzeRahu } from '@/lib/engine/rahuAnalysis'
import { analyzeSaturn } from '@/lib/engine/saturnAnalysis'
import { analyzeSunAdityas } from '@/lib/engine/sunAdityas'
import { analyzeSunHousesYuti } from '@/lib/engine/sunHousesYuti'
import { analyzeSunReadingMethod } from '@/lib/engine/sunReadingMethod'
import { analyzeVenus } from '@/lib/engine/venusAnalysis'
import { redactForTeaser, type TeaserFields } from '@/lib/readings/redact'
import type { ChartOutput, UserPlan } from '@/types/astrology'

const ANALYZERS = {
  sun: (c: ChartOutput, lang: EngineLang) => {
    const adityas = analyzeSunAdityas(c, lang)
    return adityas && { adityas, method: analyzeSunReadingMethod(c, lang) }
  },
  'sun-houses': analyzeSunHousesYuti,
  moon: analyzeMoonKalasManas,
  mars: analyzeMars,
  mercury: analyzeMercury,
  jupiter: analyzeJupiter,
  venus: analyzeVenus,
  saturn: analyzeSaturn,
  rahu: analyzeRahu,
  ketu: analyzeKetu,
} satisfies Record<string, (c: ChartOutput, lang: EngineLang) => object | null>

export type PlanetTopic = keyof typeof ANALYZERS
export const PLANET_TOPICS = Object.keys(ANALYZERS) as [PlanetTopic, ...PlanetTopic[]]

export type PlanetData<T extends PlanetTopic> = NonNullable<ReturnType<(typeof ANALYZERS)[T]>>

export interface PlanetReading<T extends PlanetTopic> {
  full: boolean
  data: PlanetData<T> | null
}

/** Fields each panel's Free overview reads (paths from the result root) and how many list items it shows. */
export const FREE_FIELDS: Record<PlanetTopic, TeaserFields> = {
  'sun': {
    keep: [
      'adityas.afflictions',
      'adityas.dignityNotes',
      'adityas.houseNotes',
      'adityas.karakatva',
      'adityas.matchingAdityas',
      'adityas.pitruDosh.active',
      'adityas.primaryAditya.meaning',
      'adityas.primaryAditya.name',
      'adityas.primaryAditya.sanskrit',
      'adityas.sun.dignity',
      'adityas.sun.house',
      'adityas.sun.nakshatraName',
      'adityas.sun.pada',
      'adityas.sun.rashiName',
    ],
    caps: { 'adityas.karakatva': 5 },
  },
  'sun-houses': {
    keep: [
      'activeYutis',
      'amavasya',
      'amavasya.band',
      'amavasya.detail',
      'amavasya.label',
      'amavasya.paksha',
      'amavasya.sepDeg',
      'houseTeaching',
      'pitruNotes',
      'sun.dignity',
      'sun.house',
      'sun.nakshatraName',
      'sun.pada',
      'sun.rashiName',
    ],
    caps: {},
  },
  'moon': {
    keep: [
      'activeChandraKala.number',
      'activeTripuraKala.number',
      'chartInsights',
      'elongationDeg',
      'grahanYoga.active',
      'housesFromSun',
      'isAmavasya',
      'isPurnima',
      'manasScores',
      'moon.degreeInSign',
      'moon.dignity',
      'moon.house',
      'moon.nakshatraName',
      'moon.pada',
      'moon.rashiName',
      'neechaBhanga.cancelled',
      'neechaBhanga.isDebilitated',
      'paksha',
      'pakshaBali.band',
      'pakshaBali.detail',
      'pakshaBali.label',
      'pakshaBali.strengthPct',
      'possessedChandraKalas',
      'possessedCount',
      'possessedTripuraKalas',
      'possessionMode',
      'possessionSummary',
      'primaryManas.meaning',
      'primaryManas.name',
      'psychology.positive',
      'psychology.waterNote',
      'tithiName',
    ],
    caps: { 'psychology.positive': 4 },
  },
  'mars': {
    keep: [
      'activityNote',
      'aspectOverview',
      'aspects',
      'bothLimited',
      'classical.natalHouseClassical',
      'classical.natalMixed',
      'classical.natalMixed.layers',
      'combustFlag',
      'functionalMaleficCaution',
      'houseCaution',
      'houseFocus.house',
      'houseFocus.notes',
      'houseFocus.themes',
      'houseFocus.title',
      'manglikPositive',
      'mars',
      'marsKetu.active',
      'marsKetu.placementTone',
      'naturalAge',
      'naturalAgeNote',
      'retroFlag',
      'upachaya.detail',
      'upachaya.inUpachaya',
    ],
    caps: { 'classical.natalMixed.layers': 4, 'classical.natalHouseClassical': 2 },
  },
  'mercury': {
    keep: [
      'bothFlag',
      'classical.natalHouseClassical',
      'classical.natalMixed',
      'classical.natalMixed.layers',
      'combustFlag',
      'companionNote',
      'companions',
      'houseCaution',
      'houseFocus.difficulty',
      'houseFocus.house',
      'houseFocus.notes',
      'houseFocus.themes',
      'houseFocus.title',
      'inProblematicHouse',
      'mercury',
      'moonEnemyFlag',
      'naturalAge',
      'naturalAgeNote',
      'oneLiner',
      'retroFlag',
      'twelfthPastLife',
    ],
    caps: { 'classical.natalMixed.layers': 4, 'classical.natalHouseClassical': 2 },
  },
  'jupiter': {
    keep: [
      'aspectOverview',
      'aspects',
      'bothFlag',
      'classical.natalHouseClassical',
      'classical.natalMixed',
      'classical.natalMixed.layers',
      'combustFlag',
      'companionNote',
      'companions',
      'dusthanaReversal',
      'houseDelayFlag',
      'houseFocus.house',
      'houseFocus.notes',
      'houseFocus.themes',
      'houseFocus.title',
      'houseFocus.tone',
      'inAuspiciousHouse',
      'jupiter',
      'kendradhipati',
      'naturalAge',
      'naturalAgeNote',
      'oneLiner',
      'retroFlag',
      'vakSiddhi',
      'yogas',
    ],
    caps: { 'classical.natalMixed.layers': 4, 'classical.natalHouseClassical': 2 },
  },
  'venus': {
    keep: [
      'bothFlag',
      'classical.natalHouseClassical',
      'classical.natalMixed',
      'classical.natalMixed.layers',
      'combustFlag',
      'companionNote',
      'companions',
      'debilFlag',
      'exaltFlag',
      'houseCaution',
      'houseFocus.difficulty',
      'houseFocus.house',
      'houseFocus.notes',
      'houseFocus.themes',
      'houseFocus.title',
      'inDusthana',
      'oneLiner',
      'retroFlag',
      'venus',
      'yogas',
    ],
    caps: { 'classical.natalMixed.layers': 4, 'classical.natalHouseClassical': 2 },
  },
  'saturn': {
    keep: [
      'aspectOverview',
      'aspects',
      'bothFlag',
      'classical.natalHouseClassical',
      'classical.natalMixed',
      'classical.natalMixed.layers',
      'combustFlag',
      'companionNote',
      'companions',
      'debilFlag',
      'exaltFlag',
      'fatherFlag',
      'houseFocus.house',
      'houseFocus.notes',
      'houseFocus.themes',
      'houseFocus.title',
      'houseFocus.tone',
      'indrajeetFlag',
      'isKantak',
      'kantakFlag',
      'naturalAge',
      'naturalAgeNote',
      'oneLiner',
      'retroFlag',
      'saturn',
      'yogas',
    ],
    caps: { 'classical.natalMixed.layers': 4, 'classical.natalHouseClassical': 2 },
  },
  'rahu': {
    keep: [
      'absorbFlag',
      'ashtaLakshmiHits',
      'ashtaLakshmiYoga',
      'companionNote',
      'companions',
      'eclipseFlag',
      'houseFocus.house',
      'houseFocus.notes',
      'houseFocus.themes',
      'houseFocus.title',
      'houseFocus.tone',
      'king10thFlag',
      'oneLiner',
      'rahu',
      'rahuNakshatraFlag',
      'shatruHantaFlag',
      'sleepMakarFlag',
      'summaryAttrs',
      'upachaya.inUpachaya',
      'upachayaFlag',
      'yogas',
    ],
    caps: {},
  },
  'ketu': {
    keep: [
      'axisFlag',
      'companionNote',
      'companions',
      'detach12thNote',
      'dharmaFlag',
      'dharmaTrikon.inDharma',
      'houseFocus.house',
      'houseFocus.notes',
      'houseFocus.themes',
      'houseFocus.title',
      'houseFocus.tone',
      'jupiterSignFlag',
      'ketu',
      'ketuNakshatraFlag',
      'marriage7Flag',
      'mdVsAdFlag',
      'mokshaFlag',
      'mokshaTrikon.inMoksha',
      'noDrishtiFlag',
      'oneLiner',
      'summaryAttrs',
      'yogas',
    ],
    caps: {},
  },
}

export function buildPlanetReading<T extends PlanetTopic>(
  topic: T,
  chart: ChartOutput,
  { plan, lang }: { plan: UserPlan; lang: EngineLang },
): PlanetReading<T> {
  const data = ANALYZERS[topic](chart, lang) as PlanetData<T> | null
  const full = plan !== 'free'
  if (!data || full) return { full, data }
  return { full, data: redactForTeaser(data, FREE_FIELDS[topic]) }
}
