import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { IntlScope } from '@/components/providers/IntlScope'
import { JsonLd } from '@/components/seo/JsonLd'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'
import { breadcrumbJsonLd, SITE_URL } from '@/lib/seo/site'

const metadataEn: Metadata = {
  title: 'Install App — Android & iPhone',
  description:
    'Install Vedaansh on Android or iPhone: free kundli, kundli matching and daily panchang from your home screen in two taps.',
  alternates: { canonical: `${SITE_URL}/install` },
  openGraph: {
    title: 'Install Vedaansh App',
    description:
      'Free kundli, kundli matching and daily panchang on your phone. Install in two taps from Chrome or Safari.',
    url: `${SITE_URL}/install`,
    type: 'website',
    images: [{ url: '/og-default.png', width: 1200, height: 630, alt: 'Install Vedaansh' }],
  },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/install', await pageLocale(), metadataEn, {
    title: 'ऐप इंस्टॉल — Android और iPhone',
    description:
      'Android या iPhone पर Vedaansh इंस्टॉल करें: मुफ़्त कुंडली, कुंडली मिलान और आज का पंचांग — होम स्क्रीन से दो टैप में।',
    ogTitle: 'Vedaansh ऐप इंस्टॉल करें',
    ogDescription: 'आपके फ़ोन पर मुफ़्त कुंडली, कुंडली मिलान और आज का पंचांग। Chrome या Safari से दो टैप में इंस्टॉल करें।',
  })
}

export default async function InstallLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('install')
  const jsonLd = breadcrumbJsonLd([
    { name: t('breadcrumb.home'), path: '/' },
    { name: t('breadcrumb.install'), path: '/install' },
  ])
  return (
    <>
      <JsonLd data={jsonLd} />
      <IntlScope namespaces={['install']}>{children}</IntlScope>
    </>
  )
}
