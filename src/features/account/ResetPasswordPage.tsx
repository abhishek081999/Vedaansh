'use client'
import { apiFetch } from '@/lib/query/api'
// ─────────────────────────────────────────────────────────────
//  src/features/account/ResetPasswordPage.tsx
//  Reset Password page — uses token from URL to set new password
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { cn } from '@/lib/ui/cn'
import css from './ResetPasswordPage.module.css'

const STRENGTH_LABEL = ['tooShort', 'weak', 'good', 'strong'] as const
const STRENGTH_CLASS = [css.s1, css.s2, css.s3, css.s4]

/** 1 = too short … 4 = strong. */
function passwordStrength(password: string): 1 | 2 | 3 | 4 {
  if (password.length >= 12 && /[A-Z]/.test(password) && /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password)) return 4
  if (password.length >= 10 && /[A-Z]/.test(password) && /[0-9]/.test(password)) return 3
  if (password.length >= 8) return 2
  return 1
}

function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token') ?? ''

  const t = useTranslations('auth.reset')
  const tForgot = useTranslations('auth.forgot')
  const tShared = useTranslations('auth.shared')

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const strength = passwordStrength(password)

  if (!token) {
    return (
      <div className={css.center}>
        <h1 className={css.invalidTitle}>{t('invalidTitle')}</h1>
        <p className={css.invalidBody}>{t('invalidBody')}</p>
        <Link href="/forgot" className={cn('btn btn-primary', css.inlineBtn)}>
          {t('requestNew')}
        </Link>
      </div>
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) {
      setError(t('errors.mismatch'))
      return
    }
    setLoading(true)
    setError(null)

    try {
      await apiFetch('/api/auth/reset-password', { method: 'POST', json: { token, password } })
      setSuccess(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : tShared('tryAgain'))
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className={cn('fade-up', css.center)}>
        <h1 className={css.successTitle}>{t('successTitle')}</h1>
        <p className={css.successBody}>
          {t('successBody')}
        </p>
        <Link
          href="/login"
          className={cn('btn btn-primary', css.inlineBtn, css.centered)}
        >
          {t('signInNow')}
        </Link>
      </div>
    )
  }

  return (
    <>
      <div className={css.head}>
        <h1 className={css.title}>{t('title')}</h1>
        <p className={css.subtitle}>{t('subtitle')}</p>
      </div>

      {error && (
        <div className={css.error}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className={css.form}>
        <div>
          <label className="field-label">{t('newPassword')}</label>
          <div className={css.pwWrap}>
            <input
              id="reset-password"
              type={showPw ? 'text' : 'password'}
              className={cn('input', css.pwInput)}
              required
              placeholder={t('passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? t('hide') : t('show')}
              className={css.toggle}
            >
              {showPw ? t('hide') : t('show')}
            </button>
          </div>
        </div>

        <div>
          <label className="field-label">{t('confirmPassword')}</label>
          <input
            id="reset-confirm"
            type={showPw ? 'text' : 'password'}
            className="input"
            required
            placeholder={t('passwordPlaceholder')}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
          />
        </div>

        {/* Password strength hint */}
        {password.length > 0 && (
          <div className={cn(css.meter, STRENGTH_CLASS[strength - 1])}>
            {[1, 2, 3, 4].map((level) => (
              <div key={level} className={cn(css.bar, level <= strength && css.on)} />
            ))}
            <span className={css.meterLabel}>
              {t(`strength.${STRENGTH_LABEL[strength - 1]}`)}
            </span>
          </div>
        )}

        <button
          id="reset-submit"
          type="submit"
          disabled={loading || password.length < 8}
          className={cn('btn btn-primary', css.submit)}
        >
          {loading ? t('submitting') : t('submit')}
        </button>
      </form>

      <p className={css.back}>
        <Link href="/login" className={css.backLink}>
          {tForgot('backSignIn')}
        </Link>
      </p>
    </>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className={css.page}>
      {/* ── Ambient orb ──────────────────────────────────────── */}
      <div aria-hidden className={css.orbLayer}>
        <div className={css.orb} />
      </div>

      {/* ── Main ─────────────────────────────────────────────── */}
      <main className={css.main}>
        <div className={cn('fade-up', css.wrap)}>
          <div className={cn('card', css.card)}>
            <Suspense
              fallback={
                <div className={css.fallback}>
                  <VedaanshLoader />
                </div>
              }
            >
              <ResetPasswordForm />
            </Suspense>
          </div>
        </div>
      </main>

      <footer className={css.footer}>
        Jyotisha · The Eye of the Vedas
      </footer>
    </div>
  )
}
