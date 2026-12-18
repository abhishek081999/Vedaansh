'use client'
// Section of the Moon panel. Reads what it needs from useMoonKalasManas().
import { Card, Label } from './moonKalasShared'
import type { MoonKalasManasState } from './useMoonKalasManas'
import type { MoonKalasView } from './moonKalasView'

/** Foundations sub-tab (Gold+). */
export function MoonFoundationsSection({ s, r, data }: { s: MoonKalasManasState; r: MoonKalasView; data: NonNullable<MoonKalasManasState['data']> }) {
  const { sub, t, showFull } = s
  const { possessionTitle, pakshaWord } = r
  return (
    <>
      {showFull && sub === 'foundations' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <Card>
            <Label>{t('basicInfo')}</Label>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '0.45rem',
              fontSize: 'var(--text-xs)',
            }}>
              {([
                [t('ownSign'), data.basicInfo.ownSign],
                [t('exaltation'), data.basicInfo.exaltation],
                [t('debilitation'), data.basicInfo.debilitation],
                [t('transit'), data.basicInfo.transitPerSign],
                [t('nakshatras'), data.basicInfo.nakshatrasOwned],
              ] as const).map(([k, v]) => (
                <div key={k} style={{ padding: '0.4rem 0.5rem', background: 'var(--surface-3)', borderRadius: 'var(--r-sm)' }}>
                  <div style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, letterSpacing: 0, textTransform: 'none', color: 'var(--text-muted)' }}>{k}</div>
                  <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>{v}</div>
                </div>
              ))}
            </div>
            {(data.moon.nearExaltPeak || data.moon.nearDebilPeak) && (
              <p style={{ margin: '0.55rem 0 0', fontSize: 'var(--text-2xs)', color: data.moon.nearExaltPeak ? 'var(--teal)' : 'var(--rose)' }}>
                {data.moon.nearExaltPeak
                  ? t('nearExalt', { deg: data.moon.degreeInSign.toFixed(1) })
                  : t('nearDebil', { deg: data.moon.degreeInSign.toFixed(1) })}
              </p>
            )}
          </Card>

          <Card>
            <Label>{t('moonSig')}</Label>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
              gap: '0.5rem',
            }}>
              {data.significations.map(g => (
                <div key={g.category} style={{ padding: '0.5rem 0.55rem', background: 'var(--surface-3)', borderRadius: 'var(--r-sm)' }}>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-xs)', color: 'var(--text-gold)', marginBottom: 4 }}>{g.category}</div>
                  <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    {g.items.join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <Label>{t('howAccumulate')}</Label>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              <li>{t('acc1')}</li>
              <li>{t('acc2a')}<strong style={{ color: 'var(--text-primary)' }}>{t('acc2b')}</strong>{t('acc2c')}</li>
              <li>{t('acc3a')}<strong style={{ color: 'var(--text-primary)' }}>{t('acc3b')}</strong>{t('acc3c')}</li>
              <li>{t('acc4')}</li>
              <li>{t('acc5')}</li>
            </ul>
            <p style={{ margin: '0.55rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-primary)' }}>
              {t('thisChart', { tithi: data.tithiName, paksha: pakshaWord, title: possessionTitle })}
            </p>
          </Card>

          <Card>
            <Label>{t('pakshaDet')}</Label>
            <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {t('pakshaDetText', { n: data.housesFromSun })}
            </p>
          </Card>

          {data.vedicQuotes.map(q => (
            <Card key={q.source}>
              <Label>{q.source}</Label>
              <p style={{
                margin: 0,
                fontSize: 'var(--text-sm)',
                color: 'var(--text-gold)',
                lineHeight: 1.55,
                fontFamily: 'var(--font-display)',
              }}>
                {q.sanskrit}
              </p>
              <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.1rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {q.points.map(p => <li key={p}>{p}</li>)}
              </ul>
            </Card>
          ))}

          <Card>
            <Label>{t('teachingQuotes')}</Label>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              {data.teachingQuotes.map(q => <li key={q}>{q}</li>)}
            </ul>
          </Card>
        </div>
      )}
    </>
  )
}
