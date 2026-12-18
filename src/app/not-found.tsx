'use client'
import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import React from 'react'
import Image from 'next/image'

export default function NotFound() {
  const t = useTranslations('common.notFoundPage')
  return (
    <div style={{
      minHeight: '100dvh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '1.5rem',
      padding: '3rem 1.5rem',
      background: 'var(--bg-page, #121212)',
      textAlign: 'center',
    }}>
      <Image src="/veda-icon.png" alt="Vedaansh" width={64} height={64} style={{ opacity: 0.7 }} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <p style={{
          fontSize: 'var(--text-sm)',
          letterSpacing: 0,
          color: 'var(--gold, #c9a84c)',
          textTransform: 'none',
          margin: 0,
        }}>
          {t('eyebrow')}
        </p>
        <h1 style={{
          fontFamily: 'var(--font-display, "Newsreader", serif)',
          fontSize: 'clamp(1.8rem, 5vw, 2.8rem)',
          fontWeight: 400,
          color: 'var(--text-primary, #f0ecff)',
          margin: 0,
          lineHeight: 1.2,
        }}>
          {t('title')}
        </h1>
        <p style={{
          color: 'var(--text-muted, #7a7498)',
          fontSize: 'var(--text-base)',
          maxWidth: 400,
          margin: '0.25rem auto 0',
          lineHeight: 1.6,
        }}>
          {t('body')}
        </p>
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: '0.5rem' }}>
        <Link href="/?new=true" style={{
          padding: '0.6rem 1.5rem',
          background: 'var(--gold, #c9a84c)',
          color: 'var(--text-on-gold, #111113)',
          borderRadius: 8,
          fontWeight: 600,
          fontSize: 'var(--text-ui)',
          textDecoration: 'none',
          letterSpacing: 0,
        }}>
          {t('newChart')}
        </Link>
        <Link href="/panchang" style={{
          padding: '0.6rem 1.5rem',
          background: 'transparent',
          color: 'var(--text-secondary, #bbb5d8)',
          border: '1px solid var(--border, rgba(232,139,84,0.14))',
          borderRadius: 8,
          fontWeight: 500,
          fontSize: 'var(--text-ui)',
          textDecoration: 'none',
        }}>
          {t('panchang')}
        </Link>
      </div>

      <p style={{
        marginTop: '2rem',
        fontSize: 'var(--text-xs)',
        color: 'var(--text-muted, #7a7498)',
        letterSpacing: 0,
      }}>
        {t('mark')}
      </p>
    </div>
  )
}
