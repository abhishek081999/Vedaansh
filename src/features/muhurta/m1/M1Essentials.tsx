'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/M1Essentials.tsx
//  Muhurta Essentials — the book's reference material, one tab per
//  section (Ch 1 introduction, Ch 2 tithi … lagna). Built from the
//  M1 tables; with an analysis it marks the rows of that moment.
//  New chapters add new tabs here.
// ─────────────────────────────────────────────────────────────

import { useState, type ReactNode } from 'react'
import {
  ABHIJIT, ANADHYAYA_FIXED, ANADHYAYA_TITHIS, BHADRA_MOUTH_TAIL,
  DAY_MUHURTA_LORDS, FIXED_KARANAS, GALGRAHA_TITHIS, MALEFIC_TARAS, MALEFIC_YOGA_GHATIS, MANUADI,
  NAKSHATRA_DETAILS, NAKSHATRA_MUKHA, NAKSHATRA_NATURE, NATURE_LAGNA, NIGHT_MUHURTA_LORDS,
  PAKSHA_RANDHRA_GHATIS, SECOND_TRIAD_AVOID_PART, TARAS, TARA_DONATION, VAAR_LORDS, VAAR_NATURE,
  VAAR_QUALITY, VISHA_GHATI_LENGTH, VISHA_GHATI_START, WORK_NATURES, YUGADI,
  bhadraLoka, horaLord, karanaOf, tithiGroup, tithiLord, tithiNature, type Tara,
} from '@/lib/engine/muhurtaM1/tables'
import type { MuhurtaM1Result } from './queries'
import { M1Reference } from './M1Reference'
import { useM1Text } from './useM1Text'
import { cn } from '@/lib/ui/cn'
import css from './M1.module.css'

const TABS = ['intro', 'tithi', 'nakshatra', 'tara', 'vaar', 'yoga', 'karana', 'month', 'lagna'] as const
type Tab = (typeof TABS)[number]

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

  return (
    <section className={css.block} aria-labelledby="m1-essentials">
      <div className={css.essHead}>
        <h2 id="m1-essentials" className={css.blockTitle}>{t('title')}</h2>
        <div role="tablist" aria-label={t('tabsAria')} className={css.essTabs}>
          {TABS.map(v => (
            <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)}
              className={cn(css.essTab, tab === v && css.essTabOn)}>
              {t(`tab.${v}`)}
            </button>
          ))}
        </div>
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

// ── Ch 1 ────────────────────────────────────────────────────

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

// ── Ch 2 A: Tithi ───────────────────────────────────────────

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
    </>
  )
}

// ── Ch 2 B: Nakshatra ───────────────────────────────────────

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

// ── Ch 2: Tara ──────────────────────────────────────────────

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

// ── Ch 2 C: Weekday, hora, muhurtas ─────────────────────────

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

// ── Ch 2 D: Yoga ────────────────────────────────────────────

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

// ── Ch 2 E: Karana and Bhadra ───────────────────────────────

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

// ── Ch 2 F: Month and ayana ─────────────────────────────────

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

// ── Ch 2 G: Lagna ───────────────────────────────────────────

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
