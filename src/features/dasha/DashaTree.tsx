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

  const navtaraColor = navtara?.quality === 'auspicious'
    ? 'var(--teal)' : navtara?.quality === 'inauspicious' ? 'var(--rose)' : 'var(--amber)'

  return (
    <div data-cap="dasha-tree" style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.9rem' }}>

      {/* ── Compact header bar ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', paddingBottom: '0.3rem', borderBottom: '1px solid var(--border-soft)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 0, flexWrap: 'wrap' }}>
          {/* Mahadasha label */}
          {currentMahaNode && (
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', whiteSpace: 'nowrap', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.55rem', fontWeight: 600, letterSpacing: 0, color: 'var(--text-muted)', textTransform: 'none' }}>{t('md')}</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-gold)' }}>
                {lordNameIn(currentMahaNode.lord, hi)}
              </span>
              {showNakshatra && currentMahaNode.nakshatraIndex != null && (
                <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--amber)', whiteSpace: 'nowrap' }}>
                  · {nakshatraDisplay(currentMahaNode.nakshatraIndex, false, hi)}
                </span>
              )}
            </span>
          )}
          {/* Separator */}
          {currentMahaNode && fullCurrentCode && (
            <span style={{ color: 'var(--border-soft)', fontSize: '0.6rem' }}>·</span>
          )}
          {/* Full current dasha code */}
          {fullCurrentCode && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', fontWeight: 600, color: 'var(--teal)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {fullCurrentCode}
            </span>
          )}
          {/* Tara badge */}
          {navtara && (
            <span style={{ fontSize: '0.7rem', fontWeight: 600, padding: '1px 5px', borderRadius: 3, border: `1px solid ${navtaraColor}`, color: navtaraColor, whiteSpace: 'nowrap' }}>
              {t('tara', { n: navtara.num, name: hi ? termHi(navtara.name) : navtara.name })}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.3rem', flexShrink: 0, alignItems: 'center' }}>
          {isMobile && (
            <button
              type="button"
              onClick={() => setShowTimeOnMobile(!showTimeOnMobile)}
              style={{
                border: showTimeOnMobile ? '1px solid var(--gold)' : '1px solid var(--border-soft)',
                background: showTimeOnMobile ? 'var(--gold-faint)' : 'transparent',
                color: showTimeOnMobile ? 'var(--text-gold)' : 'var(--text-muted)',
                borderRadius: 4, padding: '0.1rem 0.35rem', fontSize: '0.6rem', cursor: 'pointer',
                fontWeight: 600, display: 'flex', alignItems: 'center', gap: '2px'
              }}
              title={t('timeTitle')}
            >
              {showTimeOnMobile ? t('timeOn') : t('time')}
            </button>
          )}
          {activePath.length > 0 && (
            <button type="button" onClick={() => setActivePath(activePath.slice(0, -1))}
              style={{ border: '1px solid var(--border-soft)', background: 'transparent', color: 'var(--text-muted)', borderRadius: 4, padding: '0.1rem 0.4rem', fontSize: '0.62rem', cursor: 'pointer' }}>
              {t('back')}
            </button>
          )}
          {currentPath.length > 0 && (
            <button type="button" onClick={() => setActivePath(currentPath)}
              style={{ border: '1px solid rgba(78,205,196,0.35)', background: 'rgba(78,205,196,0.08)', color: 'var(--teal)', borderRadius: 4, padding: '0.1rem 0.4rem', fontSize: '0.62rem', cursor: 'pointer' }}>
              {asOf ? t('atMoment') : t('current')}
            </button>
          )}
          {activePath.length > 0 && (
            <button type="button" onClick={() => setActivePath([])}
              style={{ border: '1px solid var(--border-soft)', background: 'transparent', color: 'var(--text-muted)', borderRadius: 4, padding: '0.1rem 0.4rem', fontSize: '0.62rem', cursor: 'pointer' }}>
              MD
            </button>
          )}
        </div>
      </div>

      {/* ── Breadcrumb path ── */}
      {activePath.length > 0 && (
        <div style={{ display: 'flex', gap: '0.2rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" onClick={() => setActivePath([])}
            style={{ border: 'none', background: 'none', color: 'var(--text-muted)', fontSize: '0.62rem', cursor: 'pointer', padding: '0 0.15rem' }}>
            {t('root')}
          </button>
          {activePath.map((node, i) => (
            <React.Fragment key={`bc-${node.lord}-${i}`}>
              <span style={{ color: 'var(--border)', fontSize: '0.6rem' }}>›</span>
              <button type="button" onClick={() => handleNavigate(node, i)}
                style={{ border: 'none', background: 'none', color: i === activePath.length - 1 ? 'var(--teal)' : 'var(--text-muted)', fontSize: '0.62rem', cursor: 'pointer', padding: '0 0.15rem', fontWeight: i === activePath.length - 1 ? 700 : 400 }}>
                {lordNameIn(node.lord, hi)}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* ── Dasha rows ── */}
      <div style={{
        borderRadius: 6, border: '1px solid var(--border-soft)',
        overflow: 'hidden', background: 'var(--surface-1)',
        overflowX: (isMobile && showTimeOnMobile) ? 'auto' : 'hidden'
      }}>
        <div style={{ minWidth: (isMobile && showTimeOnMobile) ? '380px' : 'auto' }}>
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
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: isMobile ? '0.35rem' : '0.5rem',
                  textAlign: 'left', border: 'none',
                  borderBottom: idx === currentList.length - 1 ? 'none' : '1px solid var(--border-soft)',
                  padding: isMobile ? '0.25rem 0.4rem' : '0.3rem 0.55rem',
                  background: isActiveRow ? 'rgba(78,205,196,0.09)' : 'transparent',
                  cursor: expandable ? 'pointer' : 'default',
                  borderLeft: isActiveRow ? `2px solid var(--teal)` : `2px solid transparent`,
                }}
              >
                {/* Planet color dot */}
                <span style={{ width: isMobile ? 4 : 6, height: isMobile ? 4 : 6, borderRadius: '50%', background: color, flexShrink: 0 }} />
                {/* Code */}
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: rowFontSize,
                  fontWeight: isActiveRow ? 800 : 500,
                  color: isActiveRow ? 'var(--teal)' : 'var(--text-primary)',
                  whiteSpace: 'nowrap', minWidth: isMobile ? '2rem' : '2.8rem',
                }}>
                  {codePathForNode(node)}
                </span>
                {/* Name (+ nakshatra for tribhagi mahadasha) */}
                <span style={{
                  fontSize: rowFontSize,
                  flex: 1,
                  fontWeight: isActiveRow ? 700 : 400,
                  color: isActiveRow ? 'var(--text-primary)' : 'var(--text-muted)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  minWidth: 0,
                }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {(hi ? undefined : node.label) || lordNameIn(node.lord, hi)}
                  </span>
                  {showNakshatra && node.level === 1 && node.nakshatraIndex != null && (
                    <span style={{
                      fontSize: `calc(${rowFontSize} - 0.04rem)`,
                      fontWeight: 600,
                      color: isActiveRow ? 'var(--amber)' : 'var(--text-gold)',
                      flexShrink: 0,
                    }}>
                      {nakshatraDisplay(node.nakshatraIndex, isMobile, hi)}
                    </span>
                  )}
                </span>
                {/* Date */}
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: dateFontSize,
                  fontWeight: isActiveRow ? 600 : 400,
                  color: isActiveRow ? 'var(--text-secondary)' : 'var(--text-muted)',
                  whiteSpace: 'nowrap', flexShrink: 0,
                }}>
                  {fmtDateCompact(node.start, timezone, isMobile && !showTimeOnMobile)}
                </span>
                {isActiveRow && (
                  <span style={{ fontSize: '0.58rem', fontWeight: 600, color: 'var(--teal)', whiteSpace: 'nowrap' }}>●</span>
                )}
                {expandable && (
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>›</span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Birth note ── */}
      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', opacity: 0.8 }}>
        {t('born', { born: fmtDate(birthDate, timezone, tag), cycle: fmtDate(nodes[0]?.start, timezone, tag) })}
      </div>
    </div>
  )
}
