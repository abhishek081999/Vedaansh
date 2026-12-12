'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/M1Essentials.tsx
//  Muhurta Essentials — two-level topic nav (groups, then sections).
//  Built from the M1 tables; with an analysis it marks the moment.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState, type ReactNode } from 'react'
import {
  ABHIJIT, ANADHYAYA_FIXED, ANADHYAYA_TITHIS, BHADRA_MOUTH_TAIL,
  DAY_MUHURTA_LORDS, FIXED_KARANAS, GALGRAHA_TITHIS, MALEFIC_TARAS, MALEFIC_YOGA_GHATIS, MANUADI,
  NAKSHATRA_DETAILS, NAKSHATRA_MUKHA, NAKSHATRA_NATURE, NATURE_LAGNA, NIGHT_MUHURTA_LORDS,
  PAKSHA_RANDHRA_GHATIS, SECOND_TRIAD_AVOID_PART, TARAS, TARA_DONATION, VAAR_LORDS, VAAR_NATURE,
  VAAR_QUALITY, VISHA_GHATI_LENGTH, VISHA_GHATI_START, WORK_NATURES, YUGADI,
  bhadraLoka, horaLord, karanaOf, tithiGroup, tithiLord, tithiNature, type Tara,
} from '@/lib/engine/muhurtaM1/tables'
import {
  AADAL_COUNTS, AMRITA_SIDDHI, ANANDADI_BENEFIC, ANANDADI_START, ANANDADI_YOGAS, BAANAS, BAANA_RULES,
  DAGDHA_NAKSHATRA, DAGDHA_TITHI, HUTASHANA_TITHI, MADHUSARPISHA_TITHI, MASA_SHOONYA_NAKSHATRA,
  MASA_SHOONYA_RASHI, MASA_SHOONYA_TITHI, MRITYU_VAAR, RAVI_COUNTS, SARVARTHA_SIDDHI, SIDDHA_VAAR,
  TITHI_SHOONYA_LAGNA, TITHI_SHOONYA_NAKSHATRA, VISHA_TITHI, YAMAGHANTA, baanaAt, sankrantiKind,
} from '@/lib/engine/muhurtaM1/yogaTables'
import { MOON_SHUKLA_EXTRA, TRANSIT_KEY_PLANETS, TRANSIT_RULES, type TransitPlanet, type TransitRow } from '@/lib/engine/muhurtaM1/transit'
import {
  MONTH_DEITY, PREGNANCY_MONTH_LORD, SAMSKARAS, SAMSKARA_SPECS, SHAKHAS, SHAKHA_NAKS, SHAKHA_SWAMI, UPANAYANA_AGE,
  VARNAS, VARNA_SWAMI, type SamskaraId, type Timing,
} from '@/lib/engine/muhurtaM1/samskaraTables'
import {
  ARDHA_YAMA, DASHA_DOSHAS, KRANTI_PAIRS, KULIKA_DAY, KULIKA_NIGHT, LATTA, MAJOR_DOSHAS, MARRIAGE_BAD_HOUSES,
  MARRIAGE_DAGDHA, PANCHASHALAKA, SAPTASHALAKA, TRIBALA, TRIPADI_COUNTS, VISHWA_BALA,
} from '@/lib/engine/muhurtaM1/marriageTables'
import {
  GANA_POINTS, KOOTAS, KOOTA_MAX, NAK_GANA, NAK_NADI, NAK_YONI, RELATION, VARGAS, VASHYA_POINTS, YONIS, YONI_POINTS,
} from '@/lib/engine/muhurtaM1/matching'
import { ACTIVITIES, ACTIVITY_GROUP_OF, ACTIVITY_SPECS, BUSINESS_AVOID } from '@/lib/engine/muhurtaM1/activityTables'
import { CARDINALS, ROOM_LAYOUT, VASTU_GOOD, KUMBHA_GOOD } from '@/lib/engine/muhurtaM1/houseTables'
import { CHANDRA_NIVASA, DIKS, isCardinal, JOURNEY_BEST, NAK_SHOOLA, VAAR_SHOOLA, yoginiDik } from '@/lib/engine/muhurtaM1/journeyTables'
import { AAYA_NAMES, assessPinda } from '@/lib/engine/muhurtaM1/pinda'
import type { MuhurtaM1Result } from './queries'
import { M1Reference } from './M1Reference'
import { useM1Text } from './useM1Text'
import { cn } from '@/lib/ui/cn'
import css from './M1.module.css'

/** Flat section ids (content panels). Grouped into topics below. */
const TABS = [
  'intro',
  'tithi', 'nakshatra', 'tara', 'vaar', 'yoga', 'karana', 'month', 'lagna',
  'yogas', 'general',
  'transit',
  'samskaras',
  'marriage', 'matching',
  'cremation', 'education', 'occupation', 'house', 'journey', 'royal', 'misc',
  'method',
] as const
type Tab = (typeof TABS)[number]

/** Topic groups → section tabs (cremation…misc under Works). */
const CHAPTERS = [
  { id: 'intro', tabs: ['intro'] },
  { id: 'limbs', tabs: ['tithi', 'nakshatra', 'tara', 'vaar', 'yoga', 'karana', 'month', 'lagna'] },
  { id: 'yogas', tabs: ['yogas', 'general'] },
  { id: 'transit', tabs: ['transit'] },
  { id: 'samskaras', tabs: ['samskaras'] },
  { id: 'marriage', tabs: ['marriage', 'matching'] },
  { id: 'works', tabs: ['cremation', 'education', 'occupation', 'house', 'journey', 'royal', 'misc'] },
  { id: 'method', tabs: ['method'] },
] as const satisfies readonly { id: string; tabs: readonly Tab[] }[]
type ChapterId = (typeof CHAPTERS)[number]['id']

const NAK_ORDER = [...Array.from({ length: 21 }, (_, i) => i), ABHIJIT, ...Array.from({ length: 6 }, (_, i) => 21 + i)]
const SIGNS = Array.from({ length: 12 }, (_, i) => i + 1)
const range = (n: number, from = 1) => Array.from({ length: n }, (_, i) => i + from)

interface Props {
  data?: MuhurtaM1Result | null
  /** Birth nakshatra from the loaded chart (0–26), for the Tara tab. */
  natalNak?: number | null
}

export function M1Essentials({ data, natalNak }: Props) {
  const x = useM1Text()
  const t = (k: string, v?: Record<string, string | number>) => x.t(`essentials.${k}`, v)
  const [tab, setTab] = useState<Tab>('intro')
  const f = data?.facts

  const chapter = useMemo(
    () => CHAPTERS.find(c => (c.tabs as readonly Tab[]).includes(tab)) ?? CHAPTERS[0],
    [tab],
  )
  const setChapter = (id: ChapterId) => {
    const next = CHAPTERS.find(c => c.id === id)
    if (next) setTab(next.tabs[0])
  }

  return (
    <section className={css.block} aria-labelledby="m1-essentials">
      <div className={css.essHead}>
        <h2 id="m1-essentials" className={css.blockTitle}>{t('title')}</h2>

        <div role="tablist" aria-label={t('chaptersAria')} className={css.essChapters}>
          {CHAPTERS.map(c => {
            const on = c.id === chapter.id
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setChapter(c.id)}
                className={cn(css.essChapter, on && css.essChapterOn)}
              >
                <span className={css.essChapterName}>{t(`chapter.${c.id}`)}</span>
              </button>
            )
          })}
        </div>

        {chapter.tabs.length > 1 && (
          <div role="tablist" aria-label={t('subtabsAria')} className={css.essTabs}>
            {chapter.tabs.map(v => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={tab === v}
                onClick={() => setTab(v)}
                className={cn(css.essTab, tab === v && css.essTabOn)}
              >
                {t(`tab.${v}`)}
              </button>
            ))}
          </div>
        )}
      </div>

      {f && tab !== 'intro' && <p className={css.hint}>{t('liveHint')}</p>}

      <div role="tabpanel" className={css.essBody}>
        {tab === 'intro' && <IntroTab />}
        {tab === 'tithi' && <TithiTab now={f?.tithi.number} />}
        {tab === 'nakshatra' && <NakshatraTab now={f?.nakshatra.abhijit ? ABHIJIT : f?.nakshatra.index} />}
        {tab === 'tara' && <TaraTab natalNak={natalNak ?? null} now={f?.nakshatra.index} />}
        {tab === 'vaar' && <VaarTab data={data} />}
        {tab === 'yoga' && <YogaTab now={f?.yoga.number} />}
        {tab === 'karana' && <KaranaTab tithi={f?.tithi.number} karana={f?.karana.name} />}
        {tab === 'month' && <MonthTab now={f?.month.lunar} />}
        {tab === 'lagna' && <LagnaTab />}
        {tab === 'yogas' && <YogasTab vaar={f?.vaar.number} month={f?.month.lunar} tithi={f?.tithi.number} yoga28={f?.yoga28} />}
        {tab === 'general' && <GeneralTab />}
        {tab === 'transit' && <TransitTab rows={f?.transit ?? null} shukla={f ? f.tithi.number <= 15 : null} />}
        {tab === 'samskaras' && <SamskarasTab now={f?.samskara ?? null} />}
        {tab === 'marriage' && <MarriageTab />}
        {tab === 'matching' && <MatchingTab />}
        {tab === 'cremation' && <WorkGroupTab group="cremation" />}
        {tab === 'education' && <WorkGroupTab group="education" />}
        {tab === 'occupation' && <WorkGroupTab group="occupation" />}
        {tab === 'house' && <HouseTab />}
        {tab === 'journey' && <JourneyTab />}
        {tab === 'royal' && <RoyalTab />}
        {tab === 'misc' && <MiscTab />}
        {tab === 'method' && <MethodTab />}
      </div>
    </section>
  )
}

// ── Shared bits ─────────────────────────────────────────────

function useEss() {
  const x = useM1Text()
  const t = (k: string, v?: Record<string, string | number>) => x.t(`essentials.${k}`, v)
  /** Minutes in N ghatis of a 60-ghati (24 h) span, as "2 h 24 min". */
  const dur = (ghatis: number) => {
    const min = ghatis * 24
    const h = Math.floor(min / 60), m = min % 60
    return h && m ? t('dur', { h, m }) : h ? t('durH', { h }) : t('durM', { m })
  }
  /** "Kartika Shukla Navami" for a month index and tithi 1–30. */
  const date = (month: number, tithi: number) => t('tithi.date', {
    month: x.lists.month[month],
    paksha: x.t(`paksha.${tithi <= 15 ? 'shukla' : 'krishna'}`),
    tithi: x.tithi(tithi),
  })
  const tithiName = (n: number) => `${x.t(`paksha.${n <= 15 ? 'shukla' : 'krishna'}`)} ${x.tithi(n)}`
  return { x, t, dur, date, tithiName }
}

function Box({ title, children, gold }: { title?: string; children: ReactNode; gold?: boolean }) {
  return (
    <div className={cn(css.essBox, gold && css.essBoxGold)}>
      {title && <h3 className={css.essH}>{title}</h3>}
      {children}
    </div>
  )
}

function NowTag() {
  const { t } = useEss()
  return <span className={css.nowTag}>{t('now')}</span>
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className={css.tableWrap}>
      <table className={css.table}>
        <thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

const Lines = ({ items }: { items: string[] }) => (
  <ul className={css.essList}>{items.map(s => <li key={s}>{s}</li>)}</ul>
)

// ── Introduction ───────────────────────────────────────────

function IntroTab() {
  const { x, t } = useEss()
  return (
    <div className={css.essGrid}>
      <Box title={t('intro.whatTitle')}>
        <p className={css.essP}>{t('intro.what1')}</p>
        <p className={css.essP}>{t('intro.what2')}</p>
      </Box>
      <Box title={t('intro.whyTitle')}>
        <p className={css.essP}>{t('intro.why1')}</p>
        <p className={css.essP}>{t('intro.why2')}</p>
      </Box>
      <Box title={t('intro.unitsTitle')}><Lines items={x.t.raw('essentials.intro.units') as string[]} /></Box>
      <Box title={t('intro.howTitle')} gold><p className={css.essP}>{t('intro.how')}</p></Box>
    </div>
  )
}

// ── Tithi ──────────────────────────────────────────────────

function TithiTab({ now }: { now?: number }) {
  const { x, t, dur, date, tithiName } = useEss()
  const deg = (n: number) => `${(n - 1) * 12}°–${n * 12}°`
  const fixed = ANADHYAYA_FIXED.map(d => date(d.month, d.tithi)).join(', ')
  return (
    <>
      <p className={css.essP}>{t('tithi.intro')}</p>
      <Table head={[t('tithi.colNo'), t('tithi.colName'), t('tithi.colShukla'), t('tithi.colKrishna'), t('tithi.colGroup'), t('tithi.colLord'), t('tithi.colNature')]}>
        {range(15).map(n => {
          const live = now === n || now === n + 15
          return (
            <tr key={n} className={cn(live && css.rowNow)}>
              <td>{n}</td>
              <th scope="row">
                {n === 15 ? `${x.tithi(15)} / ${x.tithi(30)}` : x.tithi(n)}
                {live && <NowTag />}
              </th>
              <td className={cn(now === n && css.cellNow)}>{deg(n)}</td>
              <td className={cn(now === n + 15 && css.cellNow)}>{deg(n + 15)}</td>
              <td>{x.t(`names.tithiGroup.${tithiGroup(n)}`)}</td>
              <td>{n === 15 ? `${x.t(`names.tithiLord.${tithiLord(15)}`)} / ${x.t(`names.tithiLord.${tithiLord(30)}`)}` : x.t(`names.tithiLord.${tithiLord(n)}`)}</td>
              <td>{n === 15 ? `${x.t(`names.tithiNature.${tithiNature(15)}`)} / ${x.t(`names.tithiNature.${tithiNature(30)}`)}` : x.t(`names.tithiNature.${tithiNature(n)}`)}</td>
            </tr>
          )
        })}
      </Table>
      <p className={css.hint}>{t('tithi.lordNote')}</p>

      <div className={css.essGrid}>
        <Box title={t('tithi.strengthTitle')}><p className={css.essP}>{t('tithi.strength')}</p></Box>
        <Box title={t('tithi.avoidTitle')}>
          <Lines items={[t('tithi.kshaya'), t('tithi.vriddhi'), t('tithi.gandanta'), t('tithi.parva')]} />
        </Box>
        <Box title={t('tithi.randhraTitle')}>
          <Table head={[t('tithi.colName'), t('tithi.colGhatis'), t('tithi.colAbout')]}>
            {Object.entries(PAKSHA_RANDHRA_GHATIS).map(([n, g]) => (
              <tr key={n}><th scope="row">{x.tithi(Number(n))}</th><td>{g}</td><td>{dur(g)}</td></tr>
            ))}
          </Table>
          <p className={css.hint}>{t('tithi.randhraNote')}</p>
        </Box>
        <Box title={t('tithi.educationTitle')}>
          <Lines items={[
            t('tithi.galgraha', { list: GALGRAHA_TITHIS.map(tithiName).join(', ') }),
            t('tithi.anadhyaya', { list: ANADHYAYA_TITHIS.map(tithiName).join(', '), fixed }),
            t('tithi.pradosha'),
          ]} />
        </Box>
      </div>

      <Box title={t('tithi.yugadiTitle')}>
        <Table head={[t('tithi.colMarks'), t('tithi.colDate')]}>
          {YUGADI.map(y => <tr key={y.id}><th scope="row">{x.t(`names.yugadi.${y.id}`)}</th><td>{date(y.month, y.tithi)}</td></tr>)}
          {MANUADI.map(m => <tr key={m.id}><th scope="row">{x.t(`names.manuadi.${m.id}`)}</th><td>{date(m.month, m.tithi)}</td></tr>)}
        </Table>
        <p className={css.hint}>{t('tithi.yugadiNote')}</p>
      </Box>

      <Box title={t('tithi.agniTitle')}>
        <p className={css.essP}>{t('tithi.agniRule')}</p>
        <Lines items={[t('tithi.agniEarth'), t('tithi.agniSky'), t('tithi.agniPatala')]} />
        <p className={css.hint}>{t('tithi.agniExample')}</p>
      </Box>
    </>
  )
}

// ── Nakshatra ──────────────────────────────────────────────

function NakshatraTab({ now }: { now?: number }) {
  const { x, t } = useEss()
  return (
    <>
      <p className={css.essP}>{t('nakshatra.intro')}</p>
      <p className={css.essP}>{t('nakshatra.abhijit')}</p>
      <Table head={[t('nakshatra.colNo'), t('nakshatra.colName'), t('nakshatra.colNature'), t('nakshatra.colMukha'), t('nakshatra.colStars'), t('nakshatra.colShape'), t('nakshatra.colDeity'), t('nakshatra.colVisha')]}>
        {NAK_ORDER.map((i, row) => {
          const d = NAKSHATRA_DETAILS[i]
          const mukha = NAKSHATRA_MUKHA[i]
          const visha = VISHA_GHATI_START[i]
          return (
            <tr key={i} className={cn(now === i && css.rowNow)}>
              <td>{row + 1}</td>
              <th scope="row">{x.nakshatra(i)}{now === i && <NowTag />}</th>
              <td>{x.nature(NAKSHATRA_NATURE[i])}</td>
              <td>{mukha ? x.t(`names.mukha.${mukha}`) : '—'}</td>
              <td>{d.stars}</td>
              <td>{x.t(`names.shape.${d.shape}`)}</td>
              <td>{x.t(`names.deity.${d.deity}`)}</td>
              <td>{visha == null ? '—' : t('nakshatra.visha', { from: visha, to: visha + VISHA_GHATI_LENGTH })}</td>
            </tr>
          )
        })}
      </Table>
      <Lines items={[t('nakshatra.vishaNote'), t('nakshatra.gandanta')]} />
      <M1Reference />
    </>
  )
}

// ── Tara ───────────────────────────────────────────────────

function TaraTab({ natalNak, now }: { natalNak: number | null; now?: number }) {
  const { x, t } = useEss()
  const [picked, setPicked] = useState<number | null>(null)
  const birth = picked ?? natalNak ?? 4 // the chapter's own example is Mrigashira
  const status = (tara: Tara, triad: number) => {
    if (!MALEFIC_TARAS.includes(tara) || triad === 3) return 'good'
    return triad === 1 ? 'avoid' : 'part'
  }
  const statusClass = { good: css.good, part: css.caution, avoid: css.avoid } as const
  return (
    <>
      <p className={css.essP}>{t('tara.intro')}</p>
      <label className={css.field}>
        <span className={css.label}>{t('tara.pick')}</span>
        <select className="input" value={birth} onChange={e => setPicked(Number(e.target.value))}>
          {range(27, 0).map(i => <option key={i} value={i}>{x.nakshatra(i)}</option>)}
        </select>
      </label>
      <Box title={t('tara.tableTitle', { nakshatra: x.nakshatra(birth) })}>
        <Table head={['', ...TARAS.map(tr => x.t(`names.tara.${tr}`))]}>
          {[1, 2, 3].map(triad => (
            <tr key={triad}>
              <th scope="row">{t('tara.triad', { n: triad })}</th>
              {TARAS.map((tara, k) => {
                const nak = (birth + (triad - 1) * 9 + k) % 27
                const s = status(tara, triad)
                return (
                  <td key={tara} className={cn(css.taraCell, statusClass[s], now === nak && css.cellNow)}>
                    {x.nakshatra(nak)}
                    {s === 'part' && <span className={css.taraPart}> · {x.t(`names.part.${SECOND_TRIAD_AVOID_PART[tara]}`)}</span>}
                    {now === nak && <NowTag />}
                  </td>
                )
              })}
            </tr>
          ))}
        </Table>
        <div className={css.legend}>
          <span className={cn(css.legendKey, css.avoid)}>{t('tara.legendAvoid')}</span>
          <span className={cn(css.legendKey, css.caution)}>{t('tara.legendPart')}</span>
          <span className={cn(css.legendKey, css.good)}>{t('tara.legendGood')}</span>
        </div>
      </Box>
      <div className={css.essGrid}>
        <Box><Lines items={x.t.raw('essentials.tara.rules') as string[]} /></Box>
        <Box title={t('tara.donationTitle')}>
          <Lines items={Object.entries(TARA_DONATION).map(([tara, item]) =>
            t('tara.donation', { tara: x.t(`names.tara.${tara}`), item: x.t(`names.donation.${item}`) }))} />
        </Box>
      </div>
    </>
  )
}

// ── Weekday, hora, muhurtas ────────────────────────────────

function VaarTab({ data }: { data?: MuhurtaM1Result | null }) {
  const { x, t } = useEss()
  const today = data?.facts.vaar.number
  const nowHora = data ? data.horas.findIndex(h => h.current) : -1
  const nowMuhurta = data ? data.muhurtas.findIndex(m => m.current) : -1
  return (
    <>
      <p className={css.essP}>{t('vaar.intro')}</p>
      <Table head={[t('vaar.colDay'), t('vaar.colLord'), t('vaar.colQuality'), t('vaar.colNature')]}>
        {range(7, 0).map(d => (
          <tr key={d} className={cn(today === d && css.rowNow)}>
            <th scope="row">{x.lists.weekday[d]}{today === d && <NowTag />}</th>
            <td>{x.graha(VAAR_LORDS[d])}</td>
            <td>{t(`vaar.quality.${VAAR_QUALITY[d]}`)}</td>
            <td>{x.nature(VAAR_NATURE[d])}</td>
          </tr>
        ))}
      </Table>

      <Box title={t('vaar.horaTitle')}>
        <p className={css.essP}>{t('vaar.horaIntro')}</p>
        <Table head={[t('vaar.colHora'), ...x.lists.weekday]}>
          {range(24, 0).map(h => (
            <tr key={h}>
              <th scope="row">{h + 1}</th>
              {range(7, 0).map(d => (
                <td key={d} className={cn(today === d && css.colToday, today === d && nowHora === h && css.cellNow)}>
                  {x.graha(horaLord(d, h))}
                </td>
              ))}
            </tr>
          ))}
        </Table>
        <p className={css.hint}>{t('vaar.horaCantWait')}</p>
      </Box>

      <Box title={t('vaar.muhurtaTitle')}>
        <p className={css.essP}>{t('vaar.muhurtaIntro')}</p>
        <Table head={[t('vaar.colMuhurta'), t('vaar.colDayLord'), t('vaar.colNightLord')]}>
          {range(15, 0).map(m => (
            <tr key={m}>
              <th scope="row">{m + 1}</th>
              <td className={cn(nowMuhurta === m && css.cellNow)}>{x.nakshatra(DAY_MUHURTA_LORDS[m])}</td>
              <td className={cn(nowMuhurta === m + 15 && css.cellNow)}>{x.nakshatra(NIGHT_MUHURTA_LORDS[m])}</td>
            </tr>
          ))}
        </Table>
        <p className={css.hint}>{t('vaar.muhurtaCantWait')}</p>
      </Box>
    </>
  )
}

// ── Yoga ───────────────────────────────────────────────────

function YogaTab({ now }: { now?: number }) {
  const { x, t, dur } = useEss()
  return (
    <>
      <p className={css.essP}>{t('yoga.intro')}</p>
      <Table head={[t('yoga.colNo'), t('yoga.colName'), t('yoga.colAvoid'), t('yoga.colAbout')]}>
        {range(27).map(n => {
          const g = MALEFIC_YOGA_GHATIS[n]
          return (
            <tr key={n} className={cn(now === n && css.rowNow, g != null && css.rowMalefic)}>
              <td>{n}</td>
              <th scope="row">{x.lists.yoga[n - 1]}{now === n && <NowTag />}</th>
              <td>{g == null ? t('yoga.none') : g === 60 ? t('yoga.whole') : g === 30 ? t('yoga.half') : t('yoga.first', { ghatis: g })}</td>
              <td>{g == null ? t('yoga.none') : dur(g)}</td>
            </tr>
          )
        })}
      </Table>
      <p className={css.hint}>{t('yoga.note')}</p>
    </>
  )
}

// ── Karana and Bhadra ──────────────────────────────────────

function KaranaTab({ tithi, karana }: { tithi?: number; karana?: string }) {
  const { x, t } = useEss()
  const name = (k: string) => x.t(`names.karana.${k}`)
  const cell = (n: number, half: 0 | 1) => {
    const k = karanaOf(n, half)
    const live = tithi === n && karana === k
    return (
      <td key={half} className={cn(k === 'vishti' && css.avoidText, FIXED_KARANAS.includes(k) && css.cautionText, live && css.cellNow)}>
        {name(k)}{live && <NowTag />}
      </td>
    )
  }
  const pairs = [[4, 29], [8, 25], [11, 22], [15, 18]] as const
  return (
    <>
      <p className={css.essP}>{t('karana.intro')}</p>
      <div className={css.essGrid}>
        {(['shukla', 'krishna'] as const).map(p => (
          <Table key={p} head={[`${x.t(`paksha.${p}`)} · ${t('karana.colTithi')}`, t('karana.colFirst'), t('karana.colSecond')]}>
            {range(15).map(i => {
              const n = p === 'shukla' ? i : i + 15
              return <tr key={n}><th scope="row">{x.tithi(n)}</th>{cell(n, 0)}{cell(n, 1)}</tr>
            })}
          </Table>
        ))}
      </div>

      <Box title={t('karana.bhadraTitle')}>
        <p className={css.essP}>{t('karana.bhadraWhen')}</p>
        <div className={css.essGrid}>
          <div>
            <h4 className={css.essH4}>{t('karana.lokaTitle')}</h4>
            <Table head={[t('karana.colLoka'), t('karana.colMoon')]}>
              {(['earth', 'heaven', 'patala'] as const).map(l => (
                <tr key={l}>
                  <th scope="row">{x.t(`names.loka.${l}`)}</th>
                  <td>{SIGNS.filter(s => bhadraLoka(s) === l).map(s => x.lists.sign[s - 1]).join(', ')}</td>
                </tr>
              ))}
            </Table>
            <p className={css.hint}>{t('karana.lokaNote')}</p>
          </div>
          <div>
            <h4 className={css.essH4}>{t('karana.mouthTitle')}</h4>
            <Table head={[t('karana.colTithis'), t('karana.colMouth'), t('karana.colTail')]}>
              {pairs.map(([a, b]) => {
                const m = BHADRA_MOUTH_TAIL[a]
                return (
                  <tr key={a}>
                    <th scope="row">{`${x.t('paksha.shukla')} ${x.tithi(a)}, ${x.t('paksha.krishna')} ${x.tithi(b)}`}</th>
                    <td>{t('karana.quarter', { n: m.mouthQuarter + 1 })}</td>
                    <td>{t('karana.quarter', { n: m.tailQuarter + 1 })}</td>
                  </tr>
                )
              })}
            </Table>
            <p className={css.hint}>{t('karana.mouthNote')}</p>
          </div>
        </div>
        <p className={css.essP}>{x.t('checks.bhadraUses')}</p>
      </Box>
    </>
  )
}

// ── Month and ayana ────────────────────────────────────────

function MonthTab({ now }: { now?: number }) {
  const { x, t } = useEss()
  return (
    <>
      <Box title={t('month.kindsTitle')}><Lines items={x.t.raw('essentials.month.kinds') as string[]} /></Box>
      <div className={css.essGrid}>
        <Box title={t('month.lunarTitle')}>
          <ol className={css.essOl}>
            {x.lists.month.map((m, i) => (
              <li key={m} className={cn(now === i && css.liNow)}>{m}{now === i && <NowTag />}</li>
            ))}
          </ol>
        </Box>
        <Box title={t('month.adhikaTitle')}>
          <Lines items={[t('month.adhika'), t('month.kshaya'), t('month.avoidFor'), t('month.okFor')]} />
        </Box>
        <Box title={t('month.ayanaTitle')}>
          <Lines items={[t('month.ayanaRange'), x.t('names.ayana.uttarayana'), x.t('names.ayana.dakshinayana')]} />
        </Box>
      </div>
    </>
  )
}

// ── Lagna ──────────────────────────────────────────────────

function LagnaTab() {
  const { x, t } = useEss()
  return (
    <>
      <p className={css.essP}>{t('lagna.intro')}</p>
      <div className={css.essGrid}>
        <Box title={t('lagna.rule1Title')}>
          <Lines items={[t('lagna.fixed'), t('lagna.movable'), t('lagna.male'), t('lagna.female'), t('lagna.other')]} />
        </Box>
        <Box title={t('lagna.natureTitle')}>
          <Table head={[t('lagna.colNature'), t('lagna.colLagna')]}>
            {WORK_NATURES.map(n => {
              const want = NATURE_LAGNA[n]
              return (
                <tr key={n}>
                  <th scope="row">{x.nature(n)}</th>
                  <td>{want ? x.t(`names.want.${want}`) : t('lagna.noRule')}</td>
                </tr>
              )
            })}
          </Table>
        </Box>
      </div>
      <Lines items={[t('lagna.rule2'), t('lagna.rule3')]} />
    </>
  )
}

// ── Yogas and general ──────────────────────────────────────

const GROUPS = ['nanda', 'bhadra', 'jaya', 'rikta', 'purna'] as const

function YogasTab({ vaar, month, tithi, yoga28 }: { vaar?: number; month?: number; tithi?: number; yoga28?: string }) {
  const { x, t } = useEss()
  const group = (g: string) => x.t(`names.tithiGroup.${g}`)
  const naks = (list: readonly number[]) => list.map(x.nakshatra).join(', ')
  const signs = (list: readonly number[]) => list.map(n => x.lists.sign[n - 1]).join(', ')
  const pn = tithi == null ? undefined : tithi === 30 ? 15 : ((tithi - 1) % 15) + 1
  const lines = (k: string) => x.t.raw(`essentials.yogas.${k}`) as string[]
  const degrees = (b: string) => range(30, 0).filter(d => baanaAt(d + 0.5) === b).join(', ')
  return (
    <>
      <p className={css.essP}>{t('yogas.intro')}</p>

      <Box title={t('yogas.tvTitle')}>
        <Table head={[t('yogas.colVaar'), t('yogas.colSiddha'), t('yogas.colMrityu'), t('yogas.colDagdha'), t('yogas.colVisha'), t('yogas.colHutashana')]}>
          {range(7, 0).map(v => (
            <tr key={v} className={cn(vaar === v && css.rowNow)}>
              <th scope="row">{x.lists.weekday[v]}{vaar === v && <NowTag />}</th>
              <td>{GROUPS.filter(g => SIDDHA_VAAR[g] === v).map(group).join(', ')}</td>
              <td>{GROUPS.filter(g => MRITYU_VAAR[g].includes(v)).map(group).join(', ')}</td>
              <td>{x.tithi(DAGDHA_TITHI[v])}</td>
              <td>{x.tithi(VISHA_TITHI[v])}</td>
              <td>{x.tithi(HUTASHANA_TITHI[v])}</td>
            </tr>
          ))}
        </Table>
        <Lines items={lines('tvNotes')} />
      </Box>

      <Box title={t('yogas.wnTitle')}>
        <Table head={[t('yogas.colVaar'), t('yogas.colAmrita'), t('yogas.colMadhu'), t('yogas.colSarvartha'), t('yogas.colDagdha'), t('yogas.colYama')]}>
          {range(7, 0).map(v => (
            <tr key={v} className={cn(vaar === v && css.rowNow)}>
              <th scope="row">{x.lists.weekday[v]}{vaar === v && <NowTag />}</th>
              <td>{x.nakshatra(AMRITA_SIDDHI[v])}</td>
              <td>{x.tithi(MADHUSARPISHA_TITHI[v])}</td>
              <td>{naks(SARVARTHA_SIDDHI[v])}</td>
              <td>{x.nakshatra(DAGDHA_NAKSHATRA[v])}</td>
              <td>{x.nakshatra(YAMAGHANTA[v])}</td>
            </tr>
          ))}
        </Table>
        <Lines items={lines('wnNotes')} />
      </Box>

      <Box title={t('yogas.masaTitle')}>
        <Table head={[t('yogas.colMonth'), t('yogas.colTithiS'), t('yogas.colTithiK'), t('yogas.colNak'), t('yogas.colRashi')]}>
          {range(12, 0).map(m => (
            <tr key={m} className={cn(month === m && css.rowNow)}>
              <th scope="row">{x.lists.month[m]}{month === m && <NowTag />}</th>
              <td>{MASA_SHOONYA_TITHI[m][0].map(x.tithi).join(', ')}</td>
              <td>{MASA_SHOONYA_TITHI[m][1].map(x.tithi).join(', ')}</td>
              <td>{naks(MASA_SHOONYA_NAKSHATRA[m])}</td>
              <td>{x.lists.sign[MASA_SHOONYA_RASHI[m] - 1]}</td>
            </tr>
          ))}
        </Table>
        <p className={css.hint}>{t('yogas.masaNote')}</p>
      </Box>

      <Box title={t('yogas.tsTitle')}>
        <Table head={[t('yogas.colTithi'), t('yogas.colTsNak'), t('yogas.colTsLagna')]}>
          {range(13).filter(n => TITHI_SHOONYA_NAKSHATRA[n] || TITHI_SHOONYA_LAGNA[n]).map(n => (
            <tr key={n} className={cn(pn === n && css.rowNow)}>
              <th scope="row">{x.tithi(n)}{pn === n && <NowTag />}</th>
              <td>{TITHI_SHOONYA_NAKSHATRA[n] ? naks(TITHI_SHOONYA_NAKSHATRA[n]) : '—'}</td>
              <td>{TITHI_SHOONYA_LAGNA[n] ? signs(TITHI_SHOONYA_LAGNA[n]) : '—'}</td>
            </tr>
          ))}
        </Table>
      </Box>

      <Box title={t('yogas.a28Title')}>
        <p className={css.essP}>{t('yogas.a28Start', {
          list: range(7, 0).map(v => `${x.lists.weekday[v]}: ${x.nakshatra(NAK_ORDER[ANANDADI_START[v]])}`).join('; '),
        })}</p>
        <Table head={[t('yogas.colNo'), t('yogas.colName'), t('yogas.colNature')]}>
          {ANANDADI_YOGAS.map((y, i) => {
            const good = ANANDADI_BENEFIC.includes(y)
            return (
              <tr key={y} className={cn(yoga28 === y && css.rowNow, !good && css.rowMalefic)}>
                <td>{i + 1}</td>
                <th scope="row">{x.yoga28(y)}{yoga28 === y && <NowTag />}</th>
                <td>{t(good ? 'yogas.benefic' : 'yogas.malefic')}</td>
              </tr>
            )
          })}
        </Table>
        <p className={css.hint}>{t('yogas.a28Note')}</p>
      </Box>

      <div className={css.essGrid}>
        <Box title={t('yogas.pushTitle')}><Lines items={lines('push')} /></Box>
        <Box title={t('yogas.panchakaTitle')}><Lines items={lines('panchaka')} /></Box>
      </div>

      <Box title={t('yogas.baanaTitle')}>
        <Table head={[t('yogas.colBaana'), t('yogas.colDeg'), t('yogas.colFor'), t('yogas.colDay'), t('yogas.colTime')]}>
          {BAANAS.map(b => {
            const r = BAANA_RULES[b]
            return (
              <tr key={b}>
                <th scope="row">{x.t(`names.baana.${b}`)}</th>
                <td>{degrees(b)}</td>
                <td>{x.t(`purposes.${r.purpose}`)}</td>
                <td>{x.lists.weekday[r.vaar]}</td>
                <td>{x.t(`names.baanaTime.${r.time}`)}</td>
              </tr>
            )
          })}
        </Table>
        <Lines items={[t('yogas.baanaNote'), t('yogas.mahaNote')]} />
      </Box>

      <Box title={t('yogas.sunMoonTitle')} gold>
        <Lines items={lines('sunMoon')} />
        <p className={css.hint}>{t('yogas.counts', { aadal: AADAL_COUNTS.join(', '), ravi: RAVI_COUNTS.join(', ') })}</p>
      </Box>
    </>
  )
}

function GeneralTab() {
  const { x, t } = useEss()
  const lines = (k: string) => x.t.raw(`essentials.general.${k}`) as string[]
  return (
    <>
      <div className={css.essGrid}>
        <Box title={t('general.eclipseTitle')}><Lines items={lines('eclipse')} /></Box>
        <Box title={t('general.maleficTitle')}><Lines items={lines('malefic')} /></Box>
      </div>
      <Box title={t('general.combustTitle')}>
        <p className={css.essP}>{t('general.combustIntro')}</p>
        <ol className={css.essOl}>{lines('combustList').map(s => <li key={s}>{s}</li>)}</ol>
        <Lines items={lines('combustNotes')} />
      </Box>
      <div className={css.essGrid}>
        <Box title={t('general.leoTitle')}><Lines items={lines('leo')} /></Box>
        <Box title={t('general.capricornTitle')}><Lines items={lines('capricorn')} /></Box>
      </div>
      <Box title={t('general.sankrantiTitle')}>
        <Table head={[t('general.colSign'), t('general.colKind')]}>
          {SIGNS.map(n => (
            <tr key={n}>
              <th scope="row">{x.lists.sign[n - 1]}</th>
              <td>{x.t(`names.sankranti.${sankrantiKind(n)}`)}</td>
            </tr>
          ))}
        </Table>
        <Lines items={lines('punya')} />
      </Box>
      <Box title={t('general.regionsTitle')} gold><Lines items={lines('regions')} /></Box>
    </>
  )
}

// ── Transit ────────────────────────────────────────────────

const TRANSIT_GROUPS: TransitPlanet[][] = [['Su'], ['Mo'], ['Me'], ['Ju'], ['Ve'], ['Ma', 'Sa', 'Ra', 'Ke']]

function TransitTab({ rows, shukla }: { rows: TransitRow[] | null; shukla: boolean | null }) {
  const { x, t } = useEss()
  const lines = (k: string) => x.t.raw(`essentials.transit.${k}`) as string[]
  const byPlanet = new Map(rows?.map(r => [r.id, r]))
  return (
    <>
      <p className={css.essP}>{t('transit.intro')}</p>
      <Table head={[t('transit.colPlanet'), t('transit.colGood'), t('transit.colVedha'), t('transit.colNow')]}>
        {TRANSIT_GROUPS.map(ids => {
          const rule = TRANSIT_RULES[ids[0]]
          const houses = Object.keys(rule).map(Number)
          const extra = ids[0] === 'Mo' ? Object.keys(MOON_SHUKLA_EXTRA).map(Number) : []
          const live = ids.map(id => byPlanet.get(id)).filter(r => r != null)
          return (
            <tr key={ids[0]} className={cn(live.some(r => r.favourable) && css.rowNow)}>
              <th scope="row">{ids.map(x.graha).join(', ')}</th>
              <td>{houses.join(', ')}{extra.length > 0 && ` (+ ${extra.join(', ')} ${t('transit.shukla')})`}</td>
              <td>{houses.map(h => rule[h]).join(', ')}{extra.length > 0 && ` (${extra.map(h => MOON_SHUKLA_EXTRA[h]).join(', ')})`}</td>
              <td>{live.length ? live.map(r => `${ids.length > 1 ? `${x.graha(r.id)} ` : ''}${r.house}${r.favourable ? ' ✓' : ''}`).join(' · ') : '—'}</td>
            </tr>
          )
        })}
      </Table>
      <p className={css.hint}>{t('transit.tableNote')}{shukla != null && ` ${t(shukla ? 'transit.nowShukla' : 'transit.nowKrishna')}`}</p>
      <div className={css.essGrid}>
        <Box title={t('transit.vedhaTitle')}><Lines items={lines('vedha')} /></Box>
        <Box title={t('transit.strengthTitle')}><Lines items={lines('strength')} /></Box>
      </div>
      <div className={css.essGrid}>
        <Box title={t('transit.keyTitle')}>
          <ul className={css.essList}>
            {Object.entries(TRANSIT_KEY_PLANETS).map(([purpose, list]) => (
              <li key={purpose}>{x.t(`purposes.${purpose}`)}: {list!.map(x.graha).join(', ')}</li>
            ))}
            <li>{t('transit.keyMoon')}</li>
          </ul>
        </Box>
        <Box title={t('transit.whoseTitle')} gold><Lines items={lines('whose')} /></Box>
      </div>
    </>
  )
}

// ── Samskaras ──────────────────────────────────────────────

function SamskarasTab({ now }: { now: SamskaraId | null }) {
  const { x, t } = useEss()
  const lines = (k: string) => x.t.raw(`essentials.samskaras.${k}`) as string[]
  const when = (tm: Timing | undefined) => {
    if (!tm) return '—'
    switch (tm.kind) {
      case 'nights': return t('samskaras.when.nights', { from: tm.from, to: tm.to, best: tm.best.join(', ') })
      case 'pregnancyMonth': return t('samskaras.when.pregnancyMonth', { months: tm.months.join(', ') })
      case 'days': return t('samskaras.when.days', { days: tm.days.join(', ') })
      case 'months': return t('samskaras.when.months', { months: tm.months.join(', ') })
      case 'monthsBySex': return t('samskaras.when.monthsBySex', { male: tm.male.join(', '), female: tm.female.join(', ') })
      case 'years': return t(tm.avoidEven ? 'samskaras.when.yearsOdd' : 'samskaras.when.years', { years: tm.years.join(', ') })
      case 'karnavedha': return t('samskaras.when.karnavedha')
      case 'upanayana': return t('samskaras.when.upanayana')
    }
  }
  return (
    <>
      <p className={css.essP}>{t('samskaras.intro')}</p>
      <Table head={[t('samskaras.colName'), t('samskaras.colWhen'), t('samskaras.colRules')]}>
        {SAMSKARAS.map(id => (
          <tr key={id} className={cn(now === id && css.rowNow)}>
            <th scope="row">{x.t(`names.samskara.${id}`)}{now === id && <> <NowTag /></>}</th>
            <td>{when(SAMSKARA_SPECS[id].timing)}</td>
            <td>{t(SAMSKARA_SPECS[id].early ? 'samskaras.early' : 'samskaras.later')}</td>
          </tr>
        ))}
      </Table>
      <div className={css.essGrid}>
        <Box title={t('samskaras.pregnancyTitle')}>
          <ol className={css.essOl}>
            {PREGNANCY_MONTH_LORD.map((lord, i) => (
              <li key={i}>{lord === 'lagnaLord' ? t('samskaras.lagnaLord') : x.graha(lord)}</li>
            ))}
          </ol>
          <p className={css.hint}>{t('samskaras.pregnancyNote')}</p>
        </Box>
        <Box title={t('samskaras.namesTitle')}>
          <Lines items={lines('names')} />
          <Table head={[t('samskaras.colMonth'), t('samskaras.colDeity')]}>
            {MONTH_DEITY.map((d, i) => d && (
              <tr key={i}><th scope="row">{x.lists.month[i]}</th><td>{x.t(`essentials.samskaras.deity.${d}`)}</td></tr>
            ))}
          </Table>
        </Box>
      </div>
      <Box title={t('samskaras.upanayanaTitle')}>
        <Table head={[t('samskaras.colVarna'), t('samskaras.colAge'), t('samskaras.colLord')]}>
          {VARNAS.map(v => (
            <tr key={v}>
              <th scope="row">{x.t(`names.varna.${v}`)}</th>
              <td>{t('samskaras.age', { years: UPANAYANA_AGE[v].years.join(', '), max: UPANAYANA_AGE[v].max })}</td>
              <td>{VARNA_SWAMI[v].map(x.graha).join(', ')}</td>
            </tr>
          ))}
        </Table>
        <Table head={[t('samskaras.colShakha'), t('samskaras.colNaks'), t('samskaras.colLord')]}>
          {SHAKHAS.map(sh => (
            <tr key={sh}>
              <th scope="row">{x.t(`names.shakha.${sh}`)}</th>
              <td>{SHAKHA_NAKS[sh].map(x.nakshatra).join(', ')}</td>
              <td>{x.graha(SHAKHA_SWAMI[sh])}</td>
            </tr>
          ))}
        </Table>
        <Lines items={lines('upanayana')} />
      </Box>
      <Box title={t('samskaras.notesTitle')} gold><Lines items={lines('notes')} /></Box>
    </>
  )
}

// ── Marriage and matching ──────────────────────────────────

/** Star of the 28-list (Abhijit = 21) as a name. */
function useStar28() {
  const { x } = useEss()
  return (i: number) => (i === 21 ? x.t('names.abhijit') : x.nakshatra(i < 21 ? i : i - 1))
}

const PLANETS7 = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as const

function MarriageTab() {
  const { x, t } = useEss()
  const star = useStar28()
  const lines = (k: string) => x.t.raw(`essentials.marriage.${k}`) as string[]
  const chakra = (map: Readonly<Record<number, number>>) => Object.entries(map)
    .map(([a, b]) => [Number(a), b] as const).filter(([a, b]) => a < b)
  return (
    <>
      <p className={css.essP}>{t('marriage.intro')}</p>
      <Box title={t('marriage.stagesTitle')} gold><ol className={css.essOl}>{lines('stages').map(l => <li key={l}>{l}</li>)}</ol></Box>

      <Box title={t('marriage.doshasTitle')}>
        <Table head={[t('marriage.colDosha'), t('marriage.colRule')]}>
          {DASHA_DOSHAS.map(d => (
            <tr key={d}>
              <th scope="row">{x.t(`names.dashaDosha.${d}`)}{MAJOR_DOSHAS.includes(d) && ' *'}</th>
              <td>{t(`marriage.dosha.${d}`)}</td>
            </tr>
          ))}
        </Table>
        <p className={css.hint}>{t('marriage.doshasNote')}</p>
      </Box>

      <div className={css.essGrid}>
        <Box title={t('marriage.lattaTitle')}>
          <Table head={[t('marriage.colPlanet'), t('marriage.colKicks'), t('marriage.colResult')]}>
            {LATTA.map(l => (
              <tr key={l.id}>
                <th scope="row">{l.id === 'Mo' ? t('marriage.fullMoon') : x.graha(l.id)}</th>
                <td>{t(l.dir === 1 ? 'marriage.forward' : 'marriage.backward', { n: l.count })}</td>
                <td>{x.t(`names.lattaResult.${l.result}`)}</td>
              </tr>
            ))}
          </Table>
        </Box>
        <Box title={t('marriage.krantiTitle')}>
          <Lines items={KRANTI_PAIRS.map(([a, b]) => `${x.lists.sign[a - 1]} – ${x.lists.sign[b - 1]}`)} />
          <h3 className={css.essH}>{t('marriage.dagdhaTitle')}</h3>
          <Lines items={Object.entries(MARRIAGE_DAGDHA).map(([tithi, signs]) =>
            t('marriage.dagdhaRow', { tithi: x.tithi(Number(tithi)), signs: signs.map(s => x.lists.sign[s - 1]).join(', ') }))} />
        </Box>
      </div>

      <div className={css.essGrid}>
        <Box title={t('marriage.panchaTitle')}>
          <p className={css.hint}>{t('marriage.panchaNote')}</p>
          <Lines items={chakra(PANCHASHALAKA).map(([a, b]) => `${star(a)} ↔ ${star(b)}`)} />
        </Box>
        <Box title={t('marriage.saptaTitle')}>
          <p className={css.hint}>{t('marriage.saptaNote')}</p>
          <Lines items={chakra(SAPTASHALAKA).map(([a, b]) => `${star(a)} ↔ ${star(b)}`)} />
        </Box>
      </div>

      <Box title={t('marriage.otherTitle')}>
        <ol className={css.essOl}>{lines('other').map(l => <li key={l}>{l}</li>)}</ol>
        <Table head={[t('marriage.colDay'), t('marriage.colArdha'), t('marriage.colKulikaDay'), t('marriage.colKulikaNight')]}>
          {x.lists.weekday.map((d, i) => (
            <tr key={d}><th scope="row">{d}</th><td>{ARDHA_YAMA[i]}</td><td>{KULIKA_DAY[i]}</td><td>{KULIKA_NIGHT[i]}</td></tr>
          ))}
        </Table>
        <p className={css.hint}>{t('marriage.sixOfTen')}</p>
      </Box>

      <Box title={t('marriage.stage3Title')}><Lines items={lines('stage3')} /></Box>
      <Box title={t('marriage.lagnaTitle')}>
        <Table head={[t('marriage.colPlanet'), t('marriage.colBad'), t('marriage.colGood'), t('marriage.colBala')]}>
          {[...PLANETS7, 'Ra' as const].map(id => (
            <tr key={id}>
              <th scope="row">{id === 'Ra' ? `${x.graha('Ra')}, ${x.graha('Ke')}` : x.graha(id)}</th>
              <td>{MARRIAGE_BAD_HOUSES[id]?.join(', ')}</td>
              <td>{VISHWA_BALA[id]?.houses.join(', ')}</td>
              <td>{VISHWA_BALA[id]?.bala}</td>
            </tr>
          ))}
        </Table>
        <Lines items={lines('lagna')} />
      </Box>

      <Box title={t('marriage.tribalaTitle')}>
        <Table head={[t('marriage.colPlanet'), x.t('names.tribalaClass.benefic'), x.t('names.tribalaClass.poojya'), x.t('names.tribalaClass.malefic')]}>
          {(['Su', 'Mo', 'Ju'] as const).map(id => (
            <tr key={id}>
              <th scope="row">{x.graha(id)}</th>
              <td>{TRIBALA[id].benefic.join(', ')}</td><td>{TRIBALA[id].poojya.join(', ')}</td><td>{TRIBALA[id].malefic.join(', ')}</td>
            </tr>
          ))}
        </Table>
        <Lines items={lines('tribala')} />
      </Box>

      <div className={css.essGrid}>
        <Box title={t('marriage.godhooliTitle')}><Lines items={lines('godhooli')} /></Box>
        <Box title={t('marriage.familyTitle')}><Lines items={lines('family')} /></Box>
      </div>
      <Box title={t('marriage.eventsTitle')}>
        <Lines items={lines('events')} />
        <p className={css.hint}>{t('marriage.tripadi', { list: TRIPADI_COUNTS.join(', ') })}</p>
      </Box>
      <Box title={t('marriage.typesTitle')}><Lines items={lines('types')} /></Box>
    </>
  )
}

function MatchingTab() {
  const { x, t } = useEss()
  const lines = (k: string) => x.t.raw(`essentials.matching.${k}`) as string[]
  const byNak = <T extends string>(list: readonly T[], value: T) =>
    list.map((v, i) => (v === value ? x.nakshatra(i) : null)).filter(Boolean).join(', ')
  const VASHYA = ['human', 'quadruped', 'water', 'leo', 'scorpio'] as const
  return (
    <>
      <p className={css.essP}>{t('matching.intro')}</p>
      <Box title={t('matching.kootasTitle')}>
        <Table head={[t('matching.colKoota'), t('matching.colMax'), t('matching.colRule')]}>
          {KOOTAS.map(k => (
            <tr key={k}><th scope="row">{x.t(`names.koota.${k}`)}</th><td>{KOOTA_MAX[k]}</td><td>{t(`matching.rule.${k}`)}</td></tr>
          ))}
        </Table>
        <p className={css.hint}>{t('matching.pass')}</p>
      </Box>

      <Box title={t('matching.vashyaTitle')}>
        <Table head={[t('matching.brideGroom'), ...VASHYA.map(v => x.t(`names.vashyaGroup.${v}`))]}>
          {VASHYA.map((v, i) => (
            <tr key={v}><th scope="row">{x.t(`names.vashyaGroup.${v}`)}</th>{VASHYA_POINTS[i].map((p, j) => <td key={j}>{p}</td>)}</tr>
          ))}
        </Table>
      </Box>

      <Box title={t('matching.yoniTitle')}>
        <Table head={[t('matching.groomBride'), ...YONIS.map(y => x.t(`names.yoni.${y}`))]}>
          {YONIS.map((y, i) => (
            <tr key={y}><th scope="row">{x.t(`names.yoni.${y}`)}</th>{YONI_POINTS[i].map((p, j) => <td key={j}>{p}</td>)}</tr>
          ))}
        </Table>
        <Lines items={YONIS.map(y => `${x.t(`names.yoni.${y}`)}: ${byNak(NAK_YONI, y)}`)} />
      </Box>

      <div className={css.essGrid}>
        <Box title={t('matching.maitriTitle')}>
          <Table head={[t('matching.colPlanet'), t('matching.friends'), t('matching.neutrals'), t('matching.enemies')]}>
            {PLANETS7.map(p => {
              const rel = RELATION[p]
              const of = (r: string) => PLANETS7.filter(o => rel[o] === r).map(x.graha).join(', ') || '—'
              return <tr key={p}><th scope="row">{x.graha(p)}</th><td>{of('friend')}</td><td>{of('neutral')}</td><td>{of('enemy')}</td></tr>
            })}
          </Table>
          <Lines items={lines('maitri')} />
        </Box>
        <Box title={t('matching.ganaTitle')}>
          <Lines items={(['deva', 'nara', 'rakshasa'] as const).map(g => `${x.t(`names.gana.${g}`)}: ${byNak(NAK_GANA, g)}`)} />
          <Table head={[t('matching.brideGroom'), ...(['deva', 'nara', 'rakshasa'] as const).map(g => x.t(`names.gana.${g}`))]}>
            {(['deva', 'nara', 'rakshasa'] as const).map((g, i) => (
              <tr key={g}><th scope="row">{x.t(`names.gana.${g}`)}</th>{GANA_POINTS[i].map((p, j) => <td key={j}>{p}</td>)}</tr>
            ))}
          </Table>
          <Lines items={lines('gana')} />
        </Box>
      </div>

      <Box title={t('matching.bhakootaTitle')}><Lines items={lines('bhakoota')} /></Box>
      <div className={css.essGrid}>
        <Box title={t('matching.nadiTitle')}>
          <Lines items={(['aadi', 'madhya', 'antya'] as const).map(n => `${x.t(`names.nadi.${n}`)}: ${byNak(NAK_NADI, n)}`)} />
          <Lines items={lines('nadi')} />
        </Box>
        <Box title={t('matching.otherTitle')}>
          <Lines items={VARGAS.map(v => x.t(`names.varga.${v}`))} />
          <Lines items={lines('other')} />
        </Box>
      </div>
      <Box title={t('matching.procedureTitle')} gold>
        <ol className={css.essOl}>{lines('procedure').map(l => <li key={l}>{l}</li>)}</ol>
        <Lines items={lines('points')} />
      </Box>
    </>
  )
}

// ── Activities ─────────────────────────────────────────────

function activityCols(x: ReturnType<typeof useM1Text>, t: (k: string, v?: Record<string, string | number>) => string) {
  const star = (i: number) => (i === 27 ? x.t('names.abhijit') : x.nakshatra(i))
  const tithis = (id: (typeof ACTIVITIES)[number]) => {
    const tt = ACTIVITY_SPECS[id].tithis
    if (!tt) return '—'
    if (tt.raw) return t('activities.raw', { list: tt.raw.join(', ') })
    if (tt.good) return tt.good.join(', ')
    return t('activities.allBut', { list: [...(tt.avoid ?? []), ...(tt.amavasya ? [30] : [])].join(', ') })
  }
  const days = (id: (typeof ACTIVITIES)[number]) => {
    const d = ACTIVITY_SPECS[id].days
    if (!d) return '—'
    return [...d.good, ...(d.medium ?? [])].map(i => x.lists.weekday[i]).join(', ')
  }
  return { star, tithis, days }
}

function WorkGroupTab({ group }: { group: 'cremation' | 'education' | 'occupation' }) {
  const { x, t } = useEss()
  const { star, tithis, days } = activityCols(x, t)
  const lines = (k: string) => x.t.raw(`essentials.activities.${k}`) as string[]
  const gold = group === 'cremation'
  return (
    <>
      <p className={css.essP}>{t(`activities.${group}Intro`)}</p>
      <Box title={t(`activities.${group}Title`)} gold={gold}>
        <Lines items={lines(group)} />
      </Box>
      <Box title={x.t(`controls.activityGroups.${group}`)}>
        <Table head={[t('activities.colWork'), t('activities.colNaks'), t('activities.colTithis'), t('activities.colDays')]}>
          {ACTIVITIES.filter(id => ACTIVITY_GROUP_OF(id) === group).map(id => (
            <tr key={id}>
              <th scope="row">{x.t(`names.activity.${id}`)}</th>
              <td>{[...new Set(ACTIVITY_SPECS[id].naks.good)].map(star).join(', ')}</td>
              <td>{tithis(id)}</td>
              <td>{days(id)}</td>
            </tr>
          ))}
        </Table>
      </Box>
      {group === 'occupation' && (
        <p className={css.hint}>{t('activities.business', {
          naks: BUSINESS_AVOID.naks.map(star).join(', '),
          days: BUSINESS_AVOID.days.map(i => x.lists.weekday[i]).join(', '),
        })}</p>
      )}
    </>
  )
}

function HouseTab() {
  const { x, t } = useEss()
  const { star, tithis, days } = activityCols(x, t)
  const [len, setLen] = useState('45')
  const [wid, setWid] = useState('30')
  const L = Number(len), W = Number(wid)
  const pinda = L > 0 && W > 0 ? assessPinda(L, W) : null
  const lines = (k: string) => x.t.raw(`essentials.house.${k}`) as string[]
  return (
    <>
      <p className={css.essP}>{t('house.intro')}</p>
      <Box title={x.t('controls.activityGroups.house')}>
        <Table head={[t('activities.colWork'), t('activities.colNaks'), t('activities.colTithis'), t('activities.colDays')]}>
          {ACTIVITIES.filter(id => ACTIVITY_GROUP_OF(id) === 'house').map(id => (
            <tr key={id}>
              <th scope="row">{x.t(`names.activity.${id}`)}</th>
              <td>{[...new Set(ACTIVITY_SPECS[id].naks.good)].map(star).join(', ')}</td>
              <td>{tithis(id)}</td>
              <td>{days(id)}</td>
            </tr>
          ))}
        </Table>
      </Box>
      <Box title={t('house.pindaTitle')} gold>
        <div className={css.controlRow}>
          <label className={css.field}>
            <span className={css.label}>{x.t('controls.pindaLength')}</span>
            <input type="number" min={0} className="input" value={len} onChange={e => setLen(e.target.value)} />
          </label>
          <label className={css.field}>
            <span className={css.label}>{x.t('controls.pindaWidth')}</span>
            <input type="number" min={0} className="input" value={wid} onChange={e => setWid(e.target.value)} />
          </label>
        </div>
        {pinda && (
          <Lines items={[
            t('house.pindaLine', {
              pinda: pinda.pinda,
              aaya: x.t(`names.aaya.${pinda.aaya}`),
              nak: x.nakshatra(pinda.houseNak),
              vyaya: pinda.vyaya,
              dravya: pinda.dravya,
              rina: pinda.rina,
              age: pinda.age,
            }),
            t(pinda.majorityBenefic ? 'house.pindaGood' : 'house.pindaBad'),
          ]} />
        )}
        <p className={css.hint}>{t('house.aayaList', { list: AAYA_NAMES.map(a => x.t(`names.aaya.${a}`)).join(', ') })}</p>
      </Box>
      <Box title={t('house.chakraTitle')}>
        <Lines items={[
          t('house.vastu', { list: VASTU_GOOD.join(', ') }),
          t('house.kumbha', { list: KUMBHA_GOOD.join(', ') }),
        ]} />
      </Box>
      <Box title={t('house.roomsTitle')}>
        <Table head={[t('house.colDir'), t('house.colRoom')]}>
          {Object.entries(ROOM_LAYOUT).map(([dir, room]) => (
            <tr key={dir}>
              <th scope="row">{x.t(`names.roomDir.${dir}`)}</th>
              <td>{x.t(`names.room.${room}`)}</td>
            </tr>
          ))}
        </Table>
      </Box>
      <Box title={t('house.notesTitle')}><Lines items={lines('notes')} /></Box>
    </>
  )
}

function JourneyTab() {
  const { x, t } = useEss()
  const { star, tithis, days } = activityCols(x, t)
  const lines = (k: string) => x.t.raw(`essentials.journey.${k}`) as string[]
  return (
    <>
      <p className={css.essP}>{t('journey.intro')}</p>
      <Box title={x.t('controls.activityGroups.journey')}>
        <Table head={[t('activities.colWork'), t('activities.colNaks'), t('activities.colTithis'), t('activities.colDays')]}>
          {ACTIVITIES.filter(id => ACTIVITY_GROUP_OF(id) === 'journey').map(id => (
            <tr key={id}>
              <th scope="row">{x.t(`names.activity.${id}`)}</th>
              <td>{[...new Set(ACTIVITY_SPECS[id].naks.good)].map(star).join(', ')}</td>
              <td>{tithis(id)}</td>
              <td>{days(id)}</td>
            </tr>
          ))}
        </Table>
      </Box>
      <Box title={t('journey.bestTitle')}>
        <p className={css.essP}>{JOURNEY_BEST.map(star).join(', ')}</p>
      </Box>
      <Box title={t('journey.dikShoolaTitle')}>
        <Table head={[t('journey.colDir'), t('journey.colDays'), t('journey.colNak')]}>
          {DIKS.map(d => (
            <tr key={d}>
              <th scope="row">{x.t(`names.dik.${d}`)}</th>
              <td>{VAAR_SHOOLA[d].map(i => x.lists.weekday[i]).join(', ')}</td>
              <td>{isCardinal(d) ? star(NAK_SHOOLA[d]) : '—'}</td>
            </tr>
          ))}
        </Table>
      </Box>
      <Box title={t('journey.chandraTitle')}>
        <Table head={[t('journey.colDir'), t('journey.colGood'), t('journey.colBad')]}>
          {CARDINALS.map(d => (
            <tr key={d}>
              <th scope="row">{x.t(`names.cardinal.${d}`)}</th>
              <td>{CHANDRA_NIVASA[d].good.map(s => x.lists.sign[s - 1]).join(', ')}</td>
              <td>{CHANDRA_NIVASA[d].bad.map(s => x.lists.sign[s - 1]).join(', ')}</td>
            </tr>
          ))}
        </Table>
      </Box>
      <Box title={t('journey.yoginiTitle')}>
        <Table head={[t('journey.colTithi'), t('journey.colDir')]}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(n => (
            <tr key={n}>
              <th scope="row">{n}</th>
              <td>{x.t(`names.dik.${yoginiDik(n)}`)}</td>
            </tr>
          ))}
        </Table>
      </Box>
      <Box title={t('journey.notesTitle')}><Lines items={lines('notes')} /></Box>
    </>
  )
}

function RoyalTab() {
  const { x, t } = useEss()
  const { star, tithis, days } = activityCols(x, t)
  const lines = (k: string) => x.t.raw(`essentials.royal.${k}`) as string[]
  return (
    <>
      <p className={css.essP}>{t('royal.intro')}</p>
      <Box title={x.t('controls.activityGroups.royal')}>
        <Table head={[t('activities.colWork'), t('activities.colNaks'), t('activities.colTithis'), t('activities.colDays')]}>
          {ACTIVITIES.filter(id => ACTIVITY_GROUP_OF(id) === 'royal').map(id => (
            <tr key={id}>
              <th scope="row">{x.t(`names.activity.${id}`)}</th>
              <td>{[...new Set(ACTIVITY_SPECS[id].naks.good)].map(star).join(', ')}</td>
              <td>{tithis(id)}</td>
              <td>{days(id)}</td>
            </tr>
          ))}
        </Table>
      </Box>
      <Box title={t('royal.notesTitle')}><Lines items={lines('notes')} /></Box>
    </>
  )
}

function MiscTab() {
  const { x, t } = useEss()
  const { star, tithis, days } = activityCols(x, t)
  const lines = (k: string) => x.t.raw(`essentials.misc.${k}`) as string[]
  const rows: { label: string; naks: number[] }[] = [
    { label: t('misc.diseaseDeath'), naks: [14, 17, 10, 19, 24, 5, 8] },
    { label: t('misc.diseaseDelayed'), naks: [26, 16] },
    { label: t('misc.diseaseDays', { days: 11 }), naks: [1, 21, 23, 13] },
    { label: t('misc.diseaseDays', { days: 15 }), naks: [15, 12, 22] },
    { label: t('misc.diseaseDays', { days: 9 }), naks: [18, 2, 0] },
    { label: t('misc.diseaseDays', { days: 20 }), naks: [9] },
    { label: t('misc.diseaseDays', { days: 7 }), naks: [11, 25, 7, 6, 3] },
    { label: t('misc.diseaseDays', { days: 30 }), naks: [4, 20] },
  ]
  return (
    <>
      <p className={css.essP}>{t('misc.intro')}</p>
      <Box title={x.t('controls.activityGroups.misc')}>
        <Table head={[t('activities.colWork'), t('activities.colNaks'), t('activities.colTithis'), t('activities.colDays')]}>
          {ACTIVITIES.filter(id => ACTIVITY_GROUP_OF(id) === 'misc' && id !== 'diseaseOnset').map(id => (
            <tr key={id}>
              <th scope="row">{x.t(`names.activity.${id}`)}</th>
              <td>{[...new Set(ACTIVITY_SPECS[id].naks.good)].map(star).join(', ') || '—'}</td>
              <td>{tithis(id)}</td>
              <td>{days(id)}</td>
            </tr>
          ))}
        </Table>
      </Box>
      <Box title={t('misc.diseaseTitle')} gold>
        <Table head={[t('misc.colNak'), t('misc.colDays')]}>
          {rows.map(r => (
            <tr key={r.label}>
              <th scope="row">{r.naks.map(star).join(', ')}</th>
              <td>{r.label}</td>
            </tr>
          ))}
        </Table>
      </Box>
      <Box title={t('misc.notesTitle')}><Lines items={lines('notes')} /></Box>
    </>
  )
}

function MethodTab() {
  const { x, t } = useEss()
  const lines = (k: string) => x.t.raw(`essentials.method.${k}`) as string[]
  return (
    <>
      <p className={css.essP}>{t('method.intro')}</p>
      <Box title={t('method.ashtakavargaTitle')}><Lines items={lines('ashtakavarga')} /></Box>
      <Box title={t('method.dashaTitle')}><Lines items={lines('dasha')} /></Box>
      <Box title={t('method.tajikTitle')}><Lines items={lines('tajik')} /></Box>
      <Box title={t('method.fixTitle')}><Lines items={lines('fix')} /></Box>
      <Box title={t('method.urgencyTitle')}><Lines items={lines('urgency')} /></Box>
      <Box title={t('method.casesTitle')}><Lines items={lines('cases')} /></Box>
      <Box title={t('method.conclusionTitle')}><Lines items={lines('conclusion')} /></Box>
    </>
  )
}
