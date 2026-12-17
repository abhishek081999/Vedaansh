// ─────────────────────────────────────────────────────────────
//  src/lib/ui/chartTabRegistry.ts
//  Chart dashboard tab metadata — layout rules & mobile nav
// ─────────────────────────────────────────────────────────────

export type ChartTabId =
  | 'dashboard'
  | 'astro-details'
  | 'planets'
  | 'navamsha'
  | 'chaturthamsa'
  | 'saptamsha'
  | 'dashamsa'
  | 'dwadashamsha'
  | 'drekkana'
  | 'nakshatramsha'
  | 'dasha'
  | 'dasha-interpretation'
  | 'house'
  | 'yogas'
  | 'kp-stellar'
  | 'interpretation'
  | 'tattva'
  | 'naamkaran'
  | 'varshaphal'
  | 'ashtakavarga'
  | 'shadbala'
  | 'bhava-bala'
  | 'vimsopaka'
  | 'panchang'
  | 'arudhas'

/** Every chart tab, in sidenav order (used for `?tab=` and `[` / `]` shortcuts). */
export const CHART_TAB_ORDER: readonly ChartTabId[] = [
  'dashboard',
  'astro-details',
  'planets',
  'dasha',
  'dasha-interpretation',
  'house',
  'yogas',
  'interpretation',
  'kp-stellar',
  'tattva',
  'naamkaran',
  'varshaphal',
  'panchang',
  'navamsha',
  'chaturthamsa',
  'saptamsha',
  'dashamsa',
  'dwadashamsha',
  'drekkana',
  'nakshatramsha',
  'ashtakavarga',
  'shadbala',
  'bhava-bala',
  'vimsopaka',
  'arudhas',
]

export function isChartTabId(tab: string | null | undefined): tab is ChartTabId {
  return !!tab && (CHART_TAB_ORDER as readonly string[]).includes(tab)
}

/** Tabs that use a full-width workspace (no two-column chart grid). */
export const FULL_WIDTH_CHART_TABS: readonly ChartTabId[] = [
  'varshaphal',
  'planets',
  'navamsha',
  'chaturthamsa',
  'saptamsha',
  'dashamsa',
  'dwadashamsha',
  'drekkana',
  'nakshatramsha',
  'house',
  'interpretation',
  'tattva',
  'naamkaran',
  'kp-stellar',
]

/**
 * Full-width reading tabs that do not embed their own Kundali.
 * These get a docked mini D1 chart so the consult context stays visible.
 */
export const CHART_DOCK_TABS: readonly ChartTabId[] = [
  'house',
  'interpretation',
  'tattva',
  'naamkaran',
  'kp-stellar',
]

/** Tabs with flush padding (no panel wrapper padding). */
export const FLUSH_PADDING_CHART_TABS: readonly ChartTabId[] = [
  'planets',
  'navamsha',
  'chaturthamsa',
  'saptamsha',
  'dashamsa',
  'dwadashamsha',
  'drekkana',
  'nakshatramsha',
  'house',
  'kp-stellar',
]

export const STRENGTH_ANALYTICS_TABS = [
  'ashtakavarga',
  'shadbala',
  'bhava-bala',
  'vimsopaka',
] as const

export type StrengthAnalyticsTabId = (typeof STRENGTH_ANALYTICS_TABS)[number]

export type MobileDashTabId =
  | 'overview'
  | 'astro'
  | 'planetary'
  | 'dashas'
  | 'today'
  | 'panchang'
  | 'strengths'
  | 'yogas'

export const MOBILE_DASHBOARD_CATEGORIES = [
  { id: 'astrology', label: 'Astrology' },
  { id: 'panchang', label: 'Panchang' },
  { id: 'nakshatra', label: 'Nakshatra' },
  { id: 'advanced', label: 'Advanced Astrology' },
] as const

export const MOBILE_DASHBOARD_OPTIONS = {
  astrology: [
    { id: 'astro', label: 'Astro Details' },
    { id: 'planetary', label: 'Planetary Details' },
    { id: 'dashas', label: 'Dashas' },
    { id: 'today', label: 'Today Glance' },
    { id: 'panchang', label: 'Natal Panchang' },
    { id: 'strengths', label: 'Strengths' },
    { id: 'yogas', label: 'Graha Yogas' },
  ],
  panchang: [
    { id: 'daily-panchang', label: 'Daily Panchang', path: '/panchang' },
    { id: 'monthly-panchang', label: 'Monthly Calendar', path: '/panchang/calendar' },
  ],
  nakshatra: [
    { id: 'nakshatra-overview', label: 'Overview', path: '/nakshatra/overview' },
    { id: 'nakshatra-navtara', label: 'Navtara', path: '/nakshatra/navtara' },
    { id: 'nakshatra-taramandal', label: 'Taramandal', path: '/nakshatra/taramandal' },
    { id: 'nakshatra-bestdays', label: 'Best Days', path: '/nakshatra/bestdays' },
    { id: 'nakshatra-muhurta', label: 'Muhurta', path: '/nakshatra/muhurta' },
    { id: 'nakshatra-panchaka', label: 'Panchaka', path: '/nakshatra/panchaka' },
    { id: 'nakshatra-planet', label: 'Planet', path: '/nakshatra/planet' },
    { id: 'nakshatra-compat', label: 'Compat', path: '/nakshatra/compat' },
    { id: 'nakshatra-remedies', label: 'Remedies', path: '/nakshatra/remedies' },
    { id: 'nakshatra-profession', label: 'Profession', path: '/nakshatra/profession' },
    { id: 'nakshatra-medical', label: 'Medical', path: '/nakshatra/medical' },
  ],
  advanced: [
    { id: 'jaimini', label: 'Jaimini Astrology', path: '/jaimini' },
    { id: 'nadi', label: 'Nadi Astrology', path: '/nadi' },
    { id: 'bharatiya-jyotish', label: 'Bharatiya Jyotish', path: '/bharatiya-jyotish' },
    { id: 'lal-kitab', label: 'Lal Kitab', path: '/lal-kitab' },
    { id: 'astro-vastu', label: 'Astro Vastu', path: '/vastu' },
    { id: 'astro-carto', label: 'AstroCartography', path: '/acg' },
    { id: 'sbc', label: 'Sarvatobhadra Chakra', path: '/sbc' },
    { id: 'muhurta', label: 'Muhurta Finder', path: '/muhurta' },
    { id: 'prashna', label: 'Prashna', path: '/prashna' },
    { id: 'numerology', label: 'Vedic Numerology', path: '/numerology' },
    { id: 'compare', label: 'Kundali Matching', path: '/compare' },
    { id: 'transit-overview', label: 'Transit Overview', path: '/transit/overview' },
    { id: 'transit-scrubber', label: 'Live Transit', path: '/transit/scrubber' },
    { id: 'transit-forecast', label: 'Forecast', path: '/transit/forecast' },
    { id: 'transit-moon', label: 'Moon Passages', path: '/transit/moon' },
    { id: 'transit-roadmap', label: 'Cosmic Roadmap', path: '/transit/roadmap' },
    { id: 'transit-eclipses', label: 'Eclipses', path: '/transit/eclipses' },
    { id: 'transit-sade-sati', label: 'Sade Sati', path: '/transit/sade-sati' },
    { id: 'transit-aspects', label: 'Aspects', path: '/transit/aspects' },
    { id: 'transit-nadi', label: 'Nadi Triggers', path: '/transit/nadi' },
    { id: 'transit-biwheel', label: 'Bi-wheel', path: '/transit/biwheel' },
    { id: 'transit-calendar', label: 'Calendar', path: '/transit/calendar' },
  ],
} as const

export function isFullWidthChartTab(tab: string): tab is ChartTabId {
  return (FULL_WIDTH_CHART_TABS as readonly string[]).includes(tab)
}

export function isFlushPaddingChartTab(tab: string): boolean {
  return (FLUSH_PADDING_CHART_TABS as readonly string[]).includes(tab)
}

export function isChartDockTab(tab: string): tab is ChartTabId {
  return (CHART_DOCK_TABS as readonly string[]).includes(tab)
}

export function isStrengthAnalyticsTab(tab: string): tab is StrengthAnalyticsTabId {
  return (STRENGTH_ANALYTICS_TABS as readonly string[]).includes(tab)
}
