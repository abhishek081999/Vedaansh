'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dasha/DashaTree.tsx  — Compact flat layout
// ─────────────────────────────────────────────────────────────

import React, { useState, useMemo, useEffect, useCallback } from 'react'
import type { DashaNode } from '@/types/astrology'
import { NAKSHATRA_NAMES, NAKSHATRA_SHORT } from '@/types/astrology'
import { expandVimshottariNode } from '@/lib/engine/dasha/vimshottari'
import { isDashaRunning, getDashaPathAt } from '@/lib/engine/dasha/current'
import { GRAHA_COLOR, lordCodeIn, lordNameIn } from './dashaPalette'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { NAKSHATRA_HI, NAKSHATRA_SHORT_HI, termHi } from '@/i18n/jyotish'
import { cn } from '@/lib/ui/cn'
import css from './DashaTree.module.css'

const VIMSHOTTARI_SEQUENCE = ['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me'] as const
const NAVTARA_META = [
  { name: 'Janma', quality: 'neutral' },
  { name: 'Sampat', quality: 'auspicious' },
  { name: 'Vipat', quality: 'inauspicious' },
  { name: 'Kshema', quality: 'auspicious' },
  { name: 'Pratyari', quality: 'inauspicious' },
  { name: 'Sadhaka', quality: 'auspicious' },
  { name: 'Vadha', quality: 'inauspicious' },
  { name: 'Mitra', quality: 'auspicious' },
  { name: 'Ati-Mitra', quality: 'auspicious' },
] as const

function toDate(d: Date | string): Date {
  return d instanceof Date ? d : new Date(d)
}

function fmtDateCompact(d: Date | string, timezone?: string, isMobile = false) {
  const date = toDate(d)
  if (!Number.isFinite(date.getTime())) return '—'
  const tz = timezone || undefined
  if (isMobile) {
    return date.toLocaleDateString('en-GB', {
      day: '2-digit', month: '2-digit', year: '2-digit', timeZone: tz,
    })
  }
  return date.toLocaleDateString('en-GB', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: tz,
  })
    + ' ' + date.toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', hour12: true, timeZone: tz,
    })
}

function fmtDate(d: Date | string, timezone?: string, tag = 'en-IN') {
  const date = toDate(d)
  if (!Number.isFinite(date.getTime())) return '—'
  return date.toLocaleDateString(tag, {
    day: '2-digit', month: 'long', year: 'numeric', timeZone: timezone || undefined,
  })
}

function nakshatraDisplay(idx: number, compact = false, hi = false): string {
  if (hi) return (compact ? NAKSHATRA_SHORT_HI[idx] : NAKSHATRA_HI[idx]) ?? NAKSHATRA_NAMES[idx] ?? ''
  return compact
    ? (NAKSHATRA_SHORT[idx] ?? NAKSHATRA_NAMES[idx] ?? '')
    : (NAKSHATRA_NAMES[idx] ?? NAKSHATRA_SHORT[idx] ?? '')
}

function dashaNodeKey(n: DashaNode): string {
  const t = n.start instanceof Date ? n.start.getTime() : new Date(n.start).getTime()
  return `${n.level}:${n.lord}:${t}`
}

export function DashaTree({
  nodes,
  birthDate,
  showNakshatra = false,
  /** 1=Maha … 6=Deha. Vimshottari: Free=4, Gold/Platinum=6. Other dasha systems: 3. */
  maxDepth = 4,
  /** Pass true when viewing Tribhagi Vimshottari so lazy sub-periods use ÷3 year map. */
  tribhagi = false,
  /** When false, only use precomputed node.children (sign-based dashas: Chara, Yogini, etc.). */
  lazyExpand = true,
  /** Highlight the period running at this instant (transit moment). Defaults to now. */
  asOf,
  /** IANA timezone for dasha date display (e.g. Asia/Kolkata). Defaults to browser local. */
  timezone,
}: {
  nodes: DashaNode[]
  birthDate: Date
  /** Tribhagi Vimshottari: show linked nakshatra on mahadasha rows */
  showNakshatra?: boolean
  maxDepth?: number
  tribhagi?: boolean
  lazyExpand?: boolean
  asOf?: Date
  timezone?: string
}) {
  const t = useTranslations('chart.dashaTree')
  const { hi, tag } = useLang()
  const [activePath, setActivePath] = useState<DashaNode[]>([])
  const [currentPath, setCurrentPath] = useState<DashaNode[]>([])
  const [isMobile, setIsMobile] = useState(false)
  const [showTimeOnMobile, setShowTimeOnMobile] = useState(false)
  /** Lazily computed children for pruned non-current branches (levels 5–6). */
  const [lazyChildren, setLazyChildren] = useState<Record<string, DashaNode[]>>({})
  const asOfMs = asOf?.getTime()

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    const now = asOfMs ?? Date.now()
    setActivePath([])   // default: show root MD list; use "Current" button to drill down
    setCurrentPath(getDashaPathAt(nodes, now))
    setLazyChildren({})
  }, [nodes, asOfMs, lazyExpand, maxDepth])

  const resolveChildren = useCallback((node: DashaNode): DashaNode[] => {
    if (node.children?.length) return node.children
    return lazyChildren[dashaNodeKey(node)] ?? []
  }, [lazyChildren])

  const ensureChildren = useCallback((node: DashaNode): DashaNode[] => {
    const existing = resolveChildren(node)
    if (existing.length > 0) return existing
    if (!lazyExpand || node.level >= maxDepth) return []
    const built = expandVimshottariNode(node, Math.min(node.level + 1, maxDepth), {
      tribhagi,
      now: asOfMs ?? Date.now(),
    })
    if (built.length > 0) {
      setLazyChildren(prev => ({ ...prev, [dashaNodeKey(node)]: built }))
    }
    return built
  }, [resolveChildren, lazyExpand, maxDepth, tribhagi, asOfMs])

  const currentList = useMemo(() => {
    if (activePath.length === 0) return nodes
    const last = activePath[activePath.length - 1]
    const kids = resolveChildren(last)
    return kids.length > 0 ? kids : [last]
  }, [nodes, activePath, resolveChildren])

  const currentLevel = currentList[0]?.level ?? 1
  const baseSize = isMobile ? 0.8 : 0.85
  // Decrease font size by 0.04rem for each level deep, minimum 0.68rem
  const rowFontSize = `${Math.max(0.68, baseSize - (currentLevel - 1) * 0.045)}rem`
  const dateFontSize = `${Math.max(0.64, (baseSize - (currentLevel - 1) * 0.045) * 0.95)}rem`

  const highlightMs = asOfMs ?? Date.now()
  const currentMahaNode = activePath[0] ?? nodes.find(n => isDashaRunning(n, highlightMs)) ?? nodes[0]
  const birthMahaNode = nodes[0]

  const navtara = useMemo(() => {
    const startIdx = VIMSHOTTARI_SEQUENCE.indexOf((birthMahaNode?.lord ?? '') as any)
    const curIdx = VIMSHOTTARI_SEQUENCE.indexOf((currentMahaNode?.lord ?? '') as any)
    if (startIdx < 0 || curIdx < 0) return null
    const num = ((curIdx - startIdx + 9) % 9) + 1
    return { num, ...NAVTARA_META[num - 1] }
  }, [birthMahaNode, currentMahaNode])

  const fullCurrentCode = currentPath.map(n => lordCodeIn(n.lord, hi)).join('/')

  function canExpand(node: DashaNode): boolean {
    if (resolveChildren(node).length > 0) return true
    if (!lazyExpand) return false
    return node.level < maxDepth
  }

  function handleNavigate(node: DashaNode, depth: number) {
    if (depth < activePath.length) { setActivePath(activePath.slice(0, depth + 1)); return }
    if (node.level >= maxDepth) return
    const kids = ensureChildren(node)
    if (kids.length) setActivePath([...activePath, { ...node, children: kids }])
  }

  const codePathForNode = (node: DashaNode) =>
    [...activePath.map(n => n.lord), node.lord].map(l => lordCodeIn(l, hi)).join('/')

  return (
    <div data-cap="dasha-tree" className={cn(css.root, isMobile && css.mobile, isMobile && showTimeOnMobile && css.timeOn)}>

      {/* ── Compact header bar ── */}
      <div className={css.header}>
        <div className={css.headLeft}>
          {/* Mahadasha label */}
          {currentMahaNode && (
            <span className={css.md}>
              <span className={css.mdLabel}>{t('md')}</span>
              <span className={css.mdLord}>
                {lordNameIn(currentMahaNode.lord, hi)}
              </span>
              {showNakshatra && currentMahaNode.nakshatraIndex != null && (
                <span className={css.mdNak}>
                  · {nakshatraDisplay(currentMahaNode.nakshatraIndex, false, hi)}
                </span>
              )}
            </span>
          )}
          {/* Separator */}
          {currentMahaNode && fullCurrentCode && (
            <span className={css.sep}>·</span>
          )}
          {/* Full current dasha code */}
          {fullCurrentCode && (
            <span className={css.code}>
              {fullCurrentCode}
            </span>
          )}
          {/* Tara badge */}
          {navtara && (
            <span className={cn(css.tara, css[navtara.quality])}>
              {t('tara', { n: navtara.num, name: hi ? termHi(navtara.name) : navtara.name })}
            </span>
          )}
        </div>
        <div className={css.headRight}>
          {isMobile && (
            <button
              type="button"
              onClick={() => setShowTimeOnMobile(!showTimeOnMobile)}
              className={cn(css.timeBtn, showTimeOnMobile && css.on)}
              title={t('timeTitle')}
            >
              {showTimeOnMobile ? t('timeOn') : t('time')}
            </button>
          )}
          {activePath.length > 0 && (
            <button type="button" onClick={() => setActivePath(activePath.slice(0, -1))} className={css.navBtn}>
              {t('back')}
            </button>
          )}
          {currentPath.length > 0 && (
            <button type="button" onClick={() => setActivePath(currentPath)} className={cn(css.navBtn, css.nowBtn)}>
              {asOf ? t('atMoment') : t('current')}
            </button>
          )}
          {activePath.length > 0 && (
            <button type="button" onClick={() => setActivePath([])} className={css.navBtn}>
              MD
            </button>
          )}
        </div>
      </div>

      {/* ── Breadcrumb path ── */}
      {activePath.length > 0 && (
        <div className={css.crumbs}>
          <button type="button" onClick={() => setActivePath([])} className={css.crumb}>
            {t('root')}
          </button>
          {activePath.map((node, i) => (
            <React.Fragment key={`bc-${node.lord}-${i}`}>
              <span className={css.chev}>›</span>
              <button type="button" onClick={() => handleNavigate(node, i)}
                className={cn(css.crumb, i === activePath.length - 1 ? css.last : css.step)}>
                {lordNameIn(node.lord, hi)}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* ── Dasha rows ── */}
      <div className={css.list}>
        <div className={css.inner} style={{ '--dt-row': rowFontSize, '--dt-date': dateFontSize } as React.CSSProperties}>
          {currentList.map((node, idx) => {
            const expandable = canExpand(node)
            const color = GRAHA_COLOR[node.lord] ?? 'var(--text-muted)'
            // Highlight the actual running period at every depth (MD → AD → PD → …)
            const isActiveRow = isDashaRunning(node, highlightMs)
            return (
              <button
                key={`${node.lord}-${node.start}-${idx}`}
                type="button"
                onClick={() => expandable && handleNavigate(node, activePath.length)}
                className={cn(css.row, expandable && css.expandable, isActiveRow && css.active)}
              >
                {/* Planet color dot */}
                <span className={css.dot} style={{ background: color }} />
                {/* Code */}
                <span className={css.rowCode}>
                  {codePathForNode(node)}
                </span>
                {/* Name (+ nakshatra for tribhagi mahadasha) */}
                <span className={css.name}>
                  <span className={css.nameText}>
                    {(hi ? undefined : node.label) || lordNameIn(node.lord, hi)}
                  </span>
                  {showNakshatra && node.level === 1 && node.nakshatraIndex != null && (
                    <span className={css.nak}>
                      {nakshatraDisplay(node.nakshatraIndex, isMobile, hi)}
                    </span>
                  )}
                </span>
                {/* Date */}
                <span className={css.date}>
                  {fmtDateCompact(node.start, timezone, isMobile && !showTimeOnMobile)}
                </span>
                {isActiveRow && (
                  <span className={css.runDot}>●</span>
                )}
                {expandable && (
                  <span className={css.more}>›</span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Birth note ── */}
      <div className={css.birth}>
        {t('born', { born: fmtDate(birthDate, timezone, tag), cycle: fmtDate(nodes[0]?.start, timezone, tag) })}
      </div>
    </div>
  )
}
