// Server-rendered /learn/nakshatra/[star] article: the free deep guide as an indexable page.
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { ArticleShell, ArticleToc, type TocItem } from '@/components/seo/ArticleShell'
import { JsonLd } from '@/components/seo/JsonLd'
import article from '@/components/seo/GuideArticle.module.css'
import { LOCALE_TAGS, type AppLocale } from '@/i18n/config'
import { grahaName } from '@/i18n/jyotish'
import type { NakshatraGuidePlanet } from '@/lib/engine/nakshatraDeepGuide'
import { absoluteUrl } from '@/lib/seo/i18nMeta'
import {
  LEARN_NAKSHATRA_BASE,
  learnNakshatraPath,
  type LearnNakshatra,
} from '@/lib/seo/learnNakshatra'
import { breadcrumbJsonLd, faqJsonLd, SITE_URL } from '@/lib/seo/site'
import { GRAHA_NAMES, NAKSHATRA_LORDS } from '@/types/astrology'
import type { ClassicalGrahaId } from '@/lib/engine/houseInterpretations'
import { learnPlanetPath } from '@/lib/seo/learnPlanetPaths'
import { LearnCta } from './LearnCta'
import styles from './Learn.module.css'

const PLANETS: NakshatraGuidePlanet[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

function Prose({ id, title, paragraphs }: { id: string; title: string; paragraphs: string[] }) {
  if (!paragraphs.length) return null
  return (
    <section id={id} className={article.section}>
      <h2>{title}</h2>
      {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
    </section>
  )
}

function Bullets({ items }: { items: string[] }) {
  if (!items.length) return null
  return <ul className={styles.list}>{items.map((s, i) => <li key={i}>{s}</li>)}</ul>
}

export async function NakshatraLearnPage({
  data,
  locale,
  prevName,
  nextName,
}: {
  data: LearnNakshatra
  locale: AppLocale
  prevName: string
  nextName: string
}) {
  const t = await getTranslations({ locale, namespace: 'learn.nakshatra' })
  const g = data.guide
  const name = g.name
  const path = learnNakshatraPath(data.index)
  const syllable = (i: number) => {
    const s = data.syllables[i]
    return locale === 'hi' ? s.devanagari : `${s.latin} (${s.devanagari})`
  }
  const letters = data.syllables.map((_, i) => `${i + 1}: ${syllable(i)}`).join(', ')
  const gana = t(`gana.${g.gana}`)
  const nadi = t(`nadi.${g.nadi}`)

  const faqs = [
    { q: t('star.faq.lordQ', { name }), a: t('star.faq.lordA', { name, lord: g.lordName, deity: g.deity, symbol: g.symbol }) },
    { q: t('star.faq.signQ', { name }), a: t('star.faq.signA', { name, span: g.degreeSpan, signs: g.signs }) },
    { q: t('star.faq.lettersQ', { name }), a: t('star.faq.lettersA', { letters }) },
    { q: t('star.faq.ganaQ', { name }), a: t('star.faq.ganaA', { name, gana, nadi }) },
  ]

  const title = t('star.title', { name })
  const breadcrumb = breadcrumbJsonLd([
    { name: t('breadcrumb.home'), path: '/' },
    { name: t('breadcrumb.index'), path: LEARN_NAKSHATRA_BASE },
    { name, path },
  ])
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description: g.coreEnergy.slice(0, 300),
    inLanguage: LOCALE_TAGS[locale],
    mainEntityOfPage: absoluteUrl(path, locale),
    about: { '@type': 'Thing', name: `${data.nameEn} nakshatra` },
    author: { '@type': 'Organization', name: 'Vedaansh', url: SITE_URL },
    publisher: {
      '@type': 'Organization',
      name: 'Vedaansh',
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/veda-icon.png` },
    },
  }

  const lordId = NAKSHATRA_LORDS[data.index] as ClassicalGrahaId
  const facts: [string, React.ReactNode][] = [
    [t('star.facts.span'), g.degreeSpan],
    [t('star.facts.signs'), g.signs],
    [t('star.facts.lord'), <Link key="lord" href={learnPlanetPath(lordId)}>{g.lordName}</Link>],
    [t('star.facts.deity'), g.deity],
    [t('star.facts.symbol'), g.symbol],
    [t('star.facts.yoni'), g.yoni],
    [t('star.facts.gana'), gana],
    [t('star.facts.nadi'), nadi],
    [t('star.facts.guna'), t(`guna.${g.guna}`)],
    [t('star.facts.tattva'), g.tattva],
    [t('star.facts.colour'), g.colour],
    [t('star.facts.bodyPart'), g.bodyPart],
    [t('star.facts.syllables'), data.syllables.map((_, i) => syllable(i)).join(' · ')],
  ]

  const planetEffects = PLANETS.filter((p) => g.planetEffects[p])
  const padaResults = PLANETS.filter((p) => g.planetPadaResults[p])
  const health = g.lifeProfile.health
  const source = `nakshatra/${data.slug}`

  const toc: TocItem[] = [
    { id: 'facts', label: t('star.factsHeading', { name }), show: true },
    { id: 'meaning', label: t('star.sections.meaning', { name }), show: g.theory.length > 0 },
    { id: 'strengths', label: t('star.sections.strengths'), show: true },
    { id: 'deity', label: t('star.sections.deity'), show: g.deityNotes.length > 0 },
    { id: 'mythology', label: t('star.sections.mythology'), show: g.mythology.length > 0 },
    { id: 'padas', label: t('star.sections.padas', { name }), show: true },
    { id: 'careers', label: t('star.sections.careers', { name }), show: true },
    { id: 'health', label: t('star.sections.health'), show: true },
    { id: 'spiritual', label: t('star.sections.spiritual'), show: true },
    { id: 'faq', label: t('star.faq.heading'), show: true },
  ].filter((x) => x.show).map(({ id, label }) => ({ id, label }))
  const tocLabel = (await getTranslations({ locale, namespace: 'learn' }))('toc')

  return (
    <ArticleShell className={article.wrap} toc={toc} tocLabel={tocLabel}>
      <JsonLd data={breadcrumb} />
      <JsonLd data={articleLd} />
      <JsonLd data={faqJsonLd(faqs)} />

      <nav aria-label="Breadcrumb">
        <ol className={styles.crumbs}>
          <li><Link href="/">{t('breadcrumb.home')}</Link></li>
          <li><Link href={LEARN_NAKSHATRA_BASE}>{t('breadcrumb.index')}</Link></li>
          <li aria-current="page">{name}</li>
        </ol>
      </nav>

      <h1 className={article.title}>{title}</h1>
      <p className={article.meta}>{g.keyword}</p>
      <p className={article.lede}>{g.coreEnergy}</p>
      <ArticleToc items={toc} label={tocLabel} />

      <section id="facts" className={article.section}>
        <h2>{t('star.factsHeading', { name })}</h2>
        <dl className={styles.facts}>
          {facts.map(([k, v]) => (
            <div key={k} className={styles.fact}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      </section>

      <div className={styles.ctaBox}>
        <p>{t('star.ctaLede')}</p>
        <LearnCta href="/nakshatra" label={t('star.cta')} source={source} className={article.cta} />
      </div>

      <Prose id="meaning" title={t('star.sections.meaning', { name })} paragraphs={g.theory} />

      <section id="significations" className={article.section}>
        <h2>{t('star.sections.significations')}</h2>
        <Bullets items={g.keySignifications} />
      </section>

      <section id="strengths" className={article.section}>
        <div className={styles.twoCol}>
          <div>
            <h2>{t('star.sections.strengths')}</h2>
            <Bullets items={g.coreCharacteristics} />
          </div>
          <div>
            <h2>{t('star.sections.challenges')}</h2>
            <Bullets items={g.negativeTendencies} />
          </div>
        </div>
      </section>

      <Prose id="deity" title={t('star.sections.deity')} paragraphs={g.deityNotes} />
      <Prose id="ruler" title={t('star.sections.ruler')} paragraphs={g.rulerNotes} />
      <Prose id="rashi" title={t('star.sections.rashi')} paragraphs={g.rashiNotes} />
      <Prose id="symbol" title={t('star.sections.symbol')} paragraphs={g.symbolNotes} />
      <Prose id="mythology" title={t('star.sections.mythology')} paragraphs={g.mythology} />
      <Prose id="animal" title={t('star.sections.animal')} paragraphs={g.animalNotes} />
      <Prose id="dosha" title={t('star.sections.dosha')} paragraphs={g.doshaNotes} />

      <section id="padas" className={article.section}>
        <h2>{t('star.sections.padas', { name })}</h2>
        {g.padas.map((p, i) => (
          <div key={p.pada} className={styles.pada}>
            <h3>{t('star.sections.padaHeading', { pada: p.pada })}</h3>
            <p className={styles.padaMeta}>
              {t('star.sections.padaLine', { span: p.span, navamsa: p.navamsa, syllable: syllable(i) })}
            </p>
            <p>{p.summary}</p>
          </div>
        ))}
      </section>

      {planetEffects.length > 0 && (
        <section id="planets" className={article.section}>
          <h2>{t('star.sections.planets', { name })}</h2>
          {planetEffects.map((p) => (
            <p key={p}><strong>{grahaName(p, locale, GRAHA_NAMES[p])}:</strong> {g.planetEffects[p]}</p>
          ))}
        </section>
      )}

      {padaResults.length > 0 && (
        <section id="pada-results" className={article.section}>
          <h2>{t('star.sections.padaResults')}</h2>
          {padaResults.map((p) => (
            <details key={p} className={styles.disclosure}>
              <summary>{grahaName(p, locale, GRAHA_NAMES[p])}</summary>
              <div>
                <ol className={styles.list}>
                  {g.planetPadaResults[p]!.map((line, i) => <li key={i}>{line}</li>)}
                </ol>
              </div>
            </details>
          ))}
        </section>
      )}

      <section id="careers" className={article.section}>
        <h2>{t('star.sections.careers', { name })}</h2>
        {g.lifeProfile.professionGroups.map((pg) => (
          <div key={pg.title}>
            <h3 className={styles.subhead}>{pg.title}</h3>
            <p>{pg.items.join(', ')}</p>
          </div>
        ))}
      </section>

      <section id="health" className={article.section}>
        <h2>{t('star.sections.health')}</h2>
        <h3 className={styles.subhead}>{t('star.sections.healthIssues')}</h3>
        <Bullets items={health.issues} />
        <h3 className={styles.subhead}>{t('star.sections.healthRoot')}</h3>
        <Bullets items={health.rootCause} />
        <h3 className={styles.subhead}>{t('star.sections.healthGuidance')}</h3>
        <Bullets items={health.guidance} />
      </section>

      <section id="spiritual" className={article.section}>
        <h2>{t('star.sections.spiritual')}</h2>
        <Bullets items={g.spiritualTechniques} />
      </section>

      <Prose id="lagna" title={t('star.sections.lagna', { name })} paragraphs={g.lagnaNotes ? [g.lagnaNotes] : []} />
      <Prose id="special" title={t('star.sections.special')} paragraphs={g.specialNotes} />

      {(g.goodAges.length > 0 || g.badAges.length > 0) && (
        <section id="ages" className={article.section}>
          <h2>{t('star.sections.ages')}</h2>
          {g.goodAges.length > 0 && <p>{t('star.sections.goodAges', { ages: g.goodAges.join(', ') })}</p>}
          {g.badAges.length > 0 && <p>{t('star.sections.badAges', { ages: g.badAges.join(', ') })}</p>}
        </section>
      )}

      <section id="faq" className={article.faq}>
        <h2>{t('star.faq.heading')}</h2>
        <dl>
          {faqs.map(({ q, a }) => (
            <div key={q} className={article.faqItem}><dt>{q}</dt><dd>{a}</dd></div>
          ))}
        </dl>
      </section>

      <div className={styles.ctaBox}>
        <p>{t('star.ctaLede')}</p>
        <LearnCta href="/nakshatra" label={t('star.cta')} source={source} className={article.cta} />
      </div>

      <nav className={styles.pager} aria-label={t('star.all')}>
        <Link href={learnNakshatraPath(data.prev.index)}>{t('star.prev', { name: prevName })}</Link>
        <Link href={LEARN_NAKSHATRA_BASE}>{t('star.all')}</Link>
        <Link href={learnNakshatraPath(data.next.index)}>{t('star.next', { name: nextName })}</Link>
      </nav>

      <p className={styles.note}>{t('star.disclaimer')}</p>
    </ArticleShell>
  )
}
