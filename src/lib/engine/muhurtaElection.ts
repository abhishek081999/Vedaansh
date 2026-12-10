/**
 * src/lib/engine/muhurtaElection.ts
 * Advanced electional overlays: lagna fitness, Moon gandanta, tyajya (visha),
 * approximate grahan yoga, dasha affinity, SAV bindus at lagna.
 */

import type { GrahaId } from '@/types/astrology'
import { checkGandanta } from '@/lib/engine/gandanta'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import {
  ELECTIONAL_LAGNA_NOTE_HI,
  ME_HI,
} from '@/lib/engine/locale/muhurtaElection.hi'
import {
  analyzeMuhurta,
  type MuhurtaActivity,
  type MuhurtaScore,
} from '@/lib/engine/muhurtaAnalysis'

/** Preferred / avoided lagna rashis (1–12) for common acts. */
export const ELECTIONAL_LAGNA: Record<
  MuhurtaActivity,
  { good: number[]; avoid: number[]; note: string }
> = {
  MARRIAGE: {
    good: [2, 5, 7, 8, 11],
    avoid: [1, 4, 10],
    note: 'Fixed / Venus-friendly lagna preferred for vivaha',
  },
  TRAVEL: {
    good: [1, 4, 7, 10],
    avoid: [2, 5, 8, 11],
    note: 'Movable lagna supports journeys',
  },
  BUSINESS: {
    good: [2, 3, 6, 7, 9, 11],
    avoid: [8, 12],
    note: 'Mercury / Jupiter / Venus signs for commerce',
  },
  REAL_ESTATE: {
    good: [2, 4, 5, 8, 11],
    avoid: [1, 7, 10],
    note: 'Fixed / earthy lagna for property',
  },
  RELATIONSHIP: {
    good: [2, 4, 7, 11],
    avoid: [6, 8, 12],
    note: 'Venus / Moon friendly lagna',
  },
  HEALTH: {
    good: [1, 5, 9],
    avoid: [6, 8, 12],
    note: 'Fire / vitality lagna; avoid dusthana (difficult houses: 6, 8, 12) lagna',
  },
  SPIRITUAL: {
    good: [4, 8, 9, 12],
    avoid: [3, 6],
    note: 'Water / dharma lagna for sadhana',
  },
  EDUCATION: {
    good: [2, 3, 6, 9],
    avoid: [8, 12],
    note: 'Mercury / Jupiter lagna for learning',
  },
  GENERAL: {
    good: [2, 5, 9, 11],
    avoid: [6, 8, 12],
    note: 'Stable auspicious lagna',
  },
}

/**
 * Tyajya / Varjyam start ghati(s) within each nakshatra (0–26), out of 60 ghatis
 * per nakshatra (Muhurta Chintamani table; matches PyJHora's varjyam factors × 2.5).
 * Each window lasts 4 ghatis. Mula has two windows.
 */
const TYAJYA_START_GHATI: number[][] = [
  [50], [24], [30], [40], [14], [21], [30], [20], [32], // Ashwini … Ashlesha
  [30], [20], [18], [21], [20], [14], [14], [10], [14], // Magha … Jyeshtha
  [20, 56], [24], [20], [10], [10], [18], [16], [24], [30], // Mula … Revati
]
const TYAJYA_SPAN_GHATI = 4
const NAK_SPAN = 360 / 27

export function isTyajyaPortion(nakIndex: number, degreeInNak: number): boolean {
  const idx = ((nakIndex % 27) + 27) % 27
  return TYAJYA_START_GHATI[idx].some(start => {
    const startDeg = (start / 60) * NAK_SPAN
    const endDeg = startDeg + (TYAJYA_SPAN_GHATI / 60) * NAK_SPAN
    return degreeInNak >= startDeg && degreeInNak < endDeg
  })
}

/** Approximate grahan yoga: Sun–Moon conjunction/opposition within orb (not a Swiss-Ephemeris eclipse). */
export function checkGrahanYoga(
  sunLonSidereal: number,
  moonLonSidereal: number,
  orbDeg = 12,
): { active: boolean; type: 'solar' | 'lunar' | null; separation: number } {
  let sep = Math.abs(moonLonSidereal - sunLonSidereal) % 360
  if (sep > 180) sep = 360 - sep
  if (sep <= orbDeg) return { active: true, type: 'solar', separation: sep }
  if (Math.abs(sep - 180) <= orbDeg) {
    return { active: true, type: 'lunar', separation: Math.abs(sep - 180) }
  }
  return { active: false, type: null, separation: sep }
}

/** Lords often supportive for an activity (mahadasha affinity). */
const DASHA_FRIENDLY: Record<MuhurtaActivity, GrahaId[]> = {
  BUSINESS: ['Me', 'Ju', 'Su'],
  TRAVEL: ['Mo', 'Me', 'Ve'],
  REAL_ESTATE: ['Ma', 'Sa', 'Ju'],
  RELATIONSHIP: ['Ve', 'Mo'],
  HEALTH: ['Su', 'Ma', 'Ju'],
  SPIRITUAL: ['Ju', 'Ke', 'Sa'],
  MARRIAGE: ['Ve', 'Ju', 'Mo'],
  EDUCATION: ['Me', 'Ju'],
  GENERAL: ['Ju', 'Ve', 'Mo'],
}

const DASHA_HARD: Record<MuhurtaActivity, GrahaId[]> = {
  BUSINESS: ['Sa', 'Ra'],
  TRAVEL: ['Ra', 'Ke', 'Sa'],
  REAL_ESTATE: ['Ra', 'Ke'],
  RELATIONSHIP: ['Sa', 'Ra', 'Ke'],
  HEALTH: ['Sa', 'Ra', 'Ke'],
  SPIRITUAL: ['Ma', 'Ra'],
  MARRIAGE: ['Sa', 'Ra', 'Ke', 'Ma'],
  EDUCATION: ['Ra', 'Ke'],
  GENERAL: ['Ra', 'Ke'],
}

export interface MuhurtaAdvancedInput {
  lagnaRashi?: number
  moonLonSidereal?: number
  sunLonSidereal?: number
  dasha?: { maha: GrahaId; antar?: GrahaId }
  /** SAV bindus by rashi index 0=Aries … 11=Pisces */
  savBindusByRashi?: number[]
  /**
   * Transit Moon's sign (1–12). Day-level scoring has no single lagna moment, so SAV
   * is read at the sign the Moon moves through instead. Ignored when lagnaRashi is set.
   */
  moonRashi?: number
}

/**
 * Apply advanced electional overlays onto a base MuhurtaScore (mutates copy).
 */
function electionActivityName(activity: MuhurtaActivity, lang: EngineLang): string {
  return lang === 'hi' ? ME_HI.activityLabel[activity] : activity
}

export function applyMuhurtaAdvanced(
  activity: MuhurtaActivity,
  base: MuhurtaScore,
  adv: MuhurtaAdvancedInput,
  lang: EngineLang = 'en',
): MuhurtaScore {
  let score = base.score
  const factors = [...base.factors]
  const diagnostics = { ...(base.diagnostics ?? {}) } as NonNullable<MuhurtaScore['diagnostics']> & {
    lagna?: { rashi: number; fit: 'good' | 'avoid' | 'neutral'; note: string }
    gandanta?: { active: boolean; severity: string }
    tyajya?: boolean
    grahan?: { active: boolean; type: string | null }
    dasha?: { maha: string; antar?: string; fit: string }
    sav?: { bindus: number; lagna: number }
  }

  if (adv.lagnaRashi && adv.lagnaRashi >= 1 && adv.lagnaRashi <= 12) {
    const rules = ELECTIONAL_LAGNA[activity]
    let fit: 'good' | 'avoid' | 'neutral' = 'neutral'
    if (rules.good.includes(adv.lagnaRashi)) {
      fit = 'good'
      score += 12
      factors.push(
        lang === 'hi'
          ? fill(ME_HI.lagnaFav, { rashi: adv.lagnaRashi })
          : `Electional lagna R${adv.lagnaRashi} (Favorable)`,
      )
    } else if (rules.avoid.includes(adv.lagnaRashi)) {
      fit = 'avoid'
      score -= 12
      factors.push(
        lang === 'hi'
          ? fill(ME_HI.lagnaAvoid, { rashi: adv.lagnaRashi })
          : `Electional lagna R${adv.lagnaRashi} (Less suited)`,
      )
    } else {
      factors.push(
        lang === 'hi'
          ? fill(ME_HI.lagnaNeutral, { rashi: adv.lagnaRashi })
          : `Electional lagna R${adv.lagnaRashi} (Neutral)`,
      )
    }
    diagnostics.lagna = {
      rashi: adv.lagnaRashi,
      fit,
      note: lang === 'hi' ? ELECTIONAL_LAGNA_NOTE_HI[activity] : rules.note,
    }
  }

  if (typeof adv.moonLonSidereal === 'number') {
    const g = checkGandanta(adv.moonLonSidereal)
    if (g.isGandanta) {
      const pen = g.severity === 'exact' ? 25 : 12
      score -= pen
      const sev =
        lang === 'hi'
          ? (ME_HI.gandantaSeverity[g.severity as keyof typeof ME_HI.gandantaSeverity] ?? g.severity)
          : g.severity
      factors.push(lang === 'hi' ? fill(ME_HI.gandanta, { severity: sev }) : `Moon Gandanta (${g.severity})`)
      diagnostics.gandanta = { active: true, severity: g.severity }
    } else {
      diagnostics.gandanta = { active: false, severity: 'none' }
    }

    const degInNak = ((adv.moonLonSidereal % 360) + 360) % 360 % NAK_SPAN
    const nakIndex = Math.floor((((adv.moonLonSidereal % 360) + 360) % 360) / NAK_SPAN)
    if (isTyajyaPortion(nakIndex, degInNak)) {
      score -= 18
      factors.push(lang === 'hi' ? ME_HI.tyajya : 'Tyajya / Visha portion of Nakshatra')
      diagnostics.tyajya = true
    } else {
      diagnostics.tyajya = false
    }
  }

  if (typeof adv.sunLonSidereal === 'number' && typeof adv.moonLonSidereal === 'number') {
    const gr = checkGrahanYoga(adv.sunLonSidereal, adv.moonLonSidereal)
    if (gr.active) {
      score -= 30
      const gt = gr.type
        ? lang === 'hi'
          ? (ME_HI.grahanType[gr.type] ?? gr.type)
          : gr.type
        : ''
      factors.push(
        lang === 'hi'
          ? fill(ME_HI.grahan, { type: gt })
          : `Grahan yoga (${gr.type}) — avoid major beginnings`,
      )
      diagnostics.grahan = { active: true, type: gr.type }
    } else {
      diagnostics.grahan = { active: false, type: null }
    }
  }

  if (adv.dasha?.maha) {
    const friendly = DASHA_FRIENDLY[activity]
    const hard = DASHA_HARD[activity]
    let fit = 'neutral'
    const mahaName = lang === 'hi' ? (GRAHA_HI[adv.dasha.maha] ?? adv.dasha.maha) : adv.dasha.maha
    const actName = electionActivityName(activity, lang)
    if (friendly.includes(adv.dasha.maha)) {
      score += 10
      fit = 'supportive'
      factors.push(
        lang === 'hi'
          ? fill(ME_HI.dashaSupport, { maha: mahaName, activity: actName })
          : `Mahadasha ${adv.dasha.maha} supportive for ${activity}`,
      )
    } else if (hard.includes(adv.dasha.maha)) {
      score -= 10
      fit = 'challenging'
      factors.push(
        lang === 'hi'
          ? fill(ME_HI.dashaHard, { maha: mahaName, activity: actName })
          : `Mahadasha ${adv.dasha.maha} challenging for ${activity}`,
      )
    }
    if (adv.dasha.antar && hard.includes(adv.dasha.antar)) {
      score -= 5
      const ant = lang === 'hi' ? (GRAHA_HI[adv.dasha.antar] ?? adv.dasha.antar) : adv.dasha.antar
      factors.push(lang === 'hi' ? fill(ME_HI.antarCaution, { antar: ant }) : `Antardasha ${adv.dasha.antar} caution`)
    }
    diagnostics.dasha = {
      maha: adv.dasha.maha,
      antar: adv.dasha.antar,
      fit,
    }
  }

  if (
    adv.lagnaRashi &&
    adv.savBindusByRashi &&
    adv.savBindusByRashi.length === 12
  ) {
    const bindus = adv.savBindusByRashi[adv.lagnaRashi - 1] ?? 0
    diagnostics.sav = { bindus, lagna: adv.lagnaRashi }
    if (bindus >= 30) {
      score += 8
      factors.push(
        lang === 'hi' ? fill(ME_HI.savStrong, { bindus }) : `SAV at lagna: ${bindus} bindus (Strong)`,
      )
    } else if (bindus <= 22) {
      score -= 8
      factors.push(
        lang === 'hi' ? fill(ME_HI.savWeak, { bindus }) : `SAV at lagna: ${bindus} bindus (Weak)`,
      )
    } else {
      factors.push(lang === 'hi' ? fill(ME_HI.savMid, { bindus }) : `SAV at lagna: ${bindus} bindus`)
    }
  } else if (
    adv.moonRashi &&
    adv.moonRashi >= 1 &&
    adv.moonRashi <= 12 &&
    adv.savBindusByRashi &&
    adv.savBindusByRashi.length === 12
  ) {
    const bindus = adv.savBindusByRashi[adv.moonRashi - 1] ?? 0
    if (bindus >= 30) {
      score += 8
      factors.push(
        lang === 'hi' ? fill(ME_HI.savMoonStrong, { bindus }) : `SAV at Moon's sign: ${bindus} bindus (Strong)`,
      )
    } else if (bindus <= 22) {
      score -= 8
      factors.push(
        lang === 'hi' ? fill(ME_HI.savMoonWeak, { bindus }) : `SAV at Moon's sign: ${bindus} bindus (Weak)`,
      )
    } else {
      factors.push(lang === 'hi' ? fill(ME_HI.savMoonMid, { bindus }) : `SAV at Moon's sign: ${bindus} bindus`)
    }
  }

  const finalScore = Math.max(0, Math.min(100, score))
  let labelEn: 'Excellent' | 'Good' | 'Neutral' | 'Challenging' | 'Avoid' = 'Neutral'
  if (finalScore >= 80) labelEn = 'Excellent'
  else if (finalScore >= 65) labelEn = 'Good'
  else if (finalScore >= 45) labelEn = 'Neutral'
  else if (finalScore >= 30) labelEn = 'Challenging'
  else labelEn = 'Avoid'
  const label =
    lang === 'hi'
      ? ({
          Excellent: 'उत्तम',
          Good: 'अच्छा',
          Neutral: 'मध्यम',
          Challenging: 'कठिन',
          Avoid: 'टालें',
        }[labelEn] as MuhurtaScore['label'])
      : labelEn

  return {
    score: finalScore,
    label,
    factors,
    diagnostics: diagnostics as MuhurtaScore['diagnostics'],
  }
}

export function lagnaRashiName(r: number, lang: EngineLang = 'en'): string {
  const idx = ((r - 1) % 12 + 12) % 12
  if (lang === 'hi') {
    return RASHI_HI[(idx + 1) as keyof typeof RASHI_HI] ?? `R${r}`
  }
  const names = [
    'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
    'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
  ]
  return names[idx] ?? `R${r}`
}

/** Base panchanga score + optional advanced electional overlays. */
export function scoreMuhurtaFull(
  activity: MuhurtaActivity,
  panchang: Parameters<typeof analyzeMuhurta>[1],
  natal: { moonNak: number; moonSign: number } | null,
  adv?: MuhurtaAdvancedInput,
  lang: EngineLang = 'en',
): MuhurtaScore {
  const base = analyzeMuhurta(activity, panchang, natal, lang)
  if (!adv) return base
  return applyMuhurtaAdvanced(activity, base, adv, lang)
}
