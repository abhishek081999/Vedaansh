import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { JsonLd } from '@/components/seo/JsonLd'
import { IntlScope } from '@/components/providers/IntlScope'
import { SeoIntro } from '@/components/seo/SeoIntro'
import { compareIntro } from '@/lib/seo/intro-content.hi'
import { localizeMetadata, pageLocale, withHindiOgImage } from '@/lib/seo/i18nMeta'
import { breadcrumbJsonLd, routeOgImage, SITE_URL } from '@/lib/seo/site'

const metadataEn: Metadata = {
  title:       'Free Kundli Matching for Marriage — 36 Guna Milan',
  description: 'Free kundli matching (kundli milan) by date of birth: 36 guna Ashtakoot score, Mangal dosha check, dosha exceptions and a detailed compatibility reading. No login required.',
  alternates:  { canonical: `${SITE_URL}/compare` },
  keywords:    ['kundli matching', 'kundli milan', 'guna milan', 'kundli matching for marriage', 'Kundali matching', 'free kundali matching', 'Ashtakoot', 'Guna Milan', 'synastry', 'chart comparison', 'Mangal Dosha', 'Vedic compatibility', 'marriage matching'],
  openGraph: {
    title:       'Free Kundli Matching — 36 Guna Milan | Vedaansh',
    description: '36 guna Ashtakoot score, Mangal dosha check and a full compatibility reading — free.',
    url:         `${SITE_URL}/compare`,
    type:        'website',
    images:      routeOgImage('/compare', 'Kundali Matching — Vedaansh'),
  },
  twitter: {
    card:        'summary_large_image',
    title:       'Free Kundli Matching — 36 Guna Milan | Vedaansh',
    description: '36 guna Ashtakoot score, Mangal dosha check and a full compatibility reading — free.',
    images:      [`${SITE_URL}/compare/opengraph-image`],
  },
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await pageLocale()
  return withHindiOgImage(localizeMetadata('/compare', locale, metadataEn, {
    title: 'मुफ़्त कुंडली मिलान — विवाह के लिए 36 गुण मिलान',
    description: 'जन्म तिथि से मुफ़्त कुंडली मिलान: 36 गुण अष्टकूट मिलान, मंगल दोष जाँच, दोष-अपवाद और विस्तृत अनुकूलता विश्लेषण — बिना लॉगिन।',
    ogTitle: 'निःशुल्क कुंडली मिलान — Vedaansh',
    keywords: ['कुंडली मिलान', 'निःशुल्क कुंडली मिलान', 'अष्टकूट', 'गुण मिलान', 'विवाह मिलान', 'मंगल दोष', 'वैदिक मेल'],
  }), locale, '/compare/opengraph-image', 'कुंडली मिलान — Vedaansh')
}

export default async function CompareLayout({ children }: { children: React.ReactNode }) {
  const locale = await pageLocale()
  const t = await getTranslations('compare')
  const jsonLd = breadcrumbJsonLd([
    { name: t('breadcrumb.home'), path: '/' },
    { name: t('breadcrumb.matching'), path: '/compare' },
  ])
  return (
    <IntlScope namespaces={['relationshipMarriage', 'compare']}>
      <JsonLd data={jsonLd} />
      {children}
      <SeoIntro {...compareIntro(locale)} />
    </IntlScope>
  )
}
