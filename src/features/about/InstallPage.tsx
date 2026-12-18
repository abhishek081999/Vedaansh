'use client'

import { Link } from '@/i18n/navigation'
import { Download } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { PwaInstallGuide } from '@/components/ui/PwaInstallGuide'

export default function InstallPage() {
  const t = useTranslations('install')

  return (
    <div
      className="fade-up"
      style={{
        maxWidth: 720,
        margin: '0 auto',
        width: '100%',
        padding: 'clamp(1.25rem, 3vw, 2.5rem)',
      }}
    >
      <header style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
        <span className="badge badge-accent" style={{ marginBottom: '0.5rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Download size={14} strokeWidth={2} aria-hidden />
          {t('badge')}
        </span>
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(1.75rem, 5vw, 2.35rem)',
            fontWeight: 600,
            margin: '0.35rem 0 0.5rem',
            lineHeight: 1.15,
            color: 'var(--text-gold)',
          }}
        >
          {t('title')}
        </h1>
        <p
          style={{
            color: 'var(--text-muted)',
            margin: 0,
            fontSize: 'var(--text-base)',
            maxWidth: 420,
            marginInline: 'auto',
            lineHeight: 1.55,
          }}
        >
          {t('subtitle')}
        </p>
      </header>

      <section className="card" style={{ marginBottom: '1.5rem' }}>
        <PwaInstallGuide />
      </section>

      <div style={{ textAlign: 'center' }}>
        <Link href="/" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          {t('backHome')}
        </Link>
      </div>

      <div style={{ height: '2rem' }} />
    </div>
  )
}
