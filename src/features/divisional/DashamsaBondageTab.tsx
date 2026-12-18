'use client'
// Tab of the D10 workspace. Reads what it needs from useDashamsaWorkspace().
import { cn } from '@/lib/ui/cn'
import { vargaStyles as styles } from '@/features/divisional/varga/VargaShell'
import { TAB_ICON, Section } from './dashamsaShared'
import type { DashamsaWorkspaceState } from './useDashamsaWorkspace'
import type { DashamsaView } from './dashamsaView'

/** D10 Bondage tab. */
export function DashamsaBondageTab({ s, r }: { s: DashamsaWorkspaceState; r: DashamsaView; analysis: NonNullable<DashamsaWorkspaceState['analysis']>; practical: NonNullable<DashamsaWorkspaceState['practical']> }) {
  const { t, tab } = s
  const { bondage } = r
  return (
    <>
      {tab === 'bondage' && (
        <>
          <Section Icon={TAB_ICON.bondage} title={t('bondageWhy')}>
            <p className={styles.heroSub} style={{ marginBottom: 0, maxWidth: 'none' }}>{bondage.framing}</p>
          </Section>

          <Section title={t('goldenOrder')}>
            <ol style={{ margin: '0 0 0.5rem', paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.55 }}>
              {bondage.goldenOrder.map((s) => (
                <li key={s} style={{ marginBottom: 6 }}>{s}</li>
              ))}
            </ol>
            <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              {t('goldenError')}
            </p>
          </Section>

          <Section title={t('layeredTitle')}>
            <div className={styles.insightGrid}>
              {bondage.layered.map((layer) => (
                <article key={layer.id} className={cn(styles.insightCard, styles.insightHighlight)}>
                  <h4 className={styles.insightTitle}>{layer.title}</h4>
                  <p style={{ margin: '0 0 0.5rem', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{layer.priority}</p>
                  <p className={styles.insightText}><strong>{t('layerHouse')}</strong> {layer.house.label} — {layer.house.text}</p>
                  <p className={styles.insightText} style={{ marginTop: 6 }}><strong>{t('layerSign')}</strong> {layer.rashi.label} — {layer.rashi.text}</p>
                  <p className={styles.insightText} style={{ marginTop: 6 }}><strong>{t('layerPlanet')}</strong> {layer.planet.label} — {layer.planet.text}</p>
                  <p className={styles.insightText} style={{ marginTop: 8 }}>{layer.synthesis}</p>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('inheritedTitle')}>
            <div className={styles.insightGrid}>
              {bondage.inherited.map((p) => (
                <article
                  key={p.id}
                  className={cn(
                    styles.insightCard,
                    p.strengthHint === 'strong'
                      ? styles.insightHighlight
                      : p.strengthHint === 'soft'
                        ? styles.insightCaution
                        : styles.insightInfo,
                  )}
                >
                  <h4 className={styles.insightTitle}>
                    {p.name}
                    <span className={styles.pill} style={{ marginLeft: 8 }}>{p.strengthHint}</span>
                  </h4>
                  <p style={{ margin: '0 0 0.35rem', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {p.source}
                  </p>
                  <p className={styles.insightText}>{p.detail}</p>
                  <p style={{ margin: '0.4rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    {p.d10House != null ? `D10 H${p.d10House} ${p.d10RashiName}` : t('notClassical')}
                    {' · '}{p.toolNote}
                  </p>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('toolsTitle')}>
            <div className={styles.insightGrid}>
              {bondage.navigationTools.map((tool) => (
                <article key={tool.planet} className={cn(styles.insightCard, tool.active ? styles.insightHighlight : styles.insightInfo)}>
                  <h4 className={styles.insightTitle}>
                    {tool.planet}
                    {tool.active
                      ? <span className={cn(styles.pill, styles.pillVg)} style={{ marginLeft: 8 }}>{t('strong')}</span>
                      : <span className={styles.pill} style={{ marginLeft: 8 }}>{t('quiet')}</span>}
                  </h4>
                  <p className={styles.insightText}>{tool.how}</p>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('principlesTitle')}>
            <ul style={{ margin: '0 0 0.85rem', paddingLeft: '1.1rem', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.55 }}>
              {bondage.principles.map((p) => (
                <li key={p} style={{ marginBottom: 6 }}>{p}</li>
              ))}
            </ul>
            <article className={cn(styles.insightCard, styles.insightInfo)}>
              <h4 className={styles.insightTitle}>{t('homework')}</h4>
              <p className={styles.insightText}>{bondage.homework}</p>
            </article>
          </Section>
        </>
      )}
    </>
  )
}
