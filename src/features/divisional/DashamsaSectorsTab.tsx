'use client'
// Tab of the D10 workspace. Reads what it needs from useDashamsaWorkspace().
import { cn } from '@/lib/ui/cn'
import { vargaStyles as styles } from '@/features/divisional/varga/VargaShell'
import { TAB_ICON, Section } from './dashamsaShared'
import type { DashamsaWorkspaceState } from './useDashamsaWorkspace'
import type { DashamsaView } from './dashamsaView'

/** D10 Sectors tab. */
export function DashamsaSectorsTab({ s, r }: { s: DashamsaWorkspaceState; r: DashamsaView; analysis: NonNullable<DashamsaWorkspaceState['analysis']>; practical: NonNullable<DashamsaWorkspaceState['practical']> }) {
  const { t, tab } = s
  const { sectors } = r
  return (
    <>
      {tab === 'sectors' && (
        <>
          <Section Icon={TAB_ICON.sectors} title={t('threeLayer')}>
            <p className={styles.heroSub} style={{ marginBottom: '0.5rem', maxWidth: 'none' }}>{sectors.method}</p>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              {sectors.houseFlavorNotes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </Section>

          <Section title={t('primarySector')}>
            <article className={cn(styles.insightCard, styles.insightHighlight)}>
              <h4 className={styles.insightTitle}>
                {sectors.lagnaSector.name} · {sectors.lagnaSector.headline}
              </h4>
              <p className={styles.insightText}>{sectors.lagnaSector.flavor}</p>
              <p style={{ margin: '0.5rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                {sectors.lagnaSector.industries.join(' · ')}
              </p>
              {sectors.lagnaSector.caution && (
                <p style={{ margin: '0.5rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  {t('caution', { text: sectors.lagnaSector.caution })}
                </p>
              )}
            </article>
          </Section>

          <Section title={t('activeFlavors')}>
            <div className={styles.insightGrid}>
              {sectors.hits.map((h) => (
                <article key={`${h.role}-${h.rashi}`} className={cn(styles.insightCard, styles.insightInfo)}>
                  <h4 className={styles.insightTitle}>
                    {h.name}
                    <span style={{ fontWeight: 500, color: 'var(--text-muted)', marginLeft: 6 }}>{h.role}</span>
                  </h4>
                  <p className={styles.insightText}>{h.sector.headline}</p>
                  <p className={styles.insightText} style={{ marginTop: 6 }}>{h.sector.flavor}</p>
                  <p style={{ margin: '0.4rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                    {h.sector.industries.slice(0, 4).join(' · ')}
                  </p>
                  {h.planetNames.length > 0 && (
                    <p style={{ margin: '0.35rem 0 0', fontSize: 'var(--text-2xs)', fontWeight: 600 }}>
                      {h.planetNames.join(', ')}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('careerCombos')}>
            <div className={styles.insightGrid}>
              {sectors.combos.map((combo) => (
                <article key={combo.id} className={cn(styles.insightCard, combo.matched ? styles.insightHighlight : styles.insightInfo)}>
                  <h4 className={styles.insightTitle}>
                    {combo.title}
                    {combo.matched
                      ? <span className={cn(styles.pill, styles.pillVg)} style={{ marginLeft: 8 }}>{t('hit')}</span>
                      : <span className={styles.pill} style={{ marginLeft: 8 }}>{t('quiet')}</span>}
                  </h4>
                  <p className={styles.insightText}>{combo.detail}</p>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('energyNotes')}>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.55 }}>
              {sectors.energyNotes.map((n) => (
                <li key={n} style={{ marginBottom: 6 }}>{n}</li>
              ))}
            </ul>
          </Section>
        </>
      )}
    </>
  )
}
