// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaAiPrompt.ts
//  Turns a cast Prashna M1 chart into one self-contained Markdown prompt
//  for any AI assistant: the question, the moment, panchang and hora, the
//  chart, and everything Prashna Essentials reads from it (Lagna traits,
//  avasthas, dhatu / mula / jeeva, looks, wars, mrityu / pushkara bhaga),
//  plus the method, so the AI interprets instead of recalculating.
//
//  Two lengths: 'full' (adds the praśna house reference) and 'short'.
//  Pure: no React / DB / Redis.
// ─────────────────────────────────────────────────────────────

import { type ChartOutput, type GrahaData, type GrahaId, type Rashi, type UserPlan } from '@/types/astrology'
import type { EngineLang } from './lang'
import { getDashaPathAt } from './dasha/current'
import { CLASSICAL, aspectersOf, cell, day, gname, houseFrom, signOfHouse, table, time, DRISHTI_NOTE } from './aiPromptFormat'
import { RASHI_NAMES } from '@/types/astrology'
import { buildPrashnaGlance, computeAvasthas, planetaryWars, signLord, type GlancePlanet } from './prashnaGlance'
import { readPrashnaRashi, lookText, constitutionText, combinedIndication } from './prashnaRashiEssentials'
import { readPrashnaPlanets } from './prashnaPlanetEssentials'
import { HOUSE_KARAKAS } from './prashnaHouseEssentials'
import { getHouseSignifications } from './prashnaHouseSignifications'
import { readPrinciples, timeFrames } from './prashnaPrinciples'
import { bookSahams, readBookSaham, readTajikaBook } from './prashnaTajikaBook'
import { kindLabel, readMook, readMushti } from './prashnaMook'
import { QUESTION_KINDS, buildQuestionChecklist, type PlanetPlace, type QuestionChartInput, type QuestionKind } from './prashnaQuestions'
import { karyaPrinciples } from './prashnaPrinciples'
import { BOOK_TOPIC_SAHAMS } from './prashnaTajikaBook'
import { readTiming, type TimingGroupId } from './prashnaTiming'
import { checkSincerity } from './prashnaArudhaEssentials'
import { KIND_SAHAM_TOPIC, detectQuestionKind } from './prashnaTopic'
import { readMissingClass, type MissingClassReading } from './prashnaMissingClass'

export interface PrashnaAiPromptOptions {
  question?: string
  /** The prashna instant. */
  at: Date
  place: string
  lat: number
  lng: number
  tz: string
  /** Hora running at the moment (computed by the caller). */
  hora?: { lord: GrahaId; start: Date; end: Date } | null
  lang?: EngineLang
  /** Leave the question text out (the AI is told to ask for it). */
  hideQuestion?: boolean
  detail?: 'full' | 'short'
  /** Free gets the short prompt only; 'full' is Gold+. Default 'free'. */
  plan?: UserPlan
  /**
   * What the question is about. 'auto' (default) guesses it from the question
   * text (never when the question is hidden); 'general' reads no karya bhava.
   */
  kind?: QuestionKind | 'general' | 'auto'
}

/** The kind of question the prompt will be judged for, or null (general). */
export function resolvePrashnaKind(o: Pick<PrashnaAiPromptOptions, 'kind' | 'question' | 'hideQuestion'>): QuestionKind | null {
  const k = o.kind ?? 'auto'
  if (k === 'general') return null
  if (k !== 'auto') return k
  return o.hideQuestion ? null : detectQuestionKind(o.question)
}

type Tone = 'good' | 'bad' | 'mixed' | 'neutral' | 'info'
const TAG: Record<Tone, string> = { good: 'for', bad: 'against', mixed: 'mixed', neutral: 'note', info: 'note' }
/** Every reading that took a side, for the tally at the end. */
type Tally = { for: number; against: number; mixed: number }
const count = (t: Tally, tone: Tone) => { if (tone === 'good') t.for++; else if (tone === 'bad') t.against++; else if (tone === 'mixed') t.mixed++ }

const SHADVARGA = ['D1', 'D2', 'D3', 'D9', 'D12', 'D30'] as const
const sign = (r: Rashi | undefined) => (r ? RASHI_NAMES[r] : '—')
const deg = (d: number) => `${Math.floor(((d % 30) + 30) % 30)}°${String(Math.floor((((d % 1) + 1) % 1) * 60)).padStart(2, '0')}'`

function planetsOf(chart: ChartOutput): GlancePlanet[] {
  return chart.grahas.filter(g => CLASSICAL.includes(g.id)).map(g => ({
    id: g.id, rashi: g.rashi, degree: ((g.degree % 30) + 30) % 30,
    lonSidereal: g.lonSidereal, latitude: g.latitude, isCombust: g.isCombust, isRetro: g.isRetro,
  }))
}

function shadvarga(chart: ChartOutput): Partial<Record<GrahaId, Rashi[]>> {
  const out: Partial<Record<GrahaId, Rashi[]>> = {}
  for (const id of CLASSICAL) {
    const s = SHADVARGA.map(v => chart.vargas?.[v]?.find(g => g.id === id)?.rashi).filter((r): r is Rashi => r != null)
    if (s.length) out[id] = s
  }
  return out
}

function isDay(chart: ChartOutput, at: Date): boolean {
  const rise = new Date(chart.panchang.sunrise).getTime()
  const set = new Date(chart.panchang.sunset).getTime()
  const ms = at.getTime()
  return Number.isFinite(rise) && Number.isFinite(set) && ms >= rise && ms < set
}

function instructions(lang: EngineLang, hasQuestion: boolean, kind: QuestionKind | null): string {
  const def = kind ? QUESTION_KINDS.find(q => q.id === kind) : null
  return [
    '# Prashna (Vedic horary) chart — data for AI analysis',
    '',
    'You are a senior Prashna astrologer trained in Prashna Marga, Krishneeyam, Shatpanchashika and Tajika Neelakanthi. This horary chart was cast by Vedaansh for the moment the question was asked (Swiss Ephemeris, Lahiri ayanamsha, sidereal zodiac, whole-sign houses from the Lagna). Every number and reading below was computed by the engine: use them as given and never recalculate positions, aspects, dignities or timings.',
    '',
    '**Method (work through it before you write)**',
    def
      ? `1. The matter: section 2b identifies it as **${def.label.en}**: karya bhava ${def.karyeshaHouse}, karyesh its lord. If the question's wording clearly points to another house, say so, switch, and judge that house with the same steps.`
      : hasQuestion
        ? '1. Name the house (or houses) that rule this question and why; the karyesh is the lord of that house. Use section 8 (when present) or the table in section 2b.'
        : '1. The question was not shared. Ask the querent for it before judging; until then describe the general state of the chart and what section 6d suggests is on their mind.',
    '2. Check the chart is fit to judge: Lagna not in its first or last 3°, sincerity (section 6e), the question genuinely on the mind (Moon or Lagna lord tied to the matter).',
    '3. Judge the Lagna and Lagna lord (the querent), the karya bhava and karyesh (the matter), the Moon (the mind and the flow of events), and how they connect: conjunction, Parashari aspect, exchange, kendra / trikona / dusthana placement, Tajika ithsala or ishraf.',
    '4. Weigh strength: dignity, avastha, strength by time, paksha and ayana, combustion, retrogression, mrityu / pushkara bhaga, planetary war, the fixed karaka.',
    '5. Line up the testimonies for and against (the tally in section 7c is a raw count, not a verdict: weigh lagnesh–karyesh links and the Moon above minor rules), then decide.',
    '6. Time it from the computed windows (section 7b): prefer the Tajika ithsala and karyesh methods, and say which method each date comes from.',
    '',
    '**Praśna rules to respect**',
    '- Use Parashari aspects for judgment. Tajik aspects serve only to form Tajik yogas.',
    '- A retrograde planet in praśna points to repetition, cancellation or failure, depending on the other influences.',
    '- A dual-sign Lagna rising at 0–15° acts as fixed; at 15–30° as movable. Movable = change or movement, fixed = status quo.',
    '- Friend / enemy is read by praśna group friendship: Group I Sun, Moon, Mars, Jupiter, Ketu; Group II Mercury, Venus, Saturn, Rahu.',
    '- Where two rules disagree, say so and explain which you weigh more and why.',
    '- Astrology is reflective, not certain. No medical, legal or financial instructions, and no death predictions; for health, legal or money matters add that a qualified professional should be consulted.',
    '',
    '**Answer in this shape**',
    '1. **Verdict:** Yes / No / Conditional, with a likelihood out of 10, in one or two sentences the querent can understand.',
    '2. **Why:** a short table, Factor | Placement in this chart | Pulls toward (yes / no / delay), with the 5–8 testimonies that decided it, strongest first.',
    '3. **Timing:** the likely window, the method behind it, and what could delay it.',
    '4. **What the querent can do:** practical guidance drawn from the chart (the weak link, what to avoid); simple remedies only if asked.',
    '5. **Confidence and caveats:** how sure you are, what pulls the other way, and anything you would ask the querent to clarify.',
    '',
    lang === 'hi' ? '**Answer in Hindi (Devanagari), keeping the shape above.**' : 'Answer in clear English with short glosses for Sanskrit terms.',
  ].join('\n')
}

function momentSection(chart: ChartOutput, o: PrashnaAiPromptOptions, day_: boolean): string {
  const p = chart.panchang
  const q = o.hideQuestion ? '(withheld by the querent)' : o.question?.trim() || '(not stated)'
  const rows: string[] = [
    '## 1. Question and moment',
    '',
    `- **Question:** ${q}`,
    `- **Moment:** ${day(o.at)} ${time(o.at, o.tz)} (${o.tz}), asked ${day_ ? 'by day' : 'at night'}`,
    `- **Place:** ${o.place} (${o.lat.toFixed(4)}, ${o.lng.toFixed(4)})`,
    `- **Sunrise / sunset:** ${time(p.sunrise, o.tz)} / ${time(p.sunset, o.tz)}`,
    '',
    '## 2. Panchang at the moment',
    '',
    `- **Vara:** ${p.vara.name} (lord ${gname(p.vara.lord)})`,
    `- **Tithi:** ${p.tithi.name}, ${p.tithi.paksha} paksha (tithi ${p.tithi.number} of 30)`,
    `- **Nakshatra:** ${p.nakshatra.name}`,
    `- **Yoga:** ${p.yoga.name} · **Karana:** ${p.karana.name}`,
  ]
  if (o.hora) rows.push(`- **Hora lord:** ${gname(o.hora.lord)} (${time(o.hora.start, o.tz)}–${time(o.hora.end, o.tz)}); the hora lord carries great weight in praśna`)
  return rows.join('\n')
}

function questionInput(chart: ChartOutput): QuestionChartInput {
  const d9 = chart.vargas?.D9
  const d9Asc = chart.vargaLagnas?.D9
  return {
    ascRashi: chart.lagnas.ascRashi,
    grahas: chart.grahas,
    ...(d9 && d9Asc ? { d9: { ascRashi: d9Asc, signs: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } } : {}),
  }
}

const placeText = (p: PlanetPlace) =>
  `${p.name} in ${p.sign} (house ${p.house}, ${p.degree}°, ${p.dignity}${p.d9Sign ? `, D9 ${p.d9Sign}` : ''}${p.flags.length ? `, ${p.flags.join(', ')}` : ''})`

/** Section 2b: the matter asked, its houses, karyesh and the readings for that pair. */
function matterSection(chart: ChartOutput, kind: QuestionKind | null, tally: Tally): string {
  if (!kind) {
    return [
      '## 2b. The matter asked',
      '',
      'Not identified. Pick the karya bhava from the question; common praśna matters and their karyesh house:',
      '',
      table(['Matter', 'Karyesh house', 'Houses to read', 'Karakas'], QUESTION_KINDS.map(q => [
        q.label.en, q.karyeshaHouse, q.houses.map(h => h.house).join(', '), q.karakas.map(k => gname(k.id)).join(', '),
      ])),
    ].join('\n')
  }
  const def = QUESTION_KINDS.find(q => q.id === kind)!
  const qi = questionInput(chart)
  const cl = buildQuestionChecklist(qi, kind, 'en')
  const lagnesh = signLord(chart.lagnas.ascRashi)
  const karyesh = cl.karyesha.id
  const bc = { ascRashi: chart.lagnas.ascRashi, ascDegree: chart.lagnas.ascDegree, grahas: chart.grahas }
  const karya = karyaPrinciples({ ascRashi: chart.lagnas.ascRashi, grahas: chart.grahas }, def.karyeshaHouse, 'en')
  const pair = lagnesh === karyesh ? [] : readTajikaBook(bc, lagnesh, karyesh, 'en').filter(r => !['iqbal', 'induvaar', 'eighth'].includes(r.id))
  const topic = KIND_SAHAM_TOPIC[kind]
  const want = new Set(BOOK_TOPIC_SAHAMS[topic] ?? [])
  const sahams = bookSahams(bc).filter(x => want.has(x.id)).map(x => readBookSaham(bc, x))
  for (const r of [...karya, ...pair, ...sahams]) count(tally, r.tone)
  for (const n of cl.notes) count(tally, n.tone)
  const missing = kind === 'missing' ? readMissingClass(bc, 'en') : null
  if (missing) for (const g of missing.groups) for (const i of g.items) count(tally, i.tone)
  return [
    `## 2b. The matter asked: ${def.label.en}`,
    '',
    `- **Karya bhava:** house ${def.karyeshaHouse}; **karyesh:** ${placeText(cl.karyesha)}`,
    `- **Lagna lord (the querent):** ${placeText(cl.lagna.lord)}${cl.lagna.weakReasons.length ? `; weak: ${cl.lagna.weakReasons.join(', ')}` : ''}`,
    `- **Moon (the mind):** ${placeText(cl.moon)}`,
    `- **Is it on the querent's mind?** ${cl.genuine.ok ? `yes: ${cl.genuine.reasons.join('; ')}` : 'no tie of the Moon or Lagna lord to the question houses: the question may be casual, or about something else (see 6d)'}`,
    '',
    table(['House', 'Role', 'Sign', 'Lord and its placement', 'Occupants', 'Aspected by'], cl.houses.map(h => [
      h.house, h.role, h.sign, placeText(h.lord), h.occupants.join(', ') || '—', h.aspectedBy.join(', ') || '—',
    ])),
    '',
    `**Karakas:** ${cl.karakas.map(k => `${k.role}: ${placeText(k)}`).join(' · ') || '—'}`,
    ...(cl.notes.length ? ['', ...cl.notes.map(n => `- [${TAG[n.tone]}] ${n.text}`)] : []),
    '',
    `**Lagnesh ${gname(lagnesh)} and karyesh ${gname(karyesh)} (General Principles of Prashna):**`,
    '',
    ...(karya.length ? karya.map(r => `- [${TAG[r.tone]}] ${r.text}`) : ['- No rule of the chapter applies directly.']),
    '',
    `**Tajika for the pair:**`,
    '',
    ...(lagnesh === karyesh
      ? ['- The Lagna lord is also the karyesh: the matter rests on the querent; judge that planet\'s strength and the Moon.']
      : pair.length ? pair.map(r => `- [${TAG[r.tone]}] **${r.title}:** ${r.text}`) : ['- No Tajika link between them.']),
    ...(sahams.length ? ['', `**Sahams for ${topic}:**`, '', ...sahams.map(r => `- [${TAG[r.tone]}] ${r.title}: ${r.text}`)] : []),
    ...(missing ? missingLines(missing) : []),
  ].join('\n')
}

/** Missing person: the class's live pointers (Traveller tab, Class notes). */
function missingLines(r: MissingClassReading): string[] {
  const held = r.held === 'control' ? 'possibly under someone\'s control' : r.held === 'hospital' ? 'possibly in a hospital' : 'no sign of being held'
  return [
    '',
    `**Missing-person class pointers:** state ${r.state}; ${r.safe} for return, ${r.delay} for delay; ${held}${r.danger ? `; ${r.danger} danger yoga(s): read with great care, never alone` : ''}.`,
    '',
    ...r.groups.flatMap(g => g.items.map(i => `- [${TAG[i.tone]}] ${g.title}: ${i.text}`)),
  ]
}

/** Section 6e: is the chart fit to judge? */
function fitnessSection(chart: ChartOutput): string {
  const d = chart.lagnas.ascDegreeInRashi
  const checks = checkSincerity({
    ascRashi: chart.lagnas.ascRashi,
    grahas: chart.grahas.filter(g => CLASSICAL.includes(g.id)).map(g => ({ id: g.id, rashi: g.rashi, isCombust: g.isCombust })),
    arudhaRashi: chart.arudhas?.AL ?? null,
  }, 'en').filter(c => c.holds)
  const lagnaNote = d < 3
    ? `Lagna at ${deg(d)}: very early; the matter may be premature or not yet formed.`
    : d > 27 ? `Lagna at ${deg(d)}: very late; the matter may already be decided or past the point of change.` : `Lagna at ${deg(d)}: in the workable range.`
  return [
    '## 6e. Fitness to judge and sincerity',
    '',
    `- ${lagnaNote}`,
    ...(checks.length
      ? checks.map(c => `- [${c.kind}] ${c.rule}${c.planets.length ? ` (${c.planets.map(gname).join(', ')})` : ''}`)
      : ['- No sincerity or insincerity rule holds outright.']),
  ].join('\n')
}

const KIND_TIMING: Partial<Record<QuestionKind, TimingGroupId[]>> = {
  health: ['patient'], accident: ['patient'], lost: ['lost'], quarrel: ['enemy'], police: ['enemy'],
  investment: ['money'], propertySale: ['money'], transfer: ['return'], missing: ['return'],
}

/** Section 7b: computed timing windows for the matter. */
function timingSection(chart: ChartOutput, at: Date, tz: string, kind: QuestionKind | null): string {
  const def = kind ? QUESTION_KINDS.find(q => q.id === kind) : null
  const d9 = chart.vargas?.D9
  const mandi = chart.upagrahas?.Maandi ?? chart.upagrahas?.Gulika
  const r = readTiming({
    ascRashi: chart.lagnas.ascRashi, ascDegree: chart.lagnas.ascDegree, grahas: chart.grahas,
    karyaHouse: def?.karyeshaHouse ?? 1,
    ...(chart.panchang?.tithi?.paksha ? { paksha: chart.panchang.tithi.paksha } : {}),
    ...(mandi ? { mandiLon: mandi.lonSidereal } : {}),
    atMs: at.getTime(),
    ...(d9 ? { d9: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
  }, 'en')
  const groups = new Set<TimingGroupId>(['karyesh', 'tajik', 'transit', ...(kind ? KIND_TIMING[kind] ?? [] : [])])
  const items = r.groups.filter(g => groups.has(g.id)).flatMap(g => g.items.map(it => `- [${TAG[(it.tone ?? 'neutral') as Tone]}] ${it.text}`))
  const wins = r.windows
    .filter(w => w.when !== 'past' && (w.method !== 'combination' || [...groups].some(g => w.id.startsWith(`${g}-`))))
    .slice(0, 8)
  return [
    `## 7b. Timing for the matter (karya bhava ${r.karyaHouse}, karyesh ${gname(r.karyesh)})`,
    '',
    ...(wins.length
      ? [table(['Window', 'Method', 'When'], wins.map(w => [w.text, w.method, w.dateMs != null ? `${day(w.dateMs)} ${time(w.dateMs, tz)}` : w.when]))]
      : ['No forward timing window found.']),
    ...(items.length ? ['', ...items] : []),
  ].join('\n')
}

function tallySection(t: Tally): string {
  const lean = t.for > t.against + 1 ? 'leans favourable' : t.against > t.for + 1 ? 'leans unfavourable' : 'evenly balanced'
  return [
    '## 7c. Testimony tally',
    '',
    `Readings tagged above for the matter: **${t.for} for, ${t.against} against, ${t.mixed} mixed** (${lean} by raw count). This is unweighted: a strong lagnesh–karyesh ithsala or a well-placed Moon outweighs several minor rules. Use it as a cross-check, not as the verdict.`,
  ].join('\n')
}

function lagnaSection(chart: ChartOutput, g: ReturnType<typeof buildPrashnaGlance>, r: ReturnType<typeof readPrashnaRashi>): string {
  const ct = constitutionText('en')
  const lagnaPlanets = r.lagnaPlanets.map(p => `${gname(p.id)}${p.kind ? ` (${ct.kinds[p.kind]}: ${combinedIndication(p.kind, r.constitution.general)})` : ''}`)
  return [
    '## 3. Lagna',
    '',
    `- **Lagna:** ${sign(g.lagna.rashi)} ${deg(chart.lagnas.ascDegree)}, lord ${gname(g.lagna.lord)}; navamsha ${r.navamsha} of 9 in the sign; D9 Lagna ${sign(chart.vargaLagnas?.D9)}`,
    `- **Traits:** ${g.lagna.traits.map(t => `${t.title}: ${t.label}`).join('; ')}`,
    `- **Strength by time:** ${g.lagna.timeStrong ? 'strong' : 'weak'} at this hour${g.lagna.dualTilt ? `; dual sign leaning ${g.lagna.dualTilt}` : ''}${g.lagna.mrityu ? '; Lagna is in its mrityu bhaga' : ''}`,
    `- **Look (from the Sun in ${sign(r.sunRashi)}):** ${lookText(r.lagnaLook).label}`,
    `- **Dhatu / mula / jeeva (mook praśna):** ${ct.kinds[r.constitution.general]} by the general scheme, ${ct.kinds[r.constitution.krishnacharya]} by Krishnacharya`,
    `- **Planets in the Lagna:** ${lagnaPlanets.length ? lagnaPlanets.join(', ') : 'none'}${g.eventTimes.length ? `; they point to the ${g.eventTimes.join(' / ')} for the event` : ''}`,
  ].join('\n')
}

function planetSection(chart: ChartOutput, avasthas: ReturnType<typeof computeAvasthas>, pr: ReturnType<typeof readPrashnaPlanets>): string {
  const asc = chart.lagnas.ascRashi
  const d9 = (id: GrahaId) => chart.vargas?.D9?.find(x => x.id === id)?.rashi
  const rows = chart.grahas.filter(g => CLASSICAL.includes(g.id)).map((g: GrahaData) => {
    const row = pr.rows.find(x => x.id === g.id)
    const av = avasthas[g.id]
    const flags = [
      g.isRetro && 'retrograde', g.isCombust && 'combust',
      row?.mrityu && 'mrityu bhaga', row?.pushkara && 'pushkara bhaga',
      av?.war && `${av.war.won ? 'won' : 'lost'} war with ${gname(av.war.with)}`,
    ].filter(Boolean).join(', ')
    return [
      gname(g.id), `${sign(g.rashi)} ${deg(g.degree)}`, houseFrom(asc, g.rashi),
      `${g.nakshatraName} ${g.pada}`, row?.dignity ?? '—', av?.kinds.join(', ') || '—',
      row ? (row.timeStrong ? 'yes' : 'no') : '—', sign(d9(g.id)), flags || '—',
    ]
  })
  return [
    '## 4. Planets',
    '',
    table(['Planet', 'Sign / degree', 'House', 'Nakshatra pada', 'Dignity', 'Avasthas', 'Strong at this hour', 'D9', 'Flags'], rows),
    '',
    `- **Paksha:** ${pr.shukla ? 'shukla — benefics strong' : 'krishna — malefics strong'}; **ayana:** ${pr.uttarayana ? 'uttarayana — benefics strong' : 'dakshinayana — malefics strong'}`,
    `- **Moon:** ${pr.moonBenefic ? 'benefic' : 'malefic'} by tithi (benefic from shukla ashtami to krishna saptami)`,
    ...(pr.mandiMrityu ? ['- **Mandi** is in its mrityu bhaga.'] : []),
    '',
    'Avasthas: Deepta / Swastha / Mudita / Deena / Khala from the sign (friend and enemy by praśna group friendship); Shanta when at least 4 of 6 shadvarga signs are owned by benefics; Shakta when visible, Peedita when combust, Bheeta within 10° of the Sun; Vikala when joined with a malefic; Khala also for the loser of a planetary war (within 1°, the planet further north wins). Strong at this hour: Sun, Jupiter, Venus by day; Moon, Mars, Saturn at night; Mercury always. Rahu and Ketu take no dignity or avastha here because schools differ.',
  ].join('\n')
}

function houseSection(chart: ChartOutput): string {
  const asc = chart.lagnas.ascRashi
  const grahas = chart.grahas
  const rows = Array.from({ length: 12 }, (_, i) => {
    const h = i + 1
    const s = signOfHouse(asc, h)
    const lord = signLord(s)
    const lordG = grahas.find(g => g.id === lord)
    const occ = grahas.filter(g => CLASSICAL.includes(g.id) && g.rashi === s).map(g => gname(g.id))
    const asp = aspectersOf(grahas, s).map(g => gname(g.id))
    return [h, sign(s), gname(lord), lordG ? houseFrom(asc, lordG.rashi) : '—', occ.join(', ') || '—', asp.join(', ') || '—', HOUSE_KARAKAS[h].map(gname).join(', ')]
  })
  return ['## 5. Houses', '', table(['House', 'Sign', 'Lord', 'Lord in house', 'Occupants', 'Aspected by', 'Fixed karaka'], rows), '', DRISHTI_NOTE].join('\n')
}

function summarySection(g: ReturnType<typeof buildPrashnaGlance>, wars: ReturnType<typeof planetaryWars>): string {
  return [
    '## 6. Key connections',
    '',
    `- **Lagna lord:** ${gname(g.lagnaLord.id)} in ${sign(g.lagnaLord.rashi)}, house ${g.lagnaLord.house}${g.lagnaLord.retro ? ', retrograde' : ''}; avasthas ${g.lagnaLord.avasthas?.kinds.join(', ') || '—'}`,
    `- **Moon:** ${sign(g.moon.rashi)}, house ${g.moon.house}; avasthas ${g.moon.avasthas?.kinds.join(', ') || '—'}${g.moon.pushkara ? '; in pushkara bhaga' : ''}${g.moon.mrityu ? '; in mrityu bhaga' : ''}`,
    `- **Kendras:** ${g.kendras.map(k => `${k.house}: ${k.planets.map(gname).join(', ') || '—'}`).join(' · ')}`,
    `- **Planetary wars:** ${wars.length ? wars.map(w => `${gname(w.winner)} beats ${gname(w.loser)}`).join('; ') : 'none'}`,
  ].join('\n')
}

function principlesSection(chart: ChartOutput): string {
  const input = {
    ascRashi: chart.lagnas.ascRashi,
    ascDegree: chart.lagnas.ascDegreeInRashi,
    varaLord: chart.panchang?.vara?.lord,
    grahas: chart.grahas.filter(g => CLASSICAL.includes(g.id)),
  }
  const tag = { good: 'for', bad: 'against', mixed: 'mixed', neutral: 'note' } as const
  const tf = timeFrames(input)
  return [
    '## 6b. General principles present',
    '',
    'Rules from "General Principles of Prashna" that apply to this chart. Weigh them with the karyesh of the actual question (link of lagnesh and karyesh, retrograde planets on them, kartari on the karya bhava).',
    '',
    ...readPrinciples(input).map(r => `- [${tag[r.tone]}] ${r.text}`),
    `- [note] Planets by time frame: past (houses 9–12) ${tf.past.map(gname).join(', ') || '—'}; present (1–4) ${tf.present.map(gname).join(', ') || '—'}; future (5–8) ${tf.future.map(gname).join(', ') || '—'}.`,
  ].join('\n')
}

function tajikaBookSection(chart: ChartOutput): string {
  const c = { ascRashi: chart.lagnas.ascRashi, ascDegree: chart.lagnas.ascDegree, grahas: chart.grahas }
  const lagnesh = signLord(chart.lagnas.ascRashi)
  const wide = readTajikaBook(c, lagnesh, lagnesh)
  const sahams = bookSahams(c)
  return [
    '## 6c. Tajika as the book reads it',
    '',
    'Judge the question with the lagnesh and the karyesh (lord of the house of the question): ithsala (purna if within 1°, bhavishyat if it forms on a sign change or is within 1° beyond the mean orb), kamboola if the Moon is in ithsala with either, khallasara if the Moon is linked with neither, rudda if one of the pair is retrograde, combust, debilitated or in 6/8/12 (permanent if from 6/8/12 or with their lords), manau if a malefic afflicts the faster planet within orb, ishraf (past, unfavourable), nakta / yamaya through a third planet. Rahu or Ketu with the pair spoils it. The Moon tied to only one of them does not fulfil the query.',
    '',
    ...(wide.length ? wide.map(r => `- **${r.title}:** ${r.text}`) : ['- No chart-wide Iqbal or Induvaar.']),
    '',
    'Sahams (book formulas). Adverse sahams (roga, mrityu, bandhan) should be weak; good ones strong:',
    '',
    ...sahams.map(s => { const r = readBookSaham(c, s); return `- ${r.title} (${s.for}): ${r.text}` }),
  ].join('\n')
}

function mookSection(chart: ChartOutput): string {
  const d9 = chart.vargas?.D9
  const c = {
    ascRashi: chart.lagnas.ascRashi, ascDegree: chart.lagnas.ascDegree, grahas: chart.grahas,
    ...(d9 ? { d9: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
  }
  const m = readMook(c)
  const fist = readMushti(c)
  const votes = (Object.entries(m.tally) as [keyof typeof m.tally, number][]).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${kindLabel(k)} ${n}`).join(', ')
  return [
    '## 6d. Mook praśna: what the unspoken question is about',
    '',
    'Pointers from "Mook and Mushti Prashna". Use them to find the matter when the querent has not said it, or to check whether something else is on their mind. The karyesh is the lord of the house the question turns out to be about.',
    '',
    `- **Dhatu / mula / jeeva votes:** ${votes}`,
    `- **Houses pointed to:** ${m.houses.map(h => `house ${h.house} (${h.topic}, ${h.votes})`).join('; ') || '—'}`,
    `- **Strongest planet:** ${gname(m.strongest)}`,
    ...m.groups.flatMap(g => g.items.map(it => `- ${it.text}`)),
    `- **Mushti (closed fist):** ${fist.schools.map(s => `${s.name}: ${s.kind ? kindLabel(s.kind) : '—'}`).join('; ')}${fist.items.length ? `. ${fist.items.map(i => i.text).join(' ')}` : ''}`,
  ].join('\n')
}

function dashaSection(chart: ChartOutput, at: Date): string {
  const vim = chart.dashas?.vimshottari
  if (!vim?.length) return ''
  const path = getDashaPathAt(vim, at.getTime()).slice(0, 3)
  if (!path.length) return ''
  return ['## 7. Vimshottari at the moment', '', path.map(n => `${gname(n.lord)} (to ${day(n.end)})`).join(' → ')].join('\n')
}

function houseReference(): string {
  const out = ['## 8. Reference: what each house covers in praśna', '']
  for (let h = 1; h <= 12; h++) {
    const groups = getHouseSignifications(h, 'en')?.groups.filter(g => g.prashna) ?? []
    if (!groups.length) continue
    out.push(`### House ${h}`)
    for (const g of groups) out.push(`- **${cell(g.title)}:** ${g.items.map(it => (it.note ? `${it.text} (${it.note})` : it.text)).join('; ')}`)
    out.push('')
  }
  return out.join('\n').trimEnd()
}

export function buildPrashnaAiPrompt(chart: ChartOutput, opts: PrashnaAiPromptOptions): string {
  const lang = opts.lang ?? 'en'
  const day_ = isDay(chart, opts.at)
  const planets = planetsOf(chart)
  const sv = shadvarga(chart)
  const asc = chart.lagnas.ascRashi
  const sun = planets.find(p => p.id === 'Su')
  const glance = buildPrashnaGlance({ ascRashi: asc, ascDegree: chart.lagnas.ascDegree, planets, isDay: day_, tithi: chart.panchang.tithi.number, shadvarga: sv })
  const avasthas = computeAvasthas(planets, sv)
  const rashi = readPrashnaRashi({
    ascRashi: asc, ascDegree: chart.lagnas.ascDegree, sunRashi: sun?.rashi ?? asc, isDay: day_,
    lagnaGrahas: planets.filter(p => p.rashi === asc).map(p => p.id),
  })
  const mandi = chart.upagrahas?.Maandi
  const pr = readPrashnaPlanets({
    grahas: planets.map(p => ({ id: p.id, rashi: p.rashi, degree: p.degree, isCombust: p.isCombust, isRetro: p.isRetro })),
    ascRashi: asc, ascDegree: chart.lagnas.ascDegree,
    mandi: mandi ? { rashi: mandi.rashi, degree: mandi.degree } : undefined,
    isDay: day_, tithi: chart.panchang.tithi.number,
    sunTropical: chart.grahas.find(g => g.id === 'Su')?.lonTropical ?? 0,
  })
  const hasQuestion = !opts.hideQuestion && !!opts.question?.trim()
  const kind = resolvePrashnaKind(opts)
  const tally: Tally = { for: 0, against: 0, mixed: 0 }
  const full = (opts.plan ?? 'free') !== 'free' && opts.detail !== 'short'
  const parts = [
    instructions(lang, hasQuestion || !!opts.hideQuestion, kind),
    momentSection(chart, opts, day_),
    matterSection(chart, kind, tally),
    lagnaSection(chart, glance, rashi),
    planetSection(chart, avasthas, pr),
    houseSection(chart),
    summarySection(glance, planetaryWars(planets)),
    principlesSection(chart),
    tajikaBookSection(chart),
    mookSection(chart),
    fitnessSection(chart),
    dashaSection(chart, opts.at),
    full ? timingSection(chart, opts.at, opts.tz, kind) : '',
    kind ? tallySection(tally) : '',
  ]
  if (full) parts.push(houseReference())
  parts.push([
    '---',
    hasQuestion
      ? 'Now answer the question above, following "How to answer".'
      : opts.hideQuestion
        ? 'The querent will tell you the question next. Read it against this chart, following "How to answer".'
        : 'Ask the querent what the question is, then judge it against this chart.',
  ].join('\n'))
  return parts.filter(Boolean).join('\n\n') + '\n'
}
