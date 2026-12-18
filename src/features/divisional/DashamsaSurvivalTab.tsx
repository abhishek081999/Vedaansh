'use client'
// Tab of the D10 workspace. Reads what it needs from useDashamsaWorkspace().
import { cn } from '@/lib/ui/cn'
import { vargaStyles as styles } from '@/features/divisional/varga/VargaShell'
import { TAB_ICON, Section } from './dashamsaShared'
import type { DashamsaWorkspaceState } from './useDashamsaWorkspace'
import type { DashamsaView } from './dashamsaView'

/** D10 Survival tab. */
export function DashamsaSurvivalTab({ s, r }: { s: DashamsaWorkspaceState; r: DashamsaView; analysis: NonNullable<DashamsaWorkspaceState['analysis']>; practical: NonNullable<DashamsaWorkspaceState['practical']> }) {
  const { t, tab } = s
  const { survival } = r
  return (
    <>
      {tab === 'survival' && (
        <>
          <Section Icon={TAB_ICON.survival} title={t('survivalTitle')}>
            <p className={styles.heroSub} style={{ marginBottom: '0.65rem', maxWidth: 'none' }}>
              {survival.framing}
            </p>
            <p className={styles.insightText} style={{ marginBottom: 6 }}>{survival.threeLayer}</p>
            <p className={styles.insightText} style={{ color: 'var(--text-secondary)' }}>{survival.d10VsD9}</p>
          </Section>

          <Section title={t('energyDrain')}>
            <article className={cn(
              styles.insightCard,
              survival.energyDrain.risk === 'challenging' ? styles.insightCaution
                : survival.energyDrain.risk === 'mixed' ? styles.insightHighlight
                  : styles.insightStrength,
            )} style={{ marginBottom: '0.75rem' }}>
              <h4 className={styles.insightTitle}>{survival.energyDrain.headline}</h4>
              <p className={styles.insightText}>{survival.energyDrain.bulletRule}</p>
              <p className={styles.insightText} style={{ marginTop: 6 }}>{survival.energyDrain.recoveryNote}</p>
            </article>
            <div className={styles.insightGrid}>
              {survival.energyDrain.flags.map((f) => (
                <article
                  key={f.id}
                  className={cn(
                    styles.insightCard,
                    f.matched
                      ? (f.tone === 'challenging' ? styles.insightCaution : styles.insightHighlight)
                      : styles.insightInfo,
                  )}
                >
                  <h4 className={styles.insightTitle}>
                    {f.title}
                    {f.matched
                      ? <span className={cn(styles.pill, styles.pillVg)} style={{ marginLeft: 8 }}>{t('hit')}</span>
                      : <span className={styles.pill} style={{ marginLeft: 8 }}>{t('quiet')}</span>}
                  </h4>
                  <p className={styles.insightText}>{f.detail}</p>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('helpability')}>
            <p className={styles.heroSub} style={{ marginBottom: '0.65rem', maxWidth: 'none' }}>{survival.helpability.text}</p>
            <div className={styles.insightGrid}>
              <article className={cn(styles.insightCard, styles.insightStrength)}>
                <h4 className={styles.insightTitle}>{t('goodSigns')}</h4>
                <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: 'var(--text-sm)', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                  {survival.helpability.good.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </article>
              <article className={cn(styles.insightCard, styles.insightCaution)}>
                <h4 className={styles.insightTitle}>{t('badSigns')}</h4>
                <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: 'var(--text-sm)', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                  {survival.helpability.bad.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </article>
            </div>
          </Section>

          <Section title={t('distinctions')}>
            <div className={styles.insightGrid}>
              {survival.distinctions.map((d) => (
                <article key={d.id} className={cn(styles.insightCard, d.relevant ? styles.insightHighlight : styles.insightInfo)}>
                  <h4 className={styles.insightTitle}>
                    {d.left.split('—')[0]?.trim()} vs {d.right.split('—')[0]?.trim()}
                    {d.relevant
                      ? <span className={cn(styles.pill, styles.pillVg)} style={{ marginLeft: 8 }}>{t('live')}</span>
                      : <span className={styles.pill} style={{ marginLeft: 8 }}>{t('ref')}</span>}
                  </h4>
                  <p style={{ margin: '0 0 0.35rem', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    {d.left} · {d.right}
                  </p>
                  <p className={styles.insightText}>{d.rule}</p>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('survivalFlags')}>
            <div className={styles.insightGrid}>
              {survival.extraCombos.map((combo) => (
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

          <Section title={t('partnership')}>
            <p className={styles.heroSub} style={{ marginBottom: '0.65rem', maxWidth: 'none' }}>{survival.partnership.method}</p>
            <article className={cn(styles.insightCard, survival.partnership.hardHeaded ? styles.insightCaution : styles.insightInfo)} style={{ marginBottom: '0.75rem' }}>
              <h4 className={styles.insightTitle}>{t('partnershipPosture')}</h4>
              <p className={styles.insightText}>{survival.partnership.hardHeadedNote}</p>
            </article>
            <div className={styles.insightGrid}>
              {survival.partnership.rules.map((r) => (
                <article key={r.id} className={cn(styles.insightCard, r.tone === 'challenging' ? styles.insightCaution : r.tone === 'supportive' ? styles.insightStrength : styles.insightInfo)}>
                  <h4 className={styles.insightTitle}>{r.pair}</h4>
                  <p className={styles.insightText}>{r.effect}</p>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('sunRoles')}>
            <div className={styles.insightGrid} style={{ marginBottom: '0.75rem' }}>
              {survival.sunHouseGuide.map((s) => (
                <article key={s.house} className={cn(styles.insightCard, styles.insightInfo)}>
                  <h4 className={styles.insightTitle}>{t('sunInHouse', { house: s.house })}</h4>
                  <p className={styles.insightText}>{s.role}</p>
                </article>
              ))}
            </div>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.55 }}>
              {survival.takeaways.map((t) => (
                <li key={t} style={{ marginBottom: 6 }}>{t}</li>
              ))}
            </ul>
          </Section>
        </>
      )}
    </>
  )
}
