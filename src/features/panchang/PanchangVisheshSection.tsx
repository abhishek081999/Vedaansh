'use client'

import type { PanchangVisheshResult, VisheshQuality } from '@/lib/engine/panchangVishesh'
import { getTithiDeepReading } from '@/lib/engine/tithiMeta'
import { getYogaBirthNote } from '@/lib/engine/yogaMeta'
import { getVaarBirthTemperament } from '@/lib/engine/vaarMeta'
import { GRAHA_NAMES } from '@/types/astrology'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, termHi } from '@/i18n/jyotish'
import { panchakStatusLabel, visheshLevelLabel } from '@/lib/engine/panchangVishesh'
import { MASA_LABEL_HI } from '@/lib/engine/locale/panchangVishesh.hi'
import { TithiTeachingCard } from './TithiTeachingCard'
import { VaarTeachingCard } from './VaarTeachingCard'
import { YogaTeachingCard } from './YogaTeachingCard'
import { KaranaTeachingCard } from './KaranaTeachingCard'
import { NakshatraTeachingCard } from './NakshatraTeachingCard'
import { cn } from '@/lib/ui/cn'
import css from './PanchangVisheshSection.module.css'

type ToneKey = 'teal' | 'rose' | 'gold'

function qualityTone(q: VisheshQuality | 'strong' | 'moderate' | 'weak' | 'plus' | 'minus'): ToneKey {
  if (q === 'auspicious' || q === 'strong' || q === 'plus') return 'teal'
  if (q === 'inauspicious' || q === 'weak' || q === 'minus') return 'rose'
  return 'gold'
}

const TONE_CLASS: Record<ToneKey, string> = {
  teal: css.toneTeal,
  rose: css.toneRose,
  gold: css.toneGold,
}

const Q_CLASS: Record<ToneKey, string> = {
  teal: css.qTeal,
  rose: css.qRose,
  gold: css.qGold,
}

function Pill({ text, tone }: { text: string; tone: ToneKey }) {
  return (
    <span className={cn(css.pill, TONE_CLASS[tone])}>
      {text}
    </span>
  )
}

/**
 * Vishesh panchang layer — special yogas, tithi / Vaar Pati strength,
 * tithyamsha, vaar guna and Anandadi yoga. `mode` switches natal vs daily wording.
 */
export function PanchangVisheshSection({
  result,
  mode,
  tithiNumber,
  varaNumber,
  yogaName,
  karanaName,
  nakshatraIndex,
}: {
  result: PanchangVisheshResult
  mode: 'natal' | 'daily'
  tithiNumber: number
  varaNumber: number
  yogaName: string
  karanaName?: string
  nakshatraIndex?: number
}) {
  const t = useTranslations('panchang.vishesh')
  const { lang, hi } = useLang()
  const masa = (m: string) => (hi ? MASA_LABEL_HI[m] ?? m : m)
  const natal = mode === 'natal'
  const deep = getTithiDeepReading(tithiNumber, lang)
  const yogaNote = getYogaBirthNote(yogaName, lang)
  const ts = result.tithiStrength
  const vp = result.vaarPatiStrength
  const an = result.anandadi

  return (
    <div className={css.root}>
      <div className={cn('label-caps', css.title)}>
        {t('title', { when: natal ? t('birth') : t('today') })}
      </div>

      {result.yogas.length > 0 && (
        <div className={css.card}>
          <div className={cn(css.caps, css.capsMb05)}>{t('specialYogas')}</div>
          <div className={css.col}>
            {result.yogas.map((y) => (
              <div key={y.id}>
                <div className={css.row}>
                  <span className={css.yogaLabel}>{y.label}</span>
                  <Pill text={y.quality === 'auspicious' ? t('shubh') : y.quality === 'inauspicious' ? t('ashubh') : t('vishesh')} tone={qualityTone(y.quality)} />
                </div>
                <div className={css.body}>{y.detail}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={css.grid}>
        <div className={css.card}>
          <div className={css.rowHead}>
            <div className={css.caps}>{t('tithiStrength')}</div>
            <Pill text={`${visheshLevelLabel(ts.level, lang)} · ${ts.score}`} tone={qualityTone(ts.level)} />
          </div>
          <div className={cn(css.body, css.bodyMb04)}>{ts.summary}</div>
          <div className={css.meta}>
            {t('panchakLine', {
              moon: panchakStatusLabel(ts.moonPanchak, lang),
              sun: panchakStatusLabel(ts.sunPanchak, lang),
              paksha: visheshLevelLabel(ts.pakshaBala, lang),
            })}
          </div>
          <ul className={css.list}>
            {ts.factors.map((f) => (
              <li key={f.label} className={css.factor}>
                <span className={cn(css.factorMark, Q_CLASS[qualityTone(f.effect)])}>{f.effect === 'plus' ? '+' : '−'} {f.label}</span> — {f.detail}
              </li>
            ))}
          </ul>
        </div>

        {vp && (
          <div className={css.card}>
            <div className={css.rowHead}>
              <div className={css.caps}>{t('vaarPati', { lord: hi ? GRAHA_HI[vp.lord] : GRAHA_NAMES[vp.lord] })}</div>
              <Pill text={visheshLevelLabel(vp.level, lang)} tone={qualityTone(vp.level)} />
            </div>
            {natal && <div className={cn(css.body, css.bodyMb04)}>{getVaarBirthTemperament(varaNumber, lang)}</div>}
            <ul className={css.list}>
              {vp.factors.map((f) => (
                <li key={f.label} className={css.factor}>
                  <span className={cn(css.factorMark, Q_CLASS[qualityTone(f.effect)])}>{f.effect === 'plus' ? '+' : '−'} {f.label}</span> — {f.detail}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={css.card}>
          <div className={css.caps}>{t('tithyamsha')}</div>
          <div className={css.display}>
            {t('part', { n: result.tithyamsha.part })}
            {' '}
            {result.tithyamsha.auspicious && <Pill text={t('shubh')} tone="teal" />}
          </div>
          <div className={cn(css.body, css.bodyMb04)}>{result.tithyamsha.note}</div>
          <div className={css.metaLine}>
            {t('lunarMonth', { purnimanta: masa(result.lunarMonth.purnimanta), amanta: masa(result.lunarMonth.amanta) })}
          </div>
        </div>

        {result.vaarGuna && (
          <div className={css.card}>
            <div className={css.rowHead}>
              <div className={css.caps}>{t('vaarGuna')}</div>
              <Pill
                text={result.vaarGuna.gunaLabel}
                tone={result.vaarGuna.guna === 'Sattva' ? 'teal' : result.vaarGuna.guna === 'Tamas' ? 'rose' : 'gold'}
              />
            </div>
            <div className={cn(css.body, css.bodyMb035)}>{result.vaarGuna.traits}</div>
            <div className={css.metaLine}>
              {t('ishta', { ghati: result.vaarGuna.ishtaGhati.ghati, pal: result.vaarGuna.ishtaGhati.pal, slot: result.vaarGuna.slot })}
            </div>
          </div>
        )}

        <div className={css.card}>
          <div className={css.rowHead}>
            <div className={css.caps}>{t('anandadi')}</div>
            <Pill text={an.quality === 'auspicious' ? t('shubh') : an.quality === 'inauspicious' ? t('ashubh') : t('mixed')} tone={qualityTone(an.quality)} />
          </div>
          <div className={css.displayMb}>
            {an.number}. {an.name} · {an.meaning}
          </div>
          <div className={css.body}>{t('anandadiNote', { note: an.note, deity: an.deity, nak: an.nakshatraUsed })}</div>
        </div>
      </div>

      <VaarTeachingCard varaNumber={varaNumber} mode={mode} />

      <TithiTeachingCard tithiNumber={tithiNumber} varaNumber={varaNumber} mode={mode} />

      <YogaTeachingCard yogaName={yogaName} mode={mode} />

      {nakshatraIndex != null && <NakshatraTeachingCard nakshatraIndex={nakshatraIndex} mode={mode} />}

      {karanaName && (
        <KaranaTeachingCard karanaName={karanaName} tithiNumber={tithiNumber} varaNumber={varaNumber} mode={mode} />
      )}

      {natal && (deep || yogaNote || result.sensitiveBirth.length > 0) && (
        <div className={css.card}>
          <div className={cn(css.caps, css.capsMb045)}>{t('birthReadings')}</div>
          <div className={css.colSm}>
            {deep && <div className={css.body}>{deep}</div>}
            {yogaNote && (
              <div className={css.body}>
                <span className={css.primary}>{t('yogaDeity', { yoga: hi ? termHi(yogaName) : yogaName, deity: yogaNote.deity })}</span> {yogaNote.birthReading}{' '}
                <span className={css.goldText}>{t('remedy')}</span> {yogaNote.remedy}
              </div>
            )}
            {result.sensitiveBirth.map((s) => <div key={s} className={css.sensitive}>{s}</div>)}
          </div>
        </div>
      )}

      <div className={css.footer}>
        {t('footer')}
      </div>
    </div>
  )
}
