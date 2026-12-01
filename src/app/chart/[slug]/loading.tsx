// Shown while the server loads the shared chart and runs the ephemeris calculation.
// Scoped to this route only: the root loading.tsx stays null to avoid the
// double-flash with the workspace's own loaders.
import { Skeleton } from '@/components/ui/primitives/Skeleton'

export default function PublicChartLoading() {
  return (
    <div
      aria-busy="true"
      style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.25rem', maxWidth: 1100, margin: '0 auto', width: '100%' }}
    >
      <Skeleton height="2rem" width="min(320px, 70%)" />
      <Skeleton height="1rem" width="min(220px, 50%)" />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
        <Skeleton rounded height="min(420px, 90vw)" style={{ flex: '1 1 380px', aspectRatio: '1 / 1' }} />
        <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {Array.from({ length: 9 }, (_, i) => (
            <Skeleton key={i} height="1.6rem" />
          ))}
        </div>
      </div>
    </div>
  )
}
