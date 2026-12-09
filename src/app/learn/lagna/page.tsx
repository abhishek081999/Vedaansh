import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { LagnaIndexPage } from '@/features/learn/LagnaIndexPage'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'
import { LEARN_LAGNA_BASE, loadAllLearnLagnas } from '@/lib/seo/learnLagna'
import { ogImages, SITE_URL } from '@/lib/seo/site'

export async function generateMetadata(): Promise<Metadata> {
  const locale = await pageLocale()
  const en = await getTranslations({ locale: 'en', namespace: 'learn.lagna.index' })
  const t = await getTranslations({ locale, namespace: 'learn.lagna.index' })
  return localizeMetadata(LEARN_LAGNA_BASE, locale, {
    title: en('metaTitle'),
    description: en('metaDescription'),
    keywords: en.raw('keywords') as string[],
    openGraph: {
      title: en('ogTitle'),
      description: en('metaDescription'),
      url: `${SITE_URL}${LEARN_LAGNA_BASE}`,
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

export default async function LearnLagnaIndex() {
  const locale = await pageLocale()
  return <LagnaIndexPage profiles={loadAllLearnLagnas(locale)} locale={locale} />
}
