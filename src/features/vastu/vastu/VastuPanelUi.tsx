// Small presentational pieces shared by AstroVastuPanel and its tabs.
import type { ChartOutput } from '@/types/astrology'
import type { VastuTables } from './useVastuText'
import { cn } from '@/lib/ui/cn'
import css from './VastuPanelUi.module.css'

type Graha = ChartOutput['grahas'][number]
type Zone = VastuTables['zones8'][number] | VastuTables['zones16'][number]

/** One compass zone with its scored occupants, as computed in AstroVastuPanel. */
export type VastuZoneRow = Zone & { occupants: Graha[]; rulingPlanet?: Graha; score: number }

export function ScoreBar({ score, height = 8 }: { score: number; height?: number }) {
  return (
    <div className={css.track} style={{ height, borderRadius: height }}>
      <div className={cn(css.fill, score > 70 ? css.good : score < 40 ? css.poor : css.mid)} style={{ width: `${score}%` }} />
    </div>
  )
}

export function SectionTitle({ icon, title, subtitle, color = 'var(--text-gold)' }: { icon: string; title: string; subtitle?: string; color?: string }) {
  return (
    <div className={css.section}>
      <h3 className={css.title} style={{ color }}>
        {icon && <span>{icon}</span>}{title}
      </h3>
      {subtitle && <p className={css.subtitle}>{subtitle}</p>}
    </div>
  )
}
