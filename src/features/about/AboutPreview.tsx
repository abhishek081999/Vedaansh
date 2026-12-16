'use client'

import { Link } from '@/i18n/navigation'
import React from 'react'
import { useTranslations } from 'next-intl'
import { Orbit, ScrollText, Users } from 'lucide-react'
import { textWithNameHighlight } from '@/features/about/highlightName'
import { VedicSectionHeader } from '@/components/ui/VedicSectionHeader'

// Line icons for the three pillars (astrology, scripture, community), matching the page's icon set.
const PILLAR_ICONS = [Orbit, ScrollText, Users] as const

type AboutPreviewProps = {
  onCtaClick?: () => void
}

export function AboutPreview({ onCtaClick }: AboutPreviewProps) {
  const t = useTranslations('home.aboutPreview')
  const pillarTitles = t.raw('pillars') as string[]
  return (
    <section className="landing-section-row landing-section-row--gold about-preview" style={{ marginBottom: '1.25rem' }}>
      <div className="landing-section-row-content">
        <VedicSectionHeader
          kicker={t('kicker')}
          title={t('title')}
          theme="gold"
        />
        <p className="landing-about-lead">
          {t('lead')}
        </p>
        <div className="landing-about-pillars">
          {PILLAR_ICONS.map((Icon, i) => (
            <div key={pillarTitles[i] ?? i} className="landing-premium-pillar landing-about-pillar">
              <div className="landing-premium-pillar-icon">
                <Icon size={22} strokeWidth={1.5} aria-hidden />
              </div>
              <span className="landing-premium-pillar-title">{pillarTitles[i] ?? ''}</span>
            </div>
          ))}
        </div>
        <p className="landing-about-meta">
          {t.rich('builtBy', { b: (chunks) => <strong>{chunks}</strong> })}
        </p>
        <p className="landing-about-meta">
          {textWithNameHighlight(t('thanks'))}
        </p>
        <Link
          href="/about"
          onClick={onCtaClick}
          className="btn btn-secondary"
          style={{ textDecoration: 'none', display: 'inline-flex' }}
        >
          {t('cta')}
        </Link>
      </div>
    </section>
  )
}
