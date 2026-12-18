'use client'
// Region of the pricing page. Reads what it needs from usePricingPage().
import { Link } from '@/i18n/navigation'
import { amountText, TIER_STYLE, PLAN_KEYS } from './pricingShared'
import type { PaidPlan, PlanCopy } from './pricingShared'
import type { PricingPageState } from './usePricingPage'

/** The Free / Gold / Platinum plan cards with prices, features and the buy or current-plan button. */
export function PricingPlanCards({ s }: { s: PricingPageState }) {
  const { t, billing, checkoutLoading, checkoutError, failedPlan, verifyingPlan, pendingActivation, highlightPlan, appliedCoupon, currency, openHelp, symbol, planMinor, currentPlan, PLAN_RANK, handleSubscribe, renewablePlan, renewEndsLabel } = s
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem', width: '100%' }}>
          {PLAN_KEYS.map((key) => {
            const tier = TIER_STYLE[key]
            const { name, subtitle, badge, features } = t.raw(`plans.${key}`) as PlanCopy
            // Ending soon (or just ended): the card offers renewal instead of "Current plan".
            const isRenewal = renewablePlan === key
            const isCurrent = currentPlan === key && !isRenewal
            const paidKey = key === 'gold' || key === 'platinum' ? key : null
            // All amounts in the smallest unit of `currency` (paise or cents).
            const monthlyMinor = paidKey ? planMinor(paidKey, 'monthly') : 0
            const yearlyMinor = paidKey ? planMinor(paidKey, 'yearly') : 0
            const price = billing === 'yearly' ? yearlyMinor : monthlyMinor
            const isGold = key === 'gold'
            const planDiscount = paidKey && appliedCoupon?.discounts[paidKey]?.valid
              ? appliedCoupon.discounts[paidKey]
              : null
            const originalMonthlyMinor = billing === 'yearly' ? yearlyMinor / 12 : monthlyMinor
            const displayMonthlyMinor = planDiscount
              ? planDiscount.finalAmountPaise / (billing === 'yearly' ? 12 : 1)
              : originalMonthlyMinor
            const fmt = (minor: number) => `${symbol}${amountText(minor, currency)}`

            return (
              <div key={key} id={`plan-${key}`} style={{
                background: isGold ? 'var(--surface-1)' : 'var(--surface-1)',
                border: `1px solid ${isGold ? tier.border : 'var(--border)'}`,
                borderTop: `3px solid ${tier.color}`,
                borderRadius: 'var(--r-lg)',
                padding: '1.75rem',
                display: 'flex', flexDirection: 'column', gap: '1.25rem',
                position: 'relative',
                boxShadow: isGold ? '0 4px 24px color-mix(in oklab, var(--gold) 14%, transparent)' : 'none',
                outline: highlightPlan === key ? `2px solid ${tier.color}` : 'none',
                outlineOffset: 4,
                scrollMarginTop: '6rem',
              }}>
                {/* Popular badge */}
                {badge && (
                  <div style={{
                    position: 'absolute', top: -1, right: 20,
                    padding: '0.2rem 0.75rem',
                    background: tier.color, color: tier.onColor,
                    fontSize: 'var(--text-3xs)', fontWeight: 600, letterSpacing: 0,
                    textTransform: 'none', fontFamily: 'var(--font-display)',
                    borderRadius: '0 0 var(--r-sm) var(--r-sm)',
                  }}>
                    {badge}
                  </div>
                )}

                {/* Plan name */}
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 600, color: tier.color, marginBottom: 2 }}>
                    {name}
                  </div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', fontFamily: 'var(--font-display)' }}>
                    {subtitle}
                  </div>
                </div>

                {/* Price */}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem', minHeight: '3.5rem', flexWrap: 'wrap' }}>
                  {price === 0 ? (
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {t('price.free')}
                    </span>
                  ) : (
                    <>
                      {planDiscount && (
                        <span style={{ fontSize: 'var(--text-base)', color: 'var(--text-muted)', textDecoration: 'line-through', marginRight: '0.25rem' }}>
                          {fmt(originalMonthlyMinor)}
                        </span>
                      )}
                      <span style={{ fontSize: 'var(--text-base)', color: 'var(--text-muted)', alignSelf: 'flex-start', marginTop: 8 }}>{symbol}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '2.5rem', fontWeight: 600, color: planDiscount ? 'var(--teal)' : 'var(--text-primary)' }}>
                        {amountText(displayMonthlyMinor, currency)}
                      </span>
                      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', fontFamily: 'var(--font-display)' }}>
                        {t('price.perMonth')}
                      </span>
                    </>
                  )}
                </div>
                {planDiscount && price > 0 && (
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--teal)', fontFamily: 'var(--font-display)', marginTop: -8 }}>
                    {t('price.couponSave', {
                      amount: fmt(planDiscount.discountPaise),
                      period: billing === 'yearly' ? t('price.perYear') : t('price.perMonth'),
                    })}
                  </div>
                )}
                {billing === 'yearly' && price > 0 && !planDiscount && (
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--teal)', fontFamily: 'var(--font-display)', marginTop: -8 }}>
                    {key === 'platinum' || monthlyMinor * 12 <= yearlyMinor
                      ? t('price.yearlyBilled', { yearly: fmt(yearlyMinor), monthly: fmt(yearlyMinor / 12) })
                      : t('price.yearlySave', { yearly: fmt(yearlyMinor), amount: fmt(monthlyMinor * 12 - yearlyMinor) })}
                  </div>
                )}

                {/* CTA */}
                {isCurrent ? (
                  <div style={{
                    padding: '0.6rem 1rem', textAlign: 'center',
                    background: tier.bg, border: `1px solid ${tier.border}`,
                    borderRadius: 'var(--r-md)',
                    fontFamily: 'var(--font-display)', fontSize: 'var(--text-ui)',
                    fontWeight: 600, color: tier.color,
                  }}>
                    {t('cta.currentPlan')}
                  </div>
                ) : price === 0 ? (
                  <Link href="/" style={{
                    display: 'block', padding: '0.65rem 1rem', textAlign: 'center',
                    background: 'var(--surface-2)', border: '1px solid var(--border)',
                    borderRadius: 'var(--r-md)', textDecoration: 'none',
                    fontFamily: 'var(--font-display)', fontSize: 'var(--text-ui)',
                    fontWeight: 600, color: 'var(--text-secondary)',
                  }}>
                    {t('cta.getStarted')}
                  </Link>
                ) : PLAN_RANK[currentPlan] > PLAN_RANK[key] ? (
                  <div style={{
                    padding: '0.6rem 1rem', textAlign: 'center',
                    background: 'var(--surface-3)', border: '1px solid var(--border-soft)',
                    borderRadius: 'var(--r-md)',
                    fontFamily: 'var(--font-display)', fontSize: 'var(--text-ui)',
                    fontWeight: 600, color: 'var(--text-muted)',
                  }}>
                    {t('cta.included')}
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      className={tier.ctaClass}
                      onClick={() => handleSubscribe(key as PaidPlan)}
                      disabled={checkoutLoading === key || verifyingPlan === key || pendingActivation === key}
                      style={{
                        width: '100%', justifyContent: 'center', padding: '0.65rem 1rem',
                        fontSize: 'var(--text-ui)', fontWeight: 600,
                        cursor: checkoutLoading === key || verifyingPlan === key || pendingActivation === key ? 'not-allowed' : 'pointer',
                        opacity: checkoutLoading === key || verifyingPlan === key || pendingActivation === key ? 0.75 : 1,
                      }}
                    >
                      {verifyingPlan === key
                        ? t('cta.confirmingPayment')
                        : checkoutLoading === key
                        ? t('cta.openingCheckout')
                        : isRenewal
                        ? t('cta.renew', { name })
                        : t('cta.upgrade', { name })}
                    </button>
                    {isRenewal && renewEndsLabel && (
                      <div style={{ marginTop: '0.4rem', textAlign: 'center', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontFamily: 'var(--font-display)' }}>
                        {renewEndsLabel}
                      </div>
                    )}
                    {checkoutError && checkoutLoading === null && failedPlan === key && (
                      <div style={{
                        marginTop: '0.5rem', padding: '0.7rem 0.8rem', textAlign: 'center',
                        border: '1px solid var(--border)', borderRadius: 'var(--r-md)', background: 'var(--surface-2)',
                      }}>
                        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-danger)', margin: '0 0 0.5rem' }}>
                          {checkoutError}
                        </p>
                        <button
                          type="button"
                          onClick={() => openHelp(key as PaidPlan, 'checkout_failed', checkoutError)}
                          style={{
                            background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                            fontFamily: 'var(--font-display)', fontSize: 'var(--text-sm)', fontWeight: 600,
                            color: 'var(--text-gold)', textDecoration: 'underline',
                          }}
                        >
                          {t('cta.paymentHelp')}
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* Features */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', borderTop: '1px solid var(--border-soft)', paddingTop: '1rem' }}>
                  {features.map((f, i) => (
                    <div key={i} style={{
                      fontSize: 'var(--text-sm)',
                      fontFamily: 'var(--font-display)',
                      color: f.startsWith('—') ? 'var(--text-muted)' : 'var(--text-secondary)',
                      display: 'flex', gap: '0.35rem', alignItems: 'flex-start',
                    }}>
                      {f}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
    </>
  )
}
