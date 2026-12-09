// Server-rendered /learn/lagna: the 12 ascendants, each linking to its article.
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { JsonLd } from '@/components/seo/JsonLd'
import article from '@/components/seo/GuideArticle.module.css'
import type { AppLocale } from '@/i18n/config'
import { grahaName, rashiName } from '@/i18n/jyotish'
import type { LagnaCharacterProfile } from '@/lib/engine/lagnaCharacter'
import { SIGN_LORD_BY_RASHI } from '@/lib/engine/lordshipInterpretations'
import { absoluteUrl } from '@/lib/seo/i18nMeta'
import { LEARN_LAGNA_BASE, learnLagnaPath } from '@/lib/seo/learnLagnaPaths'
import { breadcrumbJsonLd } from '@/lib/seo/site'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { LearnCta } from './LearnCta'
import styles from './Learn.module.css'

export async function LagnaIndexPage({ profiles, locale }: { profiles: LagnaCharacterProfile[]; locale: AppLocale }) {
  const t = await getTranslations({ locale, namespace: 'learn.lagna' })
  const breadcrumb = breadcrumbJsonLd([
    { name: t('breadcrumb.home'), path: '/' },
    { name: t('breadcrumb.index'), path: LEARN_LAGNA_BASE },
  ])
  const list = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: t('index.title'),
    itemListElement: profiles.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.title,
      url: absoluteUrl(learnLagnaPath(p.rashi), locale),
    })),
  }

  return (
    <article className={article.wrap}>
      <JsonLd data={breadcrumb} />
      <JsonLd data={list} />
      <p className={article.eyebrow}>{t('index.eyebrow')}</p>
      <h1 className={article.title}>{t('index.title')}</h1>
      <p className={article.lede}>{t('index.lede')}</p>
      <LearnCta href="/?new=true" label={t('page.cta')} source="lagna/index" className={article.cta} />
      <div className={article.grid}>
        {profiles.map((p) => {
          const lord = SIGN_LORD_BY_RASHI[p.rashi]
          return (
            <Link key={p.rashi} href={learnLagnaPath(p.rashi)} className={article.card}>
              <h2 className={article.cardTitle}>{rashiName(p.rashi, locale, RASHI_NAMES[p.rashi])}</h2>
              <p className={styles.padaMeta}>{t('index.cardMeta', { lord: grahaName(lord, locale, GRAHA_NAMES[lord]) })}</p>
              <p className={article.cardDesc}>{p.houses[1].theme}</p>
            </Link>
          )
        })}
      </div>
    </article>
  )
}
