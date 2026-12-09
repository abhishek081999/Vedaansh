import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { NakshatraLearnPage } from '@/features/learn/NakshatraLearnPage'
import { nakshatraName } from '@/i18n/jyotish'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'
import { learnNakshatraPath, loadLearnNakshatra, NAKSHATRA_SLUGS } from '@/lib/seo/learnNakshatra'
import { ogImages, SITE_URL } from '@/lib/seo/site'
import { NAKSHATRA_NAMES } from '@/types/astrology'

type Props = { params: Promise<{ star: string }> }

export function generateStaticParams() {
  return NAKSHATRA_SLUGS.map((star) => ({ star }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { star } = await params
  const locale = await pageLocale()
  const [en, local] = await Promise.all([loadLearnNakshatra(star, 'en'), loadLearnNakshatra(star, locale)])
  if (!en || !local) return {}

  const tEn = await getTranslations({ locale: 'en', namespace: 'learn.nakshatra.star' })
  const t = await getTranslations({ locale, namespace: 'learn.nakshatra.star' })
  const vars = (g: typeof en.guide) => ({
    name: g.name, span: g.degreeSpan, lord: g.lordName, deity: g.deity, symbol: g.symbol,
  })
  const keywords = (tr: typeof t, name: string) =>
    (tr.raw('keywords') as string[]).map((k) => k.replace(/\{name\}/g, name))

  const path = learnNakshatraPath(en.index)
  const title = tEn('title', { name: en.guide.name })
  const description = tEn('metaDescription', vars(en.guide))
  const localTitle = t('title', { name: local.guide.name })
  const localDescription = t('metaDescription', vars(local.guide))

  return localizeMetadata(path, locale, {
    title,
    description,
    keywords: keywords(tEn, en.guide.name),
    openGraph: { title, description, url: `${SITE_URL}${path}`, type: 'article', images: ogImages(title) },
    twitter: { card: 'summary_large_image', title, description },
  }, {
    title: localTitle,
    description: localDescription,
    keywords: keywords(t, local.guide.name),
  })
}

export default async function LearnNakshatraStar({ params }: Props) {
  const { star } = await params
  const locale = await pageLocale()
  const data = await loadLearnNakshatra(star, locale)
  if (!data) notFound()
  const name = (i: number) => nakshatraName(i, locale, NAKSHATRA_NAMES[i])
  return (
    <NakshatraLearnPage
      data={data}
      locale={locale}
      prevName={name(data.prev.index)}
      nextName={name(data.next.index)}
    />
  )
}
