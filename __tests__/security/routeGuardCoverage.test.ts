// Outside the two exemptions, handlers must use a reviewed defineRoute wrapper.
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
    const methods = '(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)'
    const handlers = src.match(new RegExp(`^export (?:async function|const) ${methods}\\b`, 'gm')) ?? []
    expect(handlers.length, `${rel} must declare a wrapped handler`).toBeGreaterThan(0)
    // Both wrappers run guardRoute; admin routes must still supply an explicit preset.
    const defined = src.match(new RegExp(`^export const ${methods} = define(?:Admin)?Route\\(`, 'gm')) ?? []
    // Readings wrap defineRoute with the readings() preset inside defineReadingRoute.
    const readingDefined = src.match(new RegExp(`^export const ${methods} = defineReadingRoute\\(`, 'gm')) ?? []
    if (readingDefined.length) {
      expect(readingDefined.length, `${rel}: mix of defineReadingRoute and other handlers`).toBe(handlers.length)
      expect(src, `${rel}: defineReadingRoute comes from the readings handler`).toMatch(/defineReadingRoute/)
    } else {
      // defineRoute always runs guardRoute; each call must name a preset (or a fn that returns one).
      expect(defined.length, `${rel}: mix of defineRoute and hand-written handlers`).toBe(handlers.length)
      const securityLines = src.match(
        /\bsecurity:\s*(?:routeSecurityPresets\.\w+\(|\([^)]*\)\s*=>\s*routeSecurityPresets\.\w+\()/g,
      )
      expect(securityLines?.length, `${rel}: each defineRoute needs security: routeSecurityPresets.*()`).toBe(defined.length)
    }
    expect(src, `${rel} should use a preset instead of applyRouteSecurity`).not.toMatch(/applyRouteSecurity\(/)
  })
})
