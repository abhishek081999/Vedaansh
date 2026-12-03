// ─────────────────────────────────────────────────────────────
//  src/lib/engine/dashamsaNakshatra.ts
//  The nakshatra part of the D10 Synthesis profession card: the
//  career formula sentence and the career fields of the top nakshatra
//  indicators and planet–nakshatra combos. Gold reading, built on the
//  server (POST /api/readings/nakshatra { kind: 'dashamsa' }) and
//  passed to buildDashamsaSynthesis as `nakshatra`.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput } from '@/types/astrology'
import { NAKSHATRA_HI } from '@/i18n/jyotish'
import { fill, gName, rName, type EngineLang } from '@/lib/engine/divisionalLang'
import {
  buildCareerFormula,
  getCareerIndicators,
  getMatchingCombosForChart,
} from '@/lib/engine/nakshatraProfession'
import {
  NP_DIRECTION_HI,
  NP_FIELD_HI,
  NP_HIDDEN_POWER_HI,
  NP_INDICATOR_LABEL_HI,
  NP_PADA_STYLE_HI,
  NP_SKILL_HI,
  NP_SUMMARY_HI,
} from '@/lib/engine/locale/nakshatraProfessionD10.hi'

export interface DashamsaNakshatraPart {
  /** Career formula sentence of the primary indicator. */
  summary: string
  /** Career fields of the top three indicators, each with its indicator's label (e.g. 'Moon'). */
  indicatorFields: { field: string; label: string }[]
  /** Career expressions of the chart's planet–nakshatra combos. */
  comboFields: string[]
}

/** Hindi twin of buildCareerFormula(chart).summary (same parts, glossary names). */
function careerFormulaHi(chart: ChartOutput): string {
  const primary = getCareerIndicators(chart)[0]!
  const pid = primary.planetId ?? 'Sa'
  return fill(NP_SUMMARY_HI, {
    planet: gName(pid, 'hi'),
    skill: NP_SKILL_HI[pid] ?? '',
    nakshatra: NAKSHATRA_HI[primary.nakshatraIndex] ?? primary.nakshatraName,
    how: NP_HIDDEN_POWER_HI[primary.nakshatraIndex] ?? primary.profile.hiddenPower,
    style: NP_PADA_STYLE_HI[primary.padaRashi] ?? '',
    pada: rName(primary.padaRashi, 'hi'),
    direction: NP_DIRECTION_HI[primary.nakshatraIndex] ?? '',
  })
}

/** Null when the chart lacks the nakshatra data the indicators need. */
export function buildDashamsaNakshatraPart(chart: ChartOutput, lang: EngineLang = 'en'): DashamsaNakshatraPart | null {
  // nakshatraProfession is English; Hindi looks its strings up.
  const np = (f: string) => (lang === 'hi' ? NP_FIELD_HI[f] ?? f : f)
  try {
    const indicators = getCareerIndicators(chart)
    return {
      summary: lang === 'hi' ? careerFormulaHi(chart) : buildCareerFormula(chart).summary,
      indicatorFields: indicators.slice(0, 3).flatMap(ind =>
        ind.profile.careerFields.slice(0, 3).map(f => ({
          field: np(f),
          label: lang === 'hi' ? NP_INDICATOR_LABEL_HI[ind.key] ?? ind.label : ind.label,
        })),
      ),
      comboFields: getMatchingCombosForChart(chart).slice(0, 4).map(c => np(c.expression)),
    }
  } catch {
    return null
  }
}
