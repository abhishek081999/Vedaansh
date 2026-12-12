import type { Metadata } from 'next'
import { IntlScope } from '@/components/providers/IntlScope'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'

// Study tool for power users and admins: never indexed.
const metadataEn: Metadata = {
  title: 'Profession Lab',
  description: 'Advanced career astrology: lagna and 10th, job or business, skills and income, D10, karma layers, planet roles and combinations, strength, ashtakavarga and dasha timing.',
  robots: { index: false, follow: false },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/profession-lab', await pageLocale(), metadataEn, {
    title: 'व्यवसाय प्रयोगशाला',
    description: 'उन्नत करियर ज्योतिष: लग्न और दशम, नौकरी या व्यापार, कौशल और आय, दशांश, कर्म की परतें, ग्रहों की भूमिका और योग, बल, अष्टकवर्ग और दशा से समय।',
  })
}

export default function ProfessionLabLayout({ children }: { children: React.ReactNode }) {
  return <IntlScope namespaces={['professionLab']}>{children}</IntlScope>
}
