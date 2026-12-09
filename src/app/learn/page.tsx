import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { LEARN_HUB, LearnHubPage } from '@/features/learn/LearnHubPage'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'
import { ogImages, SITE_URL } from '@/lib/seo/site'

export async function generateMetadata(): Promise<Metadata> {
  const locale = await pageLocale()
  const en = await getTranslations({ locale: 'en', namespace: 'learn.hub' })
  const t = await getTranslations({ locale, namespace: 'learn.hub' })
  return localizeMetadata(LEARN_HUB, locale, {
    title: en('metaTitle'),
    description: en('metaDescription'),
    keywords: en.raw('keywords') as string[],
    openGraph: {
      title: en('ogTitle'),
      description: en('metaDescription'),
      url: `${SITE_URL}${LEARN_HUB}`,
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

export default async function LearnHub() {
  const locale = await pageLocale()
  return <LearnHubPage locale={locale} />
}
