'use client'
// Region of the account page. Reads what it needs from useAccountPage().
import type { AccountPageState } from './useAccountPage'

/** Profile tab: name and email. */
export function AccountProfileTab({ s }: { s: AccountPageState }) {
  const { t, user, name, setName, setPrefsDirty, activeTab } = s
  return (
    <>
      {activeTab === 'profile' && (
              <div
                role="tabpanel"
                id="account-panel-profile"
                aria-labelledby="account-tab-profile"
              >
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '0 0 1rem', fontFamily: 'var(--font-display)' }}>
                  {t('profile.intro')}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', maxWidth: 480 }}>
                  <div>
                    <label className="field-label">{t('profile.displayName')}</label>
                    <input
                      className="input"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value)
                        setPrefsDirty(true)
                      }}
                      style={{ marginTop: '0.35rem', width: '100%' }}
                    />
                  </div>
                  <div>
                    <label className="field-label">{t('profile.email')}</label>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-ui)', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                      {user?.email}
                    </div>
                  </div>
                </div>
              </div>
            )}
    </>
  )
}
