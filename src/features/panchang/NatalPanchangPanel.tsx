'use client'

import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { getTithiDayMeta, getTithiMoonCombo } from '@/lib/engine/tithiMeta'
import { getTithiTeaching } from '@/lib/engine/tithiTeaching'
import { getKaranaMeta } from '@/lib/engine/karanaMeta'
import { getYogaMeta } from '@/lib/engine/yogaMeta'
import { getNakshatraMuhurtaMeta } from '@/lib/engine/nakshatraMuhurta'
import { getVaarMeta } from '@/lib/engine/vaarMeta'
import { SanskarasReference } from '@/features/panchang/SanskarasReference'
import { PanchangVisheshSection } from '@/features/panchang/PanchangVisheshSection'
import { analyzePanchangVishesh } from '@/lib/engine/panchangVishesh'
import { GRAHA_HI, termHi } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { cn } from '@/lib/ui/cn'
import styles from './NatalPanchangPanel.module.css'

type P = ChartOutput['panchang']

function fmtTime(d: Date | string, tz: string, tag: string): string {
  return new Intl.DateTimeFormat(tag, {
    timeZone: tz,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(d))
}

function durationMin(start: Date | string, end: Date | string): number {
  return Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60_000)
}

/**
 * Birth-time panchang — matches the visual language of the daily almanac page, scaled for side panels.
 */
export function NatalPanchangPanel({
  p,
  title,
  moonRashi,
  chart,
}: {
  p: P
  title?: string
  /** Birth Moon rashi (1–12) for tithi × Moon combination */
  moonRashi?: Rashi | null
  /** Full chart — enables vishesh yogas, tithi / Vaar Pati strength and vaar guna */
  chart?: ChartOutput | null
}) {
  const t = useTranslations('panchang.natal')
  const tl = useTranslations('panchang.limbs')
  const tt = useTranslations('panchang.tithiTeaching')
  const { lang, tag, hi } = useLang()
  const show = (en: string) => (hi ? termHi(en) : en)
  const graha = (id: GrahaId) => (hi ? GRAHA_HI[id] ?? id : id)
  const tz = p.location.tz
  const pakLabel = p.tithi.paksha === 'shukla' ? t('shuklaPaksha') : t('krishnaPaksha')
  const tithiMeta = getTithiDayMeta(p.tithi.number, lang)
  const tithiTeaching = getTithiTeaching(p.tithi.number, lang)
  const tithiNatureColor = tithiMeta.group.nature === 'shubh' ? 'var(--teal)' : 'var(--rose)'
  const moonCombo = getTithiMoonCombo(p.tithi.number, moonRashi, lang)
  const comboAccent = moonCombo.moonMatchesAffinity ? 'var(--teal)' : 'var(--gold)'
  const karanaMeta = getKaranaMeta(p.karana.name, lang)
  const karanaAccent = karanaMeta?.isBhadra ? 'var(--rose)' : 'var(--gold)'
  const yogaMeta = getYogaMeta(p.yoga.name, lang)
  const yogaAccent = yogaMeta
    ? (yogaMeta.quality === 'auspicious' ? 'var(--teal)' : yogaMeta.quality === 'inauspicious' ? 'var(--rose)' : 'var(--gold)')
    : 'var(--gold)'
  const yogaQualityLabel = yogaMeta ? t(`quality.${yogaMeta.quality}`) : null
  const nakMeta = getNakshatraMuhurtaMeta(p.nakshatra.index, p.nakshatra.pada, lang)
  const nakAccent = nakMeta.group.id === 'Ugra' || nakMeta.group.id === 'Tikshna'
    ? 'var(--rose)'
    : nakMeta.group.id === 'Dhruva' || nakMeta.group.id === 'Mridu' || nakMeta.group.id === 'Laghu'
      ? 'var(--teal)'
      : 'var(--gold)'
  const vaarMeta = getVaarMeta(p.vara.number, lang)
  const sunLon = p.sunLongitudeSidereal ?? chart?.grahas.find(g => g.id === 'Su')?.lonSidereal
  const moonLon = p.moonLongitudeSidereal ?? chart?.grahas.find(g => g.id === 'Mo')?.lonSidereal
  const vishesh = sunLon != null && moonLon != null
    ? analyzePanchangVishesh({
        tithiNumber: p.tithi.number,
        varaNumber: p.vara.number,
        sunLon,
        moonLon,
        nakshatraIndex: p.nakshatra.index,
        grahas: chart?.grahas.map(g => ({ id: g.id, lon: g.lonSidereal })),
        lagnaRashi: chart?.lagnas.ascRashi ?? null,
        sunrise: p.sunrise,
        at: chart ? new Date((chart.meta.julianDay - 2440587.5) * 86_400_000) : null,
        vaarPatiNavamshaRashi: chart?.vargas?.D9?.find(g => g.id === vaarMeta.lord)?.rashi ?? null,
        lang,
      })
    : null

  const muhurtas: { label: string; times: { start: Date; end: Date }; tone: 'warn' | 'caution' | 'good' }[] = [
    { label: t('rahu'), times: p.rahuKalam, tone: 'warn' },
    { label: t('gulika'), times: p.gulikaKalam, tone: 'warn' },
    { label: t('yamaganda'), times: p.yamaganda, tone: 'caution' },
    ...(p.abhijitMuhurta ? [{ label: t('abhijit'), times: p.abhijitMuhurta, tone: 'good' as const }] : []),
  ]
  const nakList = (names: string[]) => names.map(show).join(', ')
  const toneClass = { good: styles.toneGood, warn: styles.toneWarn, caution: styles.toneCaution }
  /** One labelled value in a detail grid; `soft` uses the secondary text colour. */
  const field = (label: string, value: React.ReactNode, soft = false) => (
    <div>
      <div className={styles.fieldLabel}>{label}</div>
      <div className={cn(styles.fieldValue, soft && styles.fieldValueSoft)}>{value}</div>
    </div>
  )

  return (
    <div className={cn('fade-up', styles.root)}>
      <header className={styles.hero}>
        <div className={styles.eyebrow}>{t('eyebrow')}</div>
        <h3 className={styles.title}>{title ?? t('title')}</h3>
        <p className={styles.intro}>
          {t('intro')}
        </p>
      </header>

      <div className={styles.limbGrid}>
        <div className={styles.box}>
          <div className={cn('label-caps', styles.limbLabel)}>{tl('vara')}</div>
          <div className={styles.limbName}>{vaarMeta.name}</div>
          <div className={styles.limbSub}>
            {vaarMeta.sanskrit} · {t('vaarPati', { lord: vaarMeta.lordName })}
          </div>
          <div className={styles.limbNote}>
            {vaarMeta.nature}
          </div>
        </div>
        <div className={styles.box}>
          <div className={cn('label-caps', styles.limbLabel)}>{tl('tithi')}</div>
          <div className={styles.limbName}>{tithiMeta.name}</div>
          <div className={styles.limbSub}>{t('pakshaLord', { paksha: pakLabel, lord: show(p.tithi.lord) })}</div>
          <div className={styles.tagRow}>
            <span className={styles.tag} style={{ color: tithiNatureColor }}>
              {tithiMeta.group.label}
            </span>
            <span className={styles.tagNote}>
              {tithiMeta.group.elementLabel} · {tithiMeta.group.meaning}
            </span>
          </div>
          <div className={styles.limbNote}>
            {tithiMeta.group.peopleTraits}
          </div>
          <div className={styles.limbEssence}>
            {tithiTeaching.essence}
          </div>
        </div>
        <div className={styles.box}>
          <div className={cn('label-caps', styles.limbLabel)}>{tl('nakshatra')}</div>
          <div className={styles.limbName}>{nakMeta.name}</div>
          <div className={styles.limbSub}>{t('padaLord', { pada: p.nakshatra.pada, lord: graha(p.nakshatra.lord) })}</div>
          <div className={styles.tagRow}>
            <span className={styles.tag} style={{ color: nakAccent }}>
              {hi ? nakMeta.group.label : nakMeta.group.id}
            </span>
            <span className={styles.tagNote}>
              {nakMeta.mukha.label} · {show(nakMeta.chars.gana)}
            </span>
          </div>
        </div>
        <div className={styles.box}>
          <div className={cn('label-caps', styles.limbLabel)}>{tl('yoga')}</div>
          <div className={styles.limbName}>{yogaMeta?.name ?? show(p.yoga.name)}</div>
          <div className={styles.limbSub}>
            {t('countOf', { n: p.yoga.number, of: 27 })}
            {yogaMeta ? ` · ${yogaMeta.meaning}` : ''}
          </div>
          {yogaMeta && (
            <div className={styles.tagRow}>
              <span className={styles.tag} style={{ color: yogaAccent }}>
                {yogaQualityLabel}
              </span>
            </div>
          )}
        </div>
        <div className={styles.box}>
          <div className={cn('label-caps', styles.limbLabel)}>{tl('karana')}</div>
          <div className={styles.limbName}>{karanaMeta?.name ?? show(p.karana.name)}</div>
          <div className={styles.limbSub}>
            {t('count', { n: p.karana.number })}
            {karanaMeta ? ` · ${karanaMeta.typeLabel} · ${karanaMeta.meaning}` : ''}
          </div>
          {karanaMeta && (
            <div className={styles.tagRow}>
              <span className={styles.tag} style={{ color: karanaAccent }}>
                {karanaMeta.typeLabel}
              </span>
              {karanaMeta.isBhadra && (
                <span className={styles.tagBhadra}>
                  {t('bhadra')}
                </span>
              )}
              <span className={styles.tagNote}>{t('deity', { deity: karanaMeta.deity })}</span>
            </div>
          )}
        </div>
      </div>

      <div className={styles.box}>
        <div className={cn('label-caps', styles.sectionLabel)}>
          {t('tithiNature')}
        </div>
        <div className={styles.sectionTitle}>
          {tithiMeta.name}
          {tithiTeaching.devi ? ` · ${tithiTeaching.devi}` : ''}
        </div>
        <div className={cn(styles.fieldGrid, styles.fieldGridSpaced)}>
          <div>
            <div className={styles.fieldLabel}>{tt('essence')}</div>
            <div className={cn(styles.fieldValue, styles.fieldValueStrong)}>{tithiTeaching.essence}</div>
          </div>
          {field(tt('today'), tithiTeaching.dayFeeling, true)}
        </div>
        <div className={cn(styles.fieldGrid, styles.fieldGridSpaced)}>
          <div>
            <div className={styles.fieldLabel}>{tt('goodFor')}</div>
            <ul className={styles.list}>
              {tithiTeaching.goodFor.map((item) => (
                <li key={item} className={styles.fieldValue}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className={styles.fieldLabel}>{tt('avoid')}</div>
            <ul className={styles.list}>
              {tithiTeaching.avoid.map((item) => (
                <li key={item} className={cn(styles.fieldValue, styles.fieldValueSoft)}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className={styles.fieldGrid}>
          {field(tt('nature'), tithiTeaching.nature)}
          {field(tt('shadow'), tithiTeaching.shadow, true)}
        </div>
      </div>

      <div className={styles.box}>
        <div className={cn('label-caps', styles.sectionLabel)}>
          {t('vaarNotes')}
        </div>
        <div className={styles.sectionTitle}>
          {vaarMeta.name} · {vaarMeta.lordName}
        </div>
        <div className={styles.lead}>
          {t('bestForLine', { guidance: vaarMeta.dayGuidance, best: vaarMeta.bestFor })}
        </div>
        <div className={styles.fieldGrid}>
          {field(t('challenge'), vaarMeta.challenge, true)}
          {vaarMeta.strengthenNaks.length > 0 && field(t('vaarGains'), nakList(vaarMeta.strengthenNaks))}
          {vaarMeta.weakenNaks.length > 0 && field(t('vaarCaution'), nakList(vaarMeta.weakenNaks), true)}
        </div>
        <div className={styles.foot}>
          {t('vaarFoot')}
        </div>
      </div>

      <div className={styles.box}>
        <div className={cn('label-caps', styles.sectionLabel)}>
          {t('nakEnergy')}
        </div>
        <div className={styles.sectionTitle}>
          {nakMeta.name} · {nakMeta.group.label} · {nakMeta.mukha.label}
        </div>
        <div className={styles.lead}>
          {nakMeta.basicEnergy}
        </div>
        <div className={cn(styles.lead, styles.leadStrong)}>
          {nakMeta.fallEffect}
        </div>
        <div className={styles.fieldGrid}>
          {field(t('groupEnergy'), nakMeta.group.energy)}
          {field(t('goodMuhurta'), nakMeta.group.goodFor, true)}
          {field(t('mukha'), t('mukhaLine', { meaning: nakMeta.mukha.meaning, goodFor: nakMeta.mukha.goodFor }))}
          {field(t('deityYoni'), <>{nakMeta.chars.deity} · {nakMeta.chars.yoni}</>, true)}
        </div>
      </div>

      {yogaMeta && (
        <div className={cn(styles.box, yogaMeta.quality === 'inauspicious' && styles.boxAlert)}>
          <div className={cn('label-caps', styles.sectionLabel)}>
            {t('yogaNature')}
          </div>
          <div className={styles.sectionTitle}>
            {yogaMeta.name} · {yogaMeta.meaning}
            {yogaQualityLabel ? ` · ${yogaQualityLabel}` : ''}
          </div>
          <div className={styles.lead}>
            {yogaMeta.nature}
          </div>
          <div className={styles.fieldGrid}>
            {field(t('strengths'), yogaMeta.positiveTraits)}
            {field(t('challenge'), yogaMeta.challenge, true)}
            {field(t('bestFor'), yogaMeta.bestFor)}
          </div>
        </div>
      )}

      {karanaMeta && (
        <div className={cn(styles.box, karanaMeta.isBhadra && styles.boxAlert)}>
          <div className={cn('label-caps', styles.sectionLabel)}>
            {t('karanaNature')}
          </div>
          <div className={styles.sectionTitle}>
            {karanaMeta.name} · {karanaMeta.meaning}
          </div>
          <div className={styles.lead}>
            {karanaMeta.nature}
          </div>
          <div className={styles.fieldGrid}>
            {field(t('strengths'), karanaMeta.positiveTraits)}
            {field(t('challenge'), karanaMeta.challenge, true)}
            {field(t('career'), karanaMeta.career)}
            {field(t('remedy'), karanaMeta.remedy, true)}
          </div>
        </div>
      )}

      <div className={cn(styles.box, moonCombo.moonMatchesAffinity && styles.boxMatch)}>
        <div className={styles.comboHead}>
          <div className={cn('label-caps', styles.comboLabel)}>{t('tithiMoon')}</div>
          {moonCombo.moonMatchesAffinity && (
            <span className={styles.tag} style={{ color: comboAccent }}>
              {t('affinityMatch')}
            </span>
          )}
        </div>
        <div className={cn(styles.sectionTitle, styles.sectionTitleCombo)}>
          {moonCombo.birthMoonRashiName
            ? t('comboTitleMoon', { tithi: moonCombo.tithiName, group: tithiMeta.group.label, affinity: moonCombo.affinityRashiName, moon: moonCombo.birthMoonRashiName })
            : t('comboTitle', { tithi: moonCombo.tithiName, group: tithiMeta.group.label, affinity: moonCombo.affinityRashiName })}
        </div>
        <div className={cn(styles.lead, styles.leadTight)}>
          {moonCombo.note}
        </div>
        <div className={styles.fieldGrid}>
          {field(t('positive'), moonCombo.positiveTendency)}
          {field(t('watch'), moonCombo.healthSensitivity, true)}
          {field(t('element'), moonCombo.elementLabel)}
        </div>
        <div className={cn(styles.foot, styles.footFaint)}>
          {t('sensitivity')}
        </div>
      </div>

      <div className={styles.sunGrid}>
        <div className={cn(styles.sunBox, styles.sunrise)}>
          <div className={cn('label-caps', styles.sunLabel, styles.sunriseLabel)}>{t('sunrise')}</div>
          <div className={styles.sunTime}>{fmtTime(p.sunrise, tz, tag)}</div>
        </div>
        <div className={cn(styles.sunBox, styles.sunset)}>
          <div className={cn('label-caps', styles.sunLabel, styles.sunsetLabel)}>{t('sunset')}</div>
          <div className={styles.sunTime}>{fmtTime(p.sunset, tz, tag)}</div>
        </div>
      </div>

      <div>
        <div className={cn('label-caps', styles.blockLabel)}>{t('muhurtaDay')}</div>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr className={styles.theadRow}>
                <th className={styles.th}>{t('window')}</th>
                <th className={styles.th}>{t('timeTz', { tz })}</th>
                <th className={cn(styles.th, styles.thRight)}>{t('min')}</th>
              </tr>
            </thead>
            <tbody>
              {muhurtas.map(row => (
                <tr key={row.label} className={styles.tr}>
                  <td className={cn(styles.tdName, toneClass[row.tone])}>
                    {row.label}
                  </td>
                  <td className={styles.tdTime}>
                    {fmtTime(row.times.start, tz, tag)} – {fmtTime(row.times.end, tz, tag)}
                  </td>
                  <td className={styles.tdMin}>
                    {durationMin(row.times.start, row.times.end)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {p.horaTable.length > 0 && (
        <div>
          <div className={cn('label-caps', styles.horaLabel)}>{t('hora')}</div>
          <div className={styles.horaCount}>{t('horaCount', { n: p.horaTable.length })}</div>
        </div>
      )}

      {vishesh && (
        <PanchangVisheshSection
          result={vishesh}
          mode="natal"
          tithiNumber={p.tithi.number}
          varaNumber={p.vara.number}
          yogaName={p.yoga.name}
          karanaName={p.karana.name}
          nakshatraIndex={p.nakshatra.index}
        />
      )}

      <SanskarasReference />

      <div className={styles.footRow}>
        <Link href="/panchang" className={styles.openLink}>
          {t('openDaily')}
        </Link>
      </div>
    </div>
  )
}
