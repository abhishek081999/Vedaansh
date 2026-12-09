import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { PlanetLearnPage } from '@/features/learn/PlanetLearnPage'
import type { AppLocale } from '@/i18n/config'
import { grahaName, rashiName } from '@/i18n/jyotish'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'
import { LEARN_PLANETS, learnPlanetPath, loadLearnPlanet, planetSlug } from '@/lib/seo/learnPlanet'
import { ogImages, SITE_URL } from '@/lib/seo/site'
import { GRAHA_NAMES, GRAHA_SANSKRIT, RASHI_NAMES } from '@/types/astrology'

type Props = { params: Promise<{ planet: string }> }

export function generateStaticParams() {
  return LEARN_PLANETS.map((g) => ({ planet: planetSlug(g) }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { planet: slug } = await params
  const locale = await pageLocale()
  const data = loadLearnPlanet(slug, 'en')
  if (!data) return {}

  const vars = (l: AppLocale) => ({
    planet: grahaName(data.id, l, GRAHA_NAMES[data.id]),
    alt: l === 'hi' ? GRAHA_NAMES[data.id] : GRAHA_SANSKRIT[data.id],
    exalted: rashiName(data.exalted, l, RASHI_NAMES[data.exalted]),
    debilitated: rashiName(data.debilitated, l, RASHI_NAMES[data.debilitated]),
  })
  const tEn = await getTranslations({ locale: 'en', namespace: 'learn.planet.page' })
  const t = await getTranslations({ locale, namespace: 'learn.planet.page' })
  const keywords = (tr: typeof t, planet: string) =>
    (tr.raw('keywords') as string[]).map((k) => k.replace(/\{planet\}/g, planet))

  const path = learnPlanetPath(data.id)
  const en = vars('en')
  const local = vars(locale)
  const title = tEn('title', en)
  const description = tEn('metaDescription', en)

  return localizeMetadata(path, locale, {
    title,
    description,
    keywords: keywords(tEn, en.planet),
    openGraph: { title, description, url: `${SITE_URL}${path}`, type: 'article', images: ogImages(title) },
    twitter: { card: 'summary_large_image', title, description },
  }, {
    title: t('title', local),
    description: t('metaDescription', local),
    keywords: keywords(t, local.planet),
  })
}

export default async function LearnPlanet({ params }: Props) {
  const { planet } = await params
  const locale = await pageLocale()
  const data = loadLearnPlanet(planet, locale)
  if (!data) notFound()
  return <PlanetLearnPage data={data} locale={locale} />
}
