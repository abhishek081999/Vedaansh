import type { Metadata } from 'next'
import { IntlScope } from '@/components/providers/IntlScope'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'

// Study tool for power users and admins: never indexed.
const metadataEn: Metadata = {
  title: 'Spiritual Lab',
  description: 'Adhyatma Jyotish: the four-trikona yantra, the planetary ladder, the Moon, Ketu and Rahu read for the soul, the 9th house and ishta, dasha themes, Sade Sati and class notes.',
  robots: { index: false, follow: false },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/spiritual-lab', await pageLocale(), metadataEn, {
    title: 'अध्यात्म प्रयोगशाला',
    description: 'अध्यात्म ज्योतिष: चार त्रिकोणों का यंत्र, ग्रहों की सीढ़ी, आत्मा के लिए चंद्र, केतु और राहु का पठन, नवम भाव और इष्ट, दशा के विषय, साढ़ेसाती और कक्षा के नोट्स।',
  })
}

export default function SpiritualLabLayout({ children }: { children: React.ReactNode }) {
  return <IntlScope namespaces={['spiritualLab']}>{children}</IntlScope>
}
