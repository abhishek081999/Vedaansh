// Mongoose models and connectDB belong in src/lib/services only.
// ESLint enforces this; this test catches runtime imports that sneak past.

import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const SRC = path.resolve(__dirname, '../../src')
const IMPORT_RE =
  /(?:import|export)\s+(type\s+)?(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g

const ALLOWED_PREFIXES = [
  path.join(SRC, 'lib', 'services') + path.sep,
  path.join(SRC, 'lib', 'db') + path.sep,
]

const FORBIDDEN = [
  '@/lib/db/models',
  '@/lib/db/mongodb',
]

function listSources(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'graphify-out') listSources(p, out)
    } else if (/\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      out.push(p)
    }
  }
  return out
}

function isAllowed(file: string): boolean {
  return ALLOWED_PREFIXES.some((prefix) => file.startsWith(prefix))
}

function runtimeModelImports(text: string): string[] {
  const hits: string[] = []
  for (const m of text.matchAll(IMPORT_RE)) {
    if (m[1]) continue
    const lineStart = text.lastIndexOf('\n', m.index) + 1
    if (/^\s*(?:import|export)\s+type\b/.test(text.slice(lineStart, m.index! + m[0].length))) continue
    const spec = m[2] ?? m[3]
    if (!spec) continue
    if (FORBIDDEN.some((f) => spec === f || spec.startsWith(`${f}/`))) hits.push(spec)
  }
  return hits
}

describe('Mongoose models stay in services', () => {
  it('no runtime model/connectDB import outside src/lib/services and src/lib/db', () => {
    const leaks: string[] = []
    for (const file of listSources(SRC)) {
      if (isAllowed(file)) continue
      const hits = runtimeModelImports(fs.readFileSync(file, 'utf8'))
      for (const spec of hits) {
        const rel = path.relative(SRC, file).replace(/\\/g, '/')
        leaks.push(`${rel} imports ${spec}`)
      }
    }
    expect(leaks, leaks.join('\n')).toEqual([])
  })
})
