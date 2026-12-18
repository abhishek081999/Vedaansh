'use client'
// Region of the account page. Reads what it needs from useAccountPage().
import { signOut } from 'next-auth/react'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { QuickActionTile } from './accountShared'
import type { AccountPageState } from './useAccountPage'

/** Quick links at the top of the account page. */
export function AccountQuickActions({ s }: { s: AccountPageState }) {
  const { t, quickLinks } = s
  return (
    <>
      <section
          style={{
            background: 'linear-gradient(145deg, color-mix(in oklab, var(--surface-1) 88%, var(--gold-faint) 12%), var(--surface-1))',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r-lg)',
            padding: '1rem 1.15rem 1.1rem',
            boxShadow: 'var(--shadow-card-sm)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '1rem',
              flexWrap: 'wrap',
              marginBottom: '0.9rem',
            }}
          >
            <div>
              <div
                className="label-caps"
                style={{
                  fontSize: 'var(--text-3xs)',
                  letterSpacing: 0,
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  marginBottom: '0.25rem',
                }}
              >
                {t('quick.title')}
              </div>
              <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', fontFamily: 'var(--font-display)' }}>
                {t('quick.subtitle')}
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }}>{t('quick.theme')}</span>
              <ThemeToggle />
            </div>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(152px, 1fr))',
              gap: '0.55rem',
            }}
          >
            {quickLinks.map((q) => (
              <QuickActionTile key={q.href ?? q.label} href={q.href} icon={q.icon} label={q.label} sub={q.sub} />
            ))}
            <QuickActionTile
              icon="⎋"
              label={t('quick.logout')}
              sub={t('quick.logoutSub')}
              danger
              onClick={() => signOut({ callbackUrl: '/' })}
            />
          </div>
        </section>
    </>
  )
}
