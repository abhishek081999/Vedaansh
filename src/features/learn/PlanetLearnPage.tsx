// Server-rendered /learn/planet/[planet] article: one graha in all 12 houses and signs.
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { ArticleShell, ArticleToc, type TocItem } from '@/components/seo/ArticleShell'
import { JsonLd } from '@/components/seo/JsonLd'
import article from '@/components/seo/GuideArticle.module.css'
import { LOCALE_TAGS, type AppLocale } from '@/i18n/config'
import { grahaName, nakshatraName, rashiName } from '@/i18n/jyotish'
import { absoluteUrl } from '@/lib/seo/i18nMeta'
import { learnLagnaPath, lagnaSlug } from '@/lib/seo/learnLagnaPaths'
import { learnNakshatraPath } from '@/lib/seo/learnNakshatraPaths'
import { houseAnchor, LEARN_PLANET_BASE, learnPlanetPath, signAnchor, type LearnPlacement, type LearnPlanet } from '@/lib/seo/learnPlanet'
import { breadcrumbJsonLd, faqJsonLd, SITE_URL } from '@/lib/seo/site'
import { GRAHA_NAMES, GRAHA_SANSKRIT, NAKSHATRA_NAMES, RASHI_NAMES, type GrahaId, type Rashi } from '@/types/astrology'
import { LearnCta } from './LearnCta'
import styles from './Learn.module.css'

function Placement({ id, heading, tag, item }: { id: string; heading: string; tag?: string; item: LearnPlacement }) {
  return (
    <div id={id} className={styles.pada}>
      <h3>{heading}{tag && <span className={styles.tag}>{tag}</span>}</h3>
      {item.text && <p>{item.text}</p>}
      {item.notes.length > 0 && (
        <ul className={styles.notes}>
          {item.notes.map((n, i) => <li key={i}><span className={styles.source}>{n.source}:</span> {n.text}</li>)}
        </ul>
      )}
    </div>
  )
}

export async function PlanetLearnPage({ data, locale }: { data: LearnPlanet; locale: AppLocale }) {
  const t = await getTranslations({ locale, namespace: 'learn.planet' })
  const nameOf = (g: GrahaId) => grahaName(g, locale, GRAHA_NAMES[g])
  const signOf = (r: Rashi) => rashiName(r, locale, RASHI_NAMES[r])
  const nth = (n: number) => t('page.nth', { n })
  const planet = nameOf(data.id)
  const alt = locale === 'hi' ? GRAHA_NAMES[data.id] : GRAHA_SANSKRIT[data.id]
  const exalted = signOf(data.exalted)
  const debilitated = signOf(data.debilitated)
  const path = learnPlanetPath(data.id)
  const source = `planet/${data.slug}`
  const aspectList = data.aspects.map(nth).join(', ')
  const aspectText = data.aspects.length > 0 ? t('page.aspectsBody', { planet, list: aspectList }) : t('page.shadowAspects')

  const faqs = [
    {
      q: t('page.faq.bestHouseQ', { planet }),
      a: data.digBala ? t('page.faq.bestHouseA', { planet, nth: nth(data.digBala), exalted, debilitated }) : t('page.faq.bestHouseShadowA'),
    },
    { q: t('page.faq.signQ', { planet }), a: t('page.faq.signA', { planet, exalted, debilitated }) },
    { q: t('page.faq.aspectQ', { planet }), a: aspectText },
    { q: t('page.faq.chartQ', { planet }), a: t('page.faq.chartA') },
  ]

  const title = t('page.title', { planet, alt })
  const breadcrumb = breadcrumbJsonLd([
    { name: t('breadcrumb.home'), path: '/' },
    { name: t('breadcrumb.index'), path: LEARN_PLANET_BASE },
    { name: planet, path },
  ])
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description: t('page.lede', { planet }),
    inLanguage: LOCALE_TAGS[locale],
    mainEntityOfPage: absoluteUrl(path, locale),
    about: { '@type': 'Thing', name: `${GRAHA_NAMES[data.id]} in Vedic astrology` },
    author: { '@type': 'Organization', name: 'Vedaansh', url: SITE_URL },
    publisher: {
      '@type': 'Organization',
      name: 'Vedaansh',
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/veda-icon.png` },
    },
  }

  const none = t('page.none')
  const facts: [string, string][] = [
    [t('page.facts.sanskrit'), alt],
    [t('page.facts.exalted'), exalted],
    [t('page.facts.debilitated'), debilitated],
    [t('page.facts.own'), data.own.length ? data.own.map(signOf).join(', ') : none],
    [t('page.facts.moolatrikona'), data.moolatrikona ? signOf(data.moolatrikona) : none],
    [t('page.facts.aspects'), aspectList || none],
    [t('page.facts.digBala'), data.digBala ? t('page.digBalaValue', { nth: nth(data.digBala) }) : none],
    [t('page.facts.nakshatras'), data.nakshatras.map((n) => nakshatraName(n, locale, NAKSHATRA_NAMES[n])).join(', ')],
  ]

  const signTag = (r: Rashi): string | undefined => {
    if (r === data.exalted) return t('page.tag.exalted')
    if (r === data.debilitated) return t('page.tag.debilitated')
    if (r === data.moolatrikona) return t('page.tag.moolatrikona')
    if (data.own.includes(r)) return t('page.tag.own')
    return undefined
  }

  const toc: TocItem[] = [
    { id: 'facts', label: t('page.factsHeading', { planet }) },
    { id: 'houses', label: t('page.housesHeading', { planet }) },
    { id: 'signs', label: t('page.signsHeading', { planet }) },
    { id: 'aspects', label: t('page.aspectsHeading', { planet }) },
    { id: 'nakshatras', label: t('page.nakshatrasHeading', { planet }) },
    ...(data.own.length > 0 ? [{ id: 'ascendants', label: t('page.lagnasHeading', { planet }) }] : []),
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
          <li><Link href={LEARN_PLANET_BASE}>{t('breadcrumb.index')}</Link></li>
          <li aria-current="page">{planet}</li>
        </ol>
      </nav>

      <h1 className={article.title}>{title}</h1>
      <p className={article.lede}>{t('page.lede', { planet })}</p>
      <ArticleToc items={toc} label={tocLabel} />

      <section id="facts" className={article.section}>
        <h2>{t('page.factsHeading', { planet })}</h2>
        <dl className={styles.facts}>
          {facts.map(([k, v]) => (
            <div key={k} className={styles.fact}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      </section>

      <div className={styles.ctaBox}>
        <p>{t('page.ctaLede', { planet })}</p>
        <LearnCta href="/?new=true" label={t('page.cta')} source={source} className={article.cta} />
      </div>

      <section id="houses" className={article.section}>
        <h2>{t('page.housesHeading', { planet })}</h2>
        <ol className={styles.jump} aria-label={t('page.housesHeading', { planet })}>
          {data.houses.map((_, i) => <li key={i}><a href={`#${houseAnchor(i + 1)}`}>{i + 1}</a></li>)}
        </ol>
        {data.houses.map((h, i) => (
          <Placement key={i} id={houseAnchor(i + 1)} heading={t('page.houseHeading', { planet, nth: nth(i + 1) })} item={h} />
        ))}
      </section>

      <section id="signs" className={article.section}>
        <h2>{t('page.signsHeading', { planet })}</h2>
        <ol className={styles.jump} aria-label={t('page.signsHeading', { planet })}>
          {data.signs.map((_, i) => {
            const r = (i + 1) as Rashi
            return <li key={r}><a href={`#${signAnchor(lagnaSlug(r))}`}>{signOf(r)}</a></li>
          })}
        </ol>
        {data.signs.map((s, i) => {
          const r = (i + 1) as Rashi
          return (
            <Placement key={r} id={signAnchor(lagnaSlug(r))} heading={t('page.signHeading', { planet, sign: signOf(r) })} tag={signTag(r)} item={s} />
          )
        })}
      </section>

      <section id="aspects" className={article.section}>
        <h2>{t('page.aspectsHeading', { planet })}</h2>
        <p>{aspectText}</p>
        {data.aspectNote && <p>{data.aspectNote}</p>}
      </section>

      <section id="nakshatras" className={article.section}>
        <h2>{t('page.nakshatrasHeading', { planet })}</h2>
        <p>{t('page.nakshatrasBody', { planet })}</p>
        <ul className={styles.links}>
          {data.nakshatras.map((n) => (
            <li key={n}><Link href={learnNakshatraPath(n)}>{nakshatraName(n, locale, NAKSHATRA_NAMES[n])}</Link></li>
          ))}
        </ul>
      </section>

      {data.own.length > 0 && (
        <section id="ascendants" className={article.section}>
          <h2>{t('page.lagnasHeading', { planet })}</h2>
          <p>{t('page.lagnasBody', { planet })}</p>
          <ul className={styles.links}>
            {data.own.map((r) => <li key={r}><Link href={learnLagnaPath(r)}>{signOf(r)}</Link></li>)}
          </ul>
        </section>
      )}

      <section className={article.section}>
        <h2>{t('page.method')}</h2>
        <ul className={styles.list}>
          {(t.raw('page.methodNotes') as string[]).map((s, i) => <li key={i}>{s}</li>)}
        </ul>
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
        <p>{t('page.ctaLede', { planet })}</p>
        <LearnCta href="/?new=true" label={t('page.cta')} source={source} className={article.cta} />
      </div>

      <nav className={styles.pager} aria-label={t('page.all')}>
        <Link href={learnPlanetPath(data.prev)}>{t('page.prev', { planet: nameOf(data.prev) })}</Link>
        <Link href={LEARN_PLANET_BASE}>{t('page.all')}</Link>
        <Link href={learnPlanetPath(data.next)}>{t('page.next', { planet: nameOf(data.next) })}</Link>
      </nav>

      <p className={styles.note}>{t('page.note')}</p>
    </ArticleShell>
  )
}
