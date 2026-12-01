// Pure helpers that strip personal data before anything leaves for Sentry or PostHog.
// Birth details travel in query strings and some server logs name clients, so we
// drop every query string and mask emails, and console-captured events keep only
// their `[route]` tag.

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi
const URL_QUERY_RE = /(https?:\/\/[^\s?#"']+|\/[^\s?#"']*)\?[^\s#"']*/g
const LOG_TAG_RE = /^\s*(\[[^\]]{1,80}\])/

/** Remove the query string and hash from a URL or path. */
export function stripQuery(url: string): string {
  const cut = url.search(/[?#]/)
  return cut === -1 ? url : url.slice(0, cut)
}

/** Mask emails and query strings inside free text (error messages, breadcrumbs). */
export function scrubText(text: string): string {
  return text.replace(EMAIL_RE, '[email]').replace(URL_QUERY_RE, '$1?[redacted]')
}

/** Reduce a console message to its leading `[api/route]` tag; the rest may hold names. */
export function consoleTag(message: string): string {
  const match = LOG_TAG_RE.exec(message)
  return match ? `console.error ${match[1]}` : 'console.error'
}

// Minimal structural view of a Sentry event so this file stays SDK-free and testable.
export interface ScrubbableEvent {
  logger?: string
  message?: string
  request?: { url?: string; query_string?: unknown; cookies?: unknown; headers?: Record<string, string>; data?: unknown }
  exception?: { values?: Array<{ value?: string }> }
  extra?: Record<string, unknown>
  breadcrumbs?: Array<{ message?: string; data?: Record<string, unknown> }>
  transaction?: string
}

export function scrubEvent<T extends ScrubbableEvent>(event: T): T {
  if (event.logger === 'console') {
    const raw = event.extra?.arguments
    const first = Array.isArray(raw) && typeof raw[0] === 'string' ? raw[0] : event.message ?? ''
    if (event.message !== undefined) event.message = consoleTag(event.message)
    if (event.extra) {
      delete event.extra.arguments
      event.extra.logTag = consoleTag(first)
    }
  } else if (event.message) {
    event.message = scrubText(event.message)
  }

  if (event.request) {
    if (event.request.url) event.request.url = stripQuery(event.request.url)
    delete event.request.query_string
    delete event.request.cookies
    delete event.request.data
    if (event.request.headers) {
      delete event.request.headers.cookie
      delete event.request.headers.Cookie
      delete event.request.headers.referer
      delete event.request.headers.Referer
    }
  }

  for (const ex of event.exception?.values ?? []) {
    if (ex.value) ex.value = scrubText(ex.value)
  }

  if (event.transaction) event.transaction = stripQuery(event.transaction)

  for (const crumb of event.breadcrumbs ?? []) {
    if (crumb.message) crumb.message = scrubText(crumb.message)
    const data = crumb.data
    if (!data) continue
    for (const key of ['url', 'from', 'to']) {
      if (typeof data[key] === 'string') data[key] = stripQuery(data[key] as string)
    }
    if ('arguments' in data) delete data.arguments
  }
  return event
}

/** PostHog `before_send`: strip query strings from URL properties. */
export function scrubAnalyticsProperties(properties: Record<string, unknown>): Record<string, unknown> {
  for (const key of ['$current_url', '$referrer', '$initial_referrer', '$prev_pageview_pathname']) {
    if (typeof properties[key] === 'string') properties[key] = stripQuery(properties[key] as string)
  }
  return properties
}
