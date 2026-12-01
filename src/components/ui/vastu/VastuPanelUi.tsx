// Small presentational pieces shared by AstroVastuPanel and its tabs.
import type { ChartOutput } from '@/types/astrology'
import type { VastuTables } from './useVastuText'

type Graha = ChartOutput['grahas'][number]
type Zone = VastuTables['zones8'][number] | VastuTables['zones16'][number]

/** One compass zone with its scored occupants, as computed in AstroVastuPanel. */
export type VastuZoneRow = Zone & { occupants: Graha[]; rulingPlanet?: Graha; score: number }

export function ScoreBar({ score, height = 8 }: { score: number; height?: number }) {
  const color = score > 70 ? 'var(--teal)' : score < 40 ? 'var(--rose)' : 'var(--gold)'
  return (
    <div style={{ height, background: 'var(--surface-3)', borderRadius: height, overflow: 'hidden' }}>
      <div style={{ height: '100%', width: `${score}%`, background: `linear-gradient(90deg, ${color}, ${color}99)`, borderRadius: height, transition: 'width 1s cubic-bezier(0.22,1,0.36,1)', boxShadow: `0 0 6px ${color}44` }} />
    </div>
  )
}

export function SectionTitle({ icon, title, subtitle, color = 'var(--text-gold)' }: { icon: string; title: string; subtitle?: string; color?: string }) {
  return (
    <div style={{ marginBottom: '1.5rem' }}>
      <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.6rem', color, fontSize: '1.1rem', fontWeight: 600 }}>
        {icon && <span>{icon}</span>}{title}
      </h3>
      {subtitle && <p style={{ margin: '0.3rem 0 0 1.7rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>{subtitle}</p>}
    </div>
  )
}
