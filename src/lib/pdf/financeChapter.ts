// ─────────────────────────────────────────────────────────────
//  src/lib/pdf/financeChapter.ts
//  Wealth chapter for the chart dossier (Gold+ export, Platinum email
//  and bulk ZIP): the money snapshot, wealth yogas, the coming money
//  periods and windows, and the planets to strengthen. Server only
//  (slow-planet samples come from the ephemeris).
// ─────────────────────────────────────────────────────────────

import type { EngineLang } from '@/lib/engine/lang'
import type { Band } from '@/lib/engine/finance/types'
import { sampleMonthlySky } from '@/lib/engine/finance/sky'
import { buildFinanceReading } from '@/lib/readings/finance'
import { GRAHA_HI } from '@/i18n/jyotish'
import { GRAHA_NAMES, type ChartOutput, type GrahaId } from '@/types/astrology'

const EN = {
  badge: 'Finance & Wealth',
  title: 'Dhana Vichar',
  running: 'Running period',
  until: 'until',
  snapshot: 'Money snapshot',
  thReading: 'Reading',
  thBand: 'Band',
  thWhy: 'Why',
  yogas: 'Wealth yogas',
  noYogas: 'No wealth yoga formed.',
  periods: 'Coming money periods',
  thPeriod: 'Period',
  thFrom: 'From',
  thTo: 'To',
  thAgree: 'Systems that agree',
  windows: 'Money windows (next 24 months)',
  peak: 'Peak',
  caution: 'Caution',
  noWindows: 'No clear peak or caution window.',
  remedies: 'Planets to strengthen',
  noRemedies: 'No money planet is under strain.',
  status: { present: 'present', weak: 'weak', cancelled: 'cancelled' },
  band: { strong: 'Strong', supportive: 'Supportive', mixed: 'Mixed', weak: 'Weak' } as Record<Band, string>,
  need: { high: 'needs care', moderate: 'some care', low: 'steady' },
  disclaimer: 'Astrology describes tendencies, not outcomes. This is not financial or investment advice.',
}

const HI: typeof EN = {
  badge: 'धन एवं संपत्ति',
  title: 'धन विचार',
  running: 'चालू दशा',
  until: 'तक',
  snapshot: 'धन सार',
  thReading: 'पाठ',
  thBand: 'स्तर',
  thWhy: 'कारण',
  yogas: 'धन योग',
  noYogas: 'कोई धन योग नहीं बना।',
  periods: 'आगामी धन अवधियाँ',
  thPeriod: 'अवधि',
  thFrom: 'से',
  thTo: 'तक',
  thAgree: 'सहमत विधियाँ',
  windows: 'धन के अवसर (अगले 24 महीने)',
  peak: 'शुभ',
  caution: 'सावधानी',
  noWindows: 'कोई स्पष्ट शुभ या सावधानी अवधि नहीं।',
  remedies: 'जिन ग्रहों को बल दें',
  noRemedies: 'धन का कोई ग्रह दबाव में नहीं है।',
  status: { present: 'उपस्थित', weak: 'दुर्बल', cancelled: 'भंग' },
  band: { strong: 'प्रबल', supportive: 'सहायक', mixed: 'मिश्रित', weak: 'दुर्बल' },
  need: { high: 'ध्यान ज़रूरी', moderate: 'थोड़ा ध्यान', low: 'स्थिर' },
  disclaimer: 'ज्योतिष प्रवृत्तियाँ बताता है, परिणाम नहीं। यह वित्तीय या निवेश सलाह नहीं है।',
}

const BAND_COLOR: Record<Band, string> = { strong: '#8a6d1d', supportive: '#1f7a6d', mixed: '#666', weak: '#a33a3a' }

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const TABLE = 'width:100%;border-collapse:collapse;font-size:11px;margin:0.3rem 0 0.8rem'
const TD = 'border:1px solid #e5d9b0;padding:4px 6px;vertical-align:top'
const TH = `${TD};background:#faf5e6;text-align:left`
const H3 = 'font-size:13px;margin:0.9rem 0 0.2rem;color:#8a6d1d'

export function buildFinanceChapterHtml(chart: ChartOutput, lang: EngineLang = 'en', now: Date = new Date()): string {
  const L = lang === 'hi' ? HI : EN
  const g = (id: GrahaId) => (lang === 'hi' ? GRAHA_HI[id] : GRAHA_NAMES[id]) ?? id
  const day = (iso: string) => new Date(iso).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { year: 'numeric', month: 'short', day: 'numeric' })
  const month = (ym: string) => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { year: 'numeric', month: 'short' })
  const band = (b: Band) => `<strong style="color:${BAND_COLOR[b]}">${L.band[b]}</strong>`

  let r
  try {
    r = buildFinanceReading(chart, { plan: 'gold', lang, now, sky: sampleMonthlySky(now, 24) })
  } catch {
    return ''
  }

  const current = r.current
    ? `<p style="font-size:12px;margin:0.3rem 0 0.6rem">${L.running}: <strong>${esc(g(r.current.md))}–${esc(g(r.current.ad))}</strong>, ${L.until} ${esc(day(r.current.end))} · ${band(r.current.band)}</p>`
    : ''

  const snapRows = r.snapshot.map(s => `
    <tr>
      <td style="${TD}"><strong>${esc(s.label)}</strong><br/><span style="color:#555">${esc(s.headline)}</span></td>
      <td style="${TD}">${band(s.band)}</td>
      <td style="${TD}">${[...s.up.slice(0, 2).map(f => `+ ${esc(f.text)}`), ...s.down.slice(0, 2).map(f => `− ${esc(f.text)}`)].join('<br/>') || '—'}</td>
    </tr>`).join('')

  const yogas = r.yogas.filter(y => y.nature === 'wealth').slice(0, 8).map(y =>
    `<li><strong>${esc(y.name)}</strong> (${L.status[y.status]}) — ${esc(y.meaning)}</li>`).join('')

  const periods = (r.timeline?.periods ?? []).filter(p => p.isCurrent || Date.parse(p.start) > now.getTime()).slice(0, 8).map(p => `
    <tr>
      <td style="${TD}">${esc(g(p.md))}–${esc(g(p.ad))}</td>
      <td style="${TD}">${esc(day(p.start))}</td>
      <td style="${TD}">${esc(day(p.end))}</td>
      <td style="${TD}">${band(p.band)}</td>
      <td style="${TD}">${p.agree}/3</td>
    </tr>`).join('')

  const windows = (r.windows?.windows ?? []).map(w =>
    `<li><strong style="color:${w.kind === 'peak' ? BAND_COLOR.strong : BAND_COLOR.weak}">${w.kind === 'peak' ? L.peak : L.caution}</strong>: ${esc(month(w.start))}${w.end !== w.start ? ` – ${esc(month(w.end))}` : ''}</li>`).join('')

  const remedies = (r.remedies?.planets ?? []).filter(p => p.need !== 'low').slice(0, 3).map(p => {
    const practice = [...p.teaching.spiritual, ...p.teaching.donation, ...p.teaching.behavioral].slice(0, 2)
    return `<li><strong>${esc(g(p.planet))}</strong> (${L.need[p.need]}): ${p.reasons.map(esc).join(' ')}${practice.length ? `<br/><span style="color:#555">${practice.map(esc).join(' · ')}</span>` : ''}</li>`
  }).join('')

  return `
  <div class="page">
    <div class="section-badge">${L.badge}</div>
    <h2 class="section-title"><span>₹</span> ${L.title}</h2>
    ${current}
    <h3 style="${H3}">${L.snapshot}</h3>
    <table style="${TABLE}">
      <thead><tr><th style="${TH}">${L.thReading}</th><th style="${TH}">${L.thBand}</th><th style="${TH}">${L.thWhy}</th></tr></thead>
      <tbody>${snapRows}</tbody>
    </table>
    <h3 style="${H3}">${L.yogas}</h3>
    <ul style="font-size:11px;line-height:1.45;margin:0">${yogas || `<li>${L.noYogas}</li>`}</ul>
  </div>
  <div class="page">
    <div class="section-badge">${L.badge}</div>
    <h3 style="${H3}">${L.periods}</h3>
    <table style="${TABLE}">
      <thead><tr><th style="${TH}">${L.thPeriod}</th><th style="${TH}">${L.thFrom}</th><th style="${TH}">${L.thTo}</th><th style="${TH}">${L.thBand}</th><th style="${TH}">${L.thAgree}</th></tr></thead>
      <tbody>${periods}</tbody>
    </table>
    <h3 style="${H3}">${L.windows}</h3>
    <ul style="font-size:11px;line-height:1.45;margin:0">${windows || `<li>${L.noWindows}</li>`}</ul>
    <h3 style="${H3}">${L.remedies}</h3>
    <ul style="font-size:11px;line-height:1.45;margin:0">${remedies || `<li>${L.noRemedies}</li>`}</ul>
    <p style="font-size:10px;color:#888;margin-top:1rem">${L.disclaimer}</p>
  </div>`
}
