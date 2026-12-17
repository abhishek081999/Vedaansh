import type { Metadata } from 'next'
import { IntlScope } from '@/components/providers/IntlScope'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'

// Personal page driven by the loaded birth chart: nothing here is useful to index.
const metadataEn: Metadata = {
  title: 'Bharatiya Jyotish — Full Phalit Reading of Your Chart',
  description: 'Body and looks, arishta, raja and named yogas, wealth, all twelve houses, span of life, lagnas, varga charts, dashas and the woman\'s chart, checked rule by rule against your Vedic birth chart.',
  robots: { index: false, follow: true },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/bharatiya-jyotish', await pageLocale(), metadataEn, {
    title: 'भारतीय ज्योतिष — आपकी कुंडली का पूर्ण फलित',
    description: 'शरीर और रूप, अरिष्ट, राजयोग और नामित योग, धन, बारहों भाव, आयु, लग्न, वर्ग कुंडलियाँ, दशाएँ और स्त्रीजातक — आपकी वैदिक कुंडली पर हर नियम जाँचा गया।',
  })
}

export default function BharatiyaLayout({ children }: { children: React.ReactNode }) {
  return <IntlScope namespaces={['bharatiya']}>{children}</IntlScope>
}
