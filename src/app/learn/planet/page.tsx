import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PlanetIndexPage } from '@/features/learn/PlanetIndexPage'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'
import { LEARN_PLANET_BASE } from '@/lib/seo/learnPlanetPaths'
import { ogImages, SITE_URL } from '@/lib/seo/site'

export async function generateMetadata(): Promise<Metadata> {
  const locale = await pageLocale()
  const en = await getTranslations({ locale: 'en', namespace: 'learn.planet.index' })
  const t = await getTranslations({ locale, namespace: 'learn.planet.index' })
  return localizeMetadata(LEARN_PLANET_BASE, locale, {
    title: en('metaTitle'),
    description: en('metaDescription'),
    keywords: en.raw('keywords') as string[],
    openGraph: {
      title: en('ogTitle'),
      description: en('metaDescription'),
      url: `${SITE_URL}${LEARN_PLANET_BASE}`,
      type: 'website',
      images: ogImages(en('ogTitle')),
    },
  }, {
    title: t('metaTitle'),
    description: t('metaDescription'),
    ogTitle: t('ogTitle'),
    keywords: t.raw('keywords') as string[],
  })
}

export default async function LearnPlanetIndex() {
  const locale = await pageLocale()
  return <PlanetIndexPage locale={locale} />
}
