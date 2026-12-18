'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaChakraEssentials.tsx
//  Prashna Essentials → Chakra (admins and power users, like all of
//  Essentials): the chapter's six chakras drawn for the cast chart —
//  Sarvatobhadra (9×9 grid, vedha lines per planet, RANTS points),
//  Surya and Chandra Kalanal, Sanghat Rashi and Nakshatra, and Kot —
//  each with its reading, then the reference notes.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { GRAHA_NAMES, NAKSHATRA_NAMES, RASHI_NAMES, type ChartOutput, type GrahaId, type Rashi } from '@/types/astrology'
import { GRAHA_HI, NAKSHATRA_HI, RASHI_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import {
  anshswaraTable, chakraSections, chandraZone, nak28Short, readChakras, SANGHAT_BASE, SANGHAT_LEFT, SANGHAT_RIGHT, suryaZone,
  type ChakraChart, type ChakraItem, type ChakraTone, type KotZone,
} from '@/lib/engine/prashnaChakra'

type View = 'sbc' | 'surya' | 'rahu' | 'chandra' | 'sanghatRashi' | 'sanghatNak' | 'kot'
const VIEWS: View[] = ['sbc', 'surya', 'rahu', 'chandra', 'sanghatRashi', 'sanghatNak', 'kot']
const TONE: Record<ChakraTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }

const card: React.CSSProperties = { padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.5rem', minWidth: 0 }
const h3: React.CSSProperties = { margin: 0, fontSize: 'var(--text-ui)', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }
const small: React.CSSProperties = { margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }
const ul: React.CSSProperties = { margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }
const svgText = { fontSize: 9, fill: 'var(--text-secondary)', textAnchor: 'middle' as const, dominantBaseline: 'middle' as const }
const tint = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`
const stage: React.CSSProperties = { alignSelf: 'stretch', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', padding: '0.75rem', borderRadius: 12, background: 'radial-gradient(circle at 50% 40%, var(--surface-1), var(--surface-0, var(--surface-1)))', border: '1px solid var(--border)' }
const guide = { stroke: 'var(--border-bright)', strokeWidth: 1.4, fill: 'none', strokeLinecap: 'round' as const, vectorEffect: 'non-scaling-stroke' as const }
function Legend({ items }: { items: Array<{ color: string; label: string }> }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.35rem 0.8rem', fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)' }}>
      {items.map(x => (
        <span key={x.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span aria-hidden style={{ width: 11, height: 11, borderRadius: 999, background: tint(x.color, 35), border: `2px solid ${x.color}` }} />{x.label}
        </span>
      ))}
    </div>
  )
}
const dot = (color: string) => <span aria-hidden style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 999, background: color, marginRight: 6, verticalAlign: 'middle' }} />
const ZONE_COLOR: Record<string, string> = { base: 'var(--rose)', trident: 'var(--rose)', horn: 'var(--gold)', gain: 'var(--teal)', inner: 'var(--teal)', outer: 'var(--accent)' }
const KOT_COLOR: Record<KotZone, string> = { middle: 'var(--rose)', wall: 'var(--gold)', outer: 'var(--accent)' }
const TRI_COLOR = ['var(--gold)', 'var(--teal)', 'var(--rose)', 'var(--accent)']
const SBC_KIND: Record<string, string> = { nak: 'var(--accent)', rashi: 'var(--teal)', tithi: 'var(--gold)', vowel: 'var(--rose)', letter: 'var(--text-secondary)' }
const chip = (color: string): React.CSSProperties => ({ padding: '0 4px', borderRadius: 999, fontSize: 'var(--text-3xs)', fontWeight: 800, lineHeight: 1.5, background: tint(color, 40), border: `1px solid ${color}`, color: 'var(--text-primary)' })

function Items({ items }: { items: ChakraItem[] }) {
  return <ul style={ul}>{items.map(it => <li key={it.id}>{dot(TONE[it.tone ?? 'neutral'])}{it.text}</li>)}</ul>
}

export function PrashnaChakraEssentials({ chart, standalone = false, initialView = 'sbc' }: { chart?: ChartOutput | null; at?: Date | null; standalone?: boolean; initialView?: View }) {
  const t = useTranslations('prashna.m1.essentials.chakra')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const gName = (g: GrahaId) => (hi ? GRAHA_HI[g] : GRAHA_NAMES[g])
  const gShort = (g: GrahaId | 'La') => (g === 'La' ? (hi ? 'लग्न' : 'Lg') : hi ? (GRAHA_HI[g] ?? g).slice(0, 2) : g)
  const sections = useMemo(() => chakraSections(lang), [lang])
  const ansh = useMemo(() => anshswaraTable(lang), [lang])
  const [view, setView] = useState<View>(initialView)
  const [nameSyl, setNameSyl] = useState('')
  const [spokenSyl, setSpokenSyl] = useState('')
  const [focus, setFocus] = useState<GrahaId | null>(null)

  const input = useMemo<ChakraChart | null>(() => {
    if (!chart) return null
    const tn = chart.panchang?.tithi?.number
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      ...(typeof tn === 'number' ? { tithi: tn } : {}),
      ...(nameSyl.trim() ? { nameSyllable: nameSyl.trim() } : {}),
      ...(spokenSyl.trim() ? { spokenSyllable: spokenSyl.trim() } : {}),
    }
  }, [chart, nameSyl, spokenSyl])
  const r = useMemo(() => (input ? readChakras(input, lang) : null), [input, lang])

  const reference = (name28: number | null) => (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
        <section aria-labelledby="chakra-anshswara" style={card}>
          <h3 id="chakra-anshswara" style={h3}>{t('anshswaraTitle')}</h3>
          <p style={small}>{t('anshswaraHint')}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.2rem 0.6rem', fontSize: 'var(--text-2xs)' }}>
            {ansh.map(row => (
              <div key={row.star28} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.4rem', padding: '0.1rem 0.3rem', borderRadius: 4, background: row.star28 === name28 ? 'color-mix(in srgb, var(--gold) 18%, transparent)' : undefined, color: row.star28 === name28 ? 'var(--text-gold)' : 'var(--text-secondary)' }}>
                <span>{row.star28 + 1}. {row.name}</span>
                <span lang="hi">{row.syllables.join(' ')}</span>
              </div>
            ))}
          </div>
        </section>
        {sections.map(s => (
          <section key={s.id} aria-labelledby={`chakra-ref-${s.id}`} style={card}>
            <h3 id={`chakra-ref-${s.id}`} style={h3}>{s.title}</h3>
            <ul style={{ ...ul, listStyle: 'disc', paddingLeft: '1.1rem' }}>{s.points.map(p => <li key={p}>{p}</li>)}</ul>
          </section>
        ))}
      </div>
  )
  const header = standalone && (
    <section style={{ ...card, borderColor: 'var(--gold)' }}>
      <h3 style={h3}>{t('standaloneTitle')}</h3>
      <p style={small}>{t('standaloneIntro')}</p>
    </section>
  )

  if (!r) return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {header}
      <section style={card}><p style={small}>{t('castHint')}</p></section>
      {reference(null)}
    </div>
  )

  // ── Planets on a 28-star count ──
  const on28 = (k: number) => r.sbc.planets.filter(p => p.star28 === k).map(p => p.id)
  const marks28 = (k: number) => [...(k === r.lagna28 ? ['La' as const] : []), ...on28(k)]

  // ── Sarvatobhadra grid ──
  const focusP = focus ? r.sbc.planets.find(p => p.id === focus) : null
  const hitKeys = new Map((focusP?.hits ?? []).map(h => [h.key, h.dir]))
  const targetKeys = new Set(r.sbc.targets.flatMap(x => x.keys))
  const sbc = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
     <div style={{ ...stage, overflowX: 'auto', alignItems: 'stretch' }}>
      <div role="img" aria-label={t('view.sbc')} style={{ display: 'grid', gridTemplateColumns: 'repeat(9, minmax(52px, 1fr))', gap: 3, minWidth: 500 }}>
        {r.sbc.grid.flat().map(cell => {
          const key = `${cell.r},${cell.c}`
          const ps = r.sbc.planets.filter(p => p.cell[0] === cell.r && p.cell[1] === cell.c)
          const lagnaHere = cell.kind === 'nak' && cell.star28 === r.lagna28
          const hit = hitKeys.get(key)
          const isTarget = targetKeys.has(key)
          return (
            <div key={key} title={cell.sub ?? cell.label} style={{
              minHeight: 54, padding: 3, borderRadius: 6, fontSize: cell.kind === 'nak' ? 'var(--text-2xs)' : cell.kind === 'vowel' || cell.kind === 'letter' ? 'var(--text-ui)' : 'var(--text-xs)', lineHeight: 1.2, textAlign: 'center',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
              background: hit ? tint(focusP?.malefic ? 'var(--rose)' : 'var(--teal)', 38) : tint(SBC_KIND[cell.kind], cell.kind === 'letter' ? 8 : 18),
              border: `${isTarget ? 2 : 1}px solid ${isTarget ? 'var(--gold)' : tint(SBC_KIND[cell.kind], 45)}`, boxShadow: isTarget ? '0 0 0 2px ' + tint('var(--gold)', 30) : undefined,
              color: 'var(--text-primary)',
            }}>
              <span style={{ fontWeight: cell.kind === 'letter' ? 500 : 650, color: cell.kind === 'tithi' ? 'var(--text-gold)' : undefined }}>{cell.label}</span>
              {cell.sub && <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-secondary)' }}>{cell.sub}</span>}
              {(ps.length > 0 || lagnaHere) && (
                <span style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2 }}>
                  {lagnaHere && <span style={chip('var(--gold)')}>{gShort('La')}</span>}
                  {ps.map(p => <span key={p.id} style={chip(p.malefic ? 'var(--rose)' : 'var(--teal)')}>{gShort(p.id)}{p.motion === 'vakri' && p.id !== 'Ra' && p.id !== 'Ke' ? 'ᴿ' : ''}</span>)}
                </span>
              )}
            </div>
          )
        })}
      </div>
      <Legend items={[{ color: SBC_KIND.nak, label: t('legend.nak') }, { color: SBC_KIND.rashi, label: t('legend.rashi') }, { color: SBC_KIND.tithi, label: t('legend.tithi') }, { color: SBC_KIND.vowel, label: t('legend.vowel') }, { color: 'var(--gold)', label: t('legend.target') }]} />
     </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
        <span style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)' }}>{t('showVedha')}</span>
        {r.sbc.planets.map(p => (
          <button key={p.id} type="button" aria-pressed={focus === p.id} onClick={() => setFocus(focus === p.id ? null : p.id)}
            style={{ padding: '0.25rem 0.6rem', borderRadius: 999, fontSize: 'var(--text-xs)', fontWeight: 600, cursor: 'pointer', border: `1.5px solid ${p.malefic ? 'var(--rose)' : 'var(--teal)'}`, background: focus === p.id ? tint(p.malefic ? 'var(--rose)' : 'var(--teal)', 35) : tint(p.malefic ? 'var(--rose)' : 'var(--teal)', 10), color: 'var(--text-primary)' }}>
            {gName(p.id)} · {t(`motion.${p.motion}`)}
          </button>
        ))}
      </div>
      {focusP && <p style={{ ...small, fontSize: 'var(--text-2xs)' }}>{t('vedhaDirs', { planet: gName(focusP.id), dirs: focusP.dirs.map(d => t(`dir.${d}`)).join(', ') })}</p>}
    </div>
  )

  // ── Node shared by the star chakras ──
  const star = (n: number, k: number, x: number, y: number, color: string) => {
    const m = marks28(k), big = m.length > 0
    return (
      <g key={n}>
        {big && <circle cx={x} cy={y} r={17.5} fill="none" stroke="var(--gold)" strokeWidth={1.4} strokeDasharray="3 2" />}
        <circle cx={x} cy={y} r={big ? 14.5 : 13} fill={tint(color, big ? 40 : 22)} stroke={color} strokeWidth={big ? 2.4 : 1.8} />
        <text x={x} y={y - (big ? 6 : 3.5)} {...svgText} fontSize={big ? 8.5 : 9} fontWeight={700} fill="var(--text-primary)">{n}</text>
        <text x={x} y={y + (big ? 5 : 6)} {...svgText} fontSize={big ? 8 : 6.8} fontWeight={big ? 800 : 500} fill={big ? 'var(--text-primary)' : 'var(--text-secondary)'}>{big ? m.map(gShort).join(' ') : nak28Short(k, lang).slice(0, 4)}</text>
      </g>
    )
  }

  // ── Surya (and Rahu) Kalanal, laid out as the chapter draws it ──
  const SURYA_AT: Record<number, [number, number]> = {
    1: [150, 312], 2: [236, 305], 3: [258, 282], 4: [266, 254], 5: [274, 230], 6: [274, 185], 7: [274, 140], 8: [264, 114], 9: [232, 95],
    10: [284, 62], 11: [266, 30], 12: [236, 18], 13: [206, 30], 14: [180, 30], 15: [150, 18], 16: [120, 30], 17: [94, 30], 18: [64, 18], 19: [34, 30],
    20: [16, 62], 21: [68, 95], 22: [36, 114], 23: [26, 140], 24: [26, 185], 25: [26, 230], 26: [34, 254], 27: [42, 282], 28: [64, 305],
  }
  const SK = 1.3, SO = 12
  const suryaDiagram = (start: number, label: string) => (
    <div style={stage}>
      <svg viewBox={`0 0 ${300 * SK + SO * 2} ${330 * SK + SO * 2}`} role="img" aria-label={label} style={{ width: '100%', maxWidth: 480 }}>
        <g transform={`translate(${SO} ${SO}) scale(${SK})`}>
          {[64, 150, 236].map(x => <g key={x}><path d={`M ${x - 30} 30 Q ${x - 30} 58 ${x} 58 Q ${x + 30} 58 ${x + 30} 30`} {...guide} stroke="var(--rose)" strokeWidth={2} /><line x1={x} y1={18} x2={x} y2={x === 150 ? 300 : 293} {...guide} /></g>)}
          <path d="M 40 140 Q 18 110 18 62" {...guide} stroke="var(--gold)" strokeWidth={2} /><path d="M 260 140 Q 282 110 282 62" {...guide} stroke="var(--gold)" strokeWidth={2} />
          {[140, 185, 230].map(y => <line key={y} x1={40} y1={y} x2={260} y2={y} {...guide} />)}
          <line x1={230} y1={95} x2={70} y2={280} {...guide} /><line x1={70} y1={95} x2={230} y2={280} {...guide} />
        </g>
        {Array.from({ length: 28 }, (_, i) => i + 1).map(n => star(n, (start + n - 1) % 28, SO + SURYA_AT[n][0] * SK, SO + SURYA_AT[n][1] * SK, ZONE_COLOR[suryaZone(n)]))}
      </svg>
      <Legend items={[{ color: 'var(--teal)', label: t('suryaZone.gain') }, { color: 'var(--gold)', label: t('suryaZone.horn') }, { color: 'var(--rose)', label: `${t('suryaZone.base')} · ${t('suryaZone.trident')}` }]} />
    </div>
  )

  // ── Chandra Kalanal: four tridents round a circle, counted clockwise from the top ──
  const chandraDiagram = (() => {
    const cx = 190, cy = 190
    const INNER_DIAG: Record<number, number> = { 4: -45, 5: -45, 11: 45, 12: 45, 18: 135, 19: 135, 25: -135, 26: -135 }
    const at = (n: number) => {
      const z = chandraZone(n)
      const TRI_MID: Record<number, number> = { 1: -90, 8: 0, 15: 90, 22: 180 }
      const triMid = [1, 8, 15, 22].find(m => n === m || n === m - 1 || n === m + 1 || (m === 1 && n === 28))
      const deg = z === 'inner' ? INNER_DIAG[n] + ([4, 11, 18, 25].includes(n) ? -18 : 18)
        : z === 'trident' && triMid != null ? TRI_MID[triMid] + (n === triMid ? 0 : n === triMid + 1 ? 17 : -17)
          : -90 + (n - 1) * (360 / 28)
      const rad = z === 'trident' ? 162 : z === 'outer' ? 116 : 62
      const a = deg * Math.PI / 180
      return { x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a), z }
    }
    return (
      <div style={stage}>
        <svg viewBox="0 0 380 380" role="img" aria-label={t('view.chandra')} style={{ width: '100%', maxWidth: 480 }}>
          <circle cx={cx} cy={cy} r={86} fill={tint('var(--teal)', 10)} stroke="var(--teal)" strokeWidth={2} />
          {[0, 45, 90, 135].map(a => { const rad = a * Math.PI / 180; return <line key={a} x1={cx - 182 * Math.cos(rad)} y1={cy - 182 * Math.sin(rad)} x2={cx + 182 * Math.cos(rad)} y2={cy + 182 * Math.sin(rad)} {...guide} /> })}
          {[28, 7, 14, 21].map(first => {
            const a = at(first), b = at(first === 28 ? 2 : first + 2), mid = at(first === 28 ? 1 : first + 1)
            const qx = cx + (mid.x - cx) * 0.74, qy = cy + (mid.y - cy) * 0.74
            return <path key={first} d={`M ${a.x} ${a.y} Q ${qx} ${qy} ${b.x} ${b.y}`} {...guide} stroke="var(--rose)" strokeWidth={2.4} />
          })}
          {Array.from({ length: 28 }, (_, i) => i + 1).map(n => { const p = at(n); return star(n, (r.moon28 + n - 1) % 28, p.x, p.y, ZONE_COLOR[p.z]) })}
        </svg>
        <Legend items={[{ color: 'var(--teal)', label: t('chandraZone.inner') }, { color: 'var(--accent)', label: t('chandraZone.outer') }, { color: 'var(--rose)', label: t('chandraZone.trident') }]} />
      </div>
    )
  })()

  // ── Sanghat Rashi: four triangles as drawn ──
  const sanghatRashi = (() => {
    const at: Record<number, [number, number]> = {
      1: [36, 36], 2: [36, 86], 3: [36, 136], 4: [36, 186], 12: [324, 36], 11: [274, 86], 10: [224, 136], 9: [174, 186],
      5: [174, 324], 6: [224, 324], 7: [274, 324], 8: [324, 324],
    }
    const tri: Array<[number, number, number]> = [[1, 12, 8], [2, 11, 7], [3, 10, 6], [4, 9, 5]]
    const setOf = (ri: number) => tri.findIndex(x => x.includes(ri))
    const moonR = r.sanghatRashi.points.find(p => p.id === 'moon')?.on
    return (
      <div style={stage}>
        <svg viewBox="0 0 360 360" role="img" aria-label={t('view.sanghatRashi')} style={{ width: '100%', maxWidth: 440 }}>
          {tri.map(([a, b, c2], i) => <polygon key={a} points={[a, b, c2].map(x => at[x].join(',')).join(' ')} fill={tint(TRI_COLOR[i], 6)} stroke={TRI_COLOR[i]} strokeWidth={1.8} strokeOpacity={0.85} />)}
          {Object.entries(at).map(([k, [x, y]]) => {
            const ri = Number(k) as Rashi
            const ps = r.sbc.planets.filter(p => (input!.grahas.find(g => g.id === p.id)?.rashi) === ri).map(p => p.id)
            const isL = ri === r.sanghatRashi.points[0].on, isM = ri === moonR
            const col = TRI_COLOR[setOf(ri)]
            return (
              <g key={k}>
                {(isL || isM) && <circle cx={x} cy={y} r={25} fill="none" stroke={isL ? 'var(--gold)' : 'var(--teal)'} strokeWidth={2} strokeDasharray="3 2" />}
                <circle cx={x} cy={y} r={20} fill={tint(col, ps.length ? 36 : 20)} stroke={col} strokeWidth={2} />
                <text x={x} y={y - (ps.length ? 5 : 0)} {...svgText} fontSize={9} fontWeight={700} fill="var(--text-primary)">{hi ? RASHI_HI[ri] : RASHI_NAMES[ri].slice(0, 3)}</text>
                {ps.length > 0 && <text x={x} y={y + 7} {...svgText} fontSize={8} fontWeight={800} fill="var(--text-primary)">{ps.map(gShort).join(' ')}</text>}
              </g>
            )
          })}
        </svg>
        <Legend items={[{ color: 'var(--gold)', label: t('legend.lagna') }, { color: 'var(--teal)', label: t('legend.moon') }]} />
      </div>
    )
  })()

  // ── Sanghat Nakshatra: the triangle ──
  const sanghatNak = (() => {
    const nak27 = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / (360 / 27)) % 27
    const ax = 190, ay = 24, bl: [number, number] = [26, 338], br: [number, number] = [354, 338]
    const pt = (n: number): [number, number] => {
      const li = SANGHAT_LEFT.indexOf(n), ri = SANGHAT_RIGHT.indexOf(n), bi = SANGHAT_BASE.indexOf(n)
      if (li >= 0) { const f = (li + 1) / 10; return [ax + (bl[0] - ax) * f - 10, ay + (bl[1] - ay) * f] }
      if (ri >= 0) { const f = (ri + 1) / 10; return [ax + (br[0] - ax) * f + 10, ay + (br[1] - ay) * f] }
      const f = (bi + 1) / 10; return [bl[0] + (br[0] - bl[0]) * f, bl[1] + 18]
    }
    const lagnaN = r.sanghatNak.points[0].on, moonN = r.sanghatNak.points.find(p => p.id === 'moon')?.on
    const lines: Array<[number, number]> = []
    for (let i = 0; i < 9; i++) { lines.push([SANGHAT_LEFT[i], SANGHAT_RIGHT[i]]); lines.push([SANGHAT_LEFT[i], SANGHAT_BASE[8 - i]]); lines.push([SANGHAT_RIGHT[i], SANGHAT_BASE[i]]) }
    const hot = new Set([lagnaN, moonN])
    const sideCol = (n: number) => (n <= 8 ? 'var(--gold)' : n <= 17 ? 'var(--teal)' : 'var(--accent)')
    return (
      <div style={stage}>
        <svg viewBox="0 0 380 380" role="img" aria-label={t('view.sanghatNak')} style={{ width: '100%', maxWidth: 480 }}>
          {lines.map(([a, b]) => { const [x1, y1] = pt(a), [x2, y2] = pt(b); const on = hot.has(a) || hot.has(b); return <line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? (a === lagnaN || b === lagnaN ? 'var(--gold)' : 'var(--teal)') : 'var(--border-bright)'} strokeWidth={on ? 2.4 : 1} strokeOpacity={on ? 1 : 0.7} /> })}
          {Array.from({ length: 27 }, (_, n) => {
            const [x, y] = pt(n)
            const ps = input!.grahas.filter(g => ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'].includes(g.id) && nak27(g.lonSidereal) === n).map(g => g.id)
            const col = sideCol(n)
            return (
              <g key={n}>
                {hot.has(n) && <circle cx={x} cy={y} r={19} fill="none" stroke={n === lagnaN ? 'var(--gold)' : 'var(--teal)'} strokeWidth={2} strokeDasharray="3 2" />}
                <circle cx={x} cy={y} r={ps.length ? 15 : 13} fill={tint(col, ps.length ? 38 : 20)} stroke={col} strokeWidth={1.8} />
                <text x={x} y={y - (ps.length ? 4.5 : 0)} {...svgText} fontSize={6.8} fontWeight={600} fill="var(--text-primary)">{hi ? NAKSHATRA_HI[n].slice(0, 4) : nak28Short(n <= 20 ? n : n + 1)}</text>
                {ps.length > 0 && <text x={x} y={y + 6} {...svgText} fontSize={7.5} fontWeight={800} fill="var(--text-primary)">{ps.map(gShort).join(' ')}</text>}
              </g>
            )
          })}
        </svg>
        <Legend items={[{ color: 'var(--gold)', label: t('legend.lagna') }, { color: 'var(--teal)', label: t('legend.moon') }]} />
      </div>
    )
  })()

  // ── Kot: enter from a corner, leave along an axis; the first side starts top-left ──
  const kot = (() => {
    const cx = 190, cy = 190
    const D: Record<string, number> = { bahya: 165, prakara: 115, madhya: 80, stambha: 36 }
    const place = (count: number, layer: string) => {
      const side = Math.floor((count - 1) / 7), pos = (count - 1) % 7
      const d = D[layer]
      let [x, y] = pos < 3 ? [-d * 0.92, -d * 0.92] : [0, -d]
      for (let i = 0; i < side; i++) [x, y] = [-y, x]
      return { x: cx + x, y: cy + y }
    }
    const cells = Array.from({ length: 28 }, (_, i) => i + 1)
    const LAYERS = ['bahya', 'prakara', 'madhya', 'stambha', 'madhya', 'prakara', 'bahya']
    const zoneOf = (l: string): KotZone => (l === 'bahya' ? 'outer' : l === 'prakara' ? 'wall' : 'middle')
    return (
      <div style={stage}>
        <svg viewBox="0 0 380 380" role="img" aria-label={t('view.kot')} style={{ width: '100%', maxWidth: 500 }}>
          <defs><marker id="kot-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--border-bright)" /></marker></defs>
          <rect x={cx - 128} y={cy - 128} width={256} height={256} rx={6} fill={tint('var(--gold)', 22)} stroke="var(--gold)" strokeWidth={2.2} />
          <rect x={cx - 98} y={cy - 98} width={196} height={196} rx={4} fill={tint('var(--rose)', 16)} stroke="var(--gold)" strokeWidth={2.2} />
          {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([dx, dy]) => <line key={`d${dx}${dy}`} x1={cx + dx * 185} y1={cy + dy * 185} x2={cx + dx * 40} y2={cy + dy * 40} {...guide} strokeDasharray="4 3" markerEnd="url(#kot-arrow)" />)}
          {[[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => <line key={`a${dx}${dy}`} x1={cx + dx * 20} y1={cy + dy * 20} x2={cx + dx * 185} y2={cy + dy * 185} {...guide} strokeDasharray="4 3" markerEnd="url(#kot-arrow)" />)}
          {cells.map(n => {
            const layer = LAYERS[(n - 1) % 7]
            const { x, y } = place(n, layer)
            const k = (r.moon28 + n - 1) % 28
            const ps = r.kot.placed.filter(p => p.star28 === k)
            const col = ps.length ? (ps.some(p => p.malefic) ? 'var(--rose)' : ps.every(p => p.id === 'La') ? 'var(--gold)' : 'var(--teal)') : KOT_COLOR[zoneOf(layer)]
            return (
              <g key={n}>
                {ps.length > 0 && <circle cx={x} cy={y} r={ps.length > 1 ? 23 : 20} fill="none" stroke={col} strokeWidth={1.4} strokeDasharray="3 2" />}
                <circle cx={x} cy={y} r={ps.length > 1 ? 19 : ps.length ? 16 : 13} fill={ps.length ? tint(col, 40) : 'var(--surface-2)'} stroke={col} strokeWidth={ps.length ? 2.4 : 1.6} />
                <text x={x} y={y - (ps.length ? 5 : 0)} {...svgText} fontSize={7} fontWeight={650} fill="var(--text-primary)">{nak28Short(k, lang).slice(0, 4)}</text>
                {ps.length > 0 && <text x={x} y={y + 6} {...svgText} fontSize={ps.length > 1 ? 6.8 : 7.5} fontWeight={800} fill="var(--text-primary)">{ps.map(p => `${gShort(p.id)}${p.path === 'entering' ? '↘' : p.path === 'exiting' ? '↗' : ''}`).join(' ')}</text>}
              </g>
            )
          })}
        </svg>
        <Legend items={[{ color: 'var(--rose)', label: `${t('kotMiddle')} · ${t('legend.malefic')}` }, { color: 'var(--gold)', label: `${t('kotWall')} · ${t('legend.lagna')}` }, { color: 'var(--teal)', label: t('legend.benefic') }, { color: 'var(--accent)', label: t('legend.outer') }]} />
      </div>
    )
  })()

  const body: Record<View, { diagram: React.ReactNode; items: ChakraItem[]; note: string }> = {
    sbc: { diagram: sbc, items: r.sbc.items, note: t('note.sbc') },
    surya: { diagram: suryaDiagram(r.sun28, t('view.surya')), items: r.surya.items, note: t('note.surya') },
    rahu: { diagram: suryaDiagram(r.rahu.start28, t('view.rahu')), items: r.rahu.items, note: t('note.rahu') },
    chandra: { diagram: chandraDiagram, items: r.chandra.items, note: t('note.chandra') },
    sanghatRashi: { diagram: sanghatRashi, items: r.sanghatRashi.items, note: t('note.sanghatRashi') },
    sanghatNak: { diagram: sanghatNak, items: r.sanghatNak.items, note: t('note.sanghatNak') },
    kot: { diagram: kot, items: r.kot.items, note: t('note.kot') },
  }
  const verdicts: Array<{ v: View; text: string; tone: ChakraTone }> = [
    { v: 'sbc', text: t(`verdict.${r.sbc.verdict}`), tone: r.sbc.verdict === 'favourable' ? 'good' : r.sbc.verdict === 'unfavourable' ? 'bad' : 'mixed' },
    { v: 'surya', text: t(`suryaZone.${r.surya.points[0].zone}`), tone: r.surya.points[0].tone },
    { v: 'chandra', text: t(`chandraZone.${r.chandra.points[0].zone}`), tone: r.chandra.points[0].tone },
    { v: 'kot', text: t(`kot.${r.kot.danger}`), tone: r.kot.danger === 'grave' ? 'bad' : r.kot.danger === 'watch' ? 'mixed' : 'good' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {header}
      <section style={card} aria-label={t('inputsTitle')}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)' }}>
            {t('nameLabel')}
            <input value={nameSyl} onChange={e => setNameSyl(e.target.value)} placeholder={t('namePlaceholder')} lang="hi" style={{ width: 140 }} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)' }}>
            {t('spokenLabel')}
            <input value={spokenSyl} onChange={e => setSpokenSyl(e.target.value)} placeholder={t('spokenPlaceholder')} lang="hi" style={{ width: 140 }} />
          </label>
        </div>
        <p style={{ ...small, fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>
          {t('stars', { lagna: nak28Short(r.lagna28, lang), moon: nak28Short(r.moon28, lang), sun: nak28Short(r.sun28, lang), tithi: r.tithi })}
          {r.name28 != null ? ` · ${t('nameStar', { star: nak28Short(r.name28, lang) })}` : nameSyl.trim() ? ` · ${t('nameUnknown')}` : ''}
        </p>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem' }}>
        {verdicts.map(x => (
          <button key={x.v} type="button" onClick={() => setView(x.v)} style={{ textAlign: 'left', padding: '0.45rem 0.6rem', borderRadius: 8, cursor: 'pointer', background: 'var(--surface-1)', border: `1px solid ${view === x.v ? 'var(--gold)' : 'var(--border-soft)'}` }}>
            <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{t(`view.${x.v}`)}</div>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: TONE[x.tone] }}>{x.text}</div>
          </button>
        ))}
      </div>

      <div role="tablist" aria-label={t('viewsLabel')} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
        {VIEWS.map(v => (
          <button key={v} role="tab" type="button" aria-selected={view === v} onClick={() => setView(v)}
            style={{ padding: '0.3rem 0.65rem', borderRadius: 999, fontSize: 'var(--text-xs)', cursor: 'pointer', border: `1px solid ${view === v ? 'var(--gold)' : 'var(--border-soft)'}`, background: view === v ? 'var(--surface-1)' : 'transparent', color: view === v ? 'var(--text-gold)' : 'var(--text-secondary)' }}>
            {t(`view.${v}`)}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
        <section role="tabpanel" aria-label={t(`view.${view}`)} style={card}>
          <h3 style={h3}>{t(`view.${view}`)}</h3>
          {body[view].diagram}
          <p style={{ ...small, fontSize: 'var(--text-xs)' }}>{body[view].note}</p>
        </section>
        <section style={card} aria-label={t('readingTitle')}>
          <h3 style={h3}>{t('readingTitle')}</h3>
          <Items items={body[view].items} />
        </section>
      </div>

      {reference(r.name28)}
    </div>
  )
}
