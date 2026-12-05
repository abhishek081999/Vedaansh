'use client'
// src/features/pricing/PricingPage.tsx — Subscription tiers (/pricing)
// State: usePricingPage. Regions: PricingCouponBox, PricingPlanCards, PricingFaq.
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/ui/cn'
import Image from 'next/image'
import { PaymentHelpRequest } from './PaymentHelpRequest'
import { guessCurrency } from './pricingShared'
import { usePricingPage } from './usePricingPage'
import { PricingCouponBox } from './PricingCouponBox'
import { PricingPlanCards } from './PricingPlanCards'
import { PricingFaq } from './PricingFaq'
import css from './PricingPage.module.css'

export default function PricingPage() {
  const s = usePricingPage()
  const { t, billing, setBilling, checkoutError, failedPlan, internationalEnabled, currency, help, setHelp, openHelp, chooseCurrency } = s


  return (
    <div className={css.root}>


      <main className={css.main}>

        {/* Hero & Icon - Combined for compactness */}
        <div className={css.hero}>
          <Image src="/veda-icon.png" alt="Vedaansh" width={54} height={54} className={css.heroIcon} />
          
          <div className={css.kicker}>
            {t('hero.kicker')}
          </div>
          
          <h1 className={css.title}>
            {t('hero.title')}{' '}
            <span className={css.titleGold}>{t('hero.titleHighlight')}</span>
          </h1>
          
          <p className={css.subtitle}>
            {t('hero.subtitle')}
          </p>
        </div>

        {/* Billing toggle */}
        <div className={css.billingToggle}>
          {(['monthly', 'yearly'] as const).map(b => (
            <button
              key={b}
              onClick={() => setBilling(b)}
              className={cn(css.billingBtn, billing === b && css.on)}
            >
              {t(`billing.${b}`)}
              {b === 'yearly' && (
                <span className={css.bestValue}>{t('billing.bestValue')}</span>
              )}
            </button>
          ))}
        </div>

        {internationalEnabled && (
          <div className={css.currencyWrap}>
            <div role="group" aria-label={t('currency.ariaLabel')} className={css.currencyToggle}>
              {(['INR', 'USD'] as const).map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => chooseCurrency(c)}
                  aria-pressed={currency === c}
                  className={cn(css.currencyBtn, currency === c && css.on)}
                >
                  {c === 'INR' ? t('currency.inr') : t('currency.usd')}
                </button>
              ))}
            </div>
            {currency === 'USD' && (
              <span className={css.currencyHint}>
                {t('currency.usdHint')}
              </span>
            )}
          </div>
        )}

        <PricingCouponBox s={s} />

        {/* Tier cards */}
        <PricingPlanCards s={s} />

        {/* Manual payment help */}
        <div className={css.manualHelp}>
          <div className={css.manualCopy}>
            <div className={css.manualTitle}>
              {t('cta.manualTitle')}
            </div>
            <div className={css.manualBody}>
              {t('cta.manualBody')}
            </div>
          </div>
          <button
            type="button"
            className={cn('btn', 'btn-secondary', css.helpBtn)}
            onClick={() => openHelp(failedPlan ?? 'gold', failedPlan ? 'checkout_failed' : 'international', failedPlan ? checkoutError : null)}
          >
            {t('cta.requestHelp')}
          </button>
        </div>

        {/* Trust signals */}
        <div className={css.trustRow}>
          {[
            { icon: '', text: currency === 'USD' ? t('trust.secureUsd') : t('trust.secureInr') },
            { icon: <Image src="/veda-icon.png" alt="" width={16} height={16} className={css.trustIcon} />, text: t('trust.ephemeris') },
          ].map(({ icon, text }) => (
            <div key={text} className={css.trustItem}>
              {icon && <span>{icon}</span>} {text}
            </div>
          ))}
        </div>

        {/* FAQ */}
        <PricingFaq s={s} />

        {/* Bottom CTA */}
        <div className={css.bottomCta}>
          <div className={css.bottomTitle}>
            {t('bottom.title')}
          </div>
          <div className={css.bottomSubtitle}>
            {t('bottom.subtitle')}
          </div>
          <Link href="/" className={cn('btn', 'btn-primary', css.bottomBtn)}>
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

      <footer className={css.footer}>
        <div className={css.footerLinks}>
          <Link href="/terms" className={css.footerLink}>{t('footer.terms')}</Link>
          <span className={css.footerDot}>·</span>
          <Link href="/privacy" className={css.footerLink}>{t('footer.privacy')}</Link>
          <span className={css.footerDot}>·</span>
          <Link href="/refund" className={css.footerLink}>{t('footer.refunds')}</Link>
          <span className={css.footerDot}>·</span>
          <Link href="/support" className={css.footerLink}>{t('footer.support')}</Link>
        </div>
        Vedaansh · <span className={css.footerGold}>{t('footer.tagline')}</span> · {currency === 'USD' ? t('footer.pricesUsd') : t('footer.pricesInr')}
      </footer>
    </div>
  )
}
