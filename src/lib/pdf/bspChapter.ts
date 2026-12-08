// ─────────────────────────────────────────────────────────────
//  src/lib/pdf/bspChapter.ts
//  Bhrigu Saral Paddhati chapter for the chart dossier: the running
//  BSP year, the next ten years with confidence, likely events and
//  months, and remedies for the hard years ahead. Server only (the
//  Jupiter/Saturn transit check reads the ephemeris).
// ─────────────────────────────────────────────────────────────

import type { EngineLang } from '@/lib/engine/lang'
import type { ChartOutput } from '@/types/astrology'
import { buildBspPredictionFromChart, type BspPredictedYear } from '@/lib/engine/nadi/bspPredict'
import { getSlowTransitSpans } from '@/lib/engine/slowTransitSpans'

const EN = {
  badge: 'Bhrigu Saral Paddhati',
  title: 'BSP years: what each year of life opens',
  intro:
    'In BSP each planet opens a fixed house, counted from its own sign, in a fixed year of life. Year N runs from birthday N-1 to birthday N. Confidence counts how many of dasha, slow transits, the Bhrigu Chakra year, Ashtakavarga and planet clusters agree.',
  running: 'Running year',
  ahead: 'Active years in the next decade',
  thYear: 'Year',
  thDates: 'Dates',
  thHouses: 'Houses',
  thConf: 'Confidence',
  thEvents: 'Likely events',
  thMonths: 'Likely months',
  level: { high: 'High', medium: 'Medium', low: 'Low' } as Record<string, string>,
  remedies: 'Remedies for the harder years ahead',
  noRemedies: 'No year in the next ten reads as clearly hard.',
  family: 'Family in the running year',
  none: '—',
}

const HI: typeof EN = {
  badge: 'भृगु सरल पद्धति',
  title: 'BSP वर्ष: जीवन का हर वर्ष क्या खोलता है',
  intro:
    'BSP में हर ग्रह अपनी राशि से गिने गए एक तय भाव को जीवन के तय वर्ष में खोलता है। वर्ष N जन्मदिन N-1 से जन्मदिन N तक चलता है। विश्वास बताता है कि दशा, धीमे गोचर, भृगु चक्र वर्ष, अष्टकवर्ग और ग्रह-समूह में से कितने सहमत हैं।',
  running: 'चालू वर्ष',
  ahead: 'अगले दस वर्षों के सक्रिय वर्ष',
  thYear: 'वर्ष',
  thDates: 'तिथियाँ',
  thHouses: 'भाव',
  thConf: 'विश्वास',
  thEvents: 'संभावित घटनाएँ',
  thMonths: 'संभावित महीने',
  level: { high: 'उच्च', medium: 'मध्यम', low: 'निम्न' },
  remedies: 'आगे के कठिन वर्षों के उपाय',
  noRemedies: 'अगले दस वर्षों में कोई वर्ष स्पष्ट रूप से कठिन नहीं दिखता।',
  family: 'चालू वर्ष में परिवार',
  none: '—',
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const TABLE = 'width:100%;border-collapse:collapse;font-size:11px;margin:0.3rem 0 0.8rem'
const TD = 'border:1px solid #e5d9b0;padding:4px 6px;vertical-align:top'
const TH = `${TD};background:#faf5e6;text-align:left`
const H3 = 'font-size:13px;margin:0.9rem 0 0.2rem;color:#8a6d1d'

export function buildBspChapterHtml(chart: ChartOutput, lang: EngineLang = 'en', now: Date = new Date()): string {
  const L = lang === 'hi' ? HI : EN
  const birth = new Date(`${chart.meta.birthDate}T00:00:00Z`)
  if (Number.isNaN(birth.getTime())) return ''

  let transits: ReturnType<typeof getSlowTransitSpans> | undefined
  try {
    const age = Math.max(0, now.getUTCFullYear() - birth.getUTCFullYear())
    transits = getSlowTransitSpans(new Date(Date.UTC(birth.getUTCFullYear(), 0, 1)), Math.max(80, age + 12), ['Ju', 'Sa'])
  } catch {
    transits = undefined
  }
  const p = buildBspPredictionFromChart(chart, { now, lang, transits })
  const from = p.currentYear
  const ahead = p.years.filter((y) => y.year >= from && y.year < from + 10)
  if (!ahead.length) return ''

  const row = (y: BspPredictedYear) => {
    const events = y.events.slice(0, 3).map((e) => `${esc(e.label)} ${e.pct}%`).join(', ') || L.none
    return `<tr${y.year === from ? ' style="background:#fffaf0"' : ''}>
      <td style="${TD}"><strong>${y.year}</strong></td>
      <td style="${TD}">${y.start} – ${y.end}</td>
      <td style="${TD}">${y.houses.join(', ')}</td>
      <td style="${TD}">${L.level[y.confidence.level]} (${y.confidence.agree}/${y.confidence.checked})</td>
      <td style="${TD}">${events}</td>
      <td style="${TD}">${y.timing.window ? esc(y.timing.window.label) : L.none}</td>
    </tr>`
  }

  const cur = p.current
  const running = cur
    ? `<h3 style="${H3}">${L.running}: ${cur.year} (${cur.start} – ${cur.end})</h3>
       <p style="font-size:11px;line-height:1.5;margin:0">${esc(cur.summary)}</p>`
    : ''
  const family = cur?.family.length
    ? `<h3 style="${H3}">${L.family}</h3>
       <ul style="font-size:11px;line-height:1.45;margin:0">${cur.family
         .map((f) => `<li><strong>${esc(f.label)}</strong>: ${f.lines.map(esc).join(' ')}</li>`)
         .join('')}</ul>`
    : ''

  const hard = ahead.filter((y) => y.remedies.length)
  const remedies = hard.length
    ? `<ul style="font-size:11px;line-height:1.45;margin:0">${hard
        .map(
          (y) =>
            `<li><strong>${L.thYear} ${y.year}</strong>: ${y.remedies
              .map((r) => `${esc(r.name)} — ${r.lines.map(esc).join(' · ')}`)
              .join('<br/>')}</li>`,
        )
        .join('')}</ul>`
    : `<p style="font-size:11px;margin:0">${L.noRemedies}</p>`

  return `
  <div class="page">
    <div class="section-badge">${L.badge}</div>
    <h2 class="section-title"><span>☉</span> ${L.title}</h2>
    <p style="font-size:11px;line-height:1.5;color:#555;margin:0 0 0.4rem">${L.intro}</p>
    ${running}
    <h3 style="${H3}">${L.ahead}</h3>
    <table style="${TABLE}">
      <thead><tr><th style="${TH}">${L.thYear}</th><th style="${TH}">${L.thDates}</th><th style="${TH}">${L.thHouses}</th><th style="${TH}">${L.thConf}</th><th style="${TH}">${L.thEvents}</th><th style="${TH}">${L.thMonths}</th></tr></thead>
      <tbody>${ahead.map(row).join('')}</tbody>
    </table>
  </div>
  <div class="page">
    <div class="section-badge">${L.badge}</div>
    ${family}
    <h3 style="${H3}">${L.remedies}</h3>
    ${remedies}
  </div>`
}
