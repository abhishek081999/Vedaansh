'use client'
// Region of the account page. Reads what it needs from useAccountPage().
import type { AccountPageState } from './useAccountPage'

/** Branding tab (Platinum): brand name and logo for exports. */
export function AccountBrandingTab({ s }: { s: AccountPageState }) {
  const { t, user, brandName, setBrandName, brandLogo, setBrandLogo, setPrefsDirty, activeTab } = s
  return (
    <>
      {activeTab === 'branding' && user?.plan === 'platinum' && (
              <div
                role="tabpanel"
                id="account-panel-branding"
                aria-labelledby="account-tab-branding"
                style={{
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--gold-soft)',
                  background: 'linear-gradient(135deg, var(--surface-1), rgba(201,168,76,0.04))',
                  padding: '1rem 1rem 1.1rem',
                }}
              >
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--gold)', margin: '0 0 1rem', fontFamily: 'var(--font-display)', fontWeight: 600 }}>
                  {t('branding.intro')}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', maxWidth: 480 }}>
                  <div>
                    <label className="field-label">{t('branding.name')}</label>
                    <input
                      className="input"
                      value={brandName}
                      onChange={(e) => {
                        setBrandName(e.target.value)
                        setPrefsDirty(true)
                      }}
                      placeholder={t('branding.namePh')}
                      style={{ marginTop: '0.35rem', width: '100%' }}
                    />
                    <p style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      {t('branding.nameHint')}
                    </p>
                  </div>
                  <div>
                    <label className="field-label">{t('branding.logo')}</label>
                    <input
                      className="input"
                      value={brandLogo}
                      onChange={(e) => {
                        setBrandLogo(e.target.value)
                        setPrefsDirty(true)
                      }}
                      placeholder={t('branding.logoPh')}
                      style={{ marginTop: '0.35rem', width: '100%' }}
                    />
                    <p style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      {t('branding.logoHint')}
                    </p>
                  </div>
                </div>
              </div>
            )}
    </>
  )
}
