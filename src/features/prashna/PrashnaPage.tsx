'use client'
/**
 * src/features/prashna/PrashnaPage.tsx
 * Prashna (horary) — M1 horary chart by default; M2 classical readings load on first open.
 */

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import dynamic from 'next/dynamic'
import { PrashnaM1Panel } from '@/features/prashna/PrashnaM1Panel'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'

const PrashnaM2 = dynamic(() => import('@/features/prashna/PrashnaM2').then(m => m.PrashnaM2), {
  ssr: false,
  loading: () => <VedaanshLoader />,
})

type PrashnaView = 'm1' | 'm2'

/** Prashna M1 (horary chart: panchang, vargas, planets, dasha) is the default; M2 holds the classical readings. */
export default function PrashnaPage() {
  const t = useTranslations('prashna.m1')
  const [view, setView] = useState<PrashnaView>('m1')
  // M2 mounts on first open, then stays mounted like M1.
  const [m2Opened, setM2Opened] = useState(false)
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)' }}>
      <div role="tablist" aria-label={t('switchAria')}
        style={{ display: 'flex', gap: 6, padding: '0.6rem 1.5rem', borderBottom: '1px solid var(--border)', background: 'var(--surface-1)' }}>
        {(['m1', 'm2'] as const).map(v => (
          <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => { setView(v); if (v === 'm2') setM2Opened(true) }}
            className={`btn btn-sm ${view === v ? 'btn-primary' : 'btn-ghost'}`} style={{ fontWeight: view === v ? 700 : 500 }}>
            {t(`tab.${v}`)}
          </button>
        ))}
      </div>
      {/* Both stay mounted so a cast chart survives switching tabs. */}
      <div hidden={view !== 'm1'} style={{ maxWidth: 1600, margin: '0 auto', padding: '1.25rem clamp(1rem, 2vw, 1.5rem) 4rem' }}>
        <PrashnaM1Panel />
      </div>
      <div hidden={view !== 'm2'}>
        {m2Opened && <PrashnaM2 />}
      </div>
    </div>
  )
}
