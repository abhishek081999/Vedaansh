import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { NakshatraIndexPage } from '@/features/learn/NakshatraIndexPage'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'
import { LEARN_NAKSHATRA_BASE, loadAllLearnNakshatras } from '@/lib/seo/learnNakshatra'
import { ogImages, SITE_URL } from '@/lib/seo/site'

export async function generateMetadata(): Promise<Metadata> {
  const locale = await pageLocale()
  const en = await getTranslations({ locale: 'en', namespace: 'learn.nakshatra.index' })
  const t = await getTranslations({ locale, namespace: 'learn.nakshatra.index' })
  return localizeMetadata(LEARN_NAKSHATRA_BASE, locale, {
    title: en('metaTitle'),
    description: en('metaDescription'),
    keywords: en.raw('keywords') as string[],
    openGraph: {
      title: en('ogTitle'),
      description: en('metaDescription'),
      url: `${SITE_URL}${LEARN_NAKSHATRA_BASE}`,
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

export default async function LearnNakshatraIndex() {
  const locale = await pageLocale()
  const guides = await loadAllLearnNakshatras(locale)
  return <NakshatraIndexPage guides={guides} locale={locale} />
}
