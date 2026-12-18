'use client'
import { Link, useRouter } from '@/i18n/navigation'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { apiFetch, ApiError } from '@/lib/query/api'
import { track } from '@/lib/monitoring/analytics'

import { Suspense } from 'react'
import { CheckCircle2, Loader2, XCircle } from 'lucide-react'

function VerifyEmailContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const t = useTranslations('auth.verify')

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState(() => t('loadingMessage'))

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage(t('missingToken'))
      return
    }

    async function verify() {
      try {
        await apiFetch(`/api/auth/verify-email?token=${token}`)
        setStatus('success')
        track('email_verified')
        setMessage(t('successMessage'))
        setTimeout(() => router.push('/login'), 3000)
      } catch (e) {
        setStatus('error')
        setMessage(e instanceof ApiError ? e.message || t('failed') : t('network'))
      }
    }

    verify()
  }, [token, router, t])

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-page)',
        padding: '2rem',
      }}
    >
      <div className="card fade-up" style={{ maxWidth: 420, width: '100%', textAlign: 'center', padding: '3rem 2rem' }}>
        <div style={{ fontSize: '3.5rem', marginBottom: '1.5rem' }}>
          {status === 'loading' && <Loader2 size={40} strokeWidth={1.5} color="var(--text-muted)" aria-hidden />}
          {status === 'success' && <CheckCircle2 size={40} strokeWidth={1.5} color="var(--teal)" aria-hidden />}
          {status === 'error' && <XCircle size={40} strokeWidth={1.5} color="var(--rose)" aria-hidden />}
        </div>

        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--text-3xl)',
            marginBottom: '1rem',
            color: 'var(--text-primary)',
          }}
        >
          {status === 'loading' ? t('loadingTitle') : status === 'success' ? t('successTitle') : t('errorTitle')}
        </h1>

        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.6 }}>{message}</p>

        {status !== 'loading' && (
          <Link href="/login" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
            {t('continue')}
          </Link>
        )}
      </div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
          <VedaanshLoader />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  )
}
