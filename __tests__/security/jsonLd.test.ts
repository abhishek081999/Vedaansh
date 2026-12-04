// JSON-LD is written into an inline <script>. A value such as a URL slug must not
// be able to close the tag (see src/lib/seo/jsonLd.ts).

import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { serializeJsonLd } from '@/lib/seo/jsonLd'

describe('serializeJsonLd', () => {
  it('cannot close the surrounding script tag', () => {
    const out = serializeJsonLd({ url: 'https://vedaansh.com/chart/</script><img src=x onerror=alert(1)>' })
    expect(out).not.toMatch(/[<>]/)
    expect(out).toContain('\\u003c/script\\u003e')
  })

  it('escapes &, U+2028 and U+2029', () => {
    const out = serializeJsonLd({ a: 'x & y', b: 'line\u2028sep\u2029para' })
    expect(out).not.toMatch(/[&\u2028\u2029]/)
  })

  it('still parses back to the same data', () => {
    const data = {
      '@context': 'https://schema.org',
      name: 'वेदांश <Vedaansh> & co',
      nested: [{ q: '</script>', n: 1 }, null, true],
    }
    expect(JSON.parse(serializeJsonLd(data))).toEqual(data)
  })
})

describe('JSON-LD script tags', () => {
  function files(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name)
      if (statSync(full).isDirectory()) return files(full)
      return /\.tsx?$/.test(name) ? [full] : []
    })
  }

  const HELPER = path.join('src', 'lib', 'seo', 'jsonLd.ts')
  const ldFiles = files('src').filter(
    (f) => f !== HELPER && readFileSync(f, 'utf8').includes('application/ld+json'),
  )

  it('are found (the scan is not empty)', () => {
    expect(ldFiles.length).toBeGreaterThan(0)
  })

  it('serialize with serializeJsonLd, never bare JSON.stringify', () => {
    const offenders = ldFiles.filter((f) => {
      const src = readFileSync(f, 'utf8')
      return /JSON\.stringify\(/.test(src) || !src.includes('serializeJsonLd(')
    })
    expect(offenders).toEqual([])
  })
})
