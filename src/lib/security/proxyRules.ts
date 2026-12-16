// ─────────────────────────────────────────────────────────────
//  src/lib/security/proxyRules.ts
//  Route lists for src/proxy.ts. Pure, so they can be unit tested.
//
//  Deliberately public: /chart/[slug] (share links),
//  /api/subscription/* (pricing page works logged out), and
//  /api/chart/{astrocartography,relocate,varshaphal} (free tools
//  anonymous visitors use; rate limited, no user data), and the
//  /muhurta page with its open APIs (MUHURTA_OPEN_API below).
// ─────────────────────────────────────────────────────────────

const PROTECTED_ROUTES = ['/my', '/account', '/clients']

const PROTECTED_API = [
  '/api/chart/save',
  '/api/chart/delete',
  '/api/chart/list',
  '/api/chart/search',
  '/api/chart/notes',
  '/api/chart/bulk-import',
  '/api/chart/bulk-export',
  '/api/chart/export-xlsx',
  '/api/chart/toggle-public',
  '/api/chart/send-email',
  '/api/chart/template',
  '/api/chart/acg-transits',
  '/api/user',
  '/api/muhurta',
  '/api/lal-kitab',
  '/api/vastu/export',
  '/api/remedies',
  // Power-user / admin study tools (each route also checks the role from MongoDB).
  '/api/study',
  '/api/clients',
  '/api/payment/checkout',
  '/api/payment/verify',
  '/api/payment/request',
]

// /muhurta is open to everyone. Free (signed in or not) gets Muhurta M1 for today (day
// card and moment check) and all of M2; the M1 month calendar (/m1/days) is Gold.
const GOLD_ROUTES: string[] = []
const GOLD_API = ['/api/muhurta', '/api/chart/export', '/api/chart/export-xlsx', '/api/chart/acg-transits', '/api/lal-kitab', '/api/vastu/export', '/api/remedies']
// Anyone, signed in or not (rate limited by IP). The M1 handlers give Free today only.
const MUHURTA_OPEN_API = ['/api/muhurta/m1/today', '/api/muhurta/timeline']
// Exact paths (a prefix match on /api/muhurta/m1 would also open /m1/days).
const MUHURTA_OPEN_EXACT = ['/api/muhurta/m1']
const isMuhurtaOpen = (p: string) => MUHURTA_OPEN_EXACT.includes(p) || matchesAny(p, MUHURTA_OPEN_API)
// Free for signed-in users under the Gold prefix: M2's printable report.
const GOLD_API_SIGNED_IN = ['/api/muhurta/report']

const ADMIN_ROUTES = ['/admin']
const ADMIN_API = ['/api/admin']

// Only endpoints that check a password. Session refresh and sign-out also POST
// under /api/auth/ and must not use up the sign-in allowance.
const AUTH_SIGNIN_POST = ['/api/auth/callback/credentials', '/api/auth/signin']

/** Whole-segment prefix match: /my matches /my/charts but not /mystic. */
export function matchesPathPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

function matchesAny(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((p) => matchesPathPrefix(pathname, p))
}

export function classifyProxyPath(pathname: string) {
  return {
    isAdminPage: matchesAny(pathname, ADMIN_ROUTES),
    isAdminApi: matchesAny(pathname, ADMIN_API),
    isProtectedPage: matchesAny(pathname, PROTECTED_ROUTES),
    isProtectedApi: matchesAny(pathname, PROTECTED_API) && !isMuhurtaOpen(pathname),
    isGoldPage: matchesAny(pathname, GOLD_ROUTES),
    isGoldApi: matchesAny(pathname, GOLD_API) && !isMuhurtaOpen(pathname) && !matchesAny(pathname, GOLD_API_SIGNED_IN),
  }
}

export function isAuthSigninPost(method: string, pathname: string): boolean {
  return method === 'POST' && matchesAny(pathname, AUTH_SIGNIN_POST)
}
