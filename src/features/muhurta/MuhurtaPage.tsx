'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/MuhurtaPage.tsx
//  Muhurta — M1 by default; M2 (finder: day range search + 24h
//  timeline) loads on first open. Deep links that preset the
//  finder (?purpose= / ?from= / ?to=) open M2 straight away.
// ─────────────────────────────────────────────────────────────

import { Suspense, useState } from 'react'
import dynamic from 'next/dynamic'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { MuhurtaM1Panel } from '@/features/muhurta/m1/MuhurtaM1Panel'
import { cn } from '@/lib/ui/cn'
import css from './MuhurtaPage.module.css'

const MuhurtaM2 = dynamic(() => import('@/features/muhurta/MuhurtaM2').then(m => m.MuhurtaM2), {
  ssr: false,
  loading: () => <VedaanshLoader />,
})

type MuhurtaView = 'm1' | 'm2'

const FINDER_PARAMS = ['purpose', 'from', 'to'] as const

export default function MuhurtaPage() {
  // useSearchParams needs a Suspense boundary for the static prerender.
  return (
    <Suspense fallback={<VedaanshLoader />}>
      <MuhurtaTabs />
    </Suspense>
  )
}

function MuhurtaTabs() {
  const t = useTranslations('muhurta.m1')
  const searchParams = useSearchParams()
  const [view, setView] = useState<MuhurtaView>(() => {
    const v = searchParams.get('view')
    if (v === 'm1' || v === 'm2') return v
    return FINDER_PARAMS.some(k => searchParams.has(k)) ? 'm2' : 'm1'
  })
  // M2 mounts on first open, then stays mounted so its search results survive switching tabs.
  const [m2Opened, setM2Opened] = useState(view === 'm2')

  return (
    <div className={css.page}>
      <div role="tablist" aria-label={t('switchAria')} className={css.tabs}>
        {(['m1', 'm2'] as const).map(v => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            onClick={() => { setView(v); if (v === 'm2') setM2Opened(true) }}
            className={cn('btn btn-sm', view === v ? 'btn-primary' : 'btn-ghost', css.tab, view === v && css.tabOn)}
          >
            {t(`tab.${v}`)}
          </button>
        ))}
      </div>
      <div hidden={view !== 'm1'} className={css.m1}>
        <MuhurtaM1Panel />
      </div>
      <div hidden={view !== 'm2'}>
        {m2Opened && <MuhurtaM2 />}
      </div>
    </div>
  )
}
