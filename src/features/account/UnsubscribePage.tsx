'use client'
// Announcement unsubscribe. The link only opens this page; nothing
// changes until the person presses the button, so mail scanners that
// prefetch links cannot unsubscribe anyone.
import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { CheckCircle2, MailX, XCircle } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { apiFetch, ApiError } from '@/lib/query/api'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'

type Status = 'ready' | 'working' | 'done' | 'error'

function UnsubscribeContent() {
  const t = useTranslations('auth.unsubscribe')
  const params = useSearchParams()
  const u = params.get('u')
  const token = params.get('t')
  const hasLink = Boolean(u && token)

  const [status, setStatus] = useState<Status>(hasLink ? 'ready' : 'error')
  const [error, setError] = useState(() => (hasLink ? '' : t('invalid')))

  async function confirm() {
    if (!u || !token) return
    setStatus('working')
    try {
      await apiFetch(`/api/email/unsubscribe?${new URLSearchParams({ u, t: token })}`, { method: 'POST' })
      setStatus('done')
    } catch (e) {
      setStatus('error')
      setError(e instanceof ApiError && e.status === 400 ? t('invalid') : t('failed'))
    }
  }

  const title = status === 'done' ? t('doneTitle') : status === 'error' ? t('errorTitle') : t('title')
  const text = status === 'done' ? t('doneBody') : status === 'error' ? error : t('body')

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-page)', padding: '2rem' }}>
      <div className="card fade-up" style={{ maxWidth: 440, width: '100%', textAlign: 'center', padding: '3rem 2rem' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          {status === 'done' && <CheckCircle2 size={40} strokeWidth={1.5} color="var(--teal)" aria-hidden />}
          {status === 'error' && <XCircle size={40} strokeWidth={1.5} color="var(--rose)" aria-hidden />}
          {(status === 'ready' || status === 'working') && <MailX size={40} strokeWidth={1.5} color="var(--text-muted)" aria-hidden />}
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', marginBottom: '1rem', color: 'var(--text-primary)' }}>
          {title}
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.6 }}>{text}</p>
        {(status === 'ready' || status === 'working') ? (
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
            disabled={status === 'working'}
            onClick={() => void confirm()}
          >
            {status === 'working' ? t('working') : t('confirm')}
          </button>
        ) : (
          <Link href="/" className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
            {t('home')}
          </Link>
        )}
      </div>
    </div>
  )
}

export default function UnsubscribePage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}><VedaanshLoader /></div>}>
      <UnsubscribeContent />
    </Suspense>
  )
}
