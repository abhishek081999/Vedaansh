// ─────────────────────────────────────────────────────────────
//  src/lib/services/chartExport.ts
//  HTML / XLSX / ZIP / email exports and bulk import.
//  Routes: /api/chart/{export,export-xlsx,send-email,bulk-export,
//          bulk-import,template}
// ─────────────────────────────────────────────────────────────

import crypto from 'crypto'
import { fromZonedTime } from 'date-fns-tz'
import JSZip from 'jszip'
import { NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import { z } from 'zod'
import { RouteError } from '@/lib/api/errors'
import { resolveChartForExport } from '@/lib/chart/resolveChartForExport'
import connectDB from '@/lib/db/mongodb'
import { Chart } from '@/lib/db/models/Chart'
import { User } from '@/lib/db/models/User'
import { sendChartEmail } from '@/lib/email'
import { calculateChart } from '@/lib/engine/calculator'
import { generateChartHTML, type Branding } from '@/lib/pdf/chartHtml'
import { engineLangFromRequest } from '@/lib/requestLang'
import { objectIdSchema } from '@/lib/security/validation'
import { MAX_XLSX_IMPORT_ROWS, readWorkbookFromBuffer } from '@/lib/security/xlsx'
import { getChartSaveLimit, getEffectivePlan } from '@/lib/subscription/entitlements'
import { DEFAULT_AYANAMSHA, type ChartSettings, type UserPlan } from '@/types/astrology'

export const BulkExportBodySchema = z.object({
  chartIds: z.array(objectIdSchema).min(1, 'No chart IDs provided.').max(50, 'Maximum 50 charts per bulk export.'),
})

export const SendEmailBodySchema = z.object({
  // The chart body itself is checked by resolveChartForExport below.
  chart: z.looseObject({ meta: z.unknown().optional(), grahas: z.unknown().optional() }).nullish(),
  targetEmail: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim() : v),
    z.email('A valid target email is required.').max(254),
  ),
})

async function userBranding(userId: string) {
  await connectDB()
  return User.findById(userId).select('brandName brandLogo preferences.language plan').lean<{
    brandName?: string
    brandLogo?: string
    plan?: string
    preferences?: { language?: string }
  }>()
}

async function dossierHtml(chart: Parameters<typeof generateChartHTML>[0], branding: Branding | null, lang: 'en' | 'hi') {
  const { buildGocharChapterHtml } = await import('@/lib/pdf/gocharChapter')
  const { buildRashiChapterHtml } = await import('@/lib/pdf/rashiChapter')
  const { buildLalKitabChapterHtml } = await import('@/lib/pdf/lalKitabHtml')
  const { buildFinanceChapterHtml } = await import('@/lib/pdf/financeChapter')
  const { buildBspChapterHtml } = await import('@/lib/pdf/bspChapter')
  return generateChartHTML(chart, branding, {
    financeChapterHtml: buildFinanceChapterHtml(chart, lang),
    bspChapterHtml: buildBspChapterHtml(chart, lang),
    gocharChapterHtml: buildGocharChapterHtml(chart, lang),
    rashiChapterHtml: buildRashiChapterHtml(chart, lang),
    lalKitabChapterHtml: buildLalKitabChapterHtml(chart, lang),
  }, lang)
}

/** Print-ready HTML dossier (Gold+). Returns a Response. */
export async function exportChartHtml(userId: string, body: unknown, req: Request, plan: UserPlan) {
  const chart = await resolveChartForExport(body, plan)
  if (!chart) throw new RouteError(400, 'Invalid chart data.')

  const user = await userBranding(userId)
  const lang = engineLangFromRequest(req, user?.preferences?.language)
  const branding: Branding | null = plan === 'platinum'
    ? { brandName: user?.brandName, brandLogo: user?.brandLogo }
    : null

  const html = await dossierHtml(chart, branding, lang)
  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Disposition': `inline; filename="${encodeURIComponent(chart.meta.name)}-jyotish.html"`,
    },
  })
}

/** Email the dossier to a client (Platinum). */
export async function emailChart(
  userId: string,
  input: z.output<typeof SendEmailBodySchema>,
  req: Request,
  plan: UserPlan,
) {
  const resolvedChart = await resolveChartForExport(
    input.chart?.meta ? { meta: input.chart.meta, grahas: input.chart.grahas } : input.chart,
    plan,
  )
  if (!resolvedChart) throw new RouteError(400, 'Chart data is required.')

  const user = await userBranding(userId)
  let branding: Branding | null = null
  let senderName = process.env.NEXT_PUBLIC_APP_NAME || 'Vedaansh'
  if (user?.plan === 'platinum') {
    branding = { brandName: user.brandName, brandLogo: user.brandLogo }
    if (user.brandName) senderName = user.brandName
  }

  const lang = engineLangFromRequest(req, user?.preferences?.language)
  const htmlContent = await dossierHtml(resolvedChart, branding, lang)
  const result = await sendChartEmail(input.targetEmail, resolvedChart.meta.name, htmlContent, senderName, lang)
  if (!result.success) {
    console.error('[send-email] Resend error:', result.error)
    throw new RouteError(500, 'Failed to send email.')
  }
  return { message: 'Chart emailed successfully.' }
}

/** ZIP of HTML dossiers for saved chart ids (Platinum). Returns a Response. */
export async function bulkExportCharts(
  userId: string,
  chartIds: string[],
  req: Request,
) {
  await connectDB()
  const user = await userBranding(userId)
  const lang = engineLangFromRequest(req, user?.preferences?.language)
  const branding: Branding = { brandName: user?.brandName, brandLogo: user?.brandLogo }

  const savedCharts = await Chart.find({ _id: { $in: chartIds }, userId }).lean()
  if (savedCharts.length === 0) throw new RouteError(404, 'No charts found.')

  const zip = new JSZip()
  const folder = zip.folder('Jyotish_Dossiers')

  const localToUTC = (date: string, time: string, tz: string) => {
    const safeTime = /^\d{2}:\d{2}:\d{2}$/.test(time) ? time : `${time}:00`
    const utcDate = fromZonedTime(`${date}T${safeTime}`, tz)
    return {
      utcDate: utcDate.toISOString().slice(0, 10),
      utcTime: utcDate.toISOString().slice(11, 19),
    }
  }

  const batchSize = 2 // keep memory low on small Render instances
  for (let i = 0; i < savedCharts.length; i += batchSize) {
    const batch = savedCharts.slice(i, i + batchSize)
    await Promise.all(batch.map(async (sc) => {
      try {
        const { utcDate, utcTime } = localToUTC(sc.birthDate, sc.birthTime, sc.timezone)
        const chartData = await calculateChart({
          name:       sc.name,
          birthDate:  sc.birthDate,
          birthTime:  sc.birthTime,
          utcDate,
          utcTime,
          birthPlace: sc.birthPlace,
          latitude:   sc.latitude,
          longitude:  sc.longitude,
          timezone:   sc.timezone,
          gender:     sc.gender === 'female' || sc.gender === 'other' ? sc.gender : 'male',
          settings:   (sc.settings || {}) as ChartSettings,
        }, 'platinum', { dashaDepth: 4 })

        const html = await dossierHtml(chartData, branding, lang)
        folder?.file(`${sc.name.replace(/[^a-z0-9]/gi, '_')}.html`, html)
      } catch (err) {
        console.error(`[bulk-export] Error processing chart ${sc._id}:`, err)
      }
    }))

    const { gc } = globalThis as { gc?: () => void }
    if (typeof gc === 'function') gc()
  }

  const zipData = await zip.generateAsync({ type: 'arraybuffer' })
  const timestamp = new Date().toISOString().slice(0, 10)
  return new NextResponse(zipData, {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="Vedaansh_Export_${timestamp}.zip"`,
      'Cache-Control': 'no-store',
    },
  })
}

function fmtDate(iso: string) {
  return iso ?? ''
}

function fmtTime(t: string) {
  if (!t) return ''
  if (/^\d{2}:\d{2}:\d{2}$/.test(t)) return t
  if (/^\d{2}:\d{2}$/.test(t)) return `${t}:00`
  return t
}

/** All saved charts as XLSX (Gold+). Returns a Response. */
export async function exportChartsXlsx(userId: string) {
  await connectDB()
  const user = await User.findById(userId).select('name').lean<{ name?: string }>()
  const fileLabel = user?.name ?? 'charts'
  const charts = await Chart.find({ userId })
    .sort({ createdAt: -1 })
    .select('name birthDate birthTime birthPlace latitude longitude timezone isPublic isPersonal settings createdAt')
    .lean<Array<{
      name?: string; birthDate?: string; birthTime?: string; birthPlace?: string
      latitude?: number; longitude?: number; timezone?: string
      isPublic?: boolean; isPersonal?: boolean; createdAt?: Date
      settings?: { ayanamsha?: string; houseSystem?: string; nodeMode?: string; karakaScheme?: number }
    }>>()

  if (!charts.length) throw new RouteError(404, 'No charts found')

  const rows = charts.map((c, i) => ({
    '#':             i + 1,
    'Name':          c.name ?? '',
    'Birth Date':    fmtDate(c.birthDate ?? ''),
    'Birth Time':    fmtTime(c.birthTime ?? ''),
    'Birth Place':   c.birthPlace ?? '',
    'Latitude':      c.latitude ?? '',
    'Longitude':     c.longitude ?? '',
    'Timezone':      c.timezone ?? '',
    'isPublic':      c.isPublic  ? 'TRUE' : 'FALSE',
    'isPersonal':    c.isPersonal ? 'TRUE' : 'FALSE',
    'Ayanamsha':     c.settings?.ayanamsha    ?? DEFAULT_AYANAMSHA,
    'House System':  c.settings?.houseSystem  ?? 'whole_sign',
    'Node Mode':     c.settings?.nodeMode     ?? 'true',
    'Karaka Scheme': c.settings?.karakaScheme ?? 7,
    'Saved At':      c.createdAt ? new Date(c.createdAt).toLocaleString('en-IN') : '',
  }))

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet(rows)
  ws['!cols'] = [
    { wch: 4 }, { wch: 22 }, { wch: 13 }, { wch: 13 }, { wch: 26 },
    { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 10 }, { wch: 12 },
    { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 22 },
  ]
  XLSX.utils.book_append_sheet(wb, ws, 'My Charts')

  const importRows = rows.map(r => ({
    'Name': r.Name, 'Birth Date': r['Birth Date'], 'Birth Time': r['Birth Time'],
    'Birth Place': r['Birth Place'], 'Latitude': r.Latitude, 'Longitude': r.Longitude,
    'Timezone': r.Timezone, 'isPublic': r.isPublic, 'isPersonal': r.isPersonal,
  }))
  const wsImport = XLSX.utils.json_to_sheet(importRows)
  wsImport['!cols'] = [
    { wch: 22 }, { wch: 13 }, { wch: 13 }, { wch: 26 },
    { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 10 }, { wch: 12 },
  ]
  XLSX.utils.book_append_sheet(wb, wsImport, 'Import-Ready')

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  const safeName = fileLabel.replace(/[^a-z0-9]/gi, '_').toLowerCase()
  const dateStamp = new Date().toISOString().slice(0, 10)
  return new NextResponse(buf, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="vedaansh-${safeName}-${dateStamp}.xlsx"`,
      'Cache-Control': 'no-cache',
    },
  })
}

/** Blank import template XLSX. Returns a Response. */
export function chartImportTemplate(): NextResponse {
  const headers = [
    'Name', 'Birth Date', 'Birth Time', 'Birth Place',
    'Latitude', 'Longitude', 'Timezone', 'isPublic', 'isPersonal',
  ]
  const samples = [
    {
      Name: 'Arjuna Sharma', 'Birth Date': '1990-06-15', 'Birth Time': '14:30:00',
      'Birth Place': 'New Delhi, India', Latitude: 28.6139, Longitude: 77.2090,
      Timezone: 'Asia/Kolkata', isPublic: 'FALSE', isPersonal: 'TRUE',
    },
    {
      Name: 'Draupadi Patel', 'Birth Date': '1985-03-22', 'Birth Time': '08:15:00',
      'Birth Place': 'Mumbai, India', Latitude: 19.0760, Longitude: 72.8777,
      Timezone: 'Asia/Kolkata', isPublic: 'FALSE', isPersonal: 'FALSE',
    },
  ]

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet(samples, { header: headers })
  ws['!cols'] = [
    { wch: 22 }, { wch: 13 }, { wch: 13 }, { wch: 26 },
    { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 10 }, { wch: 12 },
  ]
  XLSX.utils.book_append_sheet(wb, ws, 'Birth Records')

  const notes = [
    { Field: 'Name', Required: 'YES', Format: 'Any text', Example: 'Arjuna Sharma' },
    { Field: 'Birth Date', Required: 'YES', Format: 'YYYY-MM-DD  or  DD/MM/YYYY', Example: '1990-06-15' },
    { Field: 'Birth Time', Required: 'YES', Format: 'HH:MM:SS  (24-hour)', Example: '14:30:00' },
    { Field: 'Birth Place', Required: 'YES', Format: 'City, Country', Example: 'New Delhi, India' },
    { Field: 'Latitude', Required: 'YES', Format: 'Decimal degrees (+N / -S)', Example: '28.6139' },
    { Field: 'Longitude', Required: 'YES', Format: 'Decimal degrees (+E / -W)', Example: '77.2090' },
    { Field: 'Timezone', Required: 'YES', Format: 'IANA timezone string', Example: 'Asia/Kolkata' },
    { Field: 'isPublic', Required: 'no', Format: 'TRUE or FALSE', Example: 'FALSE' },
    { Field: 'isPersonal', Required: 'no', Format: 'TRUE or FALSE', Example: 'TRUE' },
  ]
  const wsNotes = XLSX.utils.json_to_sheet(notes)
  wsNotes['!cols'] = [{ wch: 14 }, { wch: 10 }, { wch: 34 }, { wch: 24 }]
  XLSX.utils.book_append_sheet(wb, wsNotes, 'Field Guide')

  const tzRef = [
    { Region: 'India', Timezone: 'Asia/Kolkata' },
    { Region: 'Pakistan', Timezone: 'Asia/Karachi' },
    { Region: 'Sri Lanka', Timezone: 'Asia/Colombo' },
    { Region: 'Nepal', Timezone: 'Asia/Kathmandu' },
    { Region: 'Bangladesh', Timezone: 'Asia/Dhaka' },
    { Region: 'UAE / Dubai', Timezone: 'Asia/Dubai' },
    { Region: 'UK', Timezone: 'Europe/London' },
    { Region: 'USA Eastern', Timezone: 'America/New_York' },
    { Region: 'USA Central', Timezone: 'America/Chicago' },
    { Region: 'USA Pacific', Timezone: 'America/Los_Angeles' },
    { Region: 'Australia East', Timezone: 'Australia/Sydney' },
    { Region: 'Singapore', Timezone: 'Asia/Singapore' },
    { Region: 'Japan', Timezone: 'Asia/Tokyo' },
  ]
  const wsTz = XLSX.utils.json_to_sheet(tzRef)
  wsTz['!cols'] = [{ wch: 18 }, { wch: 24 }]
  XLSX.utils.book_append_sheet(wb, wsTz, 'Timezones')

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  return new NextResponse(buf, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="vedaansh-charts-template.xlsx"',
      'Cache-Control': 'no-cache',
    },
  })
}

// ── Bulk import helpers ──────────────────────────────────────

const COL = {
  name:       ['name', 'full name', 'person name', 'person'],
  birthDate:  ['birth date', 'birthdate', 'date of birth', 'dob', 'date'],
  birthTime:  ['birth time', 'birthtime', 'time of birth', 'time'],
  birthPlace: ['birth place', 'birthplace', 'place', 'location', 'city'],
  latitude:   ['latitude', 'lat'],
  longitude:  ['longitude', 'lng', 'lon', 'long'],
  timezone:   ['timezone', 'time zone', 'tz', 'zone'],
  isPublic:   ['ispublic', 'is public', 'public'],
  isPersonal: ['ispersonal', 'is personal', 'personal'],
}

function matchHeader(header: string): string | null {
  const h = header.trim().toLowerCase()
  for (const [field, aliases] of Object.entries(COL)) {
    if (aliases.includes(h)) return field
  }
  return null
}

function coerceBool(v: unknown): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'number') return v !== 0
  const s = String(v).trim().toLowerCase()
  return s === 'true' || s === 'yes' || s === '1'
}

function coerceDate(v: unknown): string | null {
  if (v == null) return null
  if (typeof v === 'number') {
    const d = XLSX.SSF.parse_date_code(v)
    if (!d) return null
    return `${d.y}-${String(d.M).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`
  }
  const s = String(v).trim()
  if (/^(\d{4})-(\d{2})-(\d{2})$/.test(s)) return s
  const ddmmyyyy = s.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/)
  if (ddmmyyyy) return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`
  return null
}

function coerceTime(v: unknown): string | null {
  if (v == null) return null
  if (typeof v === 'number') {
    const totalSecs = Math.round(v * 86400)
    const h = Math.floor(totalSecs / 3600)
    const m = Math.floor((totalSecs % 3600) / 60)
    const s = totalSecs % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  const s = String(v).trim()
  if (/^\d{1,2}:\d{2}$/.test(s)) return `${s.padStart(5, '0')}:00`
  if (/^\d{1,2}:\d{2}:\d{2}$/.test(s)) return s.replace(/^(\d):/, '0$1:')
  return null
}

interface RowResult {
  row: number
  name: string
  status: 'success' | 'skipped' | 'error'
  message: string
  chartId?: string
}

/** Parse a multipart XLSX/CSV upload and insert charts within the plan save limit. */
export async function bulkImportCharts(userId: string, req: Request) {
  const formData = await req.formData().catch(() => null)
  if (!formData) throw new RouteError(400, 'Could not parse form data')

  const file = formData.get('file') as File | null
  if (!file) throw new RouteError(400, 'No file uploaded')

  const ext = file.name.split('.').pop()?.toLowerCase()
  if (!['xlsx', 'xls', 'csv'].includes(ext ?? '')) {
    throw new RouteError(400, 'Only .xlsx / .xls / .csv files are supported')
  }

  const MAX_FILE_SIZE = 500 * 1024
  if (file.size > MAX_FILE_SIZE) {
    throw new RouteError(400, 'File size exceeds the 500KB limit')
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const wb = readWorkbookFromBuffer(buffer)
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rawRows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(ws, { defval: null })

  if (rawRows.length > MAX_XLSX_IMPORT_ROWS) {
    throw new RouteError(400, `Maximum ${MAX_XLSX_IMPORT_ROWS} rows per import.`)
  }
  if (!rawRows.length) throw new RouteError(400, 'The sheet appears to be empty')

  await connectDB()
  const user = await User.findById(userId).select('plan planExpiresAt').lean<{ plan?: string | null; planExpiresAt?: Date | string | null }>()
  const effectivePlan = getEffectivePlan(user?.plan, user?.planExpiresAt)
  const limit = getChartSaveLimit(user?.plan, user?.planExpiresAt)
  const existing = await Chart.countDocuments({ userId })
  const slots = Number.isFinite(limit) ? limit - existing : Infinity

  if (slots <= 0) {
    throw new RouteError(403, `Chart limit reached (${effectivePlan} plan: ${limit} charts). Please upgrade to import more.`, {
      limitReached: true,
    })
  }

  const headerMap: Record<string, string> = {}
  for (const rawKey of Object.keys(rawRows[0])) {
    const field = matchHeader(rawKey)
    if (field) headerMap[rawKey] = field
  }

  const results: RowResult[] = []
  let successCount = 0
  let importedSoFar = 0

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i]
    const rowNum = i + 2
    const mapped: Record<string, unknown> = {}
    for (const [rawKey, field] of Object.entries(headerMap)) {
      mapped[field] = row[rawKey]
    }

    const name       = mapped.name       ? String(mapped.name).trim()       : ''
    const birthPlace = mapped.birthPlace ? String(mapped.birthPlace).trim() : ''
    const timezone   = mapped.timezone   ? String(mapped.timezone).trim()   : ''
    const birthDate  = coerceDate(mapped.birthDate)
    const birthTime  = coerceTime(mapped.birthTime)
    const lat        = parseFloat(String(mapped.latitude  ?? ''))
    const lng        = parseFloat(String(mapped.longitude ?? ''))

    const errors: string[] = []
    if (!name)       errors.push('Name is required')
    if (!birthDate)  errors.push('Birth Date is missing or invalid (use YYYY-MM-DD)')
    if (!birthTime)  errors.push('Birth Time is missing or invalid (use HH:MM or HH:MM:SS)')
    if (!birthPlace) errors.push('Birth Place is required')
    if (isNaN(lat))  errors.push('Latitude must be a number')
    if (isNaN(lng))  errors.push('Longitude must be a number')
    if (!timezone)   errors.push('Timezone is required (e.g. Asia/Kolkata)')

    if (errors.length || !birthDate || !birthTime) {
      results.push({ row: rowNum, name: name || `Row ${rowNum}`, status: 'error', message: errors.join('; ') })
      continue
    }

    if (importedSoFar >= slots) {
      results.push({
        row: rowNum, name,
        status: 'skipped',
        message: `Skipped — chart limit reached for ${effectivePlan} plan`,
      })
      continue
    }

    const isPublic   = coerceBool(mapped.isPublic)
    const isPersonal = coerceBool(mapped.isPersonal)
    const slug = isPublic ? crypto.randomBytes(5).toString('hex') : undefined

    try {
      const chart = await Chart.create({
        userId,
        name,
        birthDate,
        birthTime: birthTime.length === 5 ? `${birthTime}:00` : birthTime,
        birthPlace,
        latitude:  lat,
        longitude: lng,
        timezone,
        settings:  {},
        isPublic,
        isPersonal,
        slug,
      })
      results.push({ row: rowNum, name, status: 'success', message: 'Imported', chartId: String(chart._id) })
      successCount++
      importedSoFar++
    } catch (err) {
      results.push({ row: rowNum, name, status: 'error', message: err instanceof Error ? err.message : 'DB insert failed' })
    }
  }

  return { imported: successCount, total: rawRows.length, results }
}
