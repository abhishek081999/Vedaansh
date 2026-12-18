'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/InterpretationHighlightsCard.tsx
//  Workspace card: the top findings of the Interpretation hub, plus a
//  tone count for each section, linking to the full hub. Reads the
//  same server-built reading as the hub (one cached request); Free
//  gets the server's trimmed teaser, so no Gold text reaches the page.
// ─────────────────────────────────────────────────────────────

import { useTranslations } from 'next-intl'
import { Lock } from 'lucide-react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import type { InterpretationReading } from '@/lib/readings/interpretation'
import { useReading } from '@/hooks/useReading'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/ui/cn'
import { DashCard, DashEmpty } from './DashboardCardShell'
import { highlightsView } from './interpretationHighlights'
import css from './InterpretationHighlightsCard.module.css'

export function InterpretationHighlightsCard({
  chart,
  userPlan,
  onOpenHub,
}: {
  chart: ChartOutput
  userPlan: UserPlan
  onOpenHub: () => void
}) {
  const t = useTranslations('chart.highlights')
  const reading = useReading<InterpretationReading>('interpretation', chart)
  const view = highlightsView(reading.data)
  const full = reading.data?.full ?? userPlan !== 'free'

  return (
    <DashCard title={t('title')} actionLabel={t('open')} onAction={onOpenHub}>
      {view.top.length === 0 ? (
        <DashEmpty>{reading.loading ? t('loading') : reading.error ? t('error') : t('empty')}</DashEmpty>
      ) : (
        <ul className={css.list}>
          {view.top.map(item => (
            <li key={item.id} className={css.item}>
              <span className={cn(css.dot, css[item.tone])} aria-hidden />
              <span className={css.main}>
                <span className={css.title}>{item.title}</span>
                {item.subtitle ? <span className={css.sub}>{item.subtitle}</span> : null}
                <span className={css.summary}>{item.summary}</span>
              </span>
            </li>
          ))}
          {view.locked.map(title => (
            <li key={title} className={cn(css.item, css.lockedItem)}>
              <Lock size={11} aria-hidden className={css.lock} />
              <span className={css.title}>{title}</span>
            </li>
          ))}
        </ul>
      )}

      {view.tallies.length > 0 && (
        <dl className={css.tallies}>
          {view.tallies.map(s => (
            <div key={s.id} className={css.tally}>
              <dt>{s.label}</dt>
              <dd>
                <span className={css.count}>{s.total}</span>
                <span className={css.tones} aria-label={t('tonesAria', { supportive: s.tones.supportive, mixed: s.tones.mixed, caution: s.tones.caution })}>
                  <span className={css.toneSupportive}>{s.tones.supportive}</span>
                  <span className={css.toneMixed}>{s.tones.mixed}</span>
                  <span className={css.toneCaution}>{s.tones.caution}</span>
                </span>
              </dd>
            </div>
          ))}
        </dl>
      )}
      {view.tallies.length > 0 ? <p className={css.legend}>{t('legend')}</p> : null}

      {!full && (
        <Link href="/pricing" data-upgrade-source="interpretation_highlights" className={css.upgrade}>
          <Lock size={11} aria-hidden />
          {t('gold')}
        </Link>
      )}
    </DashCard>
  )
}
