'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/TransitTeaser.tsx
//  Free view of a Gold transit tab: the server sends only the
//  headline and a line or two (`preview: true`); the rest of the
//  tab is described under a PlanGate.
// ─────────────────────────────────────────────────────────────

import { useSession } from 'next-auth/react'
import { useTranslations } from 'next-intl'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import type { TransitPreview } from '@/lib/services/transitPreview'
import css from './TransitTeaser.module.css'

export type TransitTeaserKind = 'forecast' | 'aspects' | 'nadi' | 'calendar'

export function isTransitPreview(x: unknown): x is TransitPreview {
  return typeof x === 'object' && x !== null && (x as { preview?: unknown }).preview === true
}

export function TransitTeaser({ kind, preview }: { kind: TransitTeaserKind; preview: TransitPreview }) {
  const t = useTranslations('transit.hub')
  const userPlan = useSession().data?.user?.plan ?? 'free'
  return (
    <div className={css.root}>
      <p className={css.eyebrow}>{t('teaser.eyebrow')}</p>
      <p className={css.headline}>{preview.headline}</p>
      {preview.lines.map(line => <p key={line} className={css.line}>{line}</p>)}
      <PlanGate userPlan={userPlan} required="gold" featureName={t(`gates.${kind}`)}>
        <div className={css.locked}>
          <p className={css.lockedLead}>{t('teaser.goldAdds')}</p>
          <ul className={css.points}>
            {(t.raw(`teaser.${kind}`) as string[]).map(point => <li key={point}>{point}</li>)}
          </ul>
        </div>
      </PlanGate>
    </div>
  )
}
