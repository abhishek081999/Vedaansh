'use client'
// Region of the pricing page. Reads what it needs from usePricingPage().
import type { PricingPageState } from './usePricingPage'

/** Coupon code box: input, apply / remove and the applied-coupon note. */
export function PricingCouponBox({ s }: { s: PricingPageState }) {
  const { t, couponCode, setCouponCode, appliedCoupon, setAppliedCoupon, couponLoading, couponMessage, setCouponMessage, applyCoupon, removeCoupon } = s
  return (
    <>
      <div style={{ width: '100%', maxWidth: 480, display: 'grid', gap: '0.5rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              value={couponCode}
              onChange={(e) => {
                setCouponCode(e.target.value.toUpperCase())
                if (appliedCoupon) setAppliedCoupon(null)
                setCouponMessage(null)
              }}
              onKeyDown={(e) => { if (e.key === 'Enter') void applyCoupon() }}
              placeholder={t('coupon.placeholder')}
              disabled={couponLoading}
              style={{
                flex: 1,
                border: `1px solid ${appliedCoupon ? 'var(--teal)' : 'var(--border)'}`,
                borderRadius: 'var(--r-md)',
                background: 'var(--surface-1)',
                color: 'var(--text-primary)',
                padding: '0.7rem 0.9rem',
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-ui)',
              }}
            />
            {appliedCoupon ? (
              <button
                type="button"
                onClick={removeCoupon}
                style={{
                  padding: '0.7rem 1rem',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--border)',
                  background: 'var(--surface-2)',
                  color: 'var(--text-secondary)',
                  fontFamily: 'var(--font-display)',
                  fontSize: 'var(--text-ui)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {t('coupon.remove')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void applyCoupon()}
                disabled={couponLoading || !couponCode.trim()}
                style={{
                  padding: '0.7rem 1.1rem',
                  borderRadius: 'var(--r-md)',
                  border: 'none',
                  background: 'var(--gold)',
                  color: 'var(--text-on-gold)',
                  fontFamily: 'var(--font-display)',
                  fontSize: 'var(--text-ui)',
                  fontWeight: 600,
                  cursor: couponLoading || !couponCode.trim() ? 'not-allowed' : 'pointer',
                  opacity: couponLoading || !couponCode.trim() ? 0.65 : 1,
                  whiteSpace: 'nowrap',
                }}
              >
                {couponLoading ? t('coupon.applying') : t('coupon.apply')}
              </button>
            )}
          </div>
          {couponMessage && (
            <p style={{
              margin: 0,
              fontSize: 'var(--text-xs)',
              fontFamily: 'var(--font-display)',
              color: couponMessage.type === 'success' ? 'var(--teal)' : 'var(--text-danger)',
            }}>
              {couponMessage.text}
            </p>
          )}
          {appliedCoupon?.description && (
            <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontFamily: 'var(--font-display)' }}>
              {appliedCoupon.description}
            </p>
          )}
        </div>
    </>
  )
}
