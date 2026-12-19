import {
  AUTH_JSON_BODY_BYTES,
  BULK_IMPORT_BODY_BYTES,
  CHART_JSON_BODY_BYTES,
  DEFAULT_JSON_BODY_BYTES,
} from '@/lib/security/bodyLimit'
import { applyRouteSecurity, type RouteSecurityOptions } from '@/lib/security/route'
import { abuseLimits, rateLimitMessages, RATE_LIMIT_WINDOWS, userLimits } from '@/lib/security/rateLimitPolicy'

const read = (bucket: string, limit: number, windowSeconds: number = RATE_LIMIT_WINDOWS.minute): RouteSecurityOptions => ({
  rateLimit: { bucket, limit, windowSeconds },
})

const write = (
  bucket: string,
  limit: number,
  windowSeconds: number = RATE_LIMIT_WINDOWS.minute,
  maxBodyBytes = DEFAULT_JSON_BODY_BYTES,
): RouteSecurityOptions => ({
  requireSameOrigin: true,
  maxBodyBytes,
  rateLimit: { bucket, limit, windowSeconds, message: rateLimitMessages.generic },
})

export const routeSecurityPresets = {
  chartRead: () => read('chart-read', userLimits.chartReadPerMinute),
  chartWrite: () => write('chart-write', userLimits.chartWritePerMinute),
  chartHeavy: () => write('chart-heavy', userLimits.chartHeavyPerMinute, RATE_LIMIT_WINDOWS.minute, CHART_JSON_BODY_BYTES),
  chartImport: () =>
    write('chart-import', abuseLimits.chartImportPerQuarterHour, RATE_LIMIT_WINDOWS.quarterHour, BULK_IMPORT_BODY_BYTES),
  userRead: () => read('user-read', userLimits.userReadPerMinute),
  userWrite: () => write('user-write', userLimits.userWritePerMinute),
  clientsRead: () => read('clients-read', userLimits.clientsReadPerMinute),
  clientsWrite: () => write('clients-write', userLimits.clientsWritePerMinute),
  publicEphemeris: () => read('public-ephemeris', userLimits.publicEphemerisPerMinute),
  muhurtaRead: () => read('muhurta-read', userLimits.muhurtaReadPerMinute),
  adminRead: () => read('admin-read', abuseLimits.adminReadPerMinute),
  adminMutate: () => write('admin-mutate', abuseLimits.adminMutatePerMinute),
  webhook: () => read('webhook', abuseLimits.webhookPerMinute),
  health: () => read('health', 1000),
  /** Uptime monitors, keyed by IP. Not same-origin: probes come from outside. */
  healthReady: () => read('health-ready', abuseLimits.healthReadyPerMinute),
  /** Scheduled jobs (bearer CRON_SECRET, checked in the route). Not same-origin: GitHub Actions calls it. */
  cron: (): RouteSecurityOptions => ({
    maxBodyBytes: 1024,
    rateLimit: { bucket: 'cron', limit: abuseLimits.cronPerMinute, windowSeconds: RATE_LIMIT_WINDOWS.minute, strict: true },
  }),

  authSignup: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: AUTH_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'auth-signup',
      limit: abuseLimits.authSignupPerQuarterHour,
      windowSeconds: RATE_LIMIT_WINDOWS.quarterHour,
      strict: true,
      message: rateLimitMessages.authSignin,
    },
  }),
  authForgotPassword: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: AUTH_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'auth-forgot-password',
      limit: abuseLimits.authForgotPasswordPerQuarterHour,
      windowSeconds: RATE_LIMIT_WINDOWS.quarterHour,
      strict: true,
      message: rateLimitMessages.authForgotPassword,
    },
  }),
  authResetPassword: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: AUTH_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'auth-reset-password',
      limit: abuseLimits.authResetPasswordPerQuarterHour,
      windowSeconds: RATE_LIMIT_WINDOWS.quarterHour,
      strict: true,
      message: rateLimitMessages.generic,
    },
  }),
  authVerify: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: AUTH_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'auth-verify',
      limit: abuseLimits.authVerifyPerQuarterHour,
      windowSeconds: RATE_LIMIT_WINDOWS.quarterHour,
      message: rateLimitMessages.generic,
    },
  }),
  authVerifyEmail: (): RouteSecurityOptions => ({
    rateLimit: {
      bucket: 'auth-verify-email',
      limit: abuseLimits.authVerifyPerQuarterHour,
      windowSeconds: RATE_LIMIT_WINDOWS.quarterHour,
      message: rateLimitMessages.generic,
    },
  }),

  paymentCheckout: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: AUTH_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'payment-checkout',
      limit: abuseLimits.paymentCheckoutPerMinute,
      windowSeconds: RATE_LIMIT_WINDOWS.minute,
      message: rateLimitMessages.generic,
    },
  }),
  paymentVerify: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: AUTH_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'payment-verify',
      limit: abuseLimits.paymentVerifyPerMinute,
      windowSeconds: RATE_LIMIT_WINDOWS.minute,
      message: rateLimitMessages.generic,
    },
  }),
  paymentRequest: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: AUTH_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'payment-request',
      limit: abuseLimits.paymentRequestPerHour,
      windowSeconds: RATE_LIMIT_WINDOWS.hour,
      message: 'You have sent several requests already. Our team will reply by email.',
    },
  }),
  featureRequest: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: AUTH_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'feature-request',
      limit: abuseLimits.featureRequestPerHour,
      windowSeconds: RATE_LIMIT_WINDOWS.hour,
      message: 'You have sent several requests already. Please try again later.',
    },
  }),
  featureVote: () => write('feature-vote', abuseLimits.featureVotePerMinute),

  adminCleanup: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: DEFAULT_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'admin-cleanup',
      limit: abuseLimits.adminCleanupPerMinute,
      windowSeconds: RATE_LIMIT_WINDOWS.minute,
      strict: true,
      message: 'Too many admin requests.',
    },
  }),
  /** Token-authenticated; no same-origin check so mail clients' one-click POST works. */
  emailUnsubscribe: (): RouteSecurityOptions => ({
    maxBodyBytes: AUTH_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'email-unsubscribe',
      limit: abuseLimits.emailUnsubscribePerQuarterHour,
      windowSeconds: RATE_LIMIT_WINDOWS.quarterHour,
      message: rateLimitMessages.generic,
    },
  }),
  /** Own bucket: sharing 'admin-mutate' mixed its 5-minute counter with every other admin edit. */
  adminBroadcast: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: DEFAULT_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'admin-broadcast',
      limit: abuseLimits.adminBroadcastPerFiveMin,
      windowSeconds: 5 * 60,
      strict: true,
      message: 'Too many broadcast attempts.',
    },
  }),

  /** Anonymous callers get a tighter, IP-keyed bucket; pass the user id to guardRoute when signed in. */
  chartCalculate: (authenticated: boolean): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: CHART_JSON_BODY_BYTES,
    rateLimit: {
      bucket: authenticated ? 'chart_calculate_auth' : 'chart_calculate_anon',
      limit: authenticated ? userLimits.chartCalculateAuthPerMinute : userLimits.chartCalculateAnonPerMinute,
      windowSeconds: RATE_LIMIT_WINDOWS.minute,
      message: rateLimitMessages.chartCalculate,
    },
  }),
  readings: (authenticated: boolean): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: CHART_JSON_BODY_BYTES,
    rateLimit: {
      bucket: authenticated ? 'readings_auth' : 'readings_anon',
      limit: authenticated ? userLimits.readingsAuthPerMinute : userLimits.readingsAnonPerMinute,
      windowSeconds: RATE_LIMIT_WINDOWS.minute,
      message: rateLimitMessages.chartCalculate,
    },
  }),
  chartSendEmail: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: CHART_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'chart-send-email',
      limit: abuseLimits.chartSendEmailPerQuarterHour,
      windowSeconds: RATE_LIMIT_WINDOWS.quarterHour,
      message: rateLimitMessages.generic,
    },
  }),
  atlasSearch: (): RouteSecurityOptions => ({
    rateLimit: {
      bucket: 'atlas_search',
      limit: userLimits.atlasSearchPerMinute,
      windowSeconds: RATE_LIMIT_WINDOWS.minute,
      message: rateLimitMessages.atlas,
    },
  }),
  couponValidate: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    rateLimit: {
      bucket: 'coupon-validate',
      limit: abuseLimits.couponValidatePerQuarterHour,
      windowSeconds: RATE_LIMIT_WINDOWS.quarterHour,
      strict: true,
      message: rateLimitMessages.generic,
    },
  }),
  userExport: (): RouteSecurityOptions => ({
    rateLimit: {
      bucket: 'user-export',
      limit: abuseLimits.userExportPerHour,
      windowSeconds: RATE_LIMIT_WINDOWS.hour,
      strict: true,
    },
  }),
  userDelete: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    rateLimit: {
      bucket: 'user-delete',
      limit: abuseLimits.userDeletePerHour,
      windowSeconds: RATE_LIMIT_WINDOWS.hour,
      strict: true,
      message: rateLimitMessages.generic,
    },
  }),
  subscriptionCancel: (): RouteSecurityOptions => ({
    requireSameOrigin: true,
    maxBodyBytes: AUTH_JSON_BODY_BYTES,
    rateLimit: {
      bucket: 'subscription-cancel',
      limit: abuseLimits.subscriptionCancelPerHour,
      windowSeconds: RATE_LIMIT_WINDOWS.hour,
      message: rateLimitMessages.generic,
    },
  }),
} as const

export async function guardRoute(
  request: Request,
  preset: RouteSecurityOptions,
  context?: { userId?: string },
) {
  const rateLimit =
    preset.rateLimit && context?.userId
      ? { ...preset.rateLimit, keySuffix: context.userId }
      : preset.rateLimit

  return applyRouteSecurity(request, { ...preset, rateLimit })
}
