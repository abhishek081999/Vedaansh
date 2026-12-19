'use client'
// Workspace card: one tap to the tools people open next from a chart —
// today's reading and Muhurta (both read the loaded chart) and Prashna
// (cast for the moment of asking).
import { useTranslations } from 'next-intl'
import { CalendarCheck, ChevronRight, Clock, Target, type LucideIcon } from 'lucide-react'
import { DashCard } from './DashboardCardShell'
import css from './QuickActionsCard.module.css'

const ACTIONS: { id: 'today' | 'muhurta' | 'prashna'; path: string; icon: LucideIcon }[] = [
  { id: 'today', path: '/today', icon: CalendarCheck },
  { id: 'muhurta', path: '/muhurta', icon: Clock },
  { id: 'prashna', path: '/prashna', icon: Target },
]

export function QuickActionsCard({ onOpenPath }: { onOpenPath: (path: string) => void }) {
  const t = useTranslations('chart.quickActions')
  return (
    <DashCard title={t('title')}>
      <ul className={css.list}>
        {ACTIONS.map(({ id, path, icon: Icon }) => (
          <li key={id}>
            <button type="button" className={css.action} onClick={() => onOpenPath(path)}>
              <span className={css.icon} aria-hidden><Icon size={16} /></span>
              <span className={css.text}>
                <span className={css.label}>{t(`${id}.label`)}</span>
                <span className={css.hint}>{t(`${id}.hint`)}</span>
              </span>
              <ChevronRight size={14} aria-hidden className={css.chevron} />
            </button>
          </li>
        ))}
      </ul>
    </DashCard>
  )
}
