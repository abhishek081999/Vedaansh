// SBC advanced panel: direction, prashna and five-fold analysis over the SBC grid.

import type { SBCGrahaInput, SBCAnalysisExtended, TithiInfo } from '@/lib/engine/sarvatobhadra'
import { nakFromLon } from '@/lib/engine/sarvatobhadra'
import { DAY_LORDS_HI, DAY_NAMES_HI, DIR_VERDICT_HI } from '@/features/sbc/sbc/advancedHi'
import { NAK_DIRECTION, tables } from './sbcAdvancedData'

// ── Helper functions ──────────────────────────────────────────

export function getPlanetDirections(transitRaw: SBCGrahaInput[]): Record<string, { planets: string[]; direction: string }> {
  const dirMap: Record<string, string[]> = {}
  transitRaw
    .filter(g => !['Ur','Ne','Pl'].includes(g.id))
    .forEach(g => {
      const nak = nakFromLon(g.lonSidereal)
      const dir = NAK_DIRECTION[nak] ?? 'C'
      if (!dirMap[dir]) dirMap[dir] = []
      dirMap[dir].push(g.id)
    })
  return Object.fromEntries(
    Object.entries(dirMap).map(([dir, planets]) => [dir, { planets, direction: dir }])
  )
}

export function analyzeDirection(dir: string, planets: string[], hi = false): { score: number; verdict: string; color: string } {
  let score = 0
  planets.forEach(p => {
    if (['Ju','Ve'].includes(p)) score += 2
    else if (['Me','Mo'].includes(p)) score += 1
    else if (['Su'].includes(p)) score += 0
    else if (['Ma'].includes(p)) score -= 1
    else if (['Sa','Ra','Ke'].includes(p)) score -= 2
  })
  if (planets.length === 0) score = 0
  const verdictEn = score >= 3 ? 'Excellent' : score >= 1 ? 'Favorable' : score === 0 ? 'Neutral' : score >= -1 ? 'Cautious' : 'Unfavorable'
  const verdict = hi ? DIR_VERDICT_HI[verdictEn] ?? verdictEn : verdictEn
  const color   = score >= 3 ? '#4db66a' : score >= 1 ? '#a3c65a' : score === 0 ? '#c9a84c' : score >= -1 ? '#FF8C00' : '#e84040'
  return { score, verdict, color }
}

export function analyzePrashna(
  catId: string,
  transitRaw: SBCGrahaInput[],
  natalGrahas: SBCGrahaInput[],
  tithi: TithiInfo | null | undefined,
  analysis: SBCAnalysisExtended | null,
  hi = false,
): {
  verdict: string; confidence: number; color: string
  reasons: { text: string; positive: boolean }[]
  recommendation: string
} {
  const { PRASHNA_CATEGORIES, PLANET_NAME } = tables(hi)
  const s = (en: string, h: string) => (hi ? h : en)
  const cat     = PRASHNA_CATEGORIES.find(c => c.id === catId)!
  const dirMap  = getPlanetDirections(transitRaw)
  const natalMap = getPlanetDirections(natalGrahas)
  const reasons: { text: string; positive: boolean }[] = []
  let score = 0

  // Check significator planet
  const sigNak = transitRaw.find(g => g.id === cat.sigPlanet)
  const natalSig = natalGrahas.find(g => g.id === cat.sigPlanet)
  if (sigNak) {
    const sigDir = NAK_DIRECTION[nakFromLon(sigNak.lonSidereal)] ?? ''
    if (cat.idealDir.includes(sigDir) || cat.idealDir.includes('all')) {
      score += 3
      reasons.push({ text: s(`${PLANET_NAME[cat.sigPlanet]} (significator) in ${sigDir} — favorable direction ✓`, `${PLANET_NAME[cat.sigPlanet]} (कारक) ${sigDir} दिशा में — अनुकूल दिशा ✓`), positive: true })
    } else {
      score -= 1
      reasons.push({ text: s(`${PLANET_NAME[cat.sigPlanet]} (significator) in ${sigDir} — not in ideal direction`, `${PLANET_NAME[cat.sigPlanet]} (कारक) ${sigDir} दिशा में — आदर्श दिशा में नहीं`), positive: false })
    }
  }
  if (natalSig) {
    const natalSigDir = NAK_DIRECTION[nakFromLon(natalSig.lonSidereal)] ?? ''
    if (cat.idealDir.includes(natalSigDir) || cat.idealDir.includes('all')) {
      score += 1
      reasons.push({ text: s(`Natal ${PLANET_NAME[cat.sigPlanet]} in ${natalSigDir} supports this query`, `${natalSigDir} दिशा में जन्म का ${PLANET_NAME[cat.sigPlanet]} इस प्रश्न को सहारा देता है`), positive: true })
    } else {
      score -= 1
      reasons.push({ text: s(`Natal ${PLANET_NAME[cat.sigPlanet]} in ${natalSigDir} gives mixed support`, `${natalSigDir} दिशा में जन्म का ${PLANET_NAME[cat.sigPlanet]} मिश्रित सहारा देता है`), positive: false })
    }
  }

  // Check ideal directions for benefics
  cat.idealDir.slice(0, 2).forEach(dir => {
    const dp = dirMap[dir]?.planets ?? []
    const natalDp = natalMap[dir]?.planets ?? []
    dp.forEach(p => {
      if (['Ju','Ve','Me','Mo'].includes(p)) {
        score += 2
        reasons.push({ text: s(`${PLANET_NAME[p]} in ${dir} (ideal direction) — divine support`, `${PLANET_NAME[p]} ${dir} (आदर्श दिशा) में — दैवी सहारा`), positive: true })
      } else if (['Sa','Ma','Ra','Ke'].includes(p)) {
        score -= 1
        reasons.push({ text: s(`${PLANET_NAME[p]} in ${dir} (ideal direction) — difficult planet present, caution`, `${PLANET_NAME[p]} ${dir} (आदर्श दिशा) में — कठिन ग्रह मौजूद, सावधानी`), positive: false })
      }
    })
    natalDp.forEach(p => {
      if (['Ju','Ve','Me','Mo'].includes(p)) {
        score += 1
        reasons.push({ text: s(`Natal ${PLANET_NAME[p]} in ${dir} adds foundational support`, `${dir} दिशा में जन्म का ${PLANET_NAME[p]} आधारभूत सहारा जोड़ता है`), positive: true })
      } else if (['Sa','Ma','Ra','Ke'].includes(p)) {
        score -= 1
        reasons.push({ text: s(`Natal ${PLANET_NAME[p]} in ${dir} adds karmic friction`, `${dir} दिशा में जन्म का ${PLANET_NAME[p]} कर्म संबंधी घर्षण जोड़ता है`), positive: false })
      }
    })
  })

  // Tithi check
  if (tithi?.paksha === 'shukla') {
    score += 1; reasons.push({ text: s('Shukla Paksha — waxing moon favors new endeavors', 'शुक्ल पक्ष — बढ़ता चंद्र नए कामों के पक्ष में है'), positive: true })
  } else if (tithi?.paksha === 'krishna') {
    score -= 1; reasons.push({ text: s('Krishna Paksha — waning moon suggests caution', 'कृष्ण पक्ष — घटता चंद्र सावधानी का संकेत देता है'), positive: false })
  }

  // Financial pulse for business/finance
  if (['business','finance'].includes(catId) && analysis?.financialPulse) {
    const fp = analysis.financialPulse
    if (fp.score > 5) { score += 1; reasons.push({ text: s(`SBC financial pulse positive (+${fp.score})`, `सर्वतोभद्र की आर्थिक नब्ज़ सकारात्मक (+${fp.score})`), positive: true }) }
    if (fp.score < -5) { score -= 1; reasons.push({ text: s(`SBC financial pulse negative (${fp.score})`, `सर्वतोभद्र की आर्थिक नब्ज़ नकारात्मक (${fp.score})`), positive: false }) }
  }

  // Birth nak afflicted?
  if (analysis?.birthNakAffected) {
    score -= 1; reasons.push({ text: s('Birth nakshatra troubled — personal challenges present', 'जन्म नक्षत्र पीड़ित — व्यक्तिगत चुनौतियाँ मौजूद'), positive: false })
  }

  const confidence  = Math.min(95, Math.max(10, 50 + score * 8))
  const verdict     = hi
    ? (score >= 3 ? 'हाँ — अत्यंत अनुकूल' : score >= 1 ? 'हाँ — अनुकूल' : score === 0 ? 'अनिश्चित — सामान्य' : score >= -2 ? 'रुकें — सही समय चाहिए' : 'नहीं — प्रतिकूल')
    : (score >= 3 ? 'Yes — Strongly Favorable' : score >= 1 ? 'Yes — Favorable' : score === 0 ? 'Uncertain — Neutral' : score >= -2 ? 'Delay — Needs Timing' : 'No — Unfavorable')
  const color       = score >= 3 ? '#4db66a' : score >= 1 ? '#a3c65a' : score === 0 ? '#c9a84c' : score >= -2 ? '#FF8C00' : '#e84040'
  const recommendation = score >= 3
    ? s('Proceed with confidence. This is an auspicious time for this endeavor.', 'भरोसे के साथ आगे बढ़ें। इस काम के लिए यह शुभ समय है।')
    : score >= 1
    ? s('Proceed, but remain attentive. Some minor obstacles may arise but outcome is favorable.', 'आगे बढ़ें, पर सजग रहें। कुछ छोटी बाधाएँ आ सकती हैं, पर परिणाम अनुकूल है।')
    : score === 0
    ? s('Neutral period. Seek more favorable timing if possible. Outcome uncertain.', 'सामान्य अवधि। हो सके तो अधिक अनुकूल समय चुनें। परिणाम अनिश्चित है।')
    : score >= -2
    ? s('Delay the action. Wait for better planetary positioning. Obstacles currently strong.', 'काम को टालें। ग्रहों की बेहतर स्थिति की प्रतीक्षा करें। अभी बाधाएँ प्रबल हैं।')
    : s('Strongly advised to wait or reconsider. Current planetary configuration is unfavorable.', 'प्रतीक्षा करने या दोबारा सोचने की दृढ़ सलाह है। ग्रहों की वर्तमान स्थिति प्रतिकूल है।')

  return { verdict, confidence, color, reasons, recommendation }
}

export function analyzeFiveFold(
  transitRaw:  SBCGrahaInput[],
  tithi:       TithiInfo | null | undefined,
  transitDate: string,
  analysis:    SBCAnalysisExtended | null,
  hi = false,
): {
  nakshatra: { ok: boolean; detail: string }
  tithi:     { ok: boolean; detail: string }
  vara:      { ok: boolean; detail: string }
  rashi:     { ok: boolean; detail: string }
  graha:     { ok: boolean; detail: string }
  score:     number
} {
  const { PLANET_NAME } = tables(hi)
  const s = (en: string, h: string) => (hi ? h : en)
  // 1. Nakshatra vedha check
  const nakOk = !analysis?.birthNakAffected
  const nakDetail = nakOk
    ? s('No difficult planet vedha on birth nakshatra — clear', 'जन्म नक्षत्र पर कठिन ग्रह का वेध नहीं — साफ़')
    : s('Malefic vedha on birth nakshatra — troubled', 'जन्म नक्षत्र पर पाप वेध — पीड़ित')

  // 2. Tithi check
  const tithiOk = tithi ? (tithi.quality === 'best' || tithi.quality === 'good') : true
  const QUALITY_HI: Record<string, string> = { best: 'सर्वोत्तम', good: 'अच्छी', mixed: 'मिश्रित', bad: 'खराब', special: 'विशेष' }
  const tithiDetail = tithi
    ? s(
      `${tithi.name} — ${tithi.quality} quality (${tithi.paksha === 'shukla' ? '☽ Shukla — Benefic' : 'Krishna — Cautious'})`,
      `${tithi.name} — ${QUALITY_HI[tithi.quality] ?? tithi.quality} गुणवत्ता (${tithi.paksha === 'shukla' ? '☽ शुक्ल — शुभ' : 'कृष्ण — सावधानी'})`,
    )
    : s('Tithi data unavailable', 'तिथि का डेटा उपलब्ध नहीं')

  // 3. Vara (weekday) check
  const dow = new Date(transitDate + 'T12:00:00').getDay()
  const GOOD_DAYS = [4, 5, 3] // Thu, Fri, Wed — Jupiter, Venus, Mercury
  const BAD_DAYS  = [2, 6]    // Tue, Sat — Mars, Saturn
  const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
  const DAY_LORDS = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn']
  const varaOk  = GOOD_DAYS.includes(dow)
  const varaBad = BAD_DAYS.includes(dow)
  const varaDetail = hi
    ? `${DAY_NAMES_HI[dow]} (${DAY_LORDS_HI[dow]} का वार) — ${varaOk ? 'शुभ दिन' : varaBad ? 'पाप ग्रह का दिन — सावधानी' : 'सामान्य दिन'}`
    : `${DAY_NAMES[dow]} (${DAY_LORDS[dow]} vara) — ${varaOk ? 'Auspicious weekday' : varaBad ? 'Malefic weekday — caution' : 'Neutral weekday'}`

  // 4. Rashi vedha check — are any malefics casting vedha on natal rashi?
  const maleficVedhasOnRashi = (analysis?.vedhas ?? []).filter(v =>
    v.isMalefic && v.affectedRashis.length > 0
  )
  const rashiOk = maleficVedhasOnRashi.length === 0
  const rashiDetail = rashiOk
    ? s('No difficult planet vedha on natal rashi positions — clear', 'जन्म की राशियों पर कठिन ग्रह का वेध नहीं — साफ़')
    : s(`${maleficVedhasOnRashi.map(v => PLANET_NAME[v.planet]).join(', ')} casting vedha on natal rashi`, `${maleficVedhasOnRashi.map(v => PLANET_NAME[v.planet]).join(', ')} जन्म राशि पर वेध डाल रहे हैं`)

  // 5. Graha vedha — benefic vs malefic count
  const beneficVedha = (analysis?.vedhas ?? []).filter(v => !v.isMalefic).length
  const maleficVedha = (analysis?.vedhas ?? []).filter(v => v.isMalefic).length
  const grahaOk = beneficVedha >= maleficVedha
  const grahaDetail = s(
    `${beneficVedha} helpful vs ${maleficVedha} difficult planetary vedha — ${grahaOk ? 'Benefics dominant' : 'Malefics dominant — caution'}`,
    `${beneficVedha} शुभ बनाम ${maleficVedha} कठिन ग्रह वेध — ${grahaOk ? 'शुभ ग्रह प्रबल' : 'पाप ग्रह प्रबल — सावधानी'}`,
  )

  const score = [nakOk, tithiOk, !varaBad, rashiOk, grahaOk].filter(Boolean).length

  return {
    nakshatra: { ok: nakOk, detail: nakDetail },
    tithi:     { ok: tithiOk, detail: tithiDetail },
    vara:      { ok: !varaBad, detail: varaDetail },
    rashi:     { ok: rashiOk, detail: rashiDetail },
    graha:     { ok: grahaOk, detail: grahaDetail },
    score,
  }
}
