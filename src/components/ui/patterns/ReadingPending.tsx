'use client'
// Placeholder while a server-built reading (/api/readings/*) loads, or its error.

import { useTranslations } from 'next-intl'

export function ReadingPending({ error }: { error?: string | null }) {
  const t = useTranslations('common.actions')
  return (
    <div
      role={error ? 'alert' : 'status'}
      style={{ padding: '1.25rem', fontSize: 'var(--text-sm)', color: error ? 'var(--rose)' : 'var(--text-muted)' }}
    >
      {error ?? t('loading')}
    </div>
  )
}
