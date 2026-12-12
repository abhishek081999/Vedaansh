import type { Metadata } from 'next'
import { IntlScope } from '@/components/providers/IntlScope'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'

// Study tool for power users and admins: never indexed.
const metadataEn: Metadata = {
  title: 'Remedy Workbench',
  description: 'Choose a remedy the class way: promise, capability, activation, karma origin, deity layers and targeted planet remedies.',
  robots: { index: false, follow: false },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/remedies', await pageLocale(), metadataEn, {
    title: 'उपाय कार्यशाला',
    description: 'कक्षा की विधि से उपाय चुनें: वचन, क्षमता, सक्रियता, कर्म का स्रोत, देवता परतें और लक्षित ग्रह उपाय।',
  })
}

export default function RemediesLayout({ children }: { children: React.ReactNode }) {
  return <IntlScope namespaces={['remedies']}>{children}</IntlScope>
}
