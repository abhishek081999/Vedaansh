import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { LagnaLearnPage } from '@/features/learn/LagnaLearnPage'
import type { AppLocale } from '@/i18n/config'
import { grahaName, rashiName } from '@/i18n/jyotish'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'
import { LAGNA_RASHIS, lagnaSlug, learnLagnaPath, loadLearnLagna } from '@/lib/seo/learnLagna'
import { ogImages, SITE_URL } from '@/lib/seo/site'
import { GRAHA_NAMES, RASHI_NAMES, RASHI_SANSKRIT } from '@/types/astrology'

type Props = { params: Promise<{ sign: string }> }

export function generateStaticParams() {
  return LAGNA_RASHIS.map((r) => ({ sign: lagnaSlug(r) }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sign: slug } = await params
  const locale = await pageLocale()
  const data = loadLearnLagna(slug, 'en')
  if (!data) return {}

  const vars = (l: AppLocale) => ({
    sign: rashiName(data.rashi, l, RASHI_NAMES[data.rashi]),
    alt: l === 'hi' ? RASHI_NAMES[data.rashi] : RASHI_SANSKRIT[data.rashi],
    lord: grahaName(data.lord, l, GRAHA_NAMES[data.lord]),
  })
  const tEn = await getTranslations({ locale: 'en', namespace: 'learn.lagna.page' })
  const t = await getTranslations({ locale, namespace: 'learn.lagna.page' })
  const keywords = (tr: typeof t, sign: string) =>
    (tr.raw('keywords') as string[]).map((k) => k.replace(/\{sign\}/g, sign))

  const path = learnLagnaPath(data.rashi)
  const en = vars('en')
  const local = vars(locale)
  const title = tEn('title', en)
  const description = tEn('metaDescription', en)

  return localizeMetadata(path, locale, {
    title,
    description,
    keywords: keywords(tEn, en.sign),
    openGraph: { title, description, url: `${SITE_URL}${path}`, type: 'article', images: ogImages(title) },
    twitter: { card: 'summary_large_image', title, description },
  }, {
    title: t('title', local),
    description: t('metaDescription', local),
    keywords: keywords(t, local.sign),
  })
}

export default async function LearnLagnaSign({ params }: Props) {
  const { sign } = await params
  const locale = await pageLocale()
  const data = loadLearnLagna(sign, locale)
  if (!data) notFound()
  return <LagnaLearnPage data={data} locale={locale} />
}
