// Every API route must run guardRoute(req, routeSecurityPresets.*) before its logic,
// so origin checks, body limits and rate limits stay in one reviewed place.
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
    expect(src, `${rel} must call guardRoute(req, routeSecurityPresets.*)`).toMatch(/guardRoute\(\s*\w+,\s*routeSecurityPresets\.\w+\(/)
    expect(src, `${rel} should use a preset instead of applyRouteSecurity`).not.toMatch(/applyRouteSecurity\(/)
  })
})
