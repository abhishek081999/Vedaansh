'use client'
// SBC stock panel: the day signal and the small signal-dot / allocation-bar blocks.

import { GRAHA_HI } from '@/i18n/jyotish'
import type { GrahaId } from '@/types/astrology'
import { STOCK_EN, STOCK_HI } from './sbcStockData'
import type { TithiInfo, TransitGraha, Props } from './sbcStockData'

// ── Helpers ───────────────────────────────────────────────────

/** Index into WEEKDAY_PLAN, which starts on Monday. */
export function getDayOfWeek(dateStr: string): number {
  const js = new Date(dateStr + 'T12:00:00').getDay() // 0=Sun … 6=Sat
  return (js + 6) % 7
}

export function getNakLord(lonSidereal: number): string {
  const nak = Math.floor((lonSidereal % 360) / (360 / 27))
  const lords = ['Ke','Ve','Su','Mo','Ma','Ra','Ju','Sa','Me','Ke','Ve','Su','Mo','Ma','Ra','Ju','Sa','Me','Ke','Ve','Su','Mo','Ma','Ra','Ju','Sa','Me']
  return lords[nak] ?? 'Ju'
}

// ── Signal Computation ────────────────────────────────────────

export function computeSignal(
  pulse:      Props['pulse'],
  tithi:      TithiInfo | null | undefined,
  transitDate: string,
  transitRaw: TransitGraha[],
  hi = false,
) {
  const T = hi ? STOCK_HI : STOCK_EN
  const s = (en: string, h: string) => (hi ? h : en)
  const gn = (id: string) => (hi ? GRAHA_HI[id as GrahaId] ?? id : id)
  let score = 0
  const reasons: { text: string; bull: boolean }[] = []

  // 1. Paksha
  if (tithi?.paksha === 'shukla') {
    score += 2; reasons.push({ text: s(`${tithi.name} (Shukla Paksha) — waxing moon, bullish sentiment`, `${tithi.name} (शुक्ल पक्ष) — बढ़ता चंद्र, तेज़ी की भावना`), bull: true })
  } else if (tithi?.paksha === 'krishna') {
    score -= 1; reasons.push({ text: s(`${tithi.name} (Krishna Paksha) — waning moon, cautious`, `${tithi.name} (कृष्ण पक्ष) — घटता चंद्र, सावधानी`), bull: false })
  }

  // 2. Weekday planet
  const dow = getDayOfWeek(transitDate)
  const dayMeta = T.WEEKDAY_PLAN[dow]!
  if (['Jupiter','Venus','Mercury'].includes(dayMeta.planetEn)) {
    score += 2; reasons.push({ text: s(`${dayMeta.day} ruled by ${dayMeta.planet} — bullish weekday`, `${dayMeta.day} का स्वामी ${dayMeta.planet} — तेज़ी का दिन`), bull: true })
  } else if (['Saturn','Mars'].includes(dayMeta.planetEn)) {
    score -= 1; reasons.push({ text: s(`${dayMeta.day} ruled by ${dayMeta.planet} — cautious weekday`, `${dayMeta.day} का स्वामी ${dayMeta.planet} — सावधानी का दिन`), bull: false })
  } else {
    reasons.push({ text: s(`${dayMeta.day} ruled by ${dayMeta.planet} — neutral`, `${dayMeta.day} का स्वामी ${dayMeta.planet} — तटस्थ`), bull: true })
  }

  // 3. Moon nakshatra lord
  const mo = transitRaw.find(g => g.id === 'Mo')
  if (mo) {
    const lord = getNakLord(mo.lonSidereal)
    const nakRow = T.NAK_TRADING[Math.floor((mo.lonSidereal % 360) / (360/27))]
    const nk = nakRow?.nak ?? '—'
    if (['Ju','Ve','Me'].includes(lord)) {
      score += 2; reasons.push({ text: s(`Moon in ${nk} (${lord} lord) — helpful planet nakshatra`, `चंद्र ${nk} में (स्वामी ${gn(lord)}) — शुभ ग्रह का नक्षत्र`), bull: true })
    } else if (['Sa','Ra','Ke'].includes(lord)) {
      score -= 2; reasons.push({ text: s(`Moon in ${nk} (${lord} lord) — difficult planet nakshatra`, `चंद्र ${nk} में (स्वामी ${gn(lord)}) — कठिन ग्रह का नक्षत्र`), bull: false })
    } else {
      score += 1; reasons.push({ text: s(`Moon in ${nk} (${lord} lord) — neutral nakshatra`, `चंद्र ${nk} में (स्वामी ${gn(lord)}) — तटस्थ नक्षत्र`), bull: true })
    }
  }

  // 4. Financial pulse
  if (pulse) {
    if (pulse.score > 15) { score += 2; reasons.push({ text: s(`SBC Vedha pulse strongly bullish (+${pulse.score})`, `सर्वतोभद्र वेध नब्ज़ में ज़ोरदार तेज़ी (+${pulse.score})`), bull: true }) }
    else if (pulse.score > 5)  { score += 1; reasons.push({ text: s(`SBC Vedha pulse moderately bullish (+${pulse.score})`, `सर्वतोभद्र वेध नब्ज़ में मध्यम तेज़ी (+${pulse.score})`), bull: true }) }
    else if (pulse.score < -15) { score -= 2; reasons.push({ text: s(`SBC Vedha pulse strongly bearish (${pulse.score})`, `सर्वतोभद्र वेध नब्ज़ में ज़ोरदार मंदी (${pulse.score})`), bull: false }) }
    else if (pulse.score < -5)  { score -= 1; reasons.push({ text: s(`SBC Vedha pulse moderately bearish (${pulse.score})`, `सर्वतोभद्र वेध नब्ज़ में मध्यम मंदी (${pulse.score})`), bull: false }) }
    else { reasons.push({ text: s(`SBC Vedha pulse neutral (${pulse.score})`, `सर्वतोभद्र वेध नब्ज़ तटस्थ (${pulse.score})`), bull: true }) }
  }

  // 5. Retrograde planets
  const retros = transitRaw.filter(g => g.isRetro && ['Ju','Ve'].includes(g.id))
  if (retros.length) {
    score -= 1
    const names = retros.map(g => (hi ? GRAHA_HI[g.id as GrahaId] : ({ Ju:'Jupiter', Ve:'Venus' } as Record<string, string>)[g.id])).join(', ')
    reasons.push({ text: s(`${names} retrograde — bullish planets weakened`, `${names} वक्री — तेज़ी देने वाले ग्रह कमज़ोर`), bull: false })
  }

  const level = score >= 6 ? 'STRONG BUY' : score >= 3 ? 'BUY' : score >= 0 ? 'NEUTRAL' : score >= -2 ? 'SELL' : 'STRONG SELL'
  const color  = score >= 6 ? '#4db66a' : score >= 3 ? '#a3c65a' : score >= 0 ? '#c9a84c' : score >= -2 ? '#FF8C00' : '#e84040'
  const dots   = score >= 6 ? 3 : score >= 3 ? 2 : score >= 0 ? 0 : score >= -2 ? -2 : -3

  return { score, level, color, dots, reasons }
}

// ── Sub-components ────────────────────────────────────────────

export function SignalDots({ level, color }: { level: string; color: string }) {
  const isBull = level.includes('BUY')
  const isBear = level.includes('SELL')
  const count  = level.startsWith('STRONG') ? 3 : level === 'BUY' || level === 'SELL' ? 2 : 1
  const dots   = isBull || isBear ? count : 1
  const sym    = isBull ? '' : isBear ? '' : ''
  return <span style={{ fontSize: 'var(--text-base)', letterSpacing: 0 }}>{Array(dots).fill(sym).join('')}</span>
}

export function AllocationBar({ items }: { items: { label: string; pct: number; color: string }[] }) {
  return (
    <div>
      <div style={{ display: 'flex', height: 12, borderRadius: 8, overflow: 'hidden', marginBottom: '0.5rem' }}>
        {items.map(item => (
          <div key={item.label} style={{ width: `${item.pct}%`, background: item.color, transition: 'width 0.6s ease' }} title={`${item.label}: ${item.pct}%`} />
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {items.map(item => (
          <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: item.color, flexShrink: 0 }} />
            <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{item.label}</span>
            <span style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: item.color }}>{item.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}
