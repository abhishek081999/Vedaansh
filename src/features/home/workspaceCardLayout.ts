'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/home/workspaceCardLayout.ts
//  Which Workspace cards show, and in what order. Saved per browser
//  in localStorage, like the dock and one-screen switches.
// ─────────────────────────────────────────────────────────────

import { useCallback, useSyncExternalStore } from 'react'

export const WORKSPACE_CARD_IDS = [
  'comingUp',
  'highlights',
  'quickActions',
  'ashtakavarga',
  'shadbala',
  'vimsopaka',
  'bhavaBala',
  'natalPanchang',
  'yogas',
  'jaimini',
  'varshaphal',
  'notes',
  'dosha',
  'todayPanchang',
  'transits',
  'divisional',
  'lifeHighlights',
  'bspAhead',
  'remedies',
] as const

export type WorkspaceCardId = (typeof WORKSPACE_CARD_IDS)[number]

export interface WorkspaceCardLayout {
  order: WorkspaceCardId[]
  hidden: WorkspaceCardId[]
}

export const DEFAULT_CARD_LAYOUT: WorkspaceCardLayout = { order: [...WORKSPACE_CARD_IDS], hidden: [] }

const KEY = 'vedaansh-workspace-cards'
const EVENT = 'vedaansh-workspace-cards-change'

const isCardId = (v: unknown): v is WorkspaceCardId =>
  typeof v === 'string' && (WORKSPACE_CARD_IDS as readonly string[]).includes(v)

/**
 * Clean a saved layout: drop unknown or repeated ids, and add cards that
 * did not exist when it was saved at their default place.
 */
export function normaliseCardLayout(raw: unknown): WorkspaceCardLayout {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as { order?: unknown; hidden?: unknown }
  const saved = Array.isArray(obj.order) ? [...new Set(obj.order.filter(isCardId))] : []
  const order = [...saved]
  WORKSPACE_CARD_IDS.forEach((id, i) => {
    if (order.includes(id)) return
    // Insert after the nearest earlier default card that is already placed.
    const before = WORKSPACE_CARD_IDS.slice(0, i).reverse().find(prev => order.includes(prev))
    order.splice(before ? order.indexOf(before) + 1 : 0, 0, id)
  })
  const hidden = Array.isArray(obj.hidden) ? [...new Set(obj.hidden.filter(isCardId))] : []
  return { order, hidden }
}

/**
 * Move a card one place up (-1) or down (+1) among `among` (the cards on
 * screen; defaults to all), swapping it with that neighbour. Unchanged at
 * either end.
 */
export function moveCard(
  layout: WorkspaceCardLayout,
  id: WorkspaceCardId,
  dir: -1 | 1,
  among: readonly WorkspaceCardId[] = layout.order,
): WorkspaceCardLayout {
  const k = among.indexOf(id)
  const other = k < 0 ? undefined : among[k + dir]
  if (!other) return layout
  const i = layout.order.indexOf(id)
  const j = layout.order.indexOf(other)
  if (i < 0 || j < 0) return layout
  const order = [...layout.order]
  ;[order[i], order[j]] = [order[j], order[i]]
  return { ...layout, order }
}

export function toggleCard(layout: WorkspaceCardLayout, id: WorkspaceCardId): WorkspaceCardLayout {
  const hidden = layout.hidden.includes(id) ? layout.hidden.filter(h => h !== id) : [...layout.hidden, id]
  return { ...layout, hidden }
}

// ── Store (one parsed snapshot per stored string, so React sees a stable value) ──

let cachedRaw: string | null | undefined
let cachedLayout: WorkspaceCardLayout = DEFAULT_CARD_LAYOUT

function read(): WorkspaceCardLayout {
  let raw: string | null = null
  try { raw = window.localStorage.getItem(KEY) } catch { /* storage unavailable */ }
  if (raw !== cachedRaw) {
    cachedRaw = raw
    try { cachedLayout = raw ? normaliseCardLayout(JSON.parse(raw)) : DEFAULT_CARD_LAYOUT } catch { cachedLayout = DEFAULT_CARD_LAYOUT }
  }
  return cachedLayout
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(EVENT, onChange)
  }
}

export function useWorkspaceCardLayout() {
  const layout = useSyncExternalStore(subscribe, read, () => DEFAULT_CARD_LAYOUT)
  const save = useCallback((next: WorkspaceCardLayout | null) => {
    try {
      if (next) window.localStorage.setItem(KEY, JSON.stringify(next))
      else window.localStorage.removeItem(KEY)
    } catch { /* storage unavailable */ }
    window.dispatchEvent(new Event(EVENT))
  }, [])
  return {
    layout,
    isDefault: layout.hidden.length === 0 && layout.order.every((id, i) => id === WORKSPACE_CARD_IDS[i]),
    move: (id: WorkspaceCardId, dir: -1 | 1, among?: readonly WorkspaceCardId[]) => save(moveCard(layout, id, dir, among)),
    toggle: (id: WorkspaceCardId) => save(toggleCard(layout, id)),
    reset: () => save(null),
  }
}
