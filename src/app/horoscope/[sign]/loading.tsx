// Shown while the server builds today's and this week's horoscope (force-dynamic,
// ephemeris work on a cache miss). Mirrors the page: daily card, deep dive, sign grid.
// Scoped to this route only: the root loading.tsx stays null to avoid the
// double-flash with client-side loaders elsewhere.
import { Skeleton } from '@/components/ui/primitives/Skeleton'
import styles from '../horoscope.module.css'

export default function HoroscopeSignLoading() {
  return (
    <main className={styles.main} aria-busy="true">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <Skeleton height="2.25rem" width="min(360px, 80%)" />
        <Skeleton height="1rem" width="min(240px, 55%)" />
        <Skeleton rounded height="12rem" />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        <Skeleton height="1.5rem" width="min(280px, 60%)" />
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} height="1.1rem" width={i === 4 ? '70%' : '100%'} />
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.75rem' }}>
        {Array.from({ length: 12 }, (_, i) => (
          <Skeleton key={i} rounded height="4rem" />
        ))}
      </div>
    </main>
  )
}
