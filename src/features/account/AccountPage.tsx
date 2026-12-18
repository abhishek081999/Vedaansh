'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/account/AccountPage.tsx
//  User account page with editable preferences (/account).
//  Data: src/features/account/queries.ts. State: useAccountPage.
// ─────────────────────────────────────────────────────────────
import { Link } from '@/i18n/navigation'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { Suspense } from 'react'
import { useAccountPage } from './useAccountPage'
import { AccountQuickActions } from './AccountQuickActions'
import { AccountProfileHero } from './AccountProfileHero'
import { AccountProfileTab } from './AccountProfileTab'
import { AccountBrandingTab } from './AccountBrandingTab'
import { AccountBirthTab } from './AccountBirthTab'
import { AccountPreferencesTab } from './AccountPreferencesTab'
import { AccountBillingTab } from './AccountBillingTab'

function AccountContent() {
  const s = useAccountPage()
  const { t, status, loading, saving, prefs, saveFailed, prefsDirty, upgradeMsg, setUpgradeMsg, activeTab, setActiveTab, accountTabs, savePreferences } = s


  if (status === 'loading' || loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spin-loader" style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--gold)' }} />
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)' }}>

     

      <main style={{ flex: 1, maxWidth: 860, width: '100%', margin: '0 auto', padding: 'clamp(1.5rem,4vw,3rem)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

        {/* Quick actions — top */}
        <AccountQuickActions s={s} />

        {/* Profile hero */}
        <AccountProfileHero s={s} />

        {/* Upgrade success banner */}
        {upgradeMsg && (
          <div style={{
            margin: '0 0 1rem', padding: '0.75rem 1rem',
            background: 'rgba(78,205,196,0.10)', border: '1px solid rgba(78,205,196,0.35)',
            borderRadius: 'var(--r-md)', color: 'var(--teal)',
            fontFamily: 'var(--font-display)', fontSize: 'var(--text-ui)', fontWeight: 600,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            animation: 'fadeIn 0.3s ease-out'
          }}>
            <span>{upgradeMsg}</span>
            <button
              onClick={() => setUpgradeMsg(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: 'var(--text-lg)', lineHeight: 1 }}
            >×</button>
          </div>
        )}

        {/* Tabbed account sections */}
        <section
          className="card"
          style={{
            padding: 0,
            overflow: 'hidden',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r-lg)',
            boxShadow: 'var(--shadow-card-sm)',
          }}
        >
          <div
            role="tablist"
            aria-label={t('hero.sectionsAria')}
            style={{
              display: 'flex',
              gap: '0.3rem',
              flexWrap: 'wrap',
              padding: '0.5rem 0.55rem',
              borderBottom: '1px solid var(--border-soft)',
              background: 'color-mix(in oklab, var(--surface-2) 72%, var(--surface-1) 28%)',
            }}
          >
            {accountTabs.map((tab) => {
              const selected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  id={`account-tab-${tab.id}`}
                  aria-controls={`account-panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    flex: '0 1 auto',
                    padding: '0.45rem 0.75rem',
                    borderRadius: 'var(--r-md)',
                    border: `1px solid ${selected ? 'rgba(201,168,76,0.35)' : 'transparent'}`,
                    background: selected ? 'rgba(201,168,76,0.10)' : 'transparent',
                    color: selected ? 'var(--text-gold)' : 'var(--text-secondary)',
                    fontWeight: selected ? 700 : 500,
                    fontSize: 'var(--text-xs)',
                    fontFamily: 'var(--font-display)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'background 0.15s, border-color 0.15s, color 0.15s',
                  }}
                >
                  {tab.icon && <span aria-hidden style={{ marginRight: 5 }}>{tab.icon}</span>}
                  {tab.label}
                </button>
              )
            })}
          </div>

          {prefsDirty && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
                padding: '0.55rem 1rem',
                borderBottom: '1px solid var(--border-soft)',
                background: 'rgba(201,168,76,0.07)',
              }}
            >
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', fontFamily: 'var(--font-display)' }}>
                {saveFailed ? (
                  <span role="alert" style={{ color: 'var(--danger)' }}>
                    {saveFailed === 'logo' ? t('dirty.logoInvalid') : t('dirty.failed')}
                  </span>
                ) : (
                  t('dirty.note')
                )}
              </span>
              <button
                type="button"
                onClick={savePreferences}
                disabled={saving}
                className="btn btn-primary btn-sm"
              >
                {saving ? t('dirty.saving') : t('dirty.save')}
              </button>
            </div>
          )}

          <div style={{ padding: '1.25rem 1.35rem 1.45rem' }}>
            <AccountProfileTab s={s} />

            <AccountBrandingTab s={s} />

            <AccountBirthTab s={s} />

            <AccountPreferencesTab s={s} />

            {activeTab === 'preferences' && !prefs && (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: 'var(--text-ui)' }}>{t('prefs.loading')}</div>
            )}

            <AccountBillingTab s={s} />
          </div>
        </section>

      </main>

      <footer style={{ padding: '1.5rem 2rem', textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-display)', fontSize: 'var(--text-sm)', borderTop: '1px solid var(--border-soft)' }}>
        Vedaansh · <span style={{ color: 'var(--text-gold)' }}>{t('footer.tagline')}</span> {t('footer.platform')}
        {' · '}
        <Link href="/support" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>{t('footer.support')}</Link>
        {' · '}
        <Link href="/privacy" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>{t('footer.privacy')}</Link>
      </footer>
    </div>
  )
}

export function AccountPage() {
  return (
    <Suspense fallback={
       <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
          <VedaanshLoader />
       </div>
    }>
      <AccountContent />
    </Suspense>
  )
}
