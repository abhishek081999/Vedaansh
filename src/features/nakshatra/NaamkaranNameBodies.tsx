'use client'
// Naamkaran panel: the classical syllable block, rashi-naam body and the two-name (role) body.

import { useMemo } from 'react'
import { naamkaranMotionLabel, type AlphabetCandidate, type NaamkaranResult, type NamedRole, type RashiNaamMethod, type TwoNameMethod } from '@/lib/engine/naamkaran'
import { RASHI_HI } from '@/i18n/jyotish'
import { useNk, stemTag, Pill, Card, SoundChip, stemsFor } from './naamkaranShared'

export function ClassicalBlock({
  data,
  activePada,
  onPickPada,
}: {
  data: NaamkaranResult
  activePada: number | null
  onPickPada: (c: AlphabetCandidate) => void
}) {
  const { t, sd, lang, gender, parity } = useNk()
  const rx = data.classical
  if (!rx) {
    return (
      <Card title={t('classical.unavailableTitle')} accent="var(--rose)">
        {t('classical.unavailable')}
      </Card>
    )
  }
  const sameStar = [rx.letter, ...rx.alternates].sort((a, b) => a.pada - b.pada)
  const pada = activePada ?? rx.letter.pada

  return (
    <div
      style={{
        border: '1px solid var(--gold)',
        borderRadius: 'var(--r-md)',
        background: 'var(--gold-faint)',
        padding: '0.85rem 0.95rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.55rem',
      }}
    >
      <div style={{ fontSize: '0.62rem', fontWeight: 600, letterSpacing: 0, color: 'var(--gold)' }}>
        {t('classical.eyebrow')}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
        <div>
          <div style={{ fontSize: '1.7rem', fontWeight: 600, color: 'var(--gold)', fontFamily: 'var(--font-mono)', lineHeight: 1 }}>
            {sd(rx.sound, rx.letter.nakshatraIndex, rx.letter.pada)}
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            {t('classical.where', { nak: rx.letter.nakshatraName, pada: rx.letter.pada, rashi: rx.moonRashiName })}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            {t('syllables', { n: rx.syllableCount })}
          </div>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
            {naamkaranMotionLabel(rx.rashiMotion, lang)}
            {rx.genderAdjusted ? ` → ${t('adjustedFor', { gender: gender(rx.gender) })}` : ''}
          </div>
        </div>
      </div>

      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
        {rx.summary}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <Pill gold>{t('prescribed', { sound: sd(rx.sound, rx.letter.nakshatraIndex, rx.letter.pada) })}</Pill>
        <Pill>{t('syl', { n: rx.syllableCount })}</Pill>
        {rx.genderParity !== 'any' && (
          <Pill color="var(--teal)">{parity(rx.genderParity)} ({gender(rx.gender)})</Pill>
        )}
        {rx.genderAdjusted && (
          <Pill>{t('rashiWas', { n: rx.syllableFromRashi })}</Pill>
        )}
      </div>

      <div>
        <div className="label-caps" style={{ fontSize: '0.6rem', marginBottom: 4 }}>
          {t('classical.sameStar')}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {sameStar.map((c) => (
            <SoundChip
              key={`janma-${c.pada}`}
              sound={sd(c.sound, c.nakshatraIndex, c.pada)}
              active={pada === c.pada}
              marked={c.pada === rx.letter.pada}
              meta={c.pada === rx.letter.pada ? t('padaPrescribed', { p: c.pada }) : t('padaShort', { p: c.pada })}
              onClick={() => onPickPada(c)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export function RashiNaamBody({
  method,
  ishta,
  activeSound,
  onPick,
}: {
  method: RashiNaamMethod
  ishta: NaamkaranResult['ishta']
  activeSound: string
  onPick: (sound: string) => void
}) {
  const { t, sd, hi, lang, nm } = useNk()
  const suggestions = useMemo(
    () => stemsFor(
      { sound: method.selectedSound, syllableCount: method.syllableCount, suggestions: method.suggestions },
      ishta,
      activeSound,
      stemTag(t, 'rashi'),
    ),
    [method, ishta, activeSound, t],
  )
  const active = method.letters.find((l) => l.sound === activeSound) ?? method.letters[0]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <Card title={t('tabs.rashi')}>{method.methodNote}</Card>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.55rem' }}>
        <Card title={t('moonSign')} accent="var(--gold)">
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            {hi ? RASHI_HI[method.rashi] : method.rashiSanskrit}
          </div>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{method.rashiName}</div>
        </Card>
        <Card title={t('syllablesTitle')} accent="var(--teal)">
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{t('syllables', { n: method.syllableCount })}</div>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
            {naamkaranMotionLabel(method.rashiMotion, lang)}
            {method.genderAdjusted ? ` · ${t('rashiWasLower', { n: method.syllableFromRashi })}` : ''}
          </div>
        </Card>
        <Card title={t('defaultStart')} accent="var(--gold)">
          <div style={{ fontWeight: 600, fontSize: '1.1rem', color: 'var(--gold)' }}>
            {active?.letterDe}{hi ? '' : ` ${active?.sound ?? ''}`}
          </div>
        </Card>
      </div>
      <div>
        <div className="label-caps" style={{ fontSize: '0.6rem', marginBottom: 4 }}>
          {t('moonSignLetters')}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {method.letters.map((l) => (
            <SoundChip
              key={l.sound}
              sound={hi ? l.letterDe : `${l.letterDe} ${l.sound}`}
              active={activeSound === l.sound}
              marked={l.sound === method.selectedSound}
              meta={l.sound === method.selectedSound ? t('default') : t('option')}
              onClick={() => onPick(l.sound)}
            />
          ))}
        </div>
      </div>
      <Card title={t('stems')} accent="var(--teal)">
        {suggestions.length === 0 ? (
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            {t('searchStotra', { sound: active ? sd(active.sound) : '—', n: method.syllableCount })}
          </span>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {suggestions.map((s) => (
              <Pill key={`${s.name}-${s.syllables}`} gold>
                {nm(s.name)} · {t('sylShort', { n: s.syllables })}
              </Pill>
            ))}
          </div>
        )}
      </Card>
      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>{method.summary}</div>
    </div>
  )
}

export function RoleCard({
  role,
  activeSound,
  onPick,
  suggestions,
}: {
  role: NamedRole
  activeSound: string
  onPick: (sound: string) => void
  suggestions: NaamkaranResult['suggestions']
}) {
  const { t, sd, hi, nm } = useNk()
  const options = [
    { sound: role.sound, letterDe: role.letterDe, note: t('prescribedLower') },
    ...role.alternates,
  ]
  return (
    <Card title={role.title} accent={role.role === 'janma' ? 'var(--gold)' : 'var(--teal)'}>
      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 8 }}>{role.basis}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        <Pill gold>{role.rashiName}</Pill>
        <Pill>{t('syl', { n: role.syllableCount })}</Pill>
        {role.nakshatraName && role.pada != null && (
          <Pill>{role.nakshatraName} {t('padaShort', { p: role.pada })}</Pill>
        )}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        {options.map((o) => (
          <SoundChip
            key={`${role.role}-${o.sound}-${o.note}`}
            sound={o.letterDe ? (hi ? o.letterDe : `${o.letterDe} ${o.sound}`) : sd(o.sound)}
            active={activeSound === o.sound}
            marked={o.sound === role.sound}
            meta={o.note}
            onClick={() => onPick(o.sound)}
          />
        ))}
      </div>
      {suggestions.length === 0 ? (
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          {t('searchFor', { sound: sd(activeSound), n: role.syllableCount })}
        </div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {suggestions.map((s) => (
            <Pill key={`${role.role}-${s.name}-${s.syllables}`}>{nm(s.name)}</Pill>
          ))}
        </div>
      )}
    </Card>
  )
}

export function TwoNameBody({
  method,
  ishta,
  janmaSound,
  vyavaharaSound,
  onJanma,
  onVyavahara,
}: {
  method: TwoNameMethod
  ishta: NaamkaranResult['ishta']
  janmaSound: string | null
  vyavaharaSound: string | null
  onJanma: (sound: string) => void
  onVyavahara: (sound: string) => void
}) {
  const { t } = useNk()
  const janmaActive = janmaSound ?? method.janma?.sound ?? ''
  const vyActive = vyavaharaSound ?? method.vyavahara?.sound ?? ''
  const janmaSuggestions = useMemo(
    () => method.janma
      ? stemsFor(method.janma, ishta, janmaActive, stemTag(t, 'janma'))
      : [],
    [method.janma, ishta, janmaActive, t],
  )
  const vySuggestions = useMemo(
    () => method.vyavahara
      ? stemsFor(method.vyavahara, ishta, vyActive, stemTag(t, 'vyavahara'))
      : [],
    [method.vyavahara, ishta, vyActive, t],
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <Card title={t('tabs.twoname')}>{method.methodNote}</Card>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.65rem' }}>
        {method.janma && (
          <RoleCard
            role={method.janma}
            activeSound={janmaActive}
            onPick={onJanma}
            suggestions={janmaSuggestions}
          />
        )}
        {method.vyavahara && (
          <RoleCard
            role={method.vyavahara}
            activeSound={vyActive}
            onPick={onVyavahara}
            suggestions={vySuggestions}
          />
        )}
      </div>
    </div>
  )
}
