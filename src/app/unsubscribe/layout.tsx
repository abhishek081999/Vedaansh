import type { Metadata } from 'next'
import { IntlScope } from '@/components/providers/IntlScope'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'
import { SITE_URL } from '@/lib/seo/site'

const metadataEn: Metadata = {
  title: 'Unsubscribe',
  description: 'Stop announcement emails from Vedaansh.',
  alternates: { canonical: `${SITE_URL}/unsubscribe` },
  robots: { index: false, follow: false },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/unsubscribe', await pageLocale(), metadataEn, {
    title: 'सदस्यता समाप्त करें',
    description: 'Vedaansh से घोषणा ईमेल बंद करें।',
  })
}

export default function UnsubscribeLayout({ children }: { children: React.ReactNode }) {
  return <IntlScope namespaces={['auth']}>{children}</IntlScope>
}
