// ─────────────────────────────────────────────────────────────
//  src/lib/admin/emailEvents.ts
//  The kinds of email the app sends, and the shape of the admin
//  Email report. Pure: shared by the logger, the service, the page
//  and tests.
// ─────────────────────────────────────────────────────────────

export const EMAIL_KINDS = [
  'verification',
  'password_reset',
  'welcome',
  'chart',
  'plan_expiry',
  'payment_request_received',
  'payment_request_team',
  'broadcast',
] as const
export type EmailKind = (typeof EMAIL_KINDS)[number]

export const EMAIL_KIND_LABEL: Record<EmailKind, string> = {
  verification: 'Email verification',
  password_reset: 'Password reset',
  welcome: 'Welcome (plan started)',
  chart: 'Chart sent by email',
  plan_expiry: 'Plan ending reminder',
  payment_request_received: 'Payment request received',
  payment_request_team: 'Payment request (to team)',
  broadcast: 'Announcements',
}

export const EMAIL_RANGES = [7, 30, 90] as const
export type EmailRange = (typeof EMAIL_RANGES)[number]

/** Error text kept on a failed send. */
export const EMAIL_ERROR_MAX = 300

export function emailErrorText(error: unknown): string {
  if (!error) return 'Unknown error'
  if (typeof error === 'string') return error.slice(0, EMAIL_ERROR_MAX)
  const e = error as { message?: unknown; name?: unknown }
  const text = typeof e.message === 'string' ? e.message : String(error)
  const name = typeof e.name === 'string' && e.name !== 'Error' ? `${e.name}: ` : ''
  return `${name}${text}`.slice(0, EMAIL_ERROR_MAX)
}

export type EmailKindTotals = { kind: EmailKind; sent: number; failed: number }

export type EmailFailure = { _id: string; kind: EmailKind; to: string | null; count: number; error: string; createdAt: string }

export type BroadcastEntry = {
  _id: string
  createdAt: string
  adminEmail: string
  test: boolean
  subject: string
  audience: string
  recipientCount: number
  sent: number
  failed: number
  error: string | null
}

/** Shape of GET /api/admin/email. */
export type EmailReport = {
  days: number
  emailConfigured: boolean
  /** When sends started being logged; null when none are logged yet. */
  loggingSince: string | null
  byKind: EmailKindTotals[]
  totals: { sent: number; failed: number }
  failures: EmailFailure[]
  broadcasts: BroadcastEntry[]
  unsubscribes: {
    total: number
    /** Users with an email address, for the share. */
    reachable: number
    inRange: number
    /** Unsubscribes from before dates were kept. */
    undated: number
  }
}
