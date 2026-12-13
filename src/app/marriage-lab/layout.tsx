import type { Metadata } from 'next'
import { IntlScope } from '@/components/providers/IntlScope'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'

// Study tool for power users and admins: never indexed.
const metadataEn: Metadata = {
  title: 'Marriage Lab',
  description: 'Marriage as the classes teach it: promise before event, the prominent marriage planet, the soul\'s exam, karma bond and debt, Venus × Jupiter, the Moon and Saturn, unmarried yogas, timing windows, a partner chart and class notes.',
  robots: { index: false, follow: false },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/marriage-lab', await pageLocale(), metadataEn, {
    title: 'विवाह प्रयोगशाला',
    description: 'कक्षा के अनुसार विवाह: घटना से पहले वचन, विवाह का प्रमुख ग्रह, आत्मा की परीक्षा, कर्म बंधन और ऋण, शुक्र × गुरु, चंद्र और शनि, अविवाहित योग, समय की अवधियां, साथी की कुंडली और कक्षा के नोट्स।',
  })
}

export default function MarriageLabLayout({ children }: { children: React.ReactNode }) {
  return <IntlScope namespaces={['marriageLab']}>{children}</IntlScope>
}
