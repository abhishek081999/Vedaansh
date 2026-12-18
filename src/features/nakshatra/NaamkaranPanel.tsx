'use client'// ─────────────────────────────────────────────────────────────
//  src/features/nakshatra/NaamkaranPanel.tsx
//  Overview = classical Moon pada. Rashi naam = Moon-sign letters.
//  Two names = janma (Moon pada) + vyavahara (lagna pada).
//  Shadbala method = strongest planets → BPHS → Trikona/Kendra.
// ─────────────────────────────────────────────────────────────
import { Link } from '@/i18n/navigation'
import { useEffect, useMemo, useState } from 'react'
import { Lock, Sparkles, BookOpen, Star } from 'lucide-react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import { analyzeNaamkaran, localizeNaamkaran, type AlphabetCandidate } from '@/lib/engine/naamkaran'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { Button } from '@/components/ui/primitives/Button'
import { PanelShell } from '@/components/ui/patterns/PanelShell'
import { useNk, SUB_TABS, Pill, Card } from './naamkaranShared'
import type { SubTab } from './naamkaranShared'
import { ClassicalBlock, RashiNaamBody, TwoNameBody } from './NaamkaranNameBodies'
import { SessionMethodBody, ChecksBody } from './NaamkaranSessionBodies'


export function NaamkaranPanel({
  chart,
  userPlan = 'free',
}: {
  chart: ChartOutput
  userPlan?: UserPlan
}) {
  const showFull = planMeetsUiGate(userPlan, 'gold')
  const { t, sd, lang, nm } = useNk()
  const [sub, setSub] = useState<SubTab>('overview')
  const [pickedPada, setPickedPada] = useState<AlphabetCandidate | null>(null)
  const [sessionPick, setSessionPick] = useState<AlphabetCandidate | null>(null)
  const [rashiSound, setRashiSound] = useState<string | null>(null)
  const [janmaSound, setJanmaSound] = useState<string | null>(null)
  const [vyavaharaSound, setVyavaharaSound] = useState<string | null>(null)

  const data = useMemo(() => {
    const r = analyzeNaamkaran(chart)
    return r ? localizeNaamkaran(r, lang) : null
  }, [chart, lang])

  useEffect(() => {
    setPickedPada(null)
    setSessionPick(null)
    setRashiSound(null)
    setJanmaSound(null)
    setVyavaharaSound(null)
  }, [chart.meta.julianDay, chart.shadbala?.strongest])

  if (!data) {
    return (
      <PanelShell
        title={t('title')}
        empty={{
          title: t('unavailable'),
          description: t('unavailableHint'),
        }}
      >
        {null}
      </PanelShell>
    )
  }

  const select = (id: SubTab) => {
    if (!showFull && id !== 'overview') return
    setSub(id)
  }

  const rx = data.classical
  const displaySound = pickedPada
    ? sd(pickedPada.sound, pickedPada.nakshatraIndex, pickedPada.pada)
    : rx ? sd(rx.sound, rx.letter.nakshatraIndex, rx.letter.pada) : '—'
  const rxSound = rx ? sd(rx.sound, rx.letter.nakshatraIndex, rx.letter.pada) : '—'
  const displayPada = pickedPada?.pada ?? rx?.letter.pada ?? null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {!showFull && (
        <div
          style={{
            padding: '0.75rem 1rem',
            background: 'var(--surface-3)',
            borderRadius: 'var(--r-md)',
            border: '1px solid var(--gold-faint)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '0.55rem',
          }}
        >
          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            <Lock size={14} aria-hidden style={{ verticalAlign: '-2px', marginRight: 6 }} />
            {t('freePreview')}
          </div>
          <Link href="/pricing" style={{ textDecoration: 'none' }}>
            <Button variant="primary" size="sm">{t('viewPlans')}</Button>
          </Link>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
        <Pill gold>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Sparkles size={12} aria-hidden />
            {t('title')}
          </span>
        </Pill>
        {rx && <Pill color="var(--gold)">{t('start', { sound: rxSound })}</Pill>}
        {rx && <Pill>{t('syllables', { n: rx.syllableCount })}</Pill>}
        {data.ishta && showFull && <Pill color="var(--teal)">{data.ishta.ishta}</Pill>}
      </div>

      <div role="tablist" aria-label={t('sectionsAria')} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {SUB_TABS.map((tab) => {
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
                fontSize: 'var(--text-2xs)',
                fontWeight: 600,
                padding: '0.28rem 0.55rem',
                borderRadius: 'var(--r-sm)',
                border: active ? '1px solid var(--gold)' : '1px solid var(--border)',
                background: active ? 'var(--gold-faint)' : 'var(--surface-2)',
                color: locked ? 'var(--text-muted)' : active ? 'var(--gold)' : 'var(--text-secondary)',
                cursor: locked ? 'not-allowed' : 'pointer',
                opacity: locked ? 0.55 : 1,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              {locked && <Lock size={10} aria-hidden />}
              {t(`tabs.${tab.id}`)}
            </button>
          )
        })}
      </div>

      {sub === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <ClassicalBlock
            data={data}
            activePada={displayPada}
            onPickPada={setPickedPada}
          />
          <Card title={t('method')}>{data.methodNote}</Card>
          {pickedPada && rx && pickedPada.pada !== rx.letter.pada && (
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--rose)' }}>
              {t('viewingAlt', { pada: pickedPada.pada, sound: displaySound, rx: rxSound, rxPada: rx.letter.pada })}
            </div>
          )}
        </div>
      )}

      {sub === 'rashi' && showFull && data.rashiNaam && (
        <RashiNaamBody
          method={data.rashiNaam}
          ishta={data.ishta}
          activeSound={rashiSound ?? data.rashiNaam.selectedSound}
          onPick={setRashiSound}
        />
      )}
      {sub === 'rashi' && showFull && !data.rashiNaam && (
        <Card title={t('tabs.rashi')}>{t('rashiUnavailable')}</Card>
      )}

      {sub === 'twoname' && showFull && data.twoName && (
        <TwoNameBody
          method={data.twoName}
          ishta={data.ishta}
          janmaSound={janmaSound}
          vyavaharaSound={vyavaharaSound}
          onJanma={setJanmaSound}
          onVyavahara={setVyavaharaSound}
        />
      )}
      {sub === 'twoname' && showFull && !data.twoName && (
        <Card title={t('tabs.twoname')}>{t('twoUnavailable')}</Card>
      )}

      {sub === 'session' && showFull && data.session && (
        <SessionMethodBody
          session={data.session}
          active={sessionPick}
          onPick={setSessionPick}
        />
      )}
      {sub === 'session' && showFull && !data.session && (
        <Card title={t('tabs.session')}>{t('sessionUnavailable')}</Card>
      )}

      {sub === 'checks' && showFull && <ChecksBody data={data} />}

      {sub === 'ishta' && showFull && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {data.atmakaraka && (
            <Card title={t('ishta.ak')} accent="var(--gold)">
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                {data.atmakaraka.name} · D1 {data.atmakaraka.rashiName} ({data.atmakaraka.degree.toFixed(2)}°)
              </div>
              {t('ishta.akNote')}
            </Card>
          )}
          {data.ishta ? (
            <Card title={t('ishta.title')} accent="var(--teal)">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                <Pill gold>{data.ishta.ishta}</Pill>
                <Pill>
                  {data.ishta.source === 'karakamsha' ? t('ishta.karakamsha') : t('ishta.fallback')} · {data.ishta.rashiName}
                </Pill>
                <Pill>{t('lord', { name: data.ishta.lordName })}</Pill>
                <Pill>{t('ak', { name: data.ishta.akName })}</Pill>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                <BookOpen size={14} aria-hidden style={{ marginTop: 2, flexShrink: 0 }} />
                <span>{t('ishta.searchText', { text: data.ishta.sahasranama })}</span>
              </div>
              {data.ishta.femaleNote && (
                <div style={{ marginTop: 8, fontSize: 'var(--text-xs)', color: 'var(--gold)' }}>
                  {data.ishta.femaleNote}
                </div>
              )}
            </Card>
          ) : (
            <Card title={t('ishta.titleShort')}>{t('ishta.unavailable')}</Card>
          )}
        </div>
      )}

      {sub === 'names' && showFull && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <Card title={t('names.criteria')}>
            {t('names.startWith')} <strong style={{ color: 'var(--gold)' }}>{displaySound}</strong>
            {rx && (
              <>
                {' '}({t('names.where', { nak: rx.letter.nakshatraName, pada: displayPada ?? rx.letter.pada })})
                {' · '}{t('syllables', { n: rx.syllableCount })}
                {' · '}{t('names.chandra', { rashi: rx.moonRashiName })}
              </>
            )}
            {data.ishta && <> · {t('names.from', { text: data.ishta.sahasranama })}</>}
          </Card>

          {data.suggestions.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', margin: 0 }}>
              {t('names.none', { sound: displaySound })}
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '0.5rem' }}>
              {data.suggestions.map((s) => (
                <div
                  key={`${s.name}-${s.syllables}`}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-md)',
                    padding: '0.65rem 0.75rem',
                    background: 'var(--surface-2)',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-ui)', color: 'var(--text-primary)' }}>
                    {nm(s.name)}
                  </div>
                  <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', marginTop: 2 }}>
                    {t('syl', { n: s.syllables })} · {sd(s.startSound)}
                  </div>
                  {s.note && (
                    <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--gold)', marginTop: 4 }}>{s.note}</div>
                  )}
                </div>
              ))}
            </div>
          )}
          <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', lineHeight: 1.4 }}>
            {t('names.disclaimer')}
          </div>
        </div>
      )}

      {sub === 'checks' && showFull && data.validation.summary && (
        <Card title={t('validation')} accent={data.classical ? 'var(--teal)' : undefined}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <Star size={14} aria-hidden />
            {data.classical ? t('locked') : t('incomplete')}
          </div>
          {data.validation.summary}
        </Card>
      )}
    </div>
  )
}
