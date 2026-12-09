'use client'
// ─────────────────────────────────────────────────────────────
//  src/components/ui/patterns/PlanGate.tsx
//  Visual plan gate — API must enforce access separately
// ─────────────────────────────────────────────────────────────

import { Link, usePathname } from '@/i18n/navigation'
import React, { useEffect } from 'react'
import { Lock } from 'lucide-react'
import type { UserPlan } from '@/types/astrology'
import { planGateLabel, planMeetsUiGate, type UiPlanGate } from '@/lib/ui/planGate'
import { Button } from '@/components/ui/primitives/Button'
import { useTranslations } from 'next-intl'
import { track } from '@/lib/monitoring/analytics'
import { routeKey } from '@/lib/monitoring/journey'

export interface PlanGateProps {
  userPlan: UserPlan
  required: UiPlanGate
  featureName?: string
  children: React.ReactNode
  className?: string
}

export function PlanGate({
  userPlan,
  required,
  featureName,
  children,
  className,
}: PlanGateProps) {
  const t = useTranslations('chartTools.planGate')
  if (planMeetsUiGate(userPlan, required)) {
    return <>{children}</>
  }

  const tier = planGateLabel(required)

  return (
    <div className={className ?? 'plan-gate'}>
      <TeaserSeen required={required} />
      <div className="plan-gate__content">{children}</div>
      <div className="plan-gate__overlay">
        <span className="plan-gate__label">
          <Lock size={16} aria-hidden />
          {featureName ? t('requires', { feature: featureName, tier }) : t('required', { tier })}
        </span>
        <Link
          href="/pricing"
          style={{ pointerEvents: 'auto' }}
          data-upgrade-source="plan_gate"
          data-upgrade-required={required}
        >
          <Button variant="primary" size="sm">
            {t('viewPlans')}
          </Button>
        </Link>
      </div>
    </div>
  )
}

// One teaser_viewed per page and tier in a visit, however many gates the page shows.
const seenTeasers = new Set<string>()

function TeaserSeen({ required }: { required: UiPlanGate }) {
  const from = routeKey(usePathname())
  useEffect(() => {
    const key = `${from}|${required}`
    if (seenTeasers.has(key)) return
    seenTeasers.add(key)
    track('teaser_viewed', { source: 'plan_gate', required, from })
  }, [from, required])
  return null
}
