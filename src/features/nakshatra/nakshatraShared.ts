// Nakshatra panel: tab ids and groups, placement types, rating and tone helpers.
import { Activity, BookOpen, Briefcase, Coins, Gem, Home, Moon, Plane, Sparkles, Target, type LucideIcon } from 'lucide-react'
import { checkPanchaka, type NakshatraCharacteristics } from '@/lib/engine/nakshatraAdvanced'
import { type NakshatraGuidePlanet, type NakshatraGuna } from '@/lib/engine/nakshatraDeepGuide'
import { type ActivityType } from '@/lib/engine/nakshatraRemedies'
import { RASHI_SHORT } from '@/types/astrology'
import type { GrahaId, Rashi } from '@/types/astrology'
import { NAKSHATRA_GROUPS, nakshatraSlug } from '@/lib/ui/navConfig'
import styles from './NakshatraPanel.module.css'

export type NakshatraSubTab =
  | 'overview' | 'planet' | 'starlords' | 'degrees' | 'gandmool'
  | 'special' | 'journey' | 'navtara' | 'taramandal' | 'compat'
  | 'bestdays' | 'birthday' | 'slowtransits' | 'kota' | 'muhurta' | 'panchaka' | 'latta' | 'ghatak'
  | 'profession' | 'medical' | 'remedies' | 'namakshar'

export type SubTab = NakshatraSubTab

export type GroupId = 'birth' | 'chakras' | 'transits' | 'timing' | 'guidance'

/**
 * Tabs grouped by purpose, derived from NAKSHATRA_GROUPS in navConfig (the
 * same list drives the header menu). Label keys are
 * `nakshatra.groups.<id>` and `nakshatra.tabs.<id>`.
 */
export const NAKSHATRA_TAB_GROUPS: { id: GroupId; Icon: LucideIcon; tabs: { id: SubTab; Icon: LucideIcon }[] }[] =
  NAKSHATRA_GROUPS.map(g => ({
    id: g.id.replace('nakshatra-', '') as GroupId,
    Icon: g.icon ?? Moon,
    tabs: g.tabs.map(tab => ({ id: nakshatraSlug(tab) as SubTab, Icon: tab.icon })),
  }))

export const groupOf = (tab: SubTab): GroupId =>
  NAKSHATRA_TAB_GROUPS.find(g => g.tabs.some(t => t.id === tab))?.id ?? 'birth'

export const SYSTEM_TABS = new Set<SubTab>(['special', 'starlords', 'birthday', 'degrees', 'latta'])

export const EXTRA_TABS = new Set<SubTab>(['gandmool', 'namakshar', 'ghatak', 'slowtransits', 'kota'])

export const ACTIVITY_DEFS: { id: ActivityType; labelKey: string; Icon: LucideIcon }[] = [
  { id: 'marriage', labelKey: 'marriage', Icon: Gem },
  { id: 'travel', labelKey: 'travel', Icon: Plane },
  { id: 'business', labelKey: 'business', Icon: Briefcase },
  { id: 'education', labelKey: 'education', Icon: BookOpen },
  { id: 'medical', labelKey: 'medical', Icon: Activity },
  { id: 'spiritual', labelKey: 'spiritual', Icon: Sparkles },
  { id: 'property', labelKey: 'property', Icon: Home },
  { id: 'career', labelKey: 'career', Icon: Target },
  { id: 'finance', labelKey: 'finance', Icon: Coins },
]

export type Gana = NakshatraCharacteristics['gana']

export type Quality = 'auspicious' | 'inauspicious' | 'neutral'

export type Placement = {
  grahaId: string
  grahaName: string
  nakshatraIndex: number
  nakshatraName: string
  pada: number
  lord: GrahaId
  gana: Gana
  degree: number
  panchaka: ReturnType<typeof checkPanchaka>['panchaka']
}

export const RATING_CLASS: Record<string, string> = {
  Excellent: styles.ratingExcellent,
  Good: styles.ratingGood,
  Neutral: styles.ratingNeutral,
  Avoid: styles.ratingAvoid,
}

export function ganaClass(gana: string): string {
  if (gana === 'Deva') return styles.ganaDeva
  if (gana === 'Rakshasa') return styles.ganaRakshasa
  return styles.ganaManushya
}

export function qualityClass(q: Quality): string {
  if (q === 'auspicious') return styles.qGood
  if (q === 'inauspicious') return styles.qBad
  return styles.qMid
}

export function inkClass(q: Quality): string {
  if (q === 'auspicious') return styles.inkGood
  if (q === 'inauspicious') return styles.inkBad
  return styles.inkMid
}

export function scoreTone(score: number): string {
  if (score >= 60) return styles.toneGood
  if (score >= 20) return styles.toneMid
  return styles.toneBad
}

export function heatTone(score: number): string {
  if (score >= 60) return styles.heatGood
  if (score >= 40) return styles.heatMid
  return styles.heatBad
}

export function padaSign(nakIdx: number, pada: number): string {
  // Navamsa of a pada: padas run through the zodiac from Aries, 4 per nakshatra.
  const rashi = (((nakIdx * 4 + pada - 1) % 12) + 1) as Rashi
  return RASHI_SHORT[rashi]
}

export const GUIDE_PLANET_ORDER: NakshatraGuidePlanet[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

export function isGuidePlanet(id: string): id is NakshatraGuidePlanet {
  return (GUIDE_PLANET_ORDER as string[]).includes(id)
}

export function chartPlanetsInNak(
  placements: Placement[],
  nakIndex: number,
): Array<{ id: NakshatraGuidePlanet; pada: number }> {
  return placements
    .filter((p) => p.nakshatraIndex === nakIndex && isGuidePlanet(p.grahaId))
    .map((p) => ({ id: p.grahaId as NakshatraGuidePlanet, pada: p.pada }))
    .sort((a, b) => GUIDE_PLANET_ORDER.indexOf(a.id) - GUIDE_PLANET_ORDER.indexOf(b.id))
}

export function gunaLabel(
  guna: NakshatraGuna,
  t: (key: 'gunaSattvic' | 'gunaRajasic' | 'gunaTamasic') => string,
): string {
  if (guna === 'Sattvic') return t('gunaSattvic')
  if (guna === 'Rajasic') return t('gunaRajasic')
  return t('gunaTamasic')
}
