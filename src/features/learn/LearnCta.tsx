'use client'
// Call to action on /learn pages; records which page sent the visitor to a tool.
import { Link } from '@/i18n/navigation'
import { track } from '@/lib/monitoring/analytics'

export function LearnCta({
  href,
  label,
  source,
  className,
}: {
  href: string
  label: string
  /** Page id for analytics, e.g. "nakshatra/rohini". */
  source: string
  className?: string
}) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => track('learn_cta_click', { source, target: href })}
    >
      {label} →
    </Link>
  )
}
