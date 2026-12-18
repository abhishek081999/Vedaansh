'use client'
// Region of the account page. Reads what it needs from useAccountPage().
import { Link } from '@/i18n/navigation'
import type { AccountPageState } from './useAccountPage'

/** Avatar, name, email and current plan. */
export function AccountProfileHero({ s }: { s: AccountPageState }) {
  const { t, tag, user, initials } = s
  return (
    <>
      <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1.25rem',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            padding: '1rem 1.15rem',
            background: 'var(--surface-1)',
            border: '1px solid var(--border-soft)',
            borderRadius: 'var(--r-lg)',
            boxShadow: 'var(--shadow-card-sm)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem' }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                flexShrink: 0,
                background: 'linear-gradient(135deg, rgba(201,168,76,0.28), rgba(139,124,246,0.22))',
                border: '2px solid var(--border-bright)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-2xl)',
                fontWeight: 600,
                color: 'var(--text-gold)',
              }}
            >
              {initials}
            </div>
            <div>
              <h1
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(1.25rem,3.5vw,1.75rem)',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  margin: '0 0 0.2rem 0',
                }}
              >
                {user?.name ?? t('hero.fallbackName')}
              </h1>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{user?.email}</div>
            </div>
          </div>

          <section
            style={{
              background: 'color-mix(in oklab, var(--surface-2) 85%, var(--surface-1) 15%)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-md)',
              padding: '0.65rem 0.9rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.3rem',
              minWidth: 200,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }}>{t('hero.plan')}</span>
              <span
                style={{
                  padding: '0.12rem 0.45rem',
                  borderRadius: 6,
                  background: user?.plan === 'free' ? 'var(--surface-3)' : 'rgba(201,168,76,0.12)',
                  border: `1px solid ${user?.plan === 'free' ? 'var(--border)' : 'rgba(201,168,76,0.30)'}`,
                  fontSize: 'var(--text-3xs)',
                  fontWeight: 600,
                  letterSpacing: 0,
                  textTransform: 'none',
                  color: user?.plan === 'free' ? 'var(--text-secondary)' : 'var(--text-gold)',
                  fontFamily: 'var(--font-display)',
                }}
              >
                {user?.plan === 'free' ? t('plans.free') : user?.plan === 'gold' ? t('plans.gold') : user?.plan === 'platinum' ? t('plans.platinum') : user?.plan}
              </span>
            </div>
            {user?.plan !== 'free' && user?.planExpiresAt && (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontFamily: 'var(--font-display)' }}>
                {t('hero.renews', {
                  date: new Date(user.planExpiresAt).toLocaleDateString(tag, { day: 'numeric', month: 'short', year: 'numeric' }),
                })}
              </div>
            )}
            {user?.plan === 'free' && (
              <Link href="/pricing" style={{ fontSize: 'var(--text-xs)', color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>
                {t('hero.upgradeGold')}
              </Link>
            )}
          </section>
        </div>
    </>
  )
}
