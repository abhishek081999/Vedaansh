'use client'
import React, { useMemo } from 'react'
import {
  GRAHA_NAMES, GRAHA_SANSKRIT, RASHI_NAMES, 
  type GrahaData, type GrahaId, type Rashi, type UserPlan,
} from '@/types/astrology'
import { 
  SIGN_INTERPRETATIONS, NAKSHATRA_INTERPRETATIONS, DIGNITY_INTERPRETATIONS,
  getPlanetInHouse, wholeSignHouseFromLagna, getPlanetInSign, getRashiCoreSummary,
  getPlanetInHouseClassicalSummary, getPlanetInSignClassicalSummary,
  getDignityClassicalNotes, getSpecialAspectOverview, getVakriAstSummary,
} from '@/lib/engine/interpretations'
import { getAspectedHouses, getAspectDescription, GRAHA_ASPECTS } from '@/lib/engine/aspects'
import { getHouseTheme } from '@/lib/engine/houseInterpretations'
import { TARA_NAMES, TARA_QUALITIES } from '@/lib/engine/nakshatraAdvanced'
import { getMarakaBadhakaFlags } from '@/lib/engine/marakaBadhaka'
import { getPlanetEnergyTeaser } from '@/lib/engine/planetaryEnergyCycles'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI, NAKSHATRA_HI, NAKSHATRA_DEITY_HI, KARAKA_SHORT_HI } from '@/i18n/jyotish'
import { dignityInterpretation, nakshatraInterpretation } from '@/lib/engine/interpretations'
import { dignityHi } from '@/lib/engine/locale/planetsA.util'
import {
  AVASTHA_HI, CLASSICAL_HOUSE_SUMMARY_HI, CLASSICAL_SIGN_SUMMARY_HI, DIGNITY_CLASSICAL_HI, GANA_HI,
  RASHI_CORE_HI, SPECIAL_ASPECT_OVERVIEW_HI, SPECIAL_POINT_HI, STRENGTH_BAND_HI, TARA_NAME_HI,
  energyTeaserHi, vakriAstSummaryHi,
} from '@/lib/engine/locale/planetCard.hi'
import { cn } from '@/lib/ui/cn'
import css from './PlanetDetailCard.module.css'

/** Free planet cards: only these show a full energy teaser. */
const FREE_ENERGY_TEASER_IDS = new Set<string>(['Su', 'Sa'])

export const QC = {
  auspicious:   { bg:'rgba(78,205,196,.08)',  border:'rgba(78,205,196,.3)',  text:'var(--teal)' },
  inauspicious: { bg:'rgba(224,123,142,.08)', border:'rgba(224,123,142,.3)', text:'var(--rose)' },
  neutral:      { bg:'rgba(245,158,66,.08)',  border:'rgba(245,158,66,.25)', text:'var(--amber)' },
}

export const GANA_COL: Record<string,string> = { Deva:'#818cf8', Manushya:'#34d399', Rakshasa:'#f87171' }

/** Same colours as GANA_COL and QC text, as classes. */
const GANA_CLASS: Record<string, string> = { Deva: css.gDeva, Manushya: css.gManushya, Rakshasa: css.gRakshasa }
const TARA_CLASS: Record<keyof typeof QC, string> = { auspicious: css.qAuspicious, inauspicious: css.qInauspicious, neutral: css.qNeutral }

export const ICON: Record<string,string> = {
  Su:'☉',Mo:'☽',Ma:'♂',Me:'☿',Ju:'♃',Ve:'♀',Sa:'♄',Ra:'☊',Ke:'☋',Ur:'⛢',Ne:'♆',Pl:'♇',
  As:'Å', PP:'P', IL:'I', BB:'B'
}

interface PlanetDetailCardProps {
  p: any
  moonNakIdx: number
  ascRashi: number
  /** Full graha list + birth date enable energy-cycle teaser */
  grahas?: GrahaData[]
  birthDate?: string
  userPlan?: UserPlan
}

/**
 * Resolve rashi + degree-in-sign for display.
 * GrahaData.degree is 0–30° in-sign; totalDegree/lonSidereal are 0–360°.
 * Special points (As/PP/IL/BB) only carry absolute longitude in `degree`.
 */
function resolvePlanetPosition(p: {
  rashi?: number
  degree?: number
  totalDegree?: number
  lonSidereal?: number
  isSpecialPoint?: boolean
}): { rashi: Rashi; degInSign: number } {
  const abs =
    typeof p.lonSidereal === 'number' ? p.lonSidereal
      : typeof p.totalDegree === 'number' ? p.totalDegree
        : undefined

  if (typeof p.rashi === 'number' && p.rashi >= 1 && p.rashi <= 12) {
    const degInSign =
      typeof p.degree === 'number' && p.degree >= 0 && p.degree < 30
        ? p.degree
        : abs !== undefined
          ? ((abs % 30) + 30) % 30
          : 0
    return { rashi: p.rashi as Rashi, degInSign }
  }

  // Special points / fallback: treat degree as absolute sidereal longitude
  const lon = abs ?? (typeof p.degree === 'number' ? p.degree : 0)
  const norm = ((lon % 360) + 360) % 360
  return {
    rashi: (Math.floor(norm / 30) + 1) as Rashi,
    degInSign: norm % 30,
  }
}

export function PlanetDetailCard({
  p,
  moonNakIdx,
  ascRashi,
  grahas,
  birthDate,
  userPlan = 'free',
  planetCodes = false,
}: PlanetDetailCardProps & { /** Show Su / Mo / Me instead of astrological symbols. */ planetCodes?: boolean }) {
  const t = useTranslations('planetsA.card')
  const { lang, hi } = useLang()
  const isAsc = p.grahaId === 'As'
  const isSpecialPoint = ['As', 'PP', 'IL', 'BB'].includes(p.grahaId)
  const taraIdx = isSpecialPoint ? 0 : (p.nakshatraIndex - moonNakIdx + 27) % 9
  const taraName = TARA_NAMES[taraIdx]
  const q = TARA_QUALITIES[taraName].quality
  
  // Calculate ruled houses (Whole Sign)
  const ruledSigns: number[] = []
  const OWNERS: Record<string, number[]> = {
    Su: [5], Mo:[4], Ma:[1,8], Me:[3,6], Ju:[9,12], Ve:[2,7], Sa:[10,11]
  }
  if (OWNERS[p.grahaId]) {
    OWNERS[p.grahaId].forEach(s => {
      const house = (s - ascRashi + 12) % 12 + 1
      ruledSigns.push(house)
    })
  }
  
  const statusColor = p.isRetro ? 'var(--rose)' : p.isCombust ? 'var(--amber)' : 'var(--teal)'
  
  // Dignity formatting
  const dignityLabel = hi ? dignityHi(p.dignity) : (p.dignity || 'neutral').replace('_', ' ')
  const digClass =
    p.dignity === 'exalted' ? css.dExalted :
    p.dignity === 'debilitated' ? css.dDebilitated :
    p.dignity === 'own' ? css.dOwn :
    p.dignity === 'moolatrikona' ? css.dMoolatrikona : css.dOther

  const mb = !isSpecialPoint ? getMarakaBadhakaFlags(ascRashi as Rashi, p.grahaId) : null

  const { rashi: planetRashi, degInSign } = resolvePlanetPosition({ ...p, isSpecialPoint })
  const degInSignFloor = Math.floor(degInSign)
  const minInSign = Math.floor((degInSign % 1) * 60)
  const houseNum = !isSpecialPoint
    ? (typeof p.house === 'number' ? p.house : wholeSignHouseFromLagna(ascRashi, planetRashi))
    : null
  const houseInterp = houseNum ? getPlanetInHouse(p.grahaId, houseNum, 'summary', lang) : null
  const houseTheme = houseNum ? getHouseTheme(houseNum, lang) : null
  const rashiInterp = !isSpecialPoint ? getPlanetInSign(p.grahaId, planetRashi, 'summary', lang) : null
  const rashiCore = !isSpecialPoint
    ? (hi ? RASHI_CORE_HI[planetRashi - 1] ?? null : getRashiCoreSummary(planetRashi))
    : null
  const classicalSign = !isSpecialPoint
    ? (hi
        ? (getPlanetInSignClassicalSummary(p.grahaId, planetRashi) ? CLASSICAL_SIGN_SUMMARY_HI[p.grahaId as keyof typeof CLASSICAL_SIGN_SUMMARY_HI]?.[planetRashi - 1] ?? null : null)
        : getPlanetInSignClassicalSummary(p.grahaId, planetRashi))
    : null
  const classicalHouse = houseNum
    ? (hi
        ? (getPlanetInHouseClassicalSummary(p.grahaId, houseNum) ? CLASSICAL_HOUSE_SUMMARY_HI[p.grahaId as keyof typeof CLASSICAL_HOUSE_SUMMARY_HI]?.[houseNum - 1] ?? null : null)
        : getPlanetInHouseClassicalSummary(p.grahaId, houseNum))
    : null
  const classicalDignity = !isSpecialPoint
    ? (hi
        ? DIGNITY_CLASSICAL_HI[p.dignity || 'neutral'] ?? null
        : getDignityClassicalNotes(p.dignity || 'neutral', false)[0]?.text ?? null)
    : null
  const vakriAstLine = !isSpecialPoint
    ? (hi ? vakriAstSummaryHi(p.grahaId, p.isRetro, p.isCombust) : getVakriAstSummary(p.grahaId, p.isRetro, p.isCombust))
    : null
  const specialAspectOverview = !isSpecialPoint
    ? (hi
        ? SPECIAL_ASPECT_OVERVIEW_HI[p.grahaId as keyof typeof SPECIAL_ASPECT_OVERVIEW_HI] ?? null
        : getSpecialAspectOverview(p.grahaId)[0]?.text ?? null)
    : null
  const aspectTargets = houseNum && !isSpecialPoint
    ? getAspectedHouses(p.grahaId as GrahaId, houseNum)
    : []
  const aspectSpans = !isSpecialPoint ? (GRAHA_ASPECTS[p.grahaId as GrahaId] ?? []) : []

  const energyFull = planMeetsUiGate(userPlan, 'gold')
  const energyTeaser = useMemo(() => {
    if (isSpecialPoint || !grahas || !birthDate) return null
    if (!energyFull && !FREE_ENERGY_TEASER_IDS.has(p.grahaId)) return null
    const c = getPlanetEnergyTeaser(p.grahaId as GrahaId, grahas, birthDate)
    return c && hi ? energyTeaserHi(c) : c
  }, [isSpecialPoint, grahas, birthDate, p.grahaId, energyFull, hi])

  const gid = p.grahaId as GrahaId
  const displayName = hi
    ? (SPECIAL_POINT_HI[p.grahaId] ?? GRAHA_HI[gid] ?? p.grahaName ?? p.id)
    : (p.grahaName || p.id)
  const nakName = hi ? NAKSHATRA_HI[p.nakshatraIndex] ?? p.nakshatraName : p.nakshatraName
  const deity = hi ? NAKSHATRA_DEITY_HI[p.nakshatraIndex] ?? p.deity : p.deity
  const gana = hi ? GANA_HI[p.gana] ?? p.gana : p.gana
  const taraLabel = hi ? TARA_NAME_HI[taraName] ?? taraName : taraName
  const lordName = p.lord ? (hi ? GRAHA_HI[p.lord as GrahaId] : GRAHA_NAMES[p.lord as GrahaId]) : null
  const kpName = (id: string | undefined) => (id ? (hi ? GRAHA_HI[id as GrahaId] ?? id : id) : '—')
  const karakaLabel = p.charaKaraka ? (hi ? KARAKA_SHORT_HI[p.charaKaraka] ?? p.charaKaraka : p.charaKaraka) : null
  const analysisText = hi
    ? (rashiInterp || nakshatraInterpretation(p.nakshatraIndex, 'hi'))
    : (p.interpretation || rashiInterp || SIGN_INTERPRETATIONS[p.grahaId as string]?.[planetRashi] || NAKSHATRA_INTERPRETATIONS[p.nakshatraIndex])
  const dignityText = hi
    ? dignityInterpretation(p.dignity || 'neutral', 'hi')
    : DIGNITY_INTERPRETATIONS[p.dignity || 'neutral']
  const bandRaw: string | undefined = p.shadbala ? (p.shadbala.qualityBand || (p.shadbala.isStrong ? 'strong' : 'weak')) : undefined
  const bandLabel = bandRaw && hi ? STRENGTH_BAND_HI[bandRaw] ?? bandRaw : bandRaw
  const avasthaLabel = (v: string) => (hi ? AVASTHA_HI[v] ?? v : v)

  return (
    <div className={cn('card', css.root)}>
      
      {/* Card Header & Status */}
      <div className={css.head}>
        <div className={css.ident}>
          <div className={cn(css.icon, planetCodes && css.iconCode)}>
            {planetCodes ? p.grahaId : (ICON[p.grahaId] || p.grahaId.substring(0, 2))}
          </div>
          <div>
            <div className={css.name}>{displayName}</div>
            {!isSpecialPoint && !hi && <div className={css.sanskrit}>{GRAHA_SANSKRIT[p.grahaId as GrahaId] || ''}</div>}
          </div>
        </div>
        <div className={css.badges}>
          {p.isRetro && <span className={css.badge}>{t('retro')}</span>}
          {p.isCombust && <span className={cn(css.badge, css.badgeAmber)}>{t('combust')}</span>}
          {mb?.isMaraka && <span className={css.badge}>{t('maraka')}</span>}
          {mb?.marakaCancelledByTrikona && !mb?.isMaraka && <span className={cn(css.badge, css.badgeSoft)} title={t('trikonaTitle', { maraka: mb.marakaOf.join('+'), trikona: mb.trikonaOf.join('+') })}>{t('trikona')}</span>}
          {mb?.isBadhaka && <span className={cn(css.badge, css.badgeBadhaka)}>{t('badhaka')}</span>}
          {!isSpecialPoint && <span className={cn(css.dignity, digClass)}>{dignityLabel}</span>}
        </div>
      </div>

      {/* Body Content */}
      <div className={css.body}>
        {/* Sign & Degree */}
        <div className={css.split}>
          <div className={css.col}>
            <span className={css.caption}>{t('signPos')}</span>
            <span className={css.position}>
              {hi ? RASHI_HI[planetRashi] : RASHI_NAMES[planetRashi]} {degInSignFloor}° {minInSign}&apos;
            </span>
          </div>
          {p.charaKaraka && (
            <div className={css.right}>
              <span className={css.caption}>{t('charaKaraka')}</span>
              <div className={css.karaka}>{karakaLabel}</div>
            </div>
          )}
        </div>

        {/* Nakshatra Bubble */}
        <div className={css.nak}>
          <div className={css.nakHead}>
            <span className={css.nakName}>{nakName}</span>
            <span className={css.pada}>{t('pada', { n: p.pada })}</span>
          </div>
          <div className={css.nakGrid}>
            <div className={css.nakCell}>{t('lord')} <span className={css.nakValue}>{lordName || '—'}</span></div>
            <div className={cn(css.nakCell, css.right)}>{t('deity')} <span className={css.nakValue}>{deity}</span></div>
            <div className={css.nakCell}>{t('gana')} <span className={cn(css.nakStrong, GANA_CLASS[p.gana])}>{gana}</span></div>
            <div className={cn(css.nakCell, css.right)}>{t('tara')} <span className={cn(css.nakStrong, TARA_CLASS[q as keyof typeof QC])}>{taraLabel}</span></div>
          </div>
        </div>

        {/* KP, Avastha & Lordship Grid */}
        <div className={css.pair}>
          <div className={css.stack}>
             <span className={css.tiny}>{t('kpSub')}</span>
             <div className={css.kp}>
               <span className={css.kpSub}>{t('sub')} {kpName(p.kp?.subLord)}</span>
               <span className={css.kpSubSub}>{t('subSub')} {kpName(p.kp?.subSubLord)}</span>
             </div>
          </div>
          <div className={cn(css.stack, css.right)}>
             <span className={css.tiny}>{t('houseRuler')}</span>
             <div className={css.ruled}>
               {ruledSigns.length > 0 ? t('ruled', { houses: ruledSigns.join(', ') }) : '—'}
             </div>
          </div>
        </div>

        {/* Interpretations Analysis */}
        {!isSpecialPoint && (
          <div className={css.analysis}>
             <div className={css.kicker}>{t('analysis')}</div>
             <div className={css.analysisText}>
               {analysisText}
               {rashiCore ? (
                 <div className={css.core}>
                   {rashiCore}
                 </div>
               ) : null}
               <div className={css.dignityText}>
                 {dignityText}
               </div>
             </div>
             {houseInterp && houseNum ? (
               <div className={css.sub}>
                 <div className={cn(css.kicker, css.kickerTight)}>
                   {t('inHouse', { n: houseNum })}{houseTheme ? ` · ${houseTheme.english}` : ''}
                 </div>
                 <div className={css.houseText}>
                   {houseInterp}
                 </div>
               </div>
             ) : null}
             {(classicalSign || classicalHouse || classicalDignity || vakriAstLine || specialAspectOverview) ? (
               <div className={css.sub}>
                 <div className={cn(css.kicker, css.kickerTight, css.kickerIndigo)}>
                   {t('classical')}
                 </div>
                 {classicalSign ? (
                   <div className={cn(css.classLine, (classicalHouse || classicalDignity || vakriAstLine || specialAspectOverview) && css.classLineGap)}>
                     {classicalSign}
                   </div>
                 ) : null}
                 {classicalHouse ? (
                   <div className={cn(css.classLine, (classicalDignity || vakriAstLine || specialAspectOverview) && css.classLineGap)}>
                     {classicalHouse}
                   </div>
                 ) : null}
                 {classicalDignity ? (
                   <div className={cn(css.classLine, (vakriAstLine || specialAspectOverview) && css.classLineGap)}>
                     {classicalDignity}
                   </div>
                 ) : null}
                 {vakriAstLine ? (
                   <div className={cn(css.classLine, specialAspectOverview && css.classLineGap)}>
                     {vakriAstLine}
                   </div>
                 ) : null}
                 {specialAspectOverview ? (
                   <div className={css.classLine}>
                     {specialAspectOverview}
                   </div>
                 ) : null}
                 {aspectTargets.length > 0 ? (
                   <div className={css.aspects}>
                     {aspectTargets.map((h, i) => {
                       const span = aspectSpans[i] ?? 7
                       return (
                         <span
                           key={`${h}-${span}`}
                           className={css.aspect}
                         >
                           {t('aspectChip', { span, h })} {getAspectDescription(span, p.grahaId as GrahaId, lang)}
                         </span>
                       )
                     })}
                   </div>
                 ) : null}
               </div>
             ) : null}
          </div>
        )}

        {/* Planetary Energy Cycle teaser */}
        {energyTeaser && (
          <div className={css.energy}>
            <div className={css.energyHead}>
              <span className={css.energyKicker}>
                {t('energyCycle')}
              </span>
              <span className={css.energyStatus}>
                {energyTeaser.statusLabel}
              </span>
            </div>
            <div className={css.energyTitle}>
              {energyTeaser.title}
            </div>
            <div className={css.energyTheme}>
              {energyTeaser.theme} · {energyTeaser.cyclePeriod}
            </div>
          </div>
        )}

        {/* Shadbala & Avastha Footer */}
        <div className={css.foot}>
           {p.shadbala ? (
             <div>
               <span className={css.footLabel}>{t('totalStrength')}</span>
               <span className={cn(css.total, p.shadbala.isStrong ? css.teal : css.rose)}>
                 {p.shadbala.total.toFixed(2)} <span className={css.rupas}>{t('rupas')}</span>
               </span>
               <div className={cn(css.band, p.shadbala.isStrong ? css.teal : css.rose)}>
                 {bandLabel}
               </div>
             </div>
           ) : <div/>}
           {p.avastha && (
             <div className={css.right}>
               <span className={cn(css.footLabel, css.footLabelGap)}>{t('avastha')}</span>
               <div className={css.avastha}>
                 {avasthaLabel(p.avastha.baladi)} · {avasthaLabel(p.avastha.jagradadi)}
               </div>
             </div>
           )}
        </div>
      </div>
    </div>
  )
}
