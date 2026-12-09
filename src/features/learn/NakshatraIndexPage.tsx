// Server-rendered /learn/nakshatra: all 27 stars, each linking to its article.
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { JsonLd } from '@/components/seo/JsonLd'
import article from '@/components/seo/GuideArticle.module.css'
import type { AppLocale } from '@/i18n/config'
import type { NakshatraDeepGuide } from '@/lib/engine/nakshatraDeepGuide'
import { absoluteUrl } from '@/lib/seo/i18nMeta'
import { LEARN_NAKSHATRA_BASE, learnNakshatraPath } from '@/lib/seo/learnNakshatra'
import { breadcrumbJsonLd } from '@/lib/seo/site'
import { LearnCta } from './LearnCta'
import styles from './Learn.module.css'

export async function NakshatraIndexPage({ guides, locale }: { guides: NakshatraDeepGuide[]; locale: AppLocale }) {
  const t = await getTranslations({ locale, namespace: 'learn.nakshatra' })
  const breadcrumb = breadcrumbJsonLd([
    { name: t('breadcrumb.home'), path: '/' },
    { name: t('breadcrumb.index'), path: LEARN_NAKSHATRA_BASE },
  ])
  const list = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: t('index.title'),
    itemListElement: guides.map((g, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: g.name,
      url: absoluteUrl(learnNakshatraPath(g.index), locale),
    })),
  }

  return (
    <article className={article.wrap}>
      <JsonLd data={breadcrumb} />
      <JsonLd data={list} />
      <p className={article.eyebrow}>{t('index.eyebrow')}</p>
      <h1 className={article.title}>{t('index.title')}</h1>
      <p className={article.lede}>{t('index.lede')}</p>
      <LearnCta href="/nakshatra" label={t('star.cta')} source="nakshatra/index" className={article.cta} />
      <div className={article.grid}>
        {guides.map((g) => (
          <Link key={g.index} href={learnNakshatraPath(g.index)} className={article.card}>
            <h2 className={article.cardTitle}>{g.index + 1}. {g.name}</h2>
            <p className={styles.padaMeta}>{t('index.cardMeta', { lord: g.lordName, signs: g.signs })}</p>
            <p className={article.cardDesc}>{g.keyword}</p>
          </Link>
        ))}
      </div>
    </article>
  )
}
