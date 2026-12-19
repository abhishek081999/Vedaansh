'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/home/useWorkspaceShortcuts.ts
//  Single-key shortcuts for the chart workspace (WORKSPACE_SHORTCUTS):
//    [ / ]  previous / next tab        W  back to the Workspace
//    S      save or update the chart   E  edit birth details
//    N      new chart                  C  copy the share link
//    P      pin the transit (or jump it back to now)
//    ?      list of shortcuts
//  Ignored while typing, with Ctrl / Cmd / Alt, when a dialog is open, or
//  when the viewer turned shortcuts off (More menu → Keyboard shortcuts).
// ─────────────────────────────────────────────────────────────

import { useEffect, useRef } from 'react'
import { CHART_TAB_ORDER, type ChartTabId } from '@/lib/ui/chartTabRegistry'
import { readShortcutsEnabled } from '@/lib/ui/shortcutPrefs'

export type WorkspaceShortcutId = 'prevTab' | 'nextTab' | 'workspace' | 'save' | 'edit' | 'newChart' | 'share' | 'pin' | 'help'

/** Every shortcut, in the order the help list shows them. `keys` are what the viewer presses. */
export const WORKSPACE_SHORTCUTS: readonly { id: WorkspaceShortcutId; keys: string[] }[] = [
  { id: 'prevTab', keys: ['['] },
  { id: 'nextTab', keys: [']'] },
  { id: 'workspace', keys: ['W'] },
  { id: 'save', keys: ['S'] },
  { id: 'edit', keys: ['E'] },
  { id: 'newChart', keys: ['N'] },
  { id: 'share', keys: ['C'] },
  { id: 'pin', keys: ['P'] },
  { id: 'help', keys: ['?'] },
]

const BY_KEY: Record<string, WorkspaceShortcutId> = Object.fromEntries(
  WORKSPACE_SHORTCUTS.flatMap(s => s.keys.map(k => [k.toLowerCase(), s.id] as const)),
)

/** The shortcut a key press asks for, or null. Pure (no DOM checks). */
export function shortcutFor(e: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }): WorkspaceShortcutId | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null
  return BY_KEY[e.key.toLowerCase()] ?? null
}

export interface WorkspaceShortcutHandlers {
  enabled: boolean
  activeTab: string
  openTab: (tab: ChartTabId) => void
  onSave?: () => void
  onPinTransit?: () => void
  onEdit?: () => void
  onNewChart?: () => void
  onShare?: () => void
  onHelp?: () => void
}

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  if (el.isContentEditable) return true
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

/**
 * A dialog the user can see. Closed drawers stay mounted but inert / aria-hidden.
 * Radix dialogs (the shared Modal) set no aria-modal, so open ones are matched
 * by role and data-state.
 */
const MODAL_SELECTOR = '[aria-modal="true"], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]'

function modalOpen(): boolean {
  return Array.from(document.querySelectorAll<HTMLElement>(MODAL_SELECTOR)).some(
    (el) => !el.closest('[aria-hidden="true"], [inert]') && el.getClientRects().length > 0,
  )
}

export function nextTab(current: string, dir: 1 | -1): ChartTabId {
  const i = (CHART_TAB_ORDER as readonly string[]).indexOf(current)
  if (i < 0) return CHART_TAB_ORDER[0]
  return CHART_TAB_ORDER[(i + dir + CHART_TAB_ORDER.length) % CHART_TAB_ORDER.length]
}

export function useWorkspaceShortcuts(handlers: WorkspaceShortcutHandlers) {
  // Latest handlers without re-binding the listener every render.
  const ref = useRef(handlers)
  useEffect(() => { ref.current = handlers })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const h = ref.current
      if (!h.enabled || e.defaultPrevented || e.repeat) return
      if (!readShortcutsEnabled()) return
      const id = shortcutFor(e)
      if (!id) return
      if (isTypingTarget(e.target)) return
      if (modalOpen()) return

      const run = (fn: (() => void) | undefined) => {
        if (!fn) return
        e.preventDefault()
        fn()
      }
      switch (id) {
        case 'prevTab':
        case 'nextTab':
          run(() => {
            h.openTab(nextTab(h.activeTab, id === 'nextTab' ? 1 : -1))
            window.scrollTo({ top: 0, behavior: 'auto' })
          })
          return
        case 'workspace':
          if (h.activeTab !== 'dashboard') run(() => {
            h.openTab('dashboard')
            window.scrollTo({ top: 0, behavior: 'auto' })
          })
          return
        case 'save': return run(h.onSave)
        case 'edit': return run(h.onEdit)
        case 'newChart': return run(h.onNewChart)
        case 'share': return run(h.onShare)
        case 'pin': return run(h.onPinTransit)
        case 'help': return run(h.onHelp)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
