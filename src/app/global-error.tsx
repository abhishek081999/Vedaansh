'use client'
// Last-resort boundary for crashes in the root layout itself. It replaces <html>,
// so no providers, fonts or translations are available: plain bilingual text only.

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error, { tags: { area: 'root-layout' } })
  }, [error])

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          padding: '2rem 1.5rem',
          background: '#121212',
          color: '#f0ecff',
          fontFamily: 'system-ui, -apple-system, "Noto Sans Devanagari", sans-serif',
          textAlign: 'center',
        }}
      >
        <h1 style={{ fontWeight: 400, fontSize: '1.8rem', margin: 0 }}>Something went wrong</h1>
        <p style={{ margin: 0, color: '#bbb5d8' }} lang="hi">कुछ गड़बड़ हो गई</p>
        <p style={{ margin: 0, color: '#7a7498', maxWidth: 420, lineHeight: 1.6 }}>
          Please reload the page. If it keeps happening, write to vedaanshlife@gmail.com.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={reset}
            style={{ padding: '0.6rem 1.5rem', background: '#c9a84c', color: '#111113', border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer' }}
          >
            Try again / फिर से प्रयास करें
          </button>
          {/* A plain anchor on purpose: the app router may be the thing that broke. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" style={{ padding: '0.6rem 1.5rem', color: '#bbb5d8', border: '1px solid #444', borderRadius: 8, textDecoration: 'none' }}>
            Home / होम
          </a>
        </div>
        {error.digest && <p style={{ fontSize: '0.72rem', color: '#7a7498', fontFamily: 'monospace' }}>Error ID: {error.digest}</p>}
      </body>
    </html>
  )
}
