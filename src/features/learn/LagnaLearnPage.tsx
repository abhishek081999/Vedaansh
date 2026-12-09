// Server-rendered /learn/lagna/[sign] article: the free ascendant profile as an indexable page.
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { ArticleShell, ArticleToc, type TocItem } from '@/components/seo/ArticleShell'
import { JsonLd } from '@/components/seo/JsonLd'
import article from '@/components/seo/GuideArticle.module.css'
import { LOCALE_TAGS, type AppLocale } from '@/i18n/config'
import { grahaName, rashiName } from '@/i18n/jyotish'
import { absoluteUrl } from '@/lib/seo/i18nMeta'
import { LEARN_LAGNA_BASE, learnLagnaPath, lagnaSlug, type LearnLagna } from '@/lib/seo/learnLagna'
import { breadcrumbJsonLd, faqJsonLd, SITE_URL } from '@/lib/seo/site'
import { GRAHA_NAMES, RASHI_NAMES, RASHI_SANSKRIT, type Rashi } from '@/types/astrology'
import type { ClassicalGrahaId } from '@/lib/engine/houseInterpretations'
import { learnPlanetPath } from '@/lib/seo/learnPlanetPaths'
import { LearnCta } from './LearnCta'
import styles from './Learn.module.css'

export async function LagnaLearnPage({ data, locale }: { data: LearnLagna; locale: AppLocale }) {
  const t = await getTranslations({ locale, namespace: 'learn.lagna' })
  const p = data.profile
  const signOf = (r: Rashi) => rashiName(r, locale, RASHI_NAMES[r])
  const sign = signOf(data.rashi)
  const sanskrit = RASHI_SANSKRIT[data.rashi]
  const lord = grahaName(data.lord, locale, GRAHA_NAMES[data.lord])
  const path = learnLagnaPath(data.rashi)
  const seventh = p.houses[7]
  const tenth = p.houses[10]
  const source = `lagna/${data.slug}`

  const faqs = [
    { q: t('page.faq.lordQ', { sign }), a: t('page.faq.lordA', { sign, lord }) },
    { q: t('page.faq.marriageQ', { sign }), a: t('page.faq.marriageA', { sign, seventh: seventh.signName, theme: seventh.theme }) },
    { q: t('page.faq.careerQ', { sign }), a: t('page.faq.careerA', { sign, tenth: tenth.signName, theme: tenth.theme }) },
    { q: t('page.faq.moonQ'), a: t('page.faq.moonA') },
  ]

  const alt = locale === 'hi' ? RASHI_NAMES[data.rashi] : sanskrit
  const title = t('page.title', { sign, alt })
  const breadcrumb = breadcrumbJsonLd([
    { name: t('breadcrumb.home'), path: '/' },
    { name: t('breadcrumb.index'), path: LEARN_LAGNA_BASE },
    { name: sign, path },
  ])
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description: p.intro.slice(0, 300),
    inLanguage: LOCALE_TAGS[locale],
    mainEntityOfPage: absoluteUrl(path, locale),
    about: { '@type': 'Thing', name: `${RASHI_NAMES[data.rashi]} ascendant` },
    author: { '@type': 'Organization', name: 'Vedaansh', url: SITE_URL },
    publisher: {
      '@type': 'Organization',
      name: 'Vedaansh',
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/veda-icon.png` },
    },
  }

  const facts: [string, React.ReactNode][] = [
    [t('page.facts.sign'), sign],
    [t('page.facts.sanskrit'), sanskrit],
    [t('page.facts.lord'), <Link key="lord" href={learnPlanetPath(data.lord as ClassicalGrahaId)}>{lord}</Link>],
    [t('page.facts.seventh'), seventh.signName],
    [t('page.facts.tenth'), tenth.signName],
  ]

  const houses = Object.values(p.houses).sort((a, b) => a.house - b.house)

  const toc: TocItem[] = [
    { id: 'facts', label: t('page.factsHeading', { sign }) },
    { id: 'traits', label: t('page.traits') },
    { id: 'houses', label: t('page.houses', { sign }) },
    ...(p.exceptions.length > 0 ? [{ id: 'exceptions', label: t('page.exceptions', { sign }) }] : []),
    ...(p.readingNotes.length > 0 ? [{ id: 'notes', label: t('page.readingNotes') }] : []),
    { id: 'method', label: t('page.method') },
    { id: 'faq', label: t('page.faq.heading') },
  ]
  const tocLabel = (await getTranslations({ locale, namespace: 'learn' }))('toc')

  return (
    <ArticleShell className={article.wrap} toc={toc} tocLabel={tocLabel}>
      <JsonLd data={breadcrumb} />
      <JsonLd data={articleLd} />
      <JsonLd data={faqJsonLd(faqs)} />

      <nav aria-label="Breadcrumb">
        <ol className={styles.crumbs}>
          <li><Link href="/">{t('breadcrumb.home')}</Link></li>
          <li><Link href={LEARN_LAGNA_BASE}>{t('breadcrumb.index')}</Link></li>
          <li aria-current="page">{sign}</li>
        </ol>
      </nav>

      <h1 className={article.title}>{title}</h1>
      <p className={article.lede}>{p.intro}</p>
      <ArticleToc items={toc} label={tocLabel} />

      <section id="facts" className={article.section}>
        <h2>{t('page.factsHeading', { sign })}</h2>
        <dl className={styles.facts}>
          {facts.map(([k, v]) => (
            <div key={k} className={styles.fact}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      </section>

      <div className={styles.ctaBox}>
        <p>{t('page.ctaLede')}</p>
        <LearnCta href="/?new=true" label={t('page.cta')} source={source} className={article.cta} />
      </div>

      <section id="traits" className={article.section}>
        <h2>{t('page.traits')}</h2>
        {p.traits.map((g) => (
          <div key={g.id}>
            <h3 className={styles.subhead}>{g.title}</h3>
            <ul className={styles.list}>{g.points.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
        ))}
      </section>

      <section id="houses" className={article.section}>
        <h2>{t('page.houses', { sign })}</h2>
        <ol className={styles.jump} aria-label={t('page.houses', { sign })}>
          {houses.map((h) => <li key={h.house}><a href={`#house-${h.house}`}>{h.house}</a></li>)}
        </ol>
        {houses.map((h) => (
          <div key={h.house} id={`house-${h.house}`} className={styles.pada}>
            <h3>{t('page.houseHeading', { house: h.house, signName: h.signName })}</h3>
            <p className={styles.padaMeta}>{h.theme}</p>
            <ul className={styles.list}>{h.points.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
        ))}
      </section>

      {p.exceptions.length > 0 && (
        <section id="exceptions" className={article.section}>
          <h2>{t('page.exceptions', { sign })}</h2>
          {p.exceptions.map((s, i) => <p key={i}>{s}</p>)}
        </section>
      )}

      {p.readingNotes.length > 0 && (
        <section id="notes" className={article.section}>
          <h2>{t('page.readingNotes')}</h2>
          <ul className={styles.list}>{p.readingNotes.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </section>
      )}

      <section id="method" className={article.section}>
        <h2>{t('page.method')}</h2>
        <ul className={styles.list}>{data.methodNotes.map((s, i) => <li key={i}>{s}</li>)}</ul>
      </section>

      <section id="faq" className={article.faq}>
        <h2>{t('page.faq.heading')}</h2>
        <dl>
          {faqs.map(({ q, a }) => (
            <div key={q} className={article.faqItem}><dt>{q}</dt><dd>{a}</dd></div>
          ))}
        </dl>
      </section>

      <div className={styles.ctaBox}>
        <p>{t('page.ctaLede')}</p>
        <LearnCta href="/?new=true" label={t('page.cta')} source={source} className={article.cta} />
      </div>

      <ul className={styles.links}>
        <li>
          <Link href={`/horoscope/${lagnaSlug(data.rashi)}`}>{t('page.horoscope', { sign })} →</Link>
        </li>
      </ul>

      <nav className={styles.pager} aria-label={t('page.all')}>
        <Link href={learnLagnaPath(data.prev)}>{t('page.prev', { sign: signOf(data.prev) })}</Link>
        <Link href={LEARN_LAGNA_BASE}>{t('page.all')}</Link>
        <Link href={learnLagnaPath(data.next)}>{t('page.next', { sign: signOf(data.next) })}</Link>
      </nav>

      <p className={styles.note}>{data.note}</p>
    </ArticleShell>
  )
}
