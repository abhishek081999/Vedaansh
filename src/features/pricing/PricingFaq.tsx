'use client'
// Region of the pricing page. Reads what it needs from usePricingPage().
import type { PricingPageState } from './usePricingPage'

/** Pricing FAQ. */
export function PricingFaq({ s }: { s: PricingPageState }) {
  const { t, openFaq, setOpenFaq, faqItems } = s
  return (
    <>
      <div style={{ width: '100%', maxWidth: 680 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 600, color: 'var(--text-primary)', textAlign: 'center', marginBottom: '1.5rem' }}>
            {t('faq.title')}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {faqItems.map(({ q, a }, i) => (
              <div key={i} style={{ border: '1px solid var(--border)', borderRadius: 'var(--r-md)', overflow: 'hidden' }}>
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  style={{
                    width: '100%', padding: '0.9rem 1.1rem',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    background: 'var(--surface-1)', border: 'none', cursor: 'pointer',
                    fontFamily: 'var(--font-display)', fontSize: 'var(--text-ui)',
                    fontWeight: 600, color: 'var(--text-primary)', textAlign: 'left',
                  }}
                >
                  {q}
                  <span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', flexShrink: 0, marginLeft: 8 }}>
                    {openFaq === i ? '▲' : '▼'}
                  </span>
                </button>
                {openFaq === i && (
                  <div style={{
                    padding: '0.9rem 1.1rem',
                    background: 'var(--surface-2)',
                    fontFamily: 'var(--font-display)', fontSize: 'var(--text-sm)',
                    color: 'var(--text-secondary)', lineHeight: 1.65,
                    borderTop: '1px solid var(--border-soft)',
                  }}>
                    {a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
    </>
  )
}
