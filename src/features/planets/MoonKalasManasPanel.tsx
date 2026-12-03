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
import { SUB_TABS, MoonKalasManasPanelProps, KalasSection, Pill, Card, Label } from './moonKalasShared'
import { useMoonKalasManas } from './useMoonKalasManas'
import { makeMoonKalasView } from './moonKalasView'
import { MoonOverviewSection } from './MoonOverviewSection'
import { MoonFoundationsSection } from './MoonFoundationsSection'
import { MoonAnalysisSection } from './MoonAnalysisSection'

export function MoonKalasManasPanel(props: MoonKalasManasPanelProps) {
  const s = useMoonKalasManas(props)
  const { sub, kalaView, setKalaView, t, hi, res, showFull, data } = s


  if (!res.data) return <ReadingPending error={res.error} />

  if (!data) {
    return (
      <div style={{
        padding: '1.25rem',
        border: '1px dashed var(--border-soft)',
        borderRadius: 'var(--r-md)',
        color: 'var(--text-muted)',
        fontSize: '0.8rem',
        textAlign: 'center',
      }}>
        {t('unavailable')}
      </div>
    )
  }
  const r = makeMoonKalasView(s, { data })
  const { select, possessionTitle, pakshaWord } = r

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {!showFull && (
        <div style={{
          padding: '0.75rem 1rem',
          background: 'var(--surface-3)',
          borderRadius: 'var(--r-md)',
          border: '1px solid var(--gold-faint)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: '0.55rem',
        }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            <Lock size={14} aria-hidden style={{ verticalAlign: '-2px', marginRight: 6 }} />
            {t('freeNote')}
          </div>
          <Link href="/pricing" style={{ textDecoration: 'none' }}>
            <Button variant="primary" size="sm">{t('viewPlans')}</Button>
          </Link>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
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
        className="mobile-tab-scroll"
        style={{
          display: 'flex',
          gap: 3,
          flexWrap: 'nowrap',
          background: 'var(--surface-3)',
          borderRadius: 'var(--r-md)',
          padding: 4,
          border: '1px solid var(--border-soft)',
          overflowX: 'auto',
        }}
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
              style={{
                flex: '1 1 auto',
                padding: '0.42rem 0.55rem',
                background: active ? 'var(--surface-1)' : 'transparent',
                border: 'none',
                borderRadius: 'calc(var(--r-md) - 2px)',
                cursor: locked ? 'not-allowed' : 'pointer',
                color: locked ? 'var(--text-muted)' : active ? 'var(--text-gold)' : 'var(--text-muted)',
                fontWeight: active ? 700 : 500,
                fontSize: '0.7rem',
                opacity: locked ? 0.55 : 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                whiteSpace: 'nowrap',
              }}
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
            {t('manasIntro')}
          </p>
          {data.manasStages.map(stage => {
            const score = data.manasScores.find(s => s.id === stage.id)
            const isPrimary = stage.id === data.primaryManas.id
            const isActive = (score?.score ?? 0) > 0
            return (
              <div
                key={stage.id}
                style={{
                  padding: '0.75rem 0.85rem',
                  borderRadius: 'var(--r-md)',
                  border: `1px solid ${isPrimary ? 'color-mix(in srgb, var(--gold) 45%, var(--border))' : 'var(--border-soft)'}`,
                  background: isPrimary ? 'var(--gold-faint)' : 'var(--surface-2)',
                  opacity: isActive || isPrimary ? 1 : 0.7,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem', color: isPrimary ? 'var(--text-gold)' : 'var(--text-primary)' }}>
                    {stage.name}
                    {isPrimary && <span style={{ fontSize: '0.6rem', marginLeft: 8, fontWeight: 600 }}>{t('primary')}</span>}
                    {!isPrimary && isActive && <span style={{ fontSize: '0.6rem', marginLeft: 8, fontWeight: 600, color: 'var(--teal)' }}>{t('active')}</span>}
                  </div>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{t('score', { n: score?.score ?? 0 })}</span>
                </div>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {stage.meaning}
                </p>
                <div style={{ marginTop: 6, fontSize: '0.66rem', color: 'var(--text-muted)' }}>{t('planets', { list: stage.planets })}</div>
                {score && score.reasons.length > 0 && (
                  <div style={{ marginTop: 4, fontSize: '0.66rem', color: 'var(--teal)' }}>
                    {t('chartReasons', { reasons: score.reasons.join(' · ') })}
                  </div>
                )}
                <div style={{
                  marginTop: '0.55rem',
                  padding: '0.45rem 0.55rem',
                  background: 'var(--surface-3)',
                  borderRadius: 'var(--r-sm)',
                  fontSize: '0.68rem',
                  color: 'var(--text-primary)',
                  lineHeight: 1.4,
                }}>
                  <Flame size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} aria-hidden />
                  {t('remedy', { text: stage.remedy })}
                </div>
              </div>
            )
          })}

          <Card>
            <Label>{t('underPressure')}</Label>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {data.psychology.negativeWhenAfflicted.map(n => <li key={n}>{n}</li>)}
            </ul>
          </Card>
        </div>
      )}

      <MoonAnalysisSection s={s} r={r} data={data} />

      {showFull && sub === 'pastlife' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <Card>
            <Label>{t('grahanYoga')}</Label>
            <p style={{
              margin: 0,
              fontSize: '0.78rem',
              color: data.grahanYoga.active ? 'var(--rose)' : 'var(--text-secondary)',
              lineHeight: 1.5,
              fontWeight: data.grahanYoga.active ? 600 : 400,
            }}>
              {data.grahanYoga.detail}
            </p>
          </Card>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '0.55rem',
          }}>
            {data.pastLifeFlags.map(f => (
              <div
                key={f.id}
                style={{
                  padding: '0.7rem 0.75rem',
                  borderRadius: 'var(--r-md)',
                  border: `1px solid ${f.active ? 'rgba(224,123,142,0.4)' : 'var(--border-soft)'}`,
                  background: f.active ? 'rgba(224,123,142,0.08)' : 'var(--surface-2)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontWeight: 600, fontSize: '0.8rem' }}>{f.title}</span>
                  <span style={{
                    fontSize: '0.55rem',
                    fontWeight: 600,
                    textTransform: 'none',
                    color: f.active ? 'var(--rose)' : 'var(--text-muted)',
                  }}>
                    {f.active ? t('activeWord') : t('notIndicated')}
                  </span>
                </div>
                <p style={{ margin: '0.4rem 0 0', fontSize: '0.7rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {f.detail}
                </p>
              </div>
            ))}
          </div>

          <Card>
            <Label>{t('readingEmphasis')}</Label>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              {data.chartReadingTips.map(tip => <li key={tip}>{tip}</li>)}
            </ul>
            <p style={{ margin: '0.65rem 0 0', fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
              {data.gocharNote}
            </p>
          </Card>
        </div>
      )}
    </div>
  )
}
