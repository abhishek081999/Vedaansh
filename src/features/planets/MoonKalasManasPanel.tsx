'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/MoonKalasManasPanel.tsx
//  Moon: Chandra + Tripura Sundari kalas (cumulative possession),
//  Manas, Paksha Bali — Free overview · Gold+ full sections
//  State: useMoonKalasManas. Sections: Moon*Section.
// ─────────────────────────────────────────────────────────────
import { Link } from '@/i18n/navigation'
import { Flame, Lock } from 'lucide-react'
import { ReadingPending } from '@/components/ui/patterns/ReadingPending'
import { Button } from '@/components/ui/primitives/Button'
import { dignityHi } from '@/lib/engine/locale/planetsA.util'
import { cn } from '@/lib/ui/cn'
import { SUB_TABS, MoonKalasManasPanelProps, KalasSection, Pill, Card, Label } from './moonKalasShared'
import { useMoonKalasManas } from './useMoonKalasManas'
import { makeMoonKalasView } from './moonKalasView'
import { MoonOverviewSection } from './MoonOverviewSection'
import { MoonFoundationsSection } from './MoonFoundationsSection'
import { MoonAnalysisSection } from './MoonAnalysisSection'
import css from './MoonKalasManasPanel.module.css'

export function MoonKalasManasPanel(props: MoonKalasManasPanelProps) {
  const s = useMoonKalasManas(props)
  const { sub, kalaView, setKalaView, t, hi, res, showFull, data } = s


  if (!res.data) return <ReadingPending error={res.error} />

  if (!data) {
    return (
      <div className={css.unavailable}>
        {t('unavailable')}
      </div>
    )
  }
  const r = makeMoonKalasView(s, { data })
  const { select, possessionTitle, pakshaWord } = r

  return (
    <div className={css.root}>
      {!showFull && (
        <div className={css.freeNote}>
          <div className={css.freeNoteText}>
            <Lock size={14} aria-hidden className={css.lockIcon} />
            {t('freeNote')}
          </div>
          <Link href="/pricing" className={css.pricingLink}>
            <Button variant="primary" size="sm">{t('viewPlans')}</Button>
          </Link>
        </div>
      )}

      <div className={css.pills}>
        <Pill gold>{data.moon.rashiName} · {t('houseShort', { n: data.moon.house })}</Pill>
        <Pill>{data.moon.nakshatraName} {t('padaShort', { n: data.moon.pada })}</Pill>
        <Pill>{data.moon.degreeInSign.toFixed(1)}° · {hi ? dignityHi(data.moon.dignity) : data.moon.dignity}</Pill>
        <Pill>{data.tithiName} · {pakshaWord}</Pill>
        <Pill gold>{possessionTitle}</Pill>
        <Pill teal={data.pakshaBali.band === 'full'} warn={data.pakshaBali.band === 'weakest' || data.pakshaBali.band === 'waning'}>
          {data.pakshaBali.label}
        </Pill>
        {data.isAmavasya && <Pill warn>{t('amavasya')}</Pill>}
        {data.isPurnima && <Pill teal>{t('purnima')}</Pill>}
        {data.neechaBhanga.cancelled && <Pill teal>{t('neechaBhanga')}</Pill>}
        {data.neechaBhanga.isDebilitated && !data.neechaBhanga.cancelled && <Pill warn>{t('debilitated')}</Pill>}
        {data.grahanYoga.active && <Pill warn>{t('grahanYoga')}</Pill>}
      </div>

      <div
        className={cn('mobile-tab-scroll', css.tablist)}
        role="tablist"
        aria-label={t('sectionsAria')}
      >
        {SUB_TABS.map(tab => {
          const locked = !showFull && !tab.free
          const active = sub === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={locked}
              onClick={() => select(tab.id)}
              className={cn(css.tab, active && css.active, locked && css.locked)}
            >
              <tab.Icon size={13} aria-hidden />
              <span className="moon-tab-full">{t(`tab_${tab.id}`)}</span>
              {locked && <Lock size={11} aria-hidden />}
            </button>
          )
        })}
      </div>

      <MoonOverviewSection s={s} r={r} data={data} />

      <MoonFoundationsSection s={s} r={r} data={data} />

      {showFull && sub === 'kalas' && (
        <KalasSection
          kalaView={kalaView}
          setKalaView={setKalaView}
          chandraKalas={data.chandraKalas}
          tripuraKalas={data.tripuraKalas}
          activeChandra={data.activeChandraKala}
          activeTripura={data.activeTripuraKala}
          possessedCount={data.possessedCount}
          possessionMode={data.possessionMode}
          possessionSummary={data.possessionSummary}
          possessionTitle={possessionTitle}
          paksha={data.paksha}
          chandraNote={data.chandraKalasNote}
          tripuraNote={data.shriVidyaNote}
          worshipNote={data.worshipNote}
        />
      )}

      {showFull && sub === 'manas' && (
        <div className={css.stack}>
          <p className={css.manasIntro}>
            {t('manasIntro')}
          </p>
          {data.manasStages.map(stage => {
            const score = data.manasScores.find(s => s.id === stage.id)
            const isPrimary = stage.id === data.primaryManas.id
            const isActive = (score?.score ?? 0) > 0
            return (
              <div
                key={stage.id}
                className={cn(css.manasCard, isPrimary && css.primary, !isPrimary && isActive && css.active)}
              >
                <div className={css.manasHead}>
                  <div className={cn(css.manasName, isPrimary && css.primary)}>
                    {stage.name}
                    {isPrimary && <span className={css.manasTag}>{t('primary')}</span>}
                    {!isPrimary && isActive && <span className={css.manasTagActive}>{t('active')}</span>}
                  </div>
                  <span className={css.manasScore}>{t('score', { n: score?.score ?? 0 })}</span>
                </div>
                <p className={css.manasMeaning}>
                  {stage.meaning}
                </p>
                <div className={css.manasPlanets}>{t('planets', { list: stage.planets })}</div>
                {score && score.reasons.length > 0 && (
                  <div className={css.manasReasons}>
                    {t('chartReasons', { reasons: score.reasons.join(' · ') })}
                  </div>
                )}
                <div className={css.manasRemedy}>
                  <Flame size={12} className={css.flameIcon} aria-hidden />
                  {t('remedy', { text: stage.remedy })}
                </div>
              </div>
            )
          })}

          <Card>
            <Label>{t('underPressure')}</Label>
            <ul className={css.bulletList}>
              {data.psychology.negativeWhenAfflicted.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>
        </div>
      )}

      <MoonAnalysisSection s={s} r={r} data={data} />

      {showFull && sub === 'pastlife' && (
        <div className={css.stack}>
          <Card>
            <Label>{t('grahanYoga')}</Label>
            <p className={cn(css.grahanDetail, data.grahanYoga.active && css.active)}>
              {data.grahanYoga.detail}
            </p>
          </Card>

          <div className={css.pastGrid}>
            {data.pastLifeFlags.map(f => (
              <div
                key={f.id}
                className={cn(css.pastCard, f.active && css.active)}
              >
                <div className={css.pastHead}>
                  <span className={css.pastTitle}>{f.title}</span>
                  <span className={cn(css.pastStatus, f.active && css.active)}>
                    {f.active ? t('activeWord') : t('notIndicated')}
                  </span>
                </div>
                <p className={css.pastDetail}>
                  {f.detail}
                </p>
              </div>
            ))}
          </div>

          <Card>
            <Label>{t('readingEmphasis')}</Label>
            <ul className={css.bulletListLoose}>
              {data.chartReadingTips.map(tip => <li key={tip}>{tip}</li>)}
            </ul>
            <p className={css.gocharNote}>
              {data.gocharNote}
            </p>
          </Card>
        </div>
      )}
    </div>
  )
}
