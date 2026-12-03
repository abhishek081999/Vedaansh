'use client'
// src/features/pricing/PricingPage.tsx — Subscription tiers (/pricing)
// State: usePricingPage. Regions: PricingCouponBox, PricingPlanCards, PricingFaq.
import { Link } from '@/i18n/navigation'
import { interactiveTransition } from '@/lib/ui/transitions'
import Image from 'next/image'
import { PaymentHelpRequest } from './PaymentHelpRequest'
import { guessCurrency } from './pricingShared'
import { usePricingPage } from './usePricingPage'
import { PricingCouponBox } from './PricingCouponBox'
import { PricingPlanCards } from './PricingPlanCards'
import { PricingFaq } from './PricingFaq'

export default function PricingPage() {
  const s = usePricingPage()
  const { t, billing, setBilling, checkoutError, failedPlan, internationalEnabled, currency, help, setHelp, openHelp, chooseCurrency } = s


  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)' }}>


      <main style={{ 
        flex: 1, 
        maxWidth: 1100, 
        width: '100%', 
        margin: '0 auto', 
        padding: 'clamp(1rem,4vw,2rem)', 
        display: 'flex', 
        flexDirection: 'column', 
        gap: 'clamp(1.25rem, 4vw, 2.25rem)', 
        alignItems: 'center' 
      }}>

        {/* Hero & Icon - Combined for compactness */}
        <div style={{ textAlign: 'center', maxWidth: 700, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Image src="/veda-icon.png" alt="Vedaansh" width={54} height={54} style={{ objectFit: 'contain', opacity: 0.8, marginBottom: '0.75rem' }} />
          
          <div style={{ 
            fontSize: '0.65rem', 
            fontWeight: 600, 
            letterSpacing: 0, 
            textTransform: 'none', 
            color: 'var(--text-gold)', 
            fontFamily: 'var(--font-display)', 
            marginBottom: '0.4rem',
            opacity: 0.9
          }}>
            {t('hero.kicker')}
          </div>
          
          <h1 style={{ 
            fontFamily: 'var(--font-display)', 
            fontSize: 'clamp(1.6rem,5vw,2.4rem)', 
            fontWeight: 600, 
            color: 'var(--text-primary)', 
            lineHeight: 1.05, 
            margin: '0 0 0.6rem 0',
            letterSpacing: '-0.02em'
          }}>
            {t('hero.title')}{' '}
            <span style={{ color: 'var(--text-gold)' }}>{t('hero.titleHighlight')}</span>
          </h1>
          
          <p style={{ 
            fontFamily: 'var(--font-display)', 
            fontSize: '0.92rem', 
            color: 'var(--text-secondary)', 
            lineHeight: 1.45, 
            margin: 0,
            maxWidth: '480px'
          }}>
            {t('hero.subtitle')}
          </p>
        </div>

        {/* Billing toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'var(--surface-2)', padding: '0.3rem', borderRadius: 99, border: '1px solid var(--border)' }}>
          {(['monthly', 'yearly'] as const).map(b => (
            <button key={b} onClick={() => setBilling(b)} style={{
              padding: '0.4rem 1.25rem', borderRadius: 99, cursor: 'pointer', border: 'none',
              fontFamily: 'var(--font-display)', fontSize: '0.85rem', fontWeight: billing === b ? 700 : 400,
              background: billing === b ? 'var(--surface-1)' : 'transparent',
              color: billing === b ? 'var(--text-primary)' : 'var(--text-muted)',
              boxShadow: billing === b ? 'var(--shadow-card)' : 'none',
              transition: interactiveTransition('0.15s'),
            }}>
              {t(`billing.${b}`)}
              {b === 'yearly' && (
                <span style={{ marginLeft: 6, fontSize: '0.68rem', color: 'var(--teal)', fontWeight: 600 }}>{t('billing.bestValue')}</span>
              )}
            </button>
          ))}
        </div>

        {internationalEnabled && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem', marginTop: '-0.5rem' }}>
            <div role="group" aria-label={t('currency.ariaLabel')} style={{ display: 'flex', gap: '0.25rem', background: 'var(--surface-2)', padding: '0.25rem', borderRadius: 99, border: '1px solid var(--border)' }}>
              {(['INR', 'USD'] as const).map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => chooseCurrency(c)}
                  aria-pressed={currency === c}
                  style={{
                    padding: '0.3rem 0.9rem', borderRadius: 99, cursor: 'pointer', border: 'none',
                    fontFamily: 'var(--font-display)', fontSize: '0.78rem', fontWeight: currency === c ? 700 : 400,
                    background: currency === c ? 'var(--surface-1)' : 'transparent',
                    color: currency === c ? 'var(--text-primary)' : 'var(--text-muted)',
                    boxShadow: currency === c ? 'var(--shadow-card)' : 'none',
                  }}
                >
                  {c === 'INR' ? t('currency.inr') : t('currency.usd')}
                </button>
              ))}
            </div>
            {currency === 'USD' && (
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-display)' }}>
                {t('currency.usdHint')}
              </span>
            )}
          </div>
        )}

        <PricingCouponBox s={s} />

        {/* Tier cards */}
        <PricingPlanCards s={s} />

        {/* Manual payment help */}
        <div style={{
          width: '100%', maxWidth: 680, padding: '1.1rem 1.25rem',
          border: '1px dashed var(--border)', borderRadius: 'var(--r-lg)',
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem',
        }}>
          <div style={{ fontFamily: 'var(--font-display)', minWidth: 0, flex: '1 1 260px' }}>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
              {t('cta.manualTitle')}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.5 }}>
              {t('cta.manualBody')}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => openHelp(failedPlan ?? 'gold', failedPlan ? 'checkout_failed' : 'international', failedPlan ? checkoutError : null)}
            style={{ whiteSpace: 'nowrap' }}
          >
            {t('cta.requestHelp')}
          </button>
        </div>

        {/* Trust signals */}
        <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          {[
            { icon: '', text: currency === 'USD' ? t('trust.secureUsd') : t('trust.secureInr') },
            { icon: <Image src="/veda-icon.png" alt="" width={16} height={16} style={{ objectFit: 'contain' }} />, text: t('trust.ephemeris') },
          ].map(({ icon, text }) => (
            <div key={text} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: 'var(--text-muted)', fontFamily: 'var(--font-display)' }}>
              {icon && <span>{icon}</span>} {text}
            </div>
          ))}
        </div>

        {/* FAQ */}
        <PricingFaq s={s} />

        {/* Bottom CTA */}
        <div style={{
          textAlign: 'center', padding: '2rem',
          background: 'color-mix(in oklab, var(--gold) 6%, var(--surface-1))',
          border: '1px solid var(--border)',
          borderRadius: 'var(--r-lg)', maxWidth: 540, width: '100%',
        }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            {t('bottom.title')}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontFamily: 'var(--font-display)', fontStyle: 'normal', marginBottom: '1.25rem' }}>
            {t('bottom.subtitle')}
          </div>
          <Link href="/" className="btn btn-primary" style={{ padding: '0.65rem 2rem' }}>
            {t('bottom.cta')}
          </Link>
        </div>

      </main>

      <PaymentHelpRequest
        open={help.open}
        onClose={() => setHelp(h => ({ ...h, open: false }))}
        defaultPlan={help.plan}
        defaultInterval={billing}
        defaultCurrency={currency === 'INR' && !internationalEnabled && guessCurrency() === 'USD' ? 'USD' : currency}
        reason={help.reason}
        failureNote={help.failureNote}
      />

      <footer style={{ padding: '1.5rem 2rem', textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-display)', fontSize: '0.8rem', borderTop: '1px solid var(--border-soft)' }}>
        <div style={{ marginBottom: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'center', alignItems: 'center' }}>
          <Link href="/terms" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>{t('footer.terms')}</Link>
          <span style={{ opacity: 0.4 }}>·</span>
          <Link href="/privacy" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>{t('footer.privacy')}</Link>
          <span style={{ opacity: 0.4 }}>·</span>
          <Link href="/refund" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>{t('footer.refunds')}</Link>
          <span style={{ opacity: 0.4 }}>·</span>
          <Link href="/support" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>{t('footer.support')}</Link>
        </div>
        Vedaansh · <span style={{ color: 'var(--text-gold)' }}>{t('footer.tagline')}</span> · {currency === 'USD' ? t('footer.pricesUsd') : t('footer.pricesInr')}
      </footer>
    </div>
  )
}
