// Generates sitemap.xml — static pages + guides + horoscopes + public charts,
// each listed in English and Hindi (/hi/...) with hreflang alternates.
import type { MetadataRoute } from 'next'
import { listPublicChartSitemapEntries } from '@/lib/services/publicCharts'
import { localized, staticPages } from '@/lib/seo/sitemapPages'

/** Rebuild hourly so daily dates and newly shared charts show up without a deploy. */
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = staticPages()

  try {
    const publicCharts = await listPublicChartSitemapEntries(1000)
    for (const c of publicCharts) {
      pages.push({
        path: `/chart/${c.slug}`,
        priority: 0.7,
        changeFrequency: 'weekly',
        ...(c.updatedAt ? { lastModified: c.updatedAt } : {}),
      })
    }
  } catch {
    // Database down: still serve the static pages.
  }

  return pages.flatMap(localized)
}
