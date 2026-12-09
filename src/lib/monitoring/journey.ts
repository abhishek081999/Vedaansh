// Pure helpers for the analytics journey: which page a step happened on, and
// whether a link leads to /pricing. No DOM, no PostHog, so they test in node.

/**
 * A page path as an analytics property: no locale prefix, no query, at most two
 * segments, and ids masked. A public chart slug or an admin user id never leaves.
 */
export function routeKey(pathname: string | null | undefined): string {
  if (!pathname) return 'unknown'
  const clean = pathname.replace(/[?#].*$/, '')
  const parts = clean.split('/').filter(Boolean)
  if (parts[0] === 'hi') parts.shift()
  if (parts.length === 0) return '/'
  if (parts[0] === 'chart' && parts[1]) return '/chart/:slug'
  if (parts[0] === 'admin' && parts[1] === 'users' && parts[2]) return '/admin/users/:id'
  return '/' + parts.slice(0, 2).join('/')
}

/** True for an href that opens the pricing page (/pricing or /hi/pricing, any query). */
export function isPricingHref(href: string | null | undefined, origin?: string): boolean {
  if (!href) return false
  let path = href
  if (/^https?:\/\//i.test(href)) {
    if (!origin || !href.startsWith(origin)) return false
    path = href.slice(origin.length)
  }
  return routeKey(path) === '/pricing'
}

/** The plan a pricing link or URL asks for (?plan= or ?highlight=), if any. */
export function requestedPlan(search: string | null | undefined): 'gold' | 'platinum' | null {
  if (!search) return null
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  const plan = params.get('plan') ?? params.get('highlight')
  return plan === 'gold' || plan === 'platinum' ? plan : null
}
