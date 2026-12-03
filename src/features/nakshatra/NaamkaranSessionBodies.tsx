'use client'
// Naamkaran panel: the naming-session method body and the name checks body.

import { useMemo } from 'react'
import { BookOpen, Star } from 'lucide-react'
import { rashiMotion, syllableForMotion, type AlphabetCandidate, type NaamkaranResult, type SessionNaamMethod } from '@/lib/engine/naamkaran'
import { suggestSahasranamaNames } from '@/lib/engine/naamkaranNames'
import { useNk, stemTag, Pill, Card, SoundChip } from './naamkaranShared'

export function SessionMethodBody({
  session,
  active,
  onPick,
}: {
  session: SessionNaamMethod
  active: AlphabetCandidate | null
  onPick: (c: AlphabetCandidate) => void
}) {
  const { t, sd, priority3, nm } = useNk()
  const pick = active ?? session.selected
  const syl = pick ? syllableForMotion(rashiMotion(pick.rashi)) : session.syllableCount
  const suggestions = useMemo(() => {
    if (!pick || syl == null || !session.ishta) return session.suggestions
    if (
      session.selected &&
      pick.sound === session.selected.sound &&
      pick.pada === session.selected.pada
    ) {
      return session.suggestions
    }
    return suggestSahasranamaNames({
      key: session.ishta.sahasranamaKey,
      startSound: pick.sound,
      syllables: syl,
    }).map((s) => ({
      name: s.name,
      syllables: s.syllables,
      startSound: pick.sound,
      source: session.ishta!.sahasranama,
      note: stemTag(t, 'shadbala'),
    }))
  }, [pick, syl, session, t])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <Card title={t('tabs.session')}>
        {session.methodNote}
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.55rem' }}>
        <Card title={t('session.step1Strong')} accent="var(--teal)">
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{session.strongest.name}</div>
          <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
            {session.strongest.total.toFixed(1)} · {session.strongest.ratio.toFixed(2)}×
          </div>
        </Card>
        <Card title={t('session.step1Weak')} accent="var(--rose)">
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{session.weakest.name}</div>
          <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
            {session.weakest.total.toFixed(1)} · {session.weakest.ratio.toFixed(2)}×
          </div>
        </Card>
        <Card title={t('session.step7')} accent="var(--gold)">
          {syl != null ? (
            <>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{t('syllables', { n: syl })}</div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                {t('session.fromRashi')}{pick ? ` (${pick.rashiName})` : ''}
              </div>
            </>
          ) : (
            '—'
          )}
        </Card>
        <Card title={t('session.activeSound')} accent="var(--gold)">
          {pick ? (
            <>
              <div style={{ fontWeight: 600, fontSize: '1.1rem', color: 'var(--gold)', fontFamily: 'var(--font-mono)' }}>
                {sd(pick.sound, pick.nakshatraIndex, pick.pada)}
              </div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                {pick.planetName} · {pick.nakshatraName} {t('padaShort', { p: pick.pada })} · {t('h', { n: pick.house })}
              </div>
            </>
          ) : (
            t('session.pickBelow')
          )}
        </Card>
      </div>

      <Card title={t('session.step2')}>
        {session.vargaLetters.map((v) => (
          <div key={v.planetId} style={{ marginBottom: 10 }}>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              {v.planetName} · {v.varga}
            </div>
            <div style={{ fontFamily: 'var(--font-chart-planets)', fontSize: '0.95rem', marginTop: 2 }}>
              {v.lettersDe.join(' · ')}
            </div>
          </div>
        ))}
      </Card>

      <div>
        <div className="label-caps" style={{ fontSize: '0.62rem', marginBottom: 6 }}>
          {t('session.step36')}
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '0.65rem',
          }}
        >
          {session.planetOptions.map((opt) => (
            <div
              key={opt.id}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-md)',
                background: 'var(--surface-2)',
                padding: '0.75rem 0.85rem',
              }}
            >
              <div style={{ fontSize: '0.62rem', fontWeight: 600, color: opt.rank === 1 ? 'var(--teal)' : 'var(--gold)' }}>
                {t(opt.rank === 1 ? 'session.first' : 'session.second', { name: opt.name })}
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: '4px 0 8px' }}>
                {opt.varga}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {opt.letterOptions.length === 0 ? (
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t('session.noSound')}</span>
                ) : (
                  opt.letterOptions.map((c) => (
                    <SoundChip
                      key={`${c.planetId}-${c.sound}-${c.nakshatraIndex}-${c.pada}`}
                      sound={sd(c.sound, c.nakshatraIndex, c.pada)}
                      active={
                        !!pick &&
                        pick.planetId === c.planetId &&
                        pick.sound === c.sound &&
                        pick.nakshatraIndex === c.nakshatraIndex &&
                        pick.pada === c.pada
                      }
                      marked={
                        !!session.selected &&
                        session.selected.planetId === c.planetId &&
                        session.selected.sound === c.sound &&
                        session.selected.pada === c.pada
                      }
                      meta={`${t('h', { n: c.house })} · ${priority3(c.priority)}`}
                      onClick={() => onPick(c)}
                    />
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {session.ishta && (
        <Card title={t('session.step89')} accent="var(--teal)">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            <Pill gold>{session.ishta.ishta}</Pill>
            <Pill>{t('akIn', { ak: session.ishta.akName, rashi: session.ishta.rashiName })}</Pill>
            <Pill>{t('lord', { name: session.ishta.lordName })}</Pill>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginBottom: 8 }}>
            <BookOpen size={14} aria-hidden style={{ marginTop: 2, flexShrink: 0 }} />
            <span>{session.ishta.sahasranama}</span>
          </div>
          {session.ishta.femaleNote && (
            <div style={{ fontSize: '0.72rem', color: 'var(--gold)', marginBottom: 8 }}>{session.ishta.femaleNote}</div>
          )}
          {(suggestions.length > 0 ? suggestions : session.suggestions).length === 0 ? (
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {t('searchStotra', { sound: pick ? sd(pick.sound, pick.nakshatraIndex, pick.pada) : '—', n: syl ?? '—' })}
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(suggestions.length > 0 ? suggestions : session.suggestions).map((s) => (
                <Pill key={`${s.name}-${s.syllables}`} gold>
                  {nm(s.name)} · {t('sylShort', { n: s.syllables })}
                </Pill>
              ))}
            </div>
          )}
        </Card>
      )}

      {session.katapayadi && (
        <Card title={t('session.step10')}>
          {session.katapayadi.summary}
        </Card>
      )}

      <Card
        title={t('session.step11')}
        accent={session.trikonaValidated ? 'var(--teal)' : 'var(--gold)'}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <Star size={14} aria-hidden />
          {session.trikonaValidated ? t('session.trikonaOk') : t('session.softPath')}
        </div>
        {session.summary}
      </Card>
    </div>
  )
}

export function ChecksBody({ data }: { data: NaamkaranResult }) {
  const { t, sd } = useNk()
  const csound = data.classical ? sd(data.classical.sound, data.classical.letter.nakshatraIndex, data.classical.letter.pada) : '—'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
        {t('checks.intro')}
      </div>

      <Card title={t('checks.agreeTitle')} accent="var(--teal)">
        {data.classical?.shadbalaAgrees
          ? t('checks.agreeYes', { sound: csound, planets: data.classical.agreeingPlanets.join(', ') })
          : t('checks.agreeNo', { sound: csound })}
        <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {data.relevantPlanets.map((p) => (
            <Pill key={p.id} gold={p.id === data.relevantPlanets[0]?.id}>
              {p.name} · {p.total.toFixed(0)}
            </Pill>
          ))}
        </div>
        {data.vargaLetters.map((v) => (
          <div key={v.planetId} style={{ marginTop: 8, fontSize: '0.7rem' }}>
            <strong style={{ color: 'var(--text-primary)' }}>{v.planetName}</strong>
            {' · '}{v.varga}
            <div style={{ fontFamily: 'var(--font-chart-planets)', marginTop: 2 }}>{v.lettersDe.join(' ')}</div>
          </div>
        ))}
      </Card>

      <Card title={t('checks.navtaraTitle')} accent="var(--gold)">
        {data.navtara ? (
          <>
            {t('checks.birthStar', { nak: data.navtara.birthNakshatraName, pada: data.navtara.birthPada, sound: sd(data.navtara.janmaSound, data.navtara.birthNakshatraIndex, data.navtara.birthPada) })}
            <div style={{ marginTop: 6 }}>
              {t('checks.avoid', { list: data.navtara.hardNakshatras.join(', ') })}
            </div>
          </>
        ) : (
          t('checks.navtaraNone')
        )}
      </Card>

      {data.katapayadi && (
        <Card title={t('checks.katapayadiTitle')}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
            <Pill>{data.katapayadi.planetName}</Pill>
            <Pill>Σ {data.katapayadi.digitSum}</Pill>
            <Pill color="var(--teal)">
              {t('checks.rem', { n: data.katapayadi.remainder })} · {data.katapayadi.impliedRashiName}
            </Pill>
          </div>
          {data.katapayadi.summary}
        </Card>
      )}
    </div>
  )
}
