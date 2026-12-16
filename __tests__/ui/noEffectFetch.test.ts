// Browser data goes through TanStack Query (src/features/<area>/queries.ts,
// src/lib/query/*), not useEffect + fetch + useState. This test finds effects
// that call apiFetch / fetch* (directly or through a local helper) and fails on
// any that is not a known one-shot action. Reads belong in a query hook;
// to seed editable state from one, copy the data in during render when a new
// answer arrives (see useHomeWorkspace, admin/billing).

import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

/** Effects that run an action, not a read. Keyed by file; the count must match. */
const ALLOWED: Record<string, { count: number; why: string }> = {
  'src/features/account/VerifyEmailPage.tsx': { count: 1, why: 'consumes the one-time email token' },
  'src/features/charts/useBirthForm.tsx': { count: 1, why: 'auto-submits a chart from URL birth details' },
  'src/features/account/useAccountPage.tsx': { count: 1, why: 'refreshes the session plan after ?upgraded=1' },
  'src/features/pricing/usePricingPage.tsx': { count: 3, why: 'polls activation after payment; re-validates a coupon on billing change; opens checkout once from a ?renew=1 link' },
  'src/components/providers/PlanSync.tsx': { count: 1, why: 'syncs the session plan with the database' },
}

const ROOTS = ['src/app', 'src/features', 'src/components', 'src/hooks', 'src/lib/query']
const FETCHY = /^(apiFetch|apiFetchResponse|fetch[A-Z]\w*)$/

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name)
    if (statSync(p).isDirectory()) return p.startsWith(path.join('src', 'app', 'api')) ? [] : files(p)
    return /\.tsx?$/.test(name) ? [p] : []
  })
}

function calleeName(n: ts.CallExpression): string {
  const e = n.expression
  if (ts.isIdentifier(e)) return e.text
  if (ts.isPropertyAccessExpression(e)) return e.name.text
  return ''
}

function contains(node: ts.Node, pred: (name: string) => boolean): boolean {
  let hit = false
  const visit = (n: ts.Node) => {
    if (hit) return
    if (ts.isCallExpression(n) && pred(calleeName(n))) hit = true
    else ts.forEachChild(n, visit)
  }
  visit(node)
  return hit
}

function fetchEffects(file: string): number {
  const text = readFileSync(file, 'utf8')
  if (!/useEffect|useLayoutEffect/.test(text)) return 0
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

  // Local helpers (const x = … / function x) that fetch, to a fixpoint.
  const locals = new Map<string, ts.Node>()
  const collect = (n: ts.Node) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer) locals.set(n.name.text, n.initializer)
    if (ts.isFunctionDeclaration(n) && n.name) locals.set(n.name.text, n)
    ts.forEachChild(n, collect)
  }
  collect(sf)
  const fetching = new Set<string>()
  const isFetch = (c: string) => (FETCHY.test(c) && !locals.has(c)) || c === 'apiFetch' || fetching.has(c)
  for (let changed = true; changed; ) {
    changed = false
    for (const [name, node] of locals) {
      if (!fetching.has(name) && contains(node, isFetch)) { fetching.add(name); changed = true }
    }
  }

  let count = 0
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n) && /^(React\.)?use(Layout)?Effect$/.test(n.expression.getText(sf))) {
      if (n.arguments[0] && contains(n.arguments[0], isFetch)) count++
      return
    }
    ts.forEachChild(n, visit)
  }
  visit(sf)
  return count
}

describe('browser data uses TanStack Query', () => {
  it('no effect fetches data, apart from the listed one-shot actions', () => {
    const found: Record<string, number> = {}
    for (const root of ROOTS) {
      for (const f of files(root)) {
        const n = fetchEffects(f)
        if (n) found[f.split(path.sep).join('/')] = n
      }
    }
    const allowed = Object.fromEntries(Object.entries(ALLOWED).map(([f, { count }]) => [f, count]))
    expect(found).toEqual(allowed)
  })
})
