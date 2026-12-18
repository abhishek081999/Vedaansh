'use client'

import { apiFetch } from '@/lib/query/api'
import { Link } from '@/i18n/navigation'
import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Alert, Card, Field } from '@/components/ui/primitives'

export default function ForgotPasswordPage() {
  const t = useTranslations('auth.forgot')
  const tShared = useTranslations('auth.shared')

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      await apiFetch('/api/auth/forgot-password', { method: 'POST', json: { email } })
      setSent(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : tShared('tryAgain'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fade-up" style={{ width: '100%', maxWidth: 420 }}>
      <Card padding="2.5rem 2rem">
        {sent ? (
          <div className="fade-up" style={{ textAlign: 'center' }} role="status" aria-live="polite">
            <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: '0.6rem' }}>{t('sentTitle')}</h1>
            <p style={{ fontSize: 'var(--text-ui)', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '2rem' }}>
              {t.rich('sentBody', {
                email,
                b: (chunks) => <strong>{chunks}</strong>,
              })}
            </p>
            <Link href="/login" className="btn btn-ghost" style={{ fontSize: 'var(--text-ui)', display: 'inline-flex' }}>
              {t('backSignIn')}
            </Link>
          </div>
        ) : (
          <>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <h1 style={{ fontSize: 'var(--text-3xl)', marginBottom: '0.5rem' }}>{t('title')}</h1>
              <p style={{ fontSize: 'var(--text-ui)', color: 'var(--text-muted)', lineHeight: 1.5 }}>{t('subtitle')}</p>
            </div>

            {error ? <Alert style={{ marginBottom: '1.5rem' }}>{error}</Alert> : null}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <Field
                label={tShared('email')}
                id="forgot-email"
                type="email"
                required
                placeholder={tShared('emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                autoFocus
              />

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ width: '100%', justifyContent: 'center', marginTop: '0.25rem' }}
              >
                {loading ? t('submitting') : t('submit')}
              </button>
            </form>

            <p style={{ textAlign: 'center', fontSize: 'var(--text-sm)', marginTop: '1.75rem', color: 'var(--text-muted)' }}>
              {t('remembered')}{' '}
              <Link href="/login" style={{ color: 'var(--gold)', fontWeight: 600, textDecoration: 'none' }}>
                {tShared('signIn')}
              </Link>
            </p>
          </>
        )}
      </Card>
    </div>
  )
}
