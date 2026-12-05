'use client'
// ─────────────────────────────────────────────────────────────
//  src/components/ui/PlanetHoverTooltip.tsx
//  Premium hover tooltip with planetary interpretations
//  Uses a portal so it is never clipped by overflow:hidden parents
// ─────────────────────────────────────────────────────────────

import React, { useState, useRef, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { GRAHA_NAMES, RASHI_NAMES, NAKSHATRA_NAMES, type GrahaId, type Rashi } from '@/types/astrology'
import { SIGN_INTERPRETATIONS, dignityInterpretation, getPlanetInHouse, getPlanetInSign, nakshatraInterpretation } from '@/lib/engine/interpretations'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { DIGNITY_HI } from '@/lib/engine/locale/todayReading.hi'
import { GRAHA_HI, NAKSHATRA_HI, RASHI_HI, termHi } from '@/i18n/jyotish'
import { getHouseTheme } from '@/lib/engine/houseInterpretations'
import { getAspectedHouses, getAspectDescription, GRAHA_ASPECTS } from '@/lib/engine/aspects'
import styles from './PlanetHoverTooltip.module.css'
import { cn } from '@/lib/ui/cn'


// ── Planet colour palette ─────────────────────────────────────
const PLANET_COLORS: Record<string, { primary: string; bg: string; glow: string }> = {
  Su: { primary: '#f59e0b', bg: 'rgba(245,158,11,0.08)', glow: 'rgba(245,158,11,0.25)' },
  Mo: { primary: '#818cf8', bg: 'rgba(129,140,248,0.08)', glow: 'rgba(129,140,248,0.25)' },
  Ma: { primary: '#f87171', bg: 'rgba(248,113,113,0.08)', glow: 'rgba(248,113,113,0.25)' },
  Me: { primary: '#34d399', bg: 'rgba(52,211,153,0.08)', glow: 'rgba(52,211,153,0.25)' },
  Ju: { primary: '#fbbf24', bg: 'rgba(251,191,36,0.08)', glow: 'rgba(251,191,36,0.25)' },
  Ve: { primary: '#f472b6', bg: 'rgba(244,114,182,0.08)', glow: 'rgba(244,114,182,0.25)' },
  Sa: { primary: '#94a3b8', bg: 'rgba(148,163,184,0.08)', glow: 'rgba(148,163,184,0.25)' },
  Ra: { primary: '#c084fc', bg: 'rgba(192,132,252,0.08)', glow: 'rgba(192,132,252,0.25)' },
  Ke: { primary: '#fb923c', bg: 'rgba(251,146,60,0.08)', glow: 'rgba(251,146,60,0.25)' },
}

const PLANET_SYMBOLS: Record<string, string> = {
  Su: '☉', Mo: '☽', Ma: '♂', Me: '☿', Ju: '♃', Ve: '♀', Sa: '♄', Ra: '☊', Ke: '☋',
}

const PLANET_VEDIC: Record<string, string> = {
  Su: 'Surya', Mo: 'Chandra', Ma: 'Mangala', Me: 'Budha',
  Ju: 'Guru', Ve: 'Shukra', Sa: 'Shani', Ra: 'Rahu', Ke: 'Ketu',
}

const DIGNITY_CLASS: Record<string, string | undefined> = {
  exalted: styles.dExalted, moolatrikona: styles.dMoolatrikona, own: styles.dOwn,
  great_friend: styles.dGreatFriend, friend: styles.dFriend, neutral: styles.dNeutral,
  enemy: styles.dEnemy, great_enemy: styles.dGreatEnemy, debilitated: styles.dDebilitated,
}

const KEYWORD_MAP: Record<string, string[]> = {
  Su: ['Atma · Soul', 'Father', 'Authority', 'Vitality', 'Government'],
  Mo: ['Mind · Manas', 'Mother', 'Emotions', 'Intuition', 'Public'],
  Ma: ['Energy · Tejas', 'Courage', 'Siblings', 'Land', 'Warrior'],
  Me: ['Intellect · Buddhi', 'Speech', 'Commerce', 'Mathematics', 'Youth'],
  Ju: ['Wisdom · Jnana', 'Children', 'Dharma', 'Guru', 'Expansion'],
  Ve: ['Beauty · Shringara', 'Spouse', 'Luxury', 'Art', 'Desires'],
  Sa: ['Karma · Kala', 'Longevity', 'Service', 'Discipline', 'Masses'],
  Ra: ['Desire · Kama', 'Foreign', 'Innovation', 'Obsession', 'Illusion'],
  Ke: ['Liberation · Moksha', 'Spirituality', 'Detachment', 'Past Lives', 'Research'],
}

// ── Tooltip content builder ───────────────────────────────────

export interface PlanetTooltipData {
  id: string
  name: string
  totalDeg: number
  isRetro?: boolean
  isCombust?: boolean
  isMaraka?: boolean
  isBadhaka?: boolean
  /** Owns 2/7 but also 5/9 — maraka cancelled by trikona */
  marakaCancelledByTrikona?: boolean
  dignity?: string
  nakshatraIndex?: number
  nakshatraName?: string
  pada?: number
  avastha?: { baladi?: string; jagradadi?: string }
  charaKaraka?: string
  shadbala?: { total: number; isStrong: boolean }
  house?: number
  gandanta?: any
  pushkara?: any
  mrityuBhaga?: any
  yuddha?: any
}



export function PlanetTooltipCard({ planet, x, y, onClose }: { planet: PlanetTooltipData; x: number; y: number; onClose?: () => void }) {
  const id = planet.id as string
  const planetClass = styles[`p${PLANET_COLORS[id] ? id : 'Su'}`]
  const totalDeg = planet.totalDeg || 0
  const rashiBase = Math.floor(totalDeg / 30)
  const rashiNum = (rashiBase % 12 + 1) as Rashi
  const degInSign = totalDeg % 30
  const nakIdx = planet.nakshatraIndex ?? Math.floor(totalDeg / (360 / 27)) % 27

  const t = useTranslations('chart.tooltip')
  const { lang, hi } = useLang()
  const signInterp = getPlanetInSign(id, rashiNum, 'summary', lang) || (hi ? undefined : SIGN_INTERPRETATIONS[id]?.[rashiNum])
  const nakInterp = nakshatraInterpretation(nakIdx, lang)
  const dignityInterp = dignityInterpretation(planet.dignity || 'neutral', lang)
  const dignityLabel = (d: string) => (hi ? DIGNITY_HI[d] ?? d : d.replace('_', ' '))
  const rashiLabel = hi ? RASHI_HI[rashiNum] : RASHI_NAMES[rashiNum]
  const dignityClass = DIGNITY_CLASS[planet.dignity || 'neutral'] ?? styles.dNeutral
  const keywords = (t.has(`keywords.${id}`) ? (t.raw(`keywords.${id}`) as string[]) : KEYWORD_MAP[id]) || []
  const houseInterp = planet.house ? getPlanetInHouse(id, planet.house, 'summary', lang) : null
  const houseTheme = planet.house ? getHouseTheme(planet.house, lang) : null

  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const TOOLTIP_W = isMobile ? Math.min(window.innerWidth - 32, 340) : 310
  
  // Positioning logic
  let left = x + 14
  let top = y - 20

  if (isMobile) {
    // On mobile, center at the bottom or top depending on tap Y
    left = (window.innerWidth - TOOLTIP_W) / 2
    top = y > window.innerHeight / 2 ? y - 420 : y + 40
    // Clamp
    top = Math.max(10, Math.min(top, window.innerHeight - 450))
  } else {
    if (left + TOOLTIP_W > window.innerWidth - 12) {
      left = x - TOOLTIP_W - 14
    }
    top = Math.max(10, Math.min(top, window.innerHeight - 480))
  }

  if (typeof document === 'undefined' || !document.body) {
    return null
  }

  return createPortal(
    <div
      onClick={(e) => isMobile && e.stopPropagation()}
      className={cn(styles.card, styles.shell, isMobile && styles.shellMobile, planetClass, dignityClass)} style={{ left, top, width: TOOLTIP_W }}>

      {/* ── Header ── */}
      <div className={styles.header}>
        <div className={styles.glyph}>
          {PLANET_SYMBOLS[id] || '✦'}
        </div>
        <div className={styles.headMain}>
          <div className={styles.row}>
            <span className={styles.name}>{(hi ? GRAHA_HI[id as GrahaId] : GRAHA_NAMES[id as GrahaId]) || planet.name}</span>
            {!hi && <span className={styles.vedic}>{PLANET_VEDIC[id]}</span>}
          </div>
          <div className={cn(styles.row, styles.rowGap)}>
            <span className={styles.position}>{rashiLabel} · {Math.floor(degInSign)}°{Math.floor((degInSign % 1) * 60)}′</span>
            {planet.dignity && <span className={cn(styles.badge, styles.dignity)}>{dignityLabel(planet.dignity)}</span>}
            {planet.isRetro && <span className={cn(styles.badge, styles.retro)}>{t('retro')}</span>}
            {planet.isCombust && <span className={cn(styles.badge, styles.combust)}>{t('combust')}</span>}
            {planet.isMaraka && <span className={cn(styles.badge, styles.maraka)}>{t('maraka')}</span>}
            {planet.marakaCancelledByTrikona && !planet.isMaraka && <span className={cn(styles.badge, styles.trikona)} title={t('trikonaTitle')}>{t('trikona')}</span>}
            {planet.isBadhaka && <span className={cn(styles.badge, styles.badhaka)}>{t('badhaka')}</span>}
          </div>
        </div>
        {isMobile && (
          <button 
            onClick={(e) => { e.stopPropagation(); onClose?.(); }}
            className={styles.close}
          >
            ✕
          </button>
        )}
      </div>

      {/* ── Special Conditions ── */}
      {(planet.gandanta?.isGandanta || planet.pushkara?.isPushkara || planet.mrityuBhaga?.isMrityuBhaga || planet.yuddha?.isWarring) && (
        <div className={cn(styles.section, styles.special)}>
          {planet.gandanta?.isGandanta && (
            <div className={styles.flag}>
              <span className={cn(styles.flagTag, styles.gandanta)}>{t('gandanta')}</span>
              <span className={styles.flagText}>{planet.gandanta.type?.replace('-', ' ')}</span>
            </div>
          )}
          {planet.pushkara?.isPushkara && (
            <div className={styles.flag}>
              <span className={cn(styles.flagTag, styles.pushkara)}>{t('pushkara')}</span>
              <span className={styles.flagText}>{t('navamsha')}</span>
            </div>
          )}

          {planet.yuddha?.isWarring && (
            <div className={styles.flag}>
              <span className={cn(styles.flagTag, styles.yuddha)}>{t('yuddha')}</span>
              <span className={styles.flagText}>{t('orb', { diff: planet.yuddha.degreeDifference.toFixed(2), orb: planet.yuddha.orb })}</span>
            </div>
          )}
        </div>
      )}

      {/* ── Nakshatra Band ── */}
      <div className={cn(styles.section, styles.sectionTight, styles.split)}>
        <div>
          <div className={cn(styles.kicker, styles.kickerFlat, styles.mb01)}>{t('nakshatra')}</div>
          <div className={styles.nak}>{hi ? NAKSHATRA_HI[nakIdx] : planet.nakshatraName || NAKSHATRA_NAMES[nakIdx]} <span className={styles.pada}>{t('pada', { n: planet.pada ?? '' })}</span></div>
        </div>
        {planet.charaKaraka && <div className={styles.right}><div className={styles.kicker}>{t('karaka')}</div><div className={styles.karaka}>{hi ? termHi(planet.charaKaraka) : planet.charaKaraka}</div></div>}
      </div>

      {/* ── Significations ── */}
      {keywords.length > 0 && (
        <div className={cn(styles.section, styles.sectionTight)}>
          <div className={cn(styles.kicker, styles.kickerFlat, styles.mb03)}>{t('significations')}</div>
          <div className={styles.keywords}>
            {keywords.map(k => <span key={k} className={styles.keyword}>{k}</span>)}
          </div>
        </div>
      )}

      {/* ── Interpretation ── */}
      {(signInterp || nakInterp) && (
        <div className={styles.section}>
          <div className={cn(styles.kicker, styles.mb03)}>{t('inSign', { planet: hi ? GRAHA_HI[id as GrahaId] ?? id : id, rashi: rashiLabel })}</div>
          <p className={styles.text}>{signInterp || nakInterp}</p>
        </div>
      )}

      {houseInterp && planet.house ? (
        <div className={styles.section}>
          <div className={cn(styles.kicker, styles.mb03)}>
            {t('inHouse', { n: planet.house })}{houseTheme ? ` · ${houseTheme.english}` : ''}
          </div>
          <p className={styles.text}>{houseInterp}</p>
        </div>
      ) : null}

      {/* ── Aspects ── */}
      {planet.house && getAspectedHouses(id as GrahaId, planet.house).length > 0 && (
        <div className={styles.section}>
          <div className={cn(styles.kicker, styles.kickerFlat, styles.mb035)}>{t('aspects')}</div>
          <div className={styles.aspects}>
            {getAspectedHouses(id as GrahaId, planet.house).map((h, i) => {
              const rawAspect = GRAHA_ASPECTS[id as GrahaId]?.[i] || 7
              const desc = getAspectDescription(rawAspect, id as GrahaId, lang)
              return (
                <div key={h} className={styles.aspect}>
                  <div className={styles.house}>{h}</div>
                  <div className={styles.aspectText}>{t('aspectNth', { n: rawAspect, desc })}</div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Dignity Note ── */}
      {dignityInterp && planet.dignity && planet.dignity !== 'neutral' && (
        <div className={cn(styles.section, styles.sectionTight)}>
          <div className={cn(styles.kicker, styles.dignityKicker, styles.mb02)}>{t('dignity', { d: dignityLabel(planet.dignity ?? 'neutral') })}</div>
          <p className={cn(styles.text, styles.textSmall)}>{dignityInterp}</p>
        </div>
      )}

      {/* ── Footer ── */}
      <div className={styles.footer}>
        {planet.avastha && (
          <div>
            <div className={cn(styles.kicker, styles.kickerTight)}>{t('avastha')}</div>
            <div className={styles.avastha}>{hi ? termHi(planet.avastha.baladi ?? '') : planet.avastha.baladi} · {hi ? termHi(planet.avastha.jagradadi ?? '') : planet.avastha.jagradadi}</div>
          </div>
        )}
        {planet.shadbala && (
          <div className={styles.right}>
            <div className={cn(styles.kicker, styles.kickerTight)}>{t('shadbala')}</div>
            <div className={cn(styles.bala, planet.shadbala.isStrong && styles.balaStrong)}>{planet.shadbala.total.toFixed(1)} <span className={styles.rupas}>{t('rupas')}</span></div>
          </div>
        )}
      </div>

      <div className={styles.hint}>
        <span className={styles.hintText}>
          {isMobile ? t('tap') : t('hover')}
        </span>
      </div>
    </div>,
    document.body
  )
}

// ── Main exported wrapper ─────────────────────────────────────

interface PlanetHoverTooltipProps {
  planet: PlanetTooltipData
  children: React.ReactNode
  disabled?: boolean
}

export function PlanetHoverTooltip({ planet, children, disabled = false }: PlanetHoverTooltipProps) {
  const [visible, setVisible] = useState(false)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [mounted, setMounted] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const triggerRef = useRef<HTMLDivElement>(null)

  useEffect(() => { setMounted(true) }, [])

  const show = useCallback((clientX: number, clientY: number) => {
    if (disabled) return
    if (timerRef.current) clearTimeout(timerRef.current)
    
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0
    const delay = isTouch ? 0 : 220

    timerRef.current = setTimeout(() => {
      setPos({ x: clientX, y: clientY })
      setVisible(true)
    }, delay)
  }, [disabled])

  const hide = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setVisible(false)
  }, [])

  const handleMouseEnter = (e: React.MouseEvent) => show(e.clientX, e.clientY)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (visible) {
      hide()
    } else {
      show(e.touches[0].clientX, e.touches[0].clientY)
    }
  }

  useEffect(() => {
    const handleClickOutside = (e: Event) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        hide()
      }
    }
    if (visible) {
      window.addEventListener('mousedown', handleClickOutside)
      window.addEventListener('touchstart', handleClickOutside)
    }
    return () => {
      window.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('touchstart', handleClickOutside)
    }
  }, [visible, hide])

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])

  return (
    <>
      <div
        ref={triggerRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={hide}
        onTouchStart={handleTouchStart}
        className={styles.trigger}
      >
        {children}
      </div>

      {mounted && visible && (
        <PlanetTooltipCard 
          planet={planet as PlanetTooltipData} 
          x={pos.x} y={pos.y} 
          onClose={hide}
        />
      )}
    </>
  )
}

