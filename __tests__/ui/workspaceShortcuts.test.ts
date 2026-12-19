import { readFileSync } from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { WORKSPACE_SHORTCUTS, nextTab, shortcutFor } from '@/features/home/useWorkspaceShortcuts'

describe('Workspace shortcuts', () => {
  it('maps each key, either case', () => {
    expect(shortcutFor({ key: '[' })).toBe('prevTab')
    expect(shortcutFor({ key: ']' })).toBe('nextTab')
    expect(shortcutFor({ key: 'w' })).toBe('workspace')
    expect(shortcutFor({ key: 'S' })).toBe('save')
    expect(shortcutFor({ key: 'e' })).toBe('edit')
    expect(shortcutFor({ key: 'n' })).toBe('newChart')
    expect(shortcutFor({ key: 'c' })).toBe('share')
    expect(shortcutFor({ key: 'p' })).toBe('pin')
    expect(shortcutFor({ key: '?' })).toBe('help')
  })

  it('leaves other keys and browser shortcuts alone', () => {
    expect(shortcutFor({ key: 'x' })).toBeNull()
    expect(shortcutFor({ key: 'Enter' })).toBeNull()
    expect(shortcutFor({ key: 'c', metaKey: true })).toBeNull() // Cmd+C copy
    expect(shortcutFor({ key: 'n', ctrlKey: true })).toBeNull() // Ctrl+N new window
    expect(shortcutFor({ key: 's', altKey: true })).toBeNull()
  })

  it('uses each key once', () => {
    const keys = WORKSPACE_SHORTCUTS.flatMap(s => s.keys.map(k => k.toLowerCase()))
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('wraps around the tab order', () => {
    expect(nextTab('dashboard', -1)).not.toBe('dashboard')
    expect(nextTab(nextTab('dashboard', 1), -1)).toBe('dashboard')
  })

  it('has a label in both languages for every shortcut', () => {
    for (const lang of ['en', 'hi']) {
      const msgs = JSON.parse(readFileSync(path.join(process.cwd(), `messages/${lang}/chart.json`), 'utf8'))
      for (const s of WORKSPACE_SHORTCUTS) expect(msgs.shortcuts.items[s.id], `${lang}:${s.id}`).toBeTruthy()
    }
  })
})
