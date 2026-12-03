// The account language lives at User.preferences.language (there is no top-level
// `language` field). It is the only language signal for emails sent outside a browser
// request, such as the welcome email from the payment webhook.

import { readFileSync, readdirSync, statSync } from 'fs'
import { join } from 'path'
import { describe, expect, it } from 'vitest'
import { engineLangFromRequest, engineLangFromUser } from '@/lib/requestLang'

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.tsx?$/.test(name) ? [path] : []
  })
}

describe('account language field', () => {
  it('is never read from a top-level user.language', () => {
    const offenders = sourceFiles('src').filter((path) => {
      const code = readFileSync(path, 'utf8')
      return /\.select\('[^']*(?<!preferences\.)\blanguage\b[^']*'\)/.test(code) || /\buser\??\.language\b/.test(code)
    })
    expect(offenders).toEqual([])
  })

  it('welcome emails use preferences.language', () => {
    const code = readFileSync('src/lib/services/activation.ts', 'utf8')
    expect(code.match(/engineLangFromUser\(user\.preferences\?\.language\)/g)?.length).toBe(2)
  })

  it('the language switcher saves the choice for signed-in users', () => {
    const code = readFileSync('src/components/ui/LanguageSwitcher.tsx', 'utf8')
    expect(code).toMatch(/apiFetch\('\/api\/user\/me', \{\s*method: 'PATCH',\s*json: \{ language: target \}/)
    expect(code).toMatch(/keepalive: true/)
    expect(code).toMatch(/switchLocale\(target, pathname, status === 'authenticated'\)/)
  })
})

describe('language fallbacks', () => {
  it('uses the account language when the request carries none', () => {
    expect(engineLangFromRequest(new Request('https://vedaansh.com/api/x'), 'hi')).toBe('hi')
    expect(engineLangFromRequest(new Request('https://vedaansh.com/api/x'), undefined)).toBe('en')
    expect(engineLangFromUser('hi')).toBe('hi')
    expect(engineLangFromUser(undefined)).toBe('en')
  })

  it('lets the request cookie win over the account language', () => {
    const req = new Request('https://vedaansh.com/api/x', { headers: { cookie: 'NEXT_LOCALE=en' } })
    expect(engineLangFromRequest(req, 'hi')).toBe('en')
  })
})
