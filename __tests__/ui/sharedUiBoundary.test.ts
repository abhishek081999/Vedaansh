// src/components/ui holds shared building blocks only (layout, patterns,
// primitives, viz, form controls, app chrome). Feature UI lives in
// src/features/<area>/. Shared code must not depend on a feature, or the
// folders stop meaning anything.
// (A test, not an ESLint block: a second no-restricted-imports block for this
// folder would replace the database and paid-reading restrictions there.)

import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const UI = 'src/components/ui'

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name)
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(name) ? [p] : []
  })
}

describe('components/ui stays shared', () => {
  it('never imports from a feature folder', () => {
    const offenders = files(UI).filter((f) => /from\s+['"](@\/features\/|(\.\.\/)+features\/)|import\(\s*['"]@\/features\//.test(readFileSync(f, 'utf8')))
    expect(offenders).toEqual([])
  })

  it('src/components holds only shared UI, app providers and SEO blocks', () => {
    // Feature folders live in src/features/<area>/.
    expect(readdirSync('src/components').sort()).toEqual(['providers', 'seo', 'ui'])
  })

  it('has no new feature files at the top level', () => {
    // Add here only building blocks used by several features or by the app shell.
    const SHARED = [
      'AppFramework.tsx', 'ChartRequiredPrompt.tsx', 'ClassicalNotesList.tsx', 'ConsentBanner.tsx',
      'LanguageSwitcher.tsx', 'LocationPicker.tsx', 'MobileBottomNavShell.tsx', 'MobileGlobalBottomNav.tsx',
      'PlanExpiryBanner.tsx', 'PlanExpiryBanner.module.css', 'PlanetHoverTooltip.tsx', 'PlanetHoverTooltip.module.css', 'PwaInstallBanner.tsx', 'PwaInstallGuide.tsx', 'ThemeToggle.tsx',
      'VedicSectionHeader.tsx', 'YantraBackdropRoute.tsx',
    ]
    const top = readdirSync(UI).filter((f) => statSync(path.join(UI, f)).isFile())
    expect(top.filter((f) => !SHARED.includes(f))).toEqual([])
    expect(readdirSync(UI).filter((f) => statSync(path.join(UI, f)).isDirectory()).sort())
      .toEqual(['errors', 'layout', 'patterns', 'primitives', 'viz'])
  })
})
