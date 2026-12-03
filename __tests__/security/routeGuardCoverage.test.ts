// Every API route must run guardRoute(req, routeSecurityPresets.*) before its logic,
// directly or through defineRoute({ security: routeSecurityPresets.* }), so origin
// checks, body limits and rate limits stay in one reviewed place.
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const API_DIR = path.resolve(__dirname, '../../src/app/api')

/** Deliberate exceptions, each with its reason. */
const EXEMPT: Record<string, string> = {
  'health/route.ts': 'uptime probe: no data, must not depend on Redis',
  'auth/[...nextauth]/route.ts': 'sign-in POST is rate-limited in src/proxy.ts',
}

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) return routeFiles(full)
    return name === 'route.ts' ? [full] : []
  })
}

describe('API route security coverage', () => {
  const files = routeFiles(API_DIR)

  it('finds the API routes', () => {
    expect(files.length).toBeGreaterThan(50)
  })

  it.each(files.map((f) => path.relative(API_DIR, f)))('%s uses a guardRoute preset', (rel) => {
    if (EXEMPT[rel]) return
    const src = readFileSync(path.join(API_DIR, rel), 'utf8')
    const handlers = src.match(/^export (?:async function|const) (?:GET|POST|PUT|PATCH|DELETE)\b/gm) ?? []
    // Both wrappers run guardRoute; admin routes must still supply an explicit preset.
    const defined = src.match(/^export const (?:GET|POST|PUT|PATCH|DELETE) = define(?:Admin)?Route\(/gm) ?? []
    // Readings wrap defineRoute with the readings() preset inside defineReadingRoute.
    const readingDefined = src.match(/^export const (?:GET|POST|PUT|PATCH|DELETE) = defineReadingRoute\(/gm) ?? []
    if (readingDefined.length) {
      expect(readingDefined.length, `${rel}: mix of defineReadingRoute and other handlers`).toBe(handlers.length)
      expect(src, `${rel}: defineReadingRoute comes from the readings handler`).toMatch(/defineReadingRoute/)
    } else if (defined.length) {
      // defineRoute always runs guardRoute; each call must name a preset (or a fn that returns one).
      expect(defined.length, `${rel}: mix of defineRoute and hand-written handlers`).toBe(handlers.length)
      const securityLines = src.match(
        /\bsecurity:\s*(?:routeSecurityPresets\.\w+\(|\([^)]*\)\s*=>\s*routeSecurityPresets\.\w+\()/g,
      )
      expect(securityLines?.length, `${rel}: each defineRoute needs security: routeSecurityPresets.*()`).toBe(defined.length)
    } else {
      expect(src, `${rel} must call guardRoute(req, routeSecurityPresets.*)`).toMatch(/guardRoute\(\s*\w+,\s*routeSecurityPresets\.\w+\(/)
    }
    expect(src, `${rel} should use a preset instead of applyRouteSecurity`).not.toMatch(/applyRouteSecurity\(/)
  })
})
