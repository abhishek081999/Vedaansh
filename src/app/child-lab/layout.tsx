import type { Metadata } from 'next'
import { IntlScope } from '@/components/providers/IntlScope'
import { localizeMetadata, pageLocale } from '@/lib/seo/i18nMeta'

// Study tool for power users and admins: never indexed.
const metadataEn: Metadata = {
  title: 'Child Lab',
  description: 'Children as the classes teach them: the promise in D1, D9, D7 and the Moon chart, the soul of the child, each child in D7, beej and kshetra sphuta, fertility, blessing and curse yogas, adoption, timing windows, a spouse chart and class notes.',
  robots: { index: false, follow: false },
}

export async function generateMetadata(): Promise<Metadata> {
  return localizeMetadata('/child-lab', await pageLocale(), metadataEn, {
    title: 'संतान प्रयोगशाला',
    description: 'कक्षा के अनुसार संतान: D1, D9, D7 और चंद्र कुंडली में वादा, संतान की आत्मा, D7 में हर संतान, बीज और क्षेत्र स्फुट, प्रजनन, आशीर्वाद और शाप योग, गोद लेना, समय की खिड़कियां, जीवनसाथी की कुंडली और कक्षा के नोट्स।',
  })
}

export default function ChildLabLayout({ children }: { children: React.ReactNode }) {
  return <IntlScope namespaces={['childLab']}>{children}</IntlScope>
}
