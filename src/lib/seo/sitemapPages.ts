// Sitemap page list and locale expansion, kept out of app/sitemap.ts so
// tests can import it without the database.
import type { MetadataRoute } from 'next'
import { GUIDES } from '@/lib/seo/guides'
import { HELP_TOPICS } from '@/lib/help/topics'
import { RASHI_SLUGS } from '@/lib/engine/dailyRashiHoroscope'
import { LEARN_PLANET_BASE, LEARN_PLANETS, learnPlanetPath } from '@/lib/seo/learnPlanetPaths'
import { LAGNA_RASHIS, LEARN_LAGNA_BASE, learnLagnaPath } from '@/lib/seo/learnLagnaPaths'
import { LEARN_NAKSHATRA_BASE, learnNakshatraPath, NAKSHATRA_SLUGS } from '@/lib/seo/learnNakshatra'
import { LOCALES, LOCALE_TAGS, localizePath, type AppLocale } from '@/i18n/config'

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://vedaansh.com'

/** Nakshatra tab slugs — keep in sync with nakshatra/[tab]/layout.tsx TAB_META */
const NAKSHATRA_TABS = [
  'overview', 'planet', 'starlords', 'degrees', 'gandmool',
  'special', 'journey', 'navtara', 'taramandal', 'compat',
  'bestdays', 'birthday', 'slowtransits', 'kota', 'muhurta', 'panchaka', 'latta', 'ghatak',
  'profession', 'medical', 'remedies', 'namakshar',
] as const

type Freq = MetadataRoute.Sitemap[number]['changeFrequency']

export type SitemapPage = {
  path: string
  priority: number
  changeFrequency: Freq
  /** Only when the date is real. Pages with no known edit date leave it out. */
  lastModified?: Date | string
}

function absolute(path: string, locale: AppLocale): string {
  const p = localizePath(path, locale)
  return p === '/' ? BASE_URL : `${BASE_URL}${p}`
}

/** One <url> per locale, each carrying the same hreflang set. */
export function localized(page: SitemapPage): MetadataRoute.Sitemap {
  const languages: Record<string, string> = {
    ...Object.fromEntries(LOCALES.map((l) => [LOCALE_TAGS[l], absolute(page.path, l)])),
    'x-default': absolute(page.path, 'en'),
  }
  return LOCALES.map((locale) => ({
    url: absolute(page.path, locale),
    ...(page.lastModified ? { lastModified: page.lastModified } : {}),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
    alternates: { languages },
  }))
}

/**
 * Start of the current Vedic day in IST (06:00), when daily panchang and
 * horoscopes are recomputed. Same day boundary as todayHoroscopeDate() in
 * lib/horoscope/daily.ts, which is not imported here because it pulls in Redis.
 */
export function dailyLastModified(now: Date = new Date()): string {
  const day = new Date(now.getTime() - 30 * 60_000).toISOString().slice(0, 10)
  return `${day}T06:00:00+05:30`
}

/** Public pages, without locale prefix. `/muhurta` is left out: it redirects logged-out visitors to login. */
export function staticPages(now: Date = new Date()): SitemapPage[] {
  const today = dailyLastModified(now)
  return [
    { path: '/', priority: 1, changeFrequency: 'weekly' },
    { path: '/panchang', priority: 0.9, changeFrequency: 'daily', lastModified: today },
    { path: '/panchang/calendar', priority: 0.8, changeFrequency: 'daily', lastModified: today },
    { path: '/today', priority: 0.85, changeFrequency: 'daily', lastModified: today },
    { path: '/horoscope', priority: 0.9, changeFrequency: 'daily', lastModified: today },
    ...Object.values(RASHI_SLUGS).map((slug): SitemapPage => (
      { path: `/horoscope/${slug}`, priority: 0.85, changeFrequency: 'daily', lastModified: today }
    )),
    { path: '/finance', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/career', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/relationship', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/dosha', priority: 0.75, changeFrequency: 'monthly' },
    { path: '/chakras', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/nakshatra', priority: 0.8, changeFrequency: 'weekly' },
    { path: LEARN_NAKSHATRA_BASE, priority: 0.8, changeFrequency: 'monthly' },
    ...NAKSHATRA_SLUGS.map((_, i): SitemapPage => (
      { path: learnNakshatraPath(i), priority: 0.8, changeFrequency: 'monthly' }
    )),
    { path: '/learn', priority: 0.8, changeFrequency: 'monthly' },
    { path: LEARN_PLANET_BASE, priority: 0.8, changeFrequency: 'monthly' },
    ...LEARN_PLANETS.map((g): SitemapPage => (
      { path: learnPlanetPath(g), priority: 0.8, changeFrequency: 'monthly' }
    )),
    { path: LEARN_LAGNA_BASE, priority: 0.8, changeFrequency: 'monthly' },
    ...LAGNA_RASHIS.map((r): SitemapPage => (
      { path: learnLagnaPath(r), priority: 0.8, changeFrequency: 'monthly' }
    )),
    ...NAKSHATRA_TABS.map((tab): SitemapPage => (
      { path: `/nakshatra/${tab}`, priority: 0.75, changeFrequency: 'weekly' }
    )),
    { path: '/compare', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/jaimini', priority: 0.75, changeFrequency: 'monthly' },
    { path: '/nadi', priority: 0.75, changeFrequency: 'monthly' },
    { path: '/lal-kitab', priority: 0.75, changeFrequency: 'monthly' },
    { path: '/prashna', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/numerology', priority: 0.75, changeFrequency: 'monthly' },
    { path: '/acg', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/sbc', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/vastu', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/transit/roadmap', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/pricing', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/guides', priority: 0.85, changeFrequency: 'weekly' },
    ...GUIDES.map((g): SitemapPage => ({
      path: `/guides/${g.slug}`,
      priority: 0.8,
      changeFrequency: 'monthly',
      lastModified: new Date(`${g.updatedAt}T00:00:00.000Z`),
    })),
    { path: '/help', priority: 0.6, changeFrequency: 'monthly' },
    ...HELP_TOPICS.map((t): SitemapPage => ({ path: `/help/${t.id}`, priority: 0.5, changeFrequency: 'monthly' })),
    { path: '/search', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/about', priority: 0.55, changeFrequency: 'monthly' },
    { path: '/install', priority: 0.4, changeFrequency: 'monthly' },
    { path: '/support', priority: 0.45, changeFrequency: 'monthly' },
    { path: '/feature-requests', priority: 0.4, changeFrequency: 'weekly' },
    { path: '/terms', priority: 0.4, changeFrequency: 'yearly' },
    { path: '/privacy', priority: 0.4, changeFrequency: 'yearly' },
    { path: '/refund', priority: 0.4, changeFrequency: 'yearly' },
  ]
}
