'use client'
// Region of the account page. Reads what it needs from useAccountPage().
import { Link } from '@/i18n/navigation'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import type { AccountPageState } from './useAccountPage'

/** Billing tab: plan, renewal, data export and account deletion. */
export function AccountBillingTab({ s }: { s: AccountPageState }) {
  const { t, tag, user, hasPassword, billingInfo, billingLoading, cancelLoading, exportLoading, deletePhrase, setDeletePhrase, deletePassword, setDeletePassword, deleteLoading, deleteError, activeTab, cancelRenewal, downloadExport, deleteAccount } = s
  return (
    <>
      {activeTab === 'billing' && (
              <div role="tabpanel" id="account-panel-billing" aria-labelledby="account-tab-billing">
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '0 0 1.25rem', fontFamily: 'var(--font-display)' }}>
                  {t('billing.intro')}
                </p>

                <section
                  style={{
                    marginBottom: '1.25rem',
                    padding: '1rem',
                    borderRadius: 'var(--r-md)',
                    border: '1px solid var(--border-soft)',
                    background: 'color-mix(in oklab, var(--surface-2) 90%, var(--surface-1) 10%)',
                  }}
                >
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', margin: '0 0 0.65rem' }}>
                    {t('billing.subscription')}
                  </h3>
                  {billingLoading && !billingInfo ? (
                    <VedaanshLoader message={t('billing.loading')} size={28} />
                  ) : (
                    <>
                      <p style={{ margin: '0 0 0.5rem', fontSize: 'var(--text-ui)', color: 'var(--text-secondary)' }}>
                        {t('billing.currentPlan')}{' '}
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {(() => {
                            const planKey = (billingInfo?.plan ?? user?.plan ?? 'free') as string
                            return planKey === 'free' || planKey === 'gold' || planKey === 'platinum'
                              ? t(`plans.${planKey}`)
                              : planKey
                          })()}
                        </strong>
                        {(billingInfo?.planExpiresAt || user?.planExpiresAt) && billingInfo?.plan !== 'free' && user?.plan !== 'free' && (
                          <>
                            {' '}
                            {t('billing.accessUntil', {
                              date: new Date((billingInfo?.planExpiresAt ?? user?.planExpiresAt) as string).toLocaleDateString(tag, {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              }),
                            })}
                          </>
                        )}
                      </p>
                      {billingInfo?.subscription && (
                        <p style={{ margin: '0 0 0.75rem', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                          {billingInfo.subscription.interval === 'yearly' ? t('billing.annual') : t('billing.monthly')}{' '}
                          {billingInfo.subscription.plan} · ₹
                          {(billingInfo.subscription.amountPaise / 100).toLocaleString(tag)}
                          {billingInfo.subscription.cancelAtPeriodEnd ? (
                            <span style={{ color: 'var(--teal)', marginLeft: 8 }}>{t('billing.renewalCancelled')}</span>
                          ) : null}
                        </p>
                      )}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {user?.plan === 'free' ? (
                          <Link href="/pricing" className="btn btn-primary btn-sm">
                            {t('billing.viewPlans')}
                          </Link>
                        ) : billingInfo?.subscription && !billingInfo.subscription.cancelAtPeriodEnd ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={cancelLoading}
                            onClick={cancelRenewal}
                          >
                            {cancelLoading ? t('billing.cancelling') : t('billing.cancelRenewal')}
                          </button>
                        ) : null}
                        <Link href="/refund" className="btn btn-ghost btn-sm" style={{ textDecoration: 'none' }}>
                          {t('billing.refundPolicy')}
                        </Link>
                        <Link href="/support" className="btn btn-ghost btn-sm" style={{ textDecoration: 'none' }}>
                          {t('billing.support')}
                        </Link>
                      </div>
                      <p style={{ margin: '0.75rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                        {t('billing.cancelNote')}
                      </p>
                    </>
                  )}
                </section>

                <section
                  style={{
                    marginBottom: '1.25rem',
                    padding: '1rem',
                    borderRadius: 'var(--r-md)',
                    border: '1px solid var(--border-soft)',
                  }}
                >
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', margin: '0 0 0.5rem' }}>
                    {t('billing.downloadTitle')}
                  </h3>
                  <p style={{ margin: '0 0 0.75rem', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {t('billing.downloadBody')}
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={exportLoading}
                    onClick={downloadExport}
                  >
                    {exportLoading ? t('billing.preparing') : t('billing.downloadJson')}
                  </button>
                </section>

                <section
                  style={{
                    padding: '1rem',
                    borderRadius: 'var(--r-md)',
                    border: '1px solid rgba(224,123,142,0.28)',
                    background: 'rgba(224,123,142,0.05)',
                  }}
                >
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', margin: '0 0 0.5rem', color: 'var(--rose)' }}>
                    {t('billing.deleteTitle')}
                  </h3>
                  <p style={{ margin: '0 0 0.75rem', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {t('billing.deleteBody')}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxWidth: 360 }}>
                    <div>
                      <label className="field-label">{t('billing.deleteConfirmLabel')}</label>
                      <input
                        className="input"
                        value={deletePhrase}
                        onChange={(e) => setDeletePhrase(e.target.value)}
                        placeholder="DELETE"
                        autoComplete="off"
                        style={{ marginTop: '0.35rem', width: '100%' }}
                      />
                    </div>
                    {hasPassword && (
                      <div>
                        <label className="field-label">{t('billing.password')}</label>
                        <input
                          className="input"
                          type="password"
                          value={deletePassword}
                          onChange={(e) => setDeletePassword(e.target.value)}
                          autoComplete="current-password"
                          style={{ marginTop: '0.35rem', width: '100%' }}
                        />
                      </div>
                    )}
                    {deleteError && (
                      <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--rose)' }}>{deleteError}</p>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={deleteLoading || deletePhrase !== 'DELETE'}
                      onClick={deleteAccount}
                      style={{
                        alignSelf: 'flex-start',
                        background: 'rgba(224,123,142,0.15)',
                        border: '1px solid rgba(224,123,142,0.4)',
                        color: 'var(--rose)',
                      }}
                    >
                      {deleteLoading ? t('billing.deleting') : t('billing.deleteBtn')}
                    </button>
                  </div>
                  <p style={{ margin: '0.75rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    {t('billing.seeAlso')}{' '}
                    <Link href="/privacy" style={{ color: 'var(--gold)' }}>{t('billing.privacy')}</Link>
                  </p>
                </section>
              </div>
            )}
    </>
  )
}
