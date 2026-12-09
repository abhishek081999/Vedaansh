'use client'
// Journey events that need no per-feature wiring:
//  - upgrade_cta_clicked for a click on any /pricing link, with the page it was on
//    (and data-upgrade-source / data-upgrade-required from the nearest element that sets them)
//  - pricing_viewed when /pricing opens, with the page the visitor came from,
//    which also covers buttons that go there with router.push
// Properties are route keys and plan enums only (see routeKey).

import { useEffect, useRef } from 'react'
import { usePathname } from '@/i18n/navigation'
import { track } from '@/lib/monitoring/analytics'
import { isPricingHref, requestedPlan, routeKey } from '@/lib/monitoring/journey'

export function AnalyticsJourney() {
  const pathname = usePathname()
  const current = useRef<string | null>(null)

  useEffect(() => {
    const from = current.current
    const key = routeKey(pathname)
    current.current = key
    if (key === '/pricing' && from !== key) {
      track('pricing_viewed', { from: from ?? 'entry', plan: requestedPlan(window.location.search) })
    }
  }, [pathname])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      const link = target.closest('a[href]')
      if (!link || !isPricingHref(link.getAttribute('href'), window.location.origin)) return
      if (routeKey(window.location.pathname) === '/pricing') return
      const tagged = link.closest('[data-upgrade-source]')
      track('upgrade_cta_clicked', {
        source: tagged?.getAttribute('data-upgrade-source') ?? 'link',
        required: tagged?.getAttribute('data-upgrade-required') ?? requestedPlan(link.getAttribute('href')?.split('?')[1]),
        from: routeKey(window.location.pathname),
      })
    }
    document.addEventListener('click', onClick, { capture: true })
    return () => document.removeEventListener('click', onClick, { capture: true })
  }, [])

  return null
}
