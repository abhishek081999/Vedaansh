import type { Metadata } from 'next'
import { IntlScope } from '@/components/providers/IntlScope'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'

// Study tool for power users and admins: never indexed.
const metadataEn: Metadata = {
  title: 'Yogini Dasha Lab',
  description: 'Read events from the yogini dasha the class way: 36-year phase, the yogini\'s nakshatra as lagna, and a check against Vimshottari.',
  robots: { index: false, follow: false },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/yogini-lab', await pageLocale(), metadataEn, {
    title: 'योगिनी दशा प्रयोगशाला',
    description: 'कक्षा की विधि से योगिनी दशा में घटनाएं पढ़ें: 36 वर्ष का चरण, योगिनी का नक्षत्र लग्न के रूप में, और विंशोत्तरी से मिलान।',
  })
}

export default function YoginiLabLayout({ children }: { children: React.ReactNode }) {
  return <IntlScope namespaces={['yoginiLab']}>{children}</IntlScope>
}
