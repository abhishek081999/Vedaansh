// Route pages under src/app stay thin: a client page is a one-line re-export of
// its screen in src/features/<area>/ (see src/app/career/page.tsx). Server pages
// may keep metadata, static params and data loading, since Next reads those
// route exports from the page file itself.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const APP = 'src/app'

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name)
    if (statSync(p).isDirectory()) return name === 'api' ? [] : pages(p)
    return name === 'page.tsx' ? [p] : []
  })
}

describe('app pages stay thin', () => {
  it('finds the route pages', () => {
    expect(pages(APP).length).toBeGreaterThan(40)
  })

  it('no page.tsx is a client component: put the screen in src/features and re-export it', () => {
    const offenders = pages(APP).filter((f) => /^\s*(\/\/[^\n]*\n\s*)*['"]use client['"]/.test(readFileSync(f, 'utf8')))
    expect(offenders).toEqual([])
  })
})
