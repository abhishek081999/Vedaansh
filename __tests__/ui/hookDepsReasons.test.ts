// Every react-hooks/exhaustive-deps suppression says why the skipped
// dependencies cannot go stale (`-- reason`). A bare one hides a possible
// stale-data bug from review.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name)
    if (statSync(p).isDirectory()) return name === 'graphify-out' ? [] : files(p)
    return /\.tsx?$/.test(name) ? [p] : []
  })
}

describe('exhaustive-deps suppressions', () => {
  it('each one gives a reason', () => {
    const bare: string[] = []
    for (const f of files('src')) {
      readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        if (/eslint-disable(-next)?-line\s+react-hooks\/exhaustive-deps/.test(line) && !/exhaustive-deps\s+--\s*\S/.test(line)) {
          bare.push(`${f}:${i + 1}`)
        }
      })
    }
    expect(bare).toEqual([])
  })
})
