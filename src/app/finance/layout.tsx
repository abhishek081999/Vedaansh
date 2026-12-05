import type { Metadata } from 'next'
import { IntlScope } from '@/components/providers/IntlScope'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'

// Personal page driven by the loaded birth chart: nothing here is useful to index.
const metadataEn: Metadata = {
  title: 'Finance & Wealth — Money in Your Vedic Birth Chart',
  description: 'Wealth yogas, money houses, D2 Hora and D11, Indu and Shree Lagna, Jaimini, Ashtakavarga, KP, a 20-year money timeline, 24 months of money windows and this year\'s Varshaphal.',
  robots: { index: false, follow: true },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/finance', await pageLocale(), metadataEn, {
    title: 'धन एवं संपत्ति — वैदिक जन्म कुंडली में धन',
    description: 'धन योग, धन भाव, D2 होरा और D11, इंदु और श्री लग्न, जैमिनी, अष्टकवर्ग, केपी, 20 वर्ष की धन समयरेखा, 24 महीनों की धन खिड़कियाँ और इस वर्ष का वर्षफल।',
  })
}

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  return <IntlScope namespaces={['finance']}>{children}</IntlScope>
}
