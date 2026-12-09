// Server-rendered /learn/planet: the nine grahas, each linking to its article.
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { JsonLd } from '@/components/seo/JsonLd'
import article from '@/components/seo/GuideArticle.module.css'
import type { AppLocale } from '@/i18n/config'
import { grahaName, rashiName } from '@/i18n/jyotish'
import { DEBILITATION_SIGN, EXALTATION_SIGN } from '@/lib/engine/dignity'
import { absoluteUrl } from '@/lib/seo/i18nMeta'
import { LEARN_PLANET_BASE, LEARN_PLANETS, learnPlanetPath } from '@/lib/seo/learnPlanetPaths'
import { breadcrumbJsonLd } from '@/lib/seo/site'
import { GRAHA_NAMES, GRAHA_SANSKRIT, RASHI_NAMES, type Rashi } from '@/types/astrology'
import { LearnCta } from './LearnCta'
import styles from './Learn.module.css'

export async function PlanetIndexPage({ locale }: { locale: AppLocale }) {
  const t = await getTranslations({ locale, namespace: 'learn.planet' })
  const signOf = (r: Rashi) => rashiName(r, locale, RASHI_NAMES[r])
  const items = LEARN_PLANETS.map((g) => ({
    id: g,
    name: grahaName(g, locale, GRAHA_NAMES[g]),
    alt: locale === 'hi' ? GRAHA_NAMES[g] : GRAHA_SANSKRIT[g],
    path: learnPlanetPath(g),
  }))
  const breadcrumb = breadcrumbJsonLd([
    { name: t('breadcrumb.home'), path: '/' },
    { name: t('breadcrumb.index'), path: LEARN_PLANET_BASE },
  ])
  const list = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: t('index.title'),
    itemListElement: items.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t('page.title', { planet: p.name, alt: p.alt }),
      url: absoluteUrl(p.path, locale),
    })),
  }

  return (
    <article className={article.wrap}>
      <JsonLd data={breadcrumb} />
      <JsonLd data={list} />
      <p className={article.eyebrow}>{t('index.eyebrow')}</p>
      <h1 className={article.title}>{t('index.title')}</h1>
      <p className={article.lede}>{t('index.lede')}</p>
      <LearnCta href="/?new=true" label={t('page.cta')} source="planet/index" className={article.cta} />
      <div className={article.grid}>
        {items.map((p) => (
          <Link key={p.id} href={p.path} className={article.card}>
            <h2 className={article.cardTitle}>{p.name} <span className={styles.padaMeta}>({p.alt})</span></h2>
            <p className={article.cardDesc}>
              {t('index.cardMeta', { exalted: signOf(EXALTATION_SIGN[p.id]), debilitated: signOf(DEBILITATION_SIGN[p.id]) })}
            </p>
          </Link>
        ))}
      </div>
    </article>
  )
}
