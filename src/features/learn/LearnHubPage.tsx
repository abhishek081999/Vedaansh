// Server-rendered /learn: entry point to the nakshatra, ascendant and planet reference pages.
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { JsonLd } from '@/components/seo/JsonLd'
import article from '@/components/seo/GuideArticle.module.css'
import type { AppLocale } from '@/i18n/config'
import { absoluteUrl } from '@/lib/seo/i18nMeta'
import { LEARN_LAGNA_BASE } from '@/lib/seo/learnLagnaPaths'
import { LEARN_NAKSHATRA_BASE } from '@/lib/seo/learnNakshatraPaths'
import { LEARN_PLANET_BASE } from '@/lib/seo/learnPlanetPaths'
import { breadcrumbJsonLd } from '@/lib/seo/site'
import { LearnCta } from './LearnCta'
import styles from './Learn.module.css'

export const LEARN_HUB = '/learn'

const SECTIONS = [
  { id: 'nakshatra', href: LEARN_NAKSHATRA_BASE },
  { id: 'lagna', href: LEARN_LAGNA_BASE },
  { id: 'planet', href: LEARN_PLANET_BASE },
] as const

export async function LearnHubPage({ locale }: { locale: AppLocale }) {
  const t = await getTranslations({ locale, namespace: 'learn.hub' })
  const home = await getTranslations({ locale, namespace: 'learn.nakshatra.breadcrumb' })
  const list = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: t('title'),
    itemListElement: SECTIONS.map((s, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t(`sections.${s.id}.title`),
      url: absoluteUrl(s.href, locale),
    })),
  }

  return (
    <article className={article.wrap}>
      <JsonLd data={breadcrumbJsonLd([{ name: home('home'), path: '/' }, { name: t('title'), path: LEARN_HUB }])} />
      <JsonLd data={list} />
      <p className={article.eyebrow}>{t('eyebrow')}</p>
      <h1 className={article.title}>{t('title')}</h1>
      <p className={article.lede}>{t('lede')}</p>
      <LearnCta href="/?new=true" label={t('cta')} source="learn/hub" className={article.cta} />
      <div className={article.grid}>
        {SECTIONS.map((s) => (
          <Link key={s.id} href={s.href} className={article.card}>
            <h2 className={article.cardTitle}>{t(`sections.${s.id}.title`)}</h2>
            <p className={article.cardDesc}>{t(`sections.${s.id}.desc`)}</p>
          </Link>
        ))}
      </div>
      <ul className={styles.links}>
        <li><Link href="/guides">{t('guides')} →</Link></li>
      </ul>
    </article>
  )
}
