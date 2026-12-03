// Dasha interpretation panel: props, tabs, tone and date helpers, snapshot facts.

import React from 'react'
import { useTranslations } from 'next-intl'
import { GRAHA_HI } from '@/i18n/jyotish'
import type { EngineLang } from '@/lib/engine/lang'
import { Briefcase, CalendarClock, Coins, Flower2, GraduationCap, Heart, HeartPulse, Home, Layers, Link2, Orbit, ScrollText } from 'lucide-react'
import type { AshtakavargaResult, DashaNode, GrahaData, GrahaId, Rashi, ShadbalaResult, UserPlan } from '@/types/astrology'
import { GRAHA_NAMES } from '@/types/astrology'
import { type LifeAreaId, type VimshottariLordSnapshot, type VimshottariPeriodAnalysis } from '@/lib/engine/dasha/vimshottariAnalysis'
import { formatShortDate } from '@/lib/engine/dasha/vimshottariTimeline'
import { isBeneficVimNature, isMaleficVimNature, type VimshottariNature } from '@/lib/engine/dasha/vimshottariInterpretations'
import { GRAHA_DISPLAY_COLOR } from '@/lib/engine/grahaDisplayColors'
import styles from './DashaInterpretationPanel.module.css'

/** Stored English event labels (saved with the note) → message key for display. */
export const DASHA_EVENT_LABELS = [
  ['Job change', 'job'],
  ['Move / home', 'move'],
  ['Relationship', 'relationship'],
  ['Health', 'health'],
  ['Travel', 'travel'],
  ['Finance', 'finance'],
  ['Other', 'other'],
] as const

export const LEVEL_KEYS = ['maha', 'antar', 'pratya'] as const

export type T = ReturnType<typeof useTranslations>

export type Tone = 'supportive' | 'caution' | 'mixed' | 'neutral'

export type TabId = 'reading' | 'remedies' | 'areas' | 'timeline' | 'gochar' | 'delivery'

export const TABS: { id: TabId; icon: React.ElementType; gold: boolean }[] = [
  { id: 'reading', icon: ScrollText, gold: false },
  { id: 'remedies', icon: Flower2, gold: false },
  { id: 'areas', icon: Layers, gold: true },
  { id: 'timeline', icon: CalendarClock, gold: true },
  { id: 'gochar', icon: Orbit, gold: true },
  { id: 'delivery', icon: Link2, gold: true },
]

export const LIFE_AREA_ICON: Record<LifeAreaId, React.ElementType> = {
  career: Briefcase,
  money: Coins,
  home: Home,
  relationship: Heart,
  health: HeartPulse,
  learning: GraduationCap,
}

export interface VimshottariInterpretationPanelProps {
  nodes: DashaNode[]
  grahas: GrahaData[]
  ascRashi: Rashi
  shadbala?: ShadbalaResult | null
  ashtakavarga?: AshtakavargaResult | null
  navamshaGrahas?: GrahaData[] | null
  /** Detailed "More" interpretation is Gold+ */
  userPlan?: UserPlan
  /** Saved chart id — enables Platinum dasha event notes */
  chartId?: string | null
}

// ── Helpers ──────────────────────────────────────────────────

export function toneClass(tone: Tone): string {
  if (tone === 'supportive') return styles.toneSupportive
  if (tone === 'caution') return styles.toneCaution
  if (tone === 'mixed') return styles.toneMixed
  return styles.toneNeutral
}

export function natureTone(nature: VimshottariNature): Tone {
  if (isBeneficVimNature(nature)) return 'supportive'
  if (isMaleficVimNature(nature)) return 'caution'
  return 'mixed'
}

export function insightTone(label: VimshottariPeriodAnalysis['insight']['toneLabel']): Tone {
  if (label === 'Favorable stretch') return 'supportive'
  if (label === 'Challenging stretch') return 'caution'
  return 'mixed'
}

export function planetVars(lord: string): React.CSSProperties {
  return { '--planet': GRAHA_DISPLAY_COLOR[lord as GrahaId] ?? 'var(--gold)' } as React.CSSProperties
}

export function planetName(lord: string, lang: EngineLang = 'en'): string {
  if (lang === 'hi') return GRAHA_HI[lord as GrahaId] ?? lord
  return GRAHA_NAMES[lord as GrahaId] ?? lord
}

export function natureLabel(nature: VimshottariNature, t: T): string {
  return t(`nature.${nature.replace(' ', '')}`)
}

export function toMs(value: Date | string | number): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime()
}

export function periodProgress(node: DashaNode, now: number): number {
  const start = toMs(node.start)
  const end = toMs(node.end)
  if (!(end > start)) return 0
  return Math.min(1, Math.max(0, (now - start) / (end - start)))
}

export function formatRemaining(ms: number, t: T): string {
  if (ms <= 0) return t('remaining.ending')
  const days = Math.floor(ms / 86_400_000)
  const years = Math.floor(days / 365.25)
  const months = Math.floor((days - years * 365.25) / 30.44)
  if (years > 0) return months > 0 ? t('remaining.ym', { years, months }) : t('remaining.y', { years })
  if (months > 0) {
    const rem = Math.floor(days - months * 30.44)
    return rem > 0 ? t('remaining.md', { months, days: rem }) : t('remaining.m', { months })
  }
  return t('remaining.d', { days: Math.max(1, days) })
}

export function formatNodeDate(value: Date | string | number, lang: EngineLang = 'en'): string {
  const ms = toMs(value)
  return Number.isFinite(ms) ? formatShortDate(new Date(ms).toISOString(), lang) : '—'
}

export const DIGNITY_KEYS = new Set(['exalted', 'debilitated', 'own', 'moolatrikona', 'friend', 'great_friend', 'neutral', 'enemy', 'great_enemy'])

export const BAND_KEYS = new Set(['excellent', 'strong', 'average', 'weak'])

export const KARAKA_HI: Record<string, string> = {
  AK: 'आत्मकारक', AmK: 'अमात्यकारक', BK: 'भ्रातृकारक', MK: 'मातृकारक',
  PK: 'पुत्रकारक', PiK: 'पितृकारक', GK: 'ज्ञातिकारक', DK: 'दारकारक',
}

export function dignityTone(dignity: string): Tone {
  const d = dignity.toLowerCase()
  if (d.includes('debil')) return 'caution'
  if (d.includes('exalt') || d.includes('own') || d.includes('moola')) return 'supportive'
  if (d.includes('enemy')) return 'mixed'
  return 'neutral'
}

export function snapshotFacts(s: VimshottariLordSnapshot | null, t: T, hi: boolean): { label: string; tone: Tone }[] {
  if (!s) return []
  const facts: { label: string; tone: Tone }[] = []
  const dig = (d: string) => (DIGNITY_KEYS.has(d) ? t(`dignity.${d}`) : d)
  if (s.housesRuled.length) {
    facts.push({
      label: t('facts.rules', { houses: s.housesRuled.map(n => t('facts.house', { n })).join(t('facts.houseSep')) }),
      tone: 'neutral',
    })
  }
  if (s.house != null) facts.push({ label: t('facts.inHouse', { n: s.house }), tone: 'neutral' })
  if (s.dignity) facts.push({ label: t('facts.d1', { dignity: dig(s.dignity) }), tone: dignityTone(s.dignity) })
  if (s.d9Dignity) facts.push({ label: t('facts.d9', { dignity: dig(s.d9Dignity) }), tone: dignityTone(s.d9Dignity) })
  if (s.isVargottama) facts.push({ label: t('facts.vargottama'), tone: 'supportive' })
  if (s.shadbalaBand) {
    facts.push({ label: t('facts.shadbala', { band: BAND_KEYS.has(s.shadbalaBand) ? t(`band.${s.shadbalaBand}`) : s.shadbalaBand }), tone: 'neutral' })
  }
  if (s.bavBindus != null) {
    facts.push({
      label: t('facts.bav', { n: s.bavBindus }),
      tone: s.bavBindus >= 5 ? 'supportive' : s.bavBindus <= 3 ? 'caution' : 'neutral',
    })
  }
  if (s.arohiniKind === 'arohini') facts.push({ label: t('facts.arohini'), tone: 'supportive' })
  if (s.arohiniKind === 'avarohini') facts.push({ label: t('facts.avarohini'), tone: 'mixed' })
  if (s.isRetro) facts.push({ label: t('facts.retro'), tone: 'mixed' })
  if (s.isYogakaraka) facts.push({ label: t('facts.yogakaraka'), tone: 'supportive' })
  if (s.charaKaraka) facts.push({ label: hi ? KARAKA_HI[s.charaKaraka] ?? s.charaKaraka : s.charaKaraka, tone: 'neutral' })
  if (s.isMaraka) facts.push({ label: t('facts.maraka'), tone: 'caution' })
  return facts
}
