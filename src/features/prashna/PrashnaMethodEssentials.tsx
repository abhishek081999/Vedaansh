'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaMethodEssentials.tsx
//  Prashna Essentials → Method: how to approach a praśna chart.
// ─────────────────────────────────────────────────────────────

import { useMemo } from 'react'
import { useLang } from '@/i18n/useLang'
import { methodEssentials, type MethodTone } from '@/lib/engine/prashnaMethodEssentials'

const TONE: Record<MethodTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }

export function PrashnaMethodEssentials() {
  const { lang } = useLang()
  const sections = useMemo(() => methodEssentials(lang), [lang])
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
      {sections.map(s => (
        <section key={s.id} aria-labelledby={`method-${s.id}`} style={{ padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          <h3 id={`method-${s.id}`} style={{ margin: 0, fontSize: 'var(--text-ui)', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }}>{s.title}</h3>
          {s.intro && <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{s.intro}</p>}
          {s.rows && (
            <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'minmax(84px, max-content) 1fr', gap: '0.35rem 0.7rem', fontSize: 'var(--text-xs)', lineHeight: 1.5 }}>
              {s.rows.map(r => (
                <div key={r.term} style={{ display: 'contents' }}>
                  <dt style={{ fontWeight: 600, color: r.tone ? TONE[r.tone] : 'var(--text-primary)' }}>{r.term}</dt>
                  <dd style={{ margin: 0, color: 'var(--text-secondary)' }}>{r.text}</dd>
                </div>
              ))}
            </dl>
          )}
          {s.points && (
            <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
              {s.points.map(p => <li key={p}>{p}</li>)}
            </ul>
          )}
        </section>
      ))}
    </div>
  )
}
