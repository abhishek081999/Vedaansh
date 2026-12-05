import type { Metadata } from 'next'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'

// Text lives in the 'chart' and 'planetsB' namespaces, which the root layout already ships.
const metadataEn: Metadata = {
  title: 'Seven Chakras — Energy Body from Your Birth Chart',
  description: 'Score all seven chakras from your Vedic birth chart, transits and dasha: patterns, D9 check, body links, a lifetime dasha map, bija-mantra remedies and a practice tracker.',
  robots: { index: false, follow: true },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/chakras', await pageLocale(), metadataEn, {
    title: 'सप्त चक्र — जन्म कुंडली से ऊर्जा शरीर',
    description: 'वैदिक जन्म कुंडली, गोचर और दशा से सातों चक्रों का आकलन: स्वरूप, नवांश जाँच, शरीर से संबंध, जीवन भर का दशा मानचित्र, बीज मंत्र उपाय और साधना ट्रैकर।',
  })
}

export default function ChakrasLayout({ children }: { children: React.ReactNode }) {
  return children
}
