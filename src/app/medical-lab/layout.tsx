import type { Metadata } from 'next'
import { IntlScope } from '@/components/providers/IntlScope'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'

// Study tool for power users and admins: never indexed.
const metadataEn: Metadata = {
  title: 'Medical Astrology Lab',
  description: 'Advanced medical astrology: karma nakshatras, mukha zones, 22nd drekkana, 64th navamsha, balarishta, classical combinations, organ systems and dasha timing.',
  robots: { index: false, follow: false },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/medical-lab', await pageLocale(), metadataEn, {
    title: 'चिकित्सा ज्योतिष प्रयोगशाला',
    description: 'उन्नत चिकित्सा ज्योतिष: कर्म नक्षत्र, मुख क्षेत्र, 22वां द्रेष्काण, 64वां नवांश, बालारिष्ट, शास्त्रीय योग, अंग तंत्र और दशा से समय।',
  })
}

export default function MedicalLabLayout({ children }: { children: React.ReactNode }) {
  return <IntlScope namespaces={['medicalLab']}>{children}</IntlScope>
}
