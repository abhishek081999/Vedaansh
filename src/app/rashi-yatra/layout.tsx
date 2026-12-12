import type { Metadata } from 'next'
import { IntlScope } from '@/components/providers/IntlScope'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'

// Study tool for power users and admins: never indexed.
const metadataEn: Metadata = {
  title: 'Rashi Yatra Lab',
  description: 'The twelve rashis as life stages on the Kalapurusha\'s seven-year age arc: the stage running now, the planets in each stage, how they deliver through it, the classical yogas taught alongside, and class notes.',
  robots: { index: false, follow: false },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/rashi-yatra', await pageLocale(), metadataEn, {
    title: 'राशि यात्रा प्रयोगशाला',
    description: 'कालपुरुष के सात वर्ष के आयु चाप पर बारह राशियां जीवन की अवस्थाओं के रूप में: अभी चल रही अवस्था, हर अवस्था के ग्रह, वे उससे कैसे फल देते हैं, साथ सिखाए गए शास्त्रीय योग, और कक्षा के नोट्स।',
  })
}

export default function RashiYatraLayout({ children }: { children: React.ReactNode }) {
  return <IntlScope namespaces={['rashiYatra']}>{children}</IntlScope>
}
