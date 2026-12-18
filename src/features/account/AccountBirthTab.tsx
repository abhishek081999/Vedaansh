'use client'
// Region of the account page. Reads what it needs from useAccountPage().
import { Link } from '@/i18n/navigation'
import type { AccountPageState } from './useAccountPage'

/** Birth tab: the personal chart. */
export function AccountBirthTab({ s }: { s: AccountPageState }) {
  const { t, personalChart, activeTab } = s
  return (
    <>
      {activeTab === 'birth' && (
              <div role="tabpanel" id="account-panel-birth" aria-labelledby="account-tab-birth">
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '0 0 1rem', fontFamily: 'var(--font-display)' }}>
                  {t('birth.intro')}
                </p>
                {personalChart ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: 440 }}>
                    <div
                      style={{
                        padding: '0.85rem',
                        background: 'rgba(201,168,76,0.06)',
                        borderRadius: 'var(--r-md)',
                        border: '1px solid rgba(201,168,76,0.15)',
                      }}
                    >
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                        {personalChart.name}
                      </div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {personalChart.birthDate} · {personalChart.birthTime.slice(0, 5)}
                      </div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 2 }}>{personalChart.birthPlace}</div>
                    </div>
                    <Link
                      href={`/?name=${encodeURIComponent(personalChart.name)}&birthDate=${personalChart.birthDate}&birthTime=${personalChart.birthTime}&birthPlace=${encodeURIComponent(personalChart.birthPlace)}&lat=${personalChart.latitude}&lng=${personalChart.longitude}&tz=${encodeURIComponent(personalChart.timezone)}`}
                      className="btn btn-primary btn-sm"
                      style={{ justifyContent: 'center', textAlign: 'center', alignSelf: 'flex-start' }}
                    >
                      {t('birth.open')}
                    </Link>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '1.25rem 0.5rem' }}>
                    <p style={{ fontSize: 'var(--text-ui)', color: 'var(--text-muted)', fontStyle: 'normal', marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>
                      {t('birth.empty')}
                    </p>
                    <Link href="/" className="btn btn-ghost btn-sm">
                      {t('birth.set')}
                    </Link>
                  </div>
                )}
              </div>
            )}
    </>
  )
}
