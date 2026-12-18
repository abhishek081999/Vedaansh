'use client'
// Tab of the D10 workspace. Reads what it needs from useDashamsaWorkspace().
import { cn } from '@/lib/ui/cn'
import { vargaStyles as styles, insightClass, toneClass } from '@/features/divisional/varga/VargaShell'
import { TAB_ICON, Section } from './dashamsaShared'
import type { DashamsaWorkspaceState } from './useDashamsaWorkspace'
import type { DashamsaView } from './dashamsaView'

/** D10 Karma tab. */
export function DashamsaKarmaTab({ s, r }: { s: DashamsaWorkspaceState; r: DashamsaView; analysis: NonNullable<DashamsaWorkspaceState['analysis']>; practical: NonNullable<DashamsaWorkspaceState['practical']> }) {
  const { t, tab } = s
  const { karma } = r
  return (
    <>
      {tab === 'karma' && (
        <>
          <Section Icon={TAB_ICON.karma} title={t('karmaWhy')}>
            <p className={styles.heroSub} style={{ marginBottom: 0, maxWidth: 'none' }}>{karma.whyToday}</p>
          </Section>

          <Section title={t('karmaBonds')}>
            <article className={cn(styles.insightCard, styles.insightHighlight)}>
              <h4 className={styles.insightTitle}>
                {t('matchSign', { name: karma.bonds.d10LagnaName })}
              </h4>
              <p className={styles.insightText}>{karma.bonds.text}</p>
              <p className={styles.insightText} style={{ marginTop: 8 }}>
                {t('occupantsLine', { occupants: karma.bonds.occupants.join(', ') || '—', lord: karma.bonds.lagnaLordName, house: karma.bonds.lagnaLordHouse })}
              </p>
              <p style={{ margin: '0.5rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                {karma.bonds.mutualTip}
              </p>
            </article>
          </Section>

          <Section title={t('secondHouse')}>
            <article className={cn(styles.insightCard, styles.insightInfo)}>
              <h4 className={styles.insightTitle}>
                {t('familyVani')}
                {karma.secondHouse.speechBased && <span className={cn(styles.pill, styles.pillVg)} style={{ marginLeft: 8 }}>{t('speechLed')}</span>}
                {karma.secondHouse.lineageLink && <span className={cn(styles.pill, styles.pillPk)} style={{ marginLeft: 6 }}>{t('lineage')}</span>}
              </h4>
              <p className={styles.insightText}>{karma.secondHouse.text}</p>
              <ul style={{ margin: '0.6rem 0 0', paddingLeft: '1.1rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {karma.secondHouse.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </article>
          </Section>

          <Section title={t('moonMind')}>
            <p className={styles.heroSub} style={{ marginBottom: '0.75rem' }}>
              {t('moonMindIntro', { name: karma.moonMind.moonAscName })}
            </p>
            <div className={styles.insightGrid}>
              <article className={cn(styles.insightCard, styles.insightHighlight)}>
                <h4 className={styles.insightTitle}>{t('sukhaSought')}</h4>
                <p className={styles.insightText}>{karma.moonMind.sukhNote}</p>
                <p style={{ margin: '0.4rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  {karma.moonMind.sukhOccupants.join(' · ') || t('empty')}
                </p>
              </article>
              <article className={cn(styles.insightCard, styles.insightCaution)}>
                <h4 className={styles.insightTitle}>{t('bulbShadow')}</h4>
                <p className={styles.insightText}>{karma.moonMind.twelfthNote}</p>
                <p style={{ margin: '0.4rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  {karma.moonMind.twelfthOccupants.join(' · ') || t('empty')}
                </p>
              </article>
              <article className={cn(styles.insightCard, karma.moonMind.fireInitiative ? styles.insightHighlight : styles.insightInfo)}>
                <h4 className={styles.insightTitle}>{t('fireInitiative')}</h4>
                <p className={styles.insightText}>{karma.moonMind.fireNote}</p>
              </article>
            </div>
          </Section>

          <Section title={t('verticals')}>
            <p className={styles.heroSub} style={{ marginBottom: '0.85rem' }}>
              {t('verticalsIntro')}
            </p>
            <div className={styles.insightGrid}>
              {karma.verticals.map((v) => (
                <article key={v.id} className={cn(styles.insightCard, styles.insightHighlight)}>
                  <h4 className={styles.insightTitle}>
                    {v.label} / {v.labelSa}
                    <span style={{ fontWeight: 500, color: 'var(--text-muted)', marginLeft: 6 }}>
                      {t('rises', { name: v.ascName })}
                    </span>
                  </h4>
                  <p className={styles.insightText}>{v.meaning}</p>
                  <p className={styles.insightText} style={{ marginTop: 6 }}>{v.summary}</p>
                  <div style={{ marginTop: 8, fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                    {v.houseNotes.map((h) => (
                      <div key={h.house}>H{h.house}: {h.occupants} — {h.note}</div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('desireFear')}>
            <div className={styles.insightGrid}>
              <article className={cn(styles.insightCard, styles.insightHighlight)}>
                <h4 className={styles.insightTitle}>{t('desiredKarma')}</h4>
                <p className={styles.insightText}>{karma.desireFear.desire.text}</p>
                <p className={styles.insightText} style={{ marginTop: 6 }}>{karma.desireFear.desire.lordNote}</p>
                <p style={{ margin: '0.4rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  {karma.desireFear.desire.occupants.join(' · ') || t('empty')}
                </p>
              </article>
              <article className={cn(styles.insightCard, styles.insightCaution)}>
                <h4 className={styles.insightTitle}>{t('fearedKarma')}</h4>
                <p className={styles.insightText}>{karma.desireFear.fear.text}</p>
                <p className={styles.insightText} style={{ marginTop: 6 }}>{karma.desireFear.fear.lordNote}</p>
                <p style={{ margin: '0.4rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  {karma.desireFear.fear.occupants.join(' · ') || t('empty')}
                </p>
              </article>
              <article className={cn(styles.insightCard, styles.insightInfo)}>
                <h4 className={styles.insightTitle}>{t('prarabdha')}</h4>
                <p className={styles.insightText}>{karma.desireFear.prarabdha.text}</p>
                <p className={styles.insightText} style={{ marginTop: 6 }}>{karma.desireFear.prarabdha.lordNote}</p>
                <p style={{ margin: '0.4rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  {karma.desireFear.prarabdha.occupants.join(' · ') || t('empty')}
                </p>
              </article>
            </div>
          </Section>

          <Section title={t('recognition')}>
            <article className={cn(styles.insightCard, insightClass(karma.recognition.tone === 'supportive' ? 'strength' : karma.recognition.tone === 'challenging' ? 'caution' : 'info'))}>
              <h4 className={styles.insightTitle}>
                {karma.recognition.headline}
                <span className={cn(styles.pill, toneClass(karma.recognition.tone))} style={{ marginLeft: 8 }}>
                  {karma.recognition.score}%
                </span>
              </h4>
              <p className={styles.insightText}>{karma.recognition.text}</p>
            </article>
            <div className={styles.insightGrid} style={{ marginTop: '0.75rem' }}>
              {karma.recognition.factors.map((f) => (
                <article key={f.id} className={cn(styles.insightCard, f.ok ? styles.insightStrength : styles.insightCaution)}>
                  <h4 className={styles.insightTitle}>{f.label}</h4>
                  <p className={styles.insightText}>{f.detail}</p>
                </article>
              ))}
            </div>
            {karma.recognition.thanklessNotes.length > 0 && (
              <ul style={{ margin: '0.85rem 0 0', paddingLeft: '1.1rem', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                {karma.recognition.thanklessNotes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
          </Section>

          <Section title={t('takeaways')}>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.55 }}>
              {karma.takeaways.map((t) => (
                <li key={t} style={{ marginBottom: 6 }}>{t}</li>
              ))}
            </ul>
          </Section>
        </>
      )}
    </>
  )
}
