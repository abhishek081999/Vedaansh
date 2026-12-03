// ─────────────────────────────────────────────────────────────
//  src/lib/readings/nakshatra.ts
//  Nakshatra lab Profession and Medical tabs, as sent by
//  POST /api/readings/nakshatra.
//
//  Gold+ gets the chart reading plus the 27-nakshatra library and
//  reference tables the tab browses. Free gets the same shape with
//  only what the Free profile view shows (the three indicator cards and
//  one compact card); everything else is emptied (see blank()).
//  __tests__/ui/nakshatraTabsFree.test.tsx renders the Free view from
//  both and requires identical HTML.
// ─────────────────────────────────────────────────────────────

import type { EngineLang } from '@/lib/engine/lang'
import {
  NAKSHATRA_MEDICAL,
  getAfflictedMedicalHits,
  getMedicalIndicators,
  getNakshatraMedical,
  listDoshaMedicalInfo,
} from '@/lib/engine/nakshatraMedical'
import {
  NAKSHATRA_PROFESSIONS,
  buildCareerFormula,
  ganaCareerInfo,
  getCareerIndicators,
  getFunctionalGroupForNakshatra,
  getMatchingCombosForChart,
  getNakshatraProfession,
  getPadaRashi,
  listAriesPadaComparison,
  listAshwiniPadaDetails,
  listCareerDiagnosis,
  listNakshatraLordChain,
  listPlanetCareerSkills,
  listPlanetNakshatraCareerCombos,
  listProfessionFunctionalGroups,
  padaCareerStyle,
  type CareerGana,
} from '@/lib/engine/nakshatraProfession'
import { blank } from '@/lib/readings/redact'
import { buildDashamsaNakshatraPart, type DashamsaNakshatraPart } from '@/lib/engine/dashamsaNakshatra'
import type { ChartOutput, Rashi, UserPlan } from '@/types/astrology'

const RASHIS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const satisfies readonly Rashi[]
const GANAS: CareerGana[] = ['Deva', 'Manushya', 'Rakshasa']
/** Career fields the compact (Free) blueprint card lists before "+N more". */
export const FREE_CAREER_FIELDS = 4

function moonNakshatra(chart: ChartOutput) {
  const moon = chart.grahas.find(g => g.id === 'Mo')
  return { idx: moon?.nakshatraIndex ?? 0, pada: moon?.pada ?? 1 }
}

// ── Profession ────────────────────────────────────────────────

function professionFull(chart: ChartOutput, lang: EngineLang) {
  const { idx, pada } = moonNakshatra(chart)
  return {
    indicators: getCareerIndicators(chart, lang),
    formula: buildCareerFormula(chart, lang),
    moonProfile: getNakshatraProfession(idx, lang),
    moonGroup: getFunctionalGroupForNakshatra(idx, lang) ?? null,
    matchingCombos: getMatchingCombosForChart(chart, lang),
    moonPadaRashi: getPadaRashi(idx, pada),
    /** Pada career style per rashi, Aries first (index = rashi - 1). */
    padaStyles: RASHIS.map(r => padaCareerStyle(r, lang)),
    ganaInfo: Object.fromEntries(GANAS.map(g => [g, ganaCareerInfo(g, lang)])) as Record<CareerGana, ReturnType<typeof ganaCareerInfo>>,
    /** All 27 profiles, by nakshatra index (browse + reference). */
    profiles: NAKSHATRA_PROFESSIONS.map(p => getNakshatraProfession(p.index, lang)),
    groups: listProfessionFunctionalGroups(lang),
    lordChain: listNakshatraLordChain(lang),
    ashwiniPada: listAshwiniPadaDetails(lang),
    planetSkills: listPlanetCareerSkills(lang),
    combos: listPlanetNakshatraCareerCombos(lang),
    diagnosis: listCareerDiagnosis(lang),
    ariesPada: listAriesPadaComparison(lang),
  }
}

export type NakshatraProfessionReading = { full: boolean } & ReturnType<typeof professionFull>

export function buildNakshatraProfessionReading(
  chart: ChartOutput,
  { plan, lang }: { plan: UserPlan; lang: EngineLang },
): NakshatraProfessionReading {
  const r = professionFull(chart, lang)
  if (plan !== 'free') return { full: true, ...r }

  const primary = r.indicators[0]
  const empty = blank(r)
  return {
    ...empty,
    full: false,
    moonGroup: null,
    // Indicator cards in full except the "reveals" text; only the primary keeps its first
    // career fields (the rest stay as '' so the card can still say "+N more").
    indicators: r.indicators.map((ind, i) => ({
      ...ind,
      reveals: '',
      profile: {
        ...blank(ind.profile),
        careerFields: i === 0
          ? ind.profile.careerFields.map((f, j) => (j < FREE_CAREER_FIELDS ? f : ''))
          : [],
      },
    })),
    // The compact card's pada line uses the primary indicator's pada style.
    padaStyles: r.padaStyles.map(s => (primary && s.rashi === primary.padaRashi
      ? { ...blank(s), rashi: s.rashi, executionStyle: s.executionStyle }
      : blank(s))),
  }
}

// ── Medical ───────────────────────────────────────────────────

function medicalFull(chart: ChartOutput, lang: EngineLang) {
  const { idx } = moonNakshatra(chart)
  return {
    indicators: getMedicalIndicators(chart, lang),
    moonProfile: getNakshatraMedical(idx, lang),
    afflictions: getAfflictedMedicalHits(chart, lang),
    /** All 27 profiles, by nakshatra index (browse, body map, reference). */
    profiles: NAKSHATRA_MEDICAL.map(p => getNakshatraMedical(p.index, lang)),
    doshas: listDoshaMedicalInfo(lang),
  }
}

export type NakshatraMedicalReading = { full: boolean } & ReturnType<typeof medicalFull>

export function buildNakshatraMedicalReading(
  chart: ChartOutput,
  { plan, lang }: { plan: UserPlan; lang: EngineLang },
): NakshatraMedicalReading {
  const r = medicalFull(chart, lang)
  if (plan !== 'free') return { full: true, ...r }

  const m = r.moonProfile
  return {
    ...blank(r),
    full: false,
    // Cards show the nakshatra, planet and dosha only.
    indicators: r.indicators.map(ind => ({
      ...ind,
      reveals: '',
      profile: { ...blank(ind.profile), dosha: ind.profile.dosha },
    })),
    // Compact constitution card: name, deity, dosha, lord.
    moonProfile: { ...blank(m), index: m.index, name: m.name, deity: m.deity, dosha: m.dosha, lord: m.lord },
  }
}

// ── D10 Synthesis: the nakshatra part of the profession card ──

export interface DashamsaNakshatraReading {
  full: boolean
  /** Null for Free (the card then shows the classical sources only) or when the chart lacks the data. */
  part: DashamsaNakshatraPart | null
}

export function buildDashamsaNakshatraReading(
  chart: ChartOutput,
  { plan, lang }: { plan: UserPlan; lang: EngineLang },
): DashamsaNakshatraReading {
  const full = plan !== 'free'
  return { full, part: full ? buildDashamsaNakshatraPart(chart, lang) : null }
}
