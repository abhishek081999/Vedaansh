'use client'
// Contains a crash to one panel or workspace instead of replacing the whole page.
// Resets automatically when any value in `resetKeys` changes (e.g. the active tab).

import React from 'react'
import { useTranslations } from 'next-intl'
import { AlertTriangle } from 'lucide-react'
import { reportError } from '@/lib/monitoring/reportError'

interface Props {
  /** Feature area for the Sentry tag, e.g. "chart". */
  area: string
  resetKeys?: readonly unknown[]
  children: React.ReactNode
}

interface State {
  error: Error | null
  eventId?: string
}

export class PanelErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    const eventId = reportError(error, { area: this.props.area, componentStack: info.componentStack })
    this.setState({ eventId })
  }

  componentDidUpdate(prev: Props) {
    if (!this.state.error) return
    const a = prev.resetKeys ?? []
    const b = this.props.resetKeys ?? []
    if (a.length !== b.length || a.some((v, i) => !Object.is(v, b[i]))) {
      this.setState({ error: null, eventId: undefined })
    }
  }

  private reset = () => this.setState({ error: null, eventId: undefined })

  render() {
    if (!this.state.error) return this.props.children
    return <PanelErrorFallback onRetry={this.reset} eventId={this.state.eventId} />
  }
}

function PanelErrorFallback({ onRetry, eventId }: { onRetry: () => void; eventId?: string }) {
  const t = useTranslations('common.errorPage')
  return (
    <div
      role="alert"
      className="panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '2rem 1.25rem',
        textAlign: 'center',
        width: '100%',
      }}
    >
      <AlertTriangle size={22} aria-hidden style={{ color: 'var(--bad)' }} />
      <div>
        <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-primary)' }}>{t('panelTitle')}</p>
        <p style={{ margin: '0.35rem 0 0', fontSize: 'var(--text-ui)', color: 'var(--text-muted)', maxWidth: 420 }}>
          {t('panelBody')}
        </p>
      </div>
      <button type="button" onClick={onRetry} className="btn btn-secondary btn-sm">
        {t('tryAgain')}
      </button>
      {eventId && (
        <p style={{ margin: 0, fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
          {t('errorId', { digest: eventId.slice(0, 8) })}
        </p>
      )}
    </div>
  )
}
