'use client'
// ─────────────────────────────────────────────────────────────
//  Ayadi Shadvarga — classical size check of a building from
//  its length and breadth, against the owner's birth nakshatra.
// ─────────────────────────────────────────────────────────────
import { useEffect, useId, useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { NAKSHATRA_HI, VAAR_HI } from '@/i18n/jyotish'
import { NAKSHATRA_NAMES } from '@/types/astrology'
import { ayadi, ayadiSuggest, type AyadiResult } from '@/lib/engine/astroVastu'
import { cn } from '@/lib/ui/cn'
import css from './AyadiCard.module.css'

const STORAGE_KEY = 'vedaansh.vastu.ayadi'
const M_TO_FT = 3.28084
const VARA_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

type Unit = 'ft' | 'm'

interface Props {
  /** Owner's Moon nakshatra, 1–27. */
  birthNakshatra?: number
}

export function AyadiCard({ birthNakshatra }: Props) {
  const t = useTranslations('vastu.ayadi')
  const hi = useLocale() === 'hi'
  const lid = useId(), bid = useId()
  const [length, setLength] = useState('')
  const [breadth, setBreadth] = useState('')
  const [unit, setUnit] = useState<Unit>('ft')

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const v = JSON.parse(raw) as { length?: string; breadth?: string; unit?: Unit }
      if (typeof v.length === 'string') setLength(v.length)
      if (typeof v.breadth === 'string') setBreadth(v.breadth)
      if (v.unit === 'ft' || v.unit === 'm') setUnit(v.unit)
    } catch { /* storage unavailable */ }
  }, [])

  useEffect(() => {
    try {
      if (length || breadth) window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ length, breadth, unit }))
      else window.localStorage.removeItem(STORAGE_KEY)
    } catch { /* storage unavailable */ }
  }, [length, breadth, unit])

  // The area formulas are taught in feet; metres are converted.
  const toFt = (v: string) => (unit === 'm' ? Number(v) * M_TO_FT : Number(v))
  const lenFt = toFt(length), brFt = toFt(breadth)
  const result = useMemo(() => ayadi(lenFt, brFt, birthNakshatra), [lenFt, brFt, birthNakshatra])
  const suggestion = useMemo(
    () => (result && result.passed < result.total && unit === 'ft' ? ayadiSuggest(lenFt, brFt, birthNakshatra) : null),
    [result, unit, lenFt, brFt, birthNakshatra],
  )

  const nakName = (n: number) => (hi ? NAKSHATRA_HI[n - 1] : NAKSHATRA_NAMES[n - 1]) ?? String(n)
  const varaName = (n: number) => (hi ? VAAR_HI[n - 1] : VARA_EN[n - 1]) ?? String(n)
  const tithiName = (n: number) =>
    n === 15 ? t('purnima') : n === 30 ? t('amavasya') : t('tithiValue', { paksha: t(n <= 15 ? 'shukla' : 'krishna'), n: ((n - 1) % 15) + 1 })

  return (
    <div className={cn('card', css.card)}>
      <h3 className={css.title}>{t('title')}</h3>
      <p className={css.subtitle}>{t('subtitle')}</p>

      <div className={css.inputs}>
        <div className={css.field}>
          <label htmlFor={lid} className={css.label}>{t('length')}</label>
          <input id={lid} type="number" inputMode="decimal" min="0" step="0.5" value={length} onChange={e => setLength(e.target.value)} className={css.input} />
        </div>
        <div className={css.field}>
          <label htmlFor={bid} className={css.label}>{t('breadth')}</label>
          <input id={bid} type="number" inputMode="decimal" min="0" step="0.5" value={breadth} onChange={e => setBreadth(e.target.value)} className={css.input} />
        </div>
        <div role="radiogroup" aria-label={t('unit')} className={css.units}>
          {(['ft', 'm'] as const).map(u => (
            <button key={u} type="button" role="radio" aria-checked={unit === u} onClick={() => setUnit(u)}
              className={cn(css.unit, unit === u && css.unitOn)}>
              {t(`units.${u}`)}
            </button>
          ))}
        </div>
      </div>

      {!result ? (
        <p className={css.empty}>{t('empty')}</p>
      ) : (
        <AyadiResultView result={result} t={t} nakName={nakName} varaName={varaName} tithiName={tithiName} />
      )}

      {suggestion && (
        <div className={css.suggest}>
          {t.rich('suggest', {
            length: suggestion.length, breadth: suggestion.breadth,
            passed: suggestion.result.passed, total: suggestion.result.total,
            b: chunks => <strong>{chunks}</strong>,
          })}
        </div>
      )}

      <p className={css.note}>
        {unit === 'm' ? t('noteMetres') : t('note')}
      </p>
    </div>
  )
}

type T = ReturnType<typeof useTranslations<'vastu.ayadi'>>

function AyadiResultView({ result: r, t, nakName, varaName, tithiName }: {
  result: AyadiResult
  t: T
  nakName: (n: number) => string
  varaName: (n: number) => string
  tithiName: (n: number) => string
}) {
  const band = r.passed === r.total ? 'good' : r.passed >= r.total - 1 ? 'mid' : 'weak'
  const tiles: { key: string; label: string; value: string; sub?: string; ok?: boolean }[] = [
    { key: 'aaya', label: t('aaya'), value: `${r.aaya} / ${r.vyaya}`, sub: t('aayaSub'), ok: r.checks.aayaOverVyaya.ok },
    { key: 'yoni', label: t('yoni'), value: t(`yonis.${r.yoniId}`), sub: t('yoniSub', { n: r.yoni }), ok: r.checks.yoni.ok },
    { key: 'nak', label: t('nakshatra'), value: nakName(r.nakshatra), sub: r.tara ? t('taraSub', { tara: t(`taras.${r.tara}`) }) : t('noTara'), ok: r.checks.tara?.ok },
    { key: 'vara', label: t('vara'), value: varaName(r.vara), ok: r.checks.vara.ok },
    { key: 'tithi', label: t('tithi'), value: tithiName(r.tithi), ok: r.checks.tithi.ok },
  ]
  return (
    <div className={css.result}>
      <div className={css.verdictRow}>
        <span className={cn(css.verdict, css[band])}>{t(`verdict.${band}`)}</span>
        <span className={css.passed}>{t('passed', { passed: r.passed, total: r.total, area: r.area })}</span>
      </div>
      <div className={css.tiles}>
        {tiles.map(tile => {
          return (
            <div key={tile.key} className={css.tile}>
              <div className={css.tileHead}>
                <span>{tile.label}</span>
                {tile.ok !== undefined && <span className={cn(css.check, tile.ok ? css.good : css.weak)}>{tile.ok ? t('ok') : t('notOk')}</span>}
              </div>
              <div className={css.tileValue}>{tile.value}</div>
              {tile.sub && <div className={css.tileSub}>{tile.sub}</div>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
