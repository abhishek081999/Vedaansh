// Paid readings are built on the server. ESLint stops direct imports from
// components; this test follows imports transitively from every 'use client'
// file, so a reading engine cannot reach the browser through a helper either.

import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { READING_SERVER_ONLY } from '../../scripts/readingBoundary.mjs'

const SRC = path.resolve(__dirname, '../../src')
const IMPORT_RE = /(?:import|export)\s+(type\s+)?(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g
const USE_CLIENT_RE = /^\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*['"]use client['"]/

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

function resolveImport(spec: string, from: string): string | null {
  let base: string
  if (spec.startsWith('@/')) base = path.join(SRC, spec.slice(2))
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec)
  else return null
  for (const ext of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) {
    const p = base + ext
    if (fs.existsSync(p) && fs.statSync(p).isFile()) return p
  }
  return null
}

/** Runtime (non-type) imports of a file. */
function runtimeImports(file: string, text: string): string[] {
  const deps: string[] = []
  for (const m of text.matchAll(IMPORT_RE)) {
    if (m[1]) continue
    const lineStart = text.lastIndexOf('\n', m.index) + 1
    if (/^\s*(?:import|export)\s+type\b/.test(text.slice(lineStart, m.index! + m[0].length))) continue
    const r = resolveImport(m[2] ?? m[3], file)
    if (r) deps.push(r)
  }
  return deps
}

const moduleId = (file: string) => '@/' + path.relative(SRC, file).replace(/\\/g, '/').replace(/\.tsx?$/, '').replace(/\/index$/, '')

function isServerOnly(id: string): boolean {
  return (READING_SERVER_ONLY as string[]).some(p =>
    p.endsWith('/*') ? id.startsWith(p.slice(0, -1)) : id === p,
  )
}

describe('paid readings stay on the server', () => {
  it('no reading engine is reachable from browser code', () => {
    const files = listSources(SRC)
    const texts = new Map(files.map(f => [f, fs.readFileSync(f, 'utf8')]))
    const graph = new Map(files.map(f => [f, runtimeImports(f, texts.get(f)!)]))
    const clientFiles = files.filter(f => USE_CLIENT_RE.test(texts.get(f)!))
    expect(clientFiles.length).toBeGreaterThan(50)

    const leaks: string[] = []
    for (const start of clientFiles) {
      const parent = new Map<string, string | null>([[start, null]])
      const stack = [start]
      while (stack.length) {
        const node = stack.pop()!
        if (node !== start && isServerOnly(moduleId(node))) {
          const chain: string[] = []
          for (let n: string | null = node; n; n = parent.get(n) ?? null) chain.push(moduleId(n))
          leaks.push(chain.reverse().join(' -> '))
          continue
        }
        for (const dep of graph.get(node) ?? []) {
          if (!parent.has(dep) && !dep.includes(`${path.sep}app${path.sep}api${path.sep}`)) {
            parent.set(dep, node)
            stack.push(dep)
          }
        }
      }
    }
    expect([...new Set(leaks)].sort()).toEqual([])
  })
})
