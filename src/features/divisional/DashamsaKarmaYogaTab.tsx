'use client'
// Tab of the D10 workspace. Reads what it needs from useDashamsaWorkspace().
import { cn } from '@/lib/ui/cn'
import { vargaStyles as styles, toneClass } from '@/features/divisional/varga/VargaShell'
import { TAB_ICON, Section } from './dashamsaShared'
import type { DashamsaWorkspaceState } from './useDashamsaWorkspace'
import type { DashamsaView } from './dashamsaView'

/** D10 KarmaYoga tab. */
export function DashamsaKarmaYogaTab({ s, r }: { s: DashamsaWorkspaceState; r: DashamsaView; analysis: NonNullable<DashamsaWorkspaceState['analysis']>; practical: NonNullable<DashamsaWorkspaceState['practical']> }) {
  const { t, c, tab } = s
  const { karmaYoga } = r
  return (
    <>
      {tab === 'karmaYoga' && (
        <>
          <Section Icon={TAB_ICON.karmaYoga} title={t('gitaTitle')}>
            <p className={styles.leadText}>
              {karmaYoga.framing}
            </p>
            <article className={cn(
              styles.insightCard,
              karmaYoga.sync.status === 'synced' || karmaYoga.sync.status === 'element-bridge'
                ? styles.insightStrength
                : karmaYoga.sync.status === 'soft-link'
                  ? styles.insightHighlight
                  : karmaYoga.sync.status === 'strain'
                    ? styles.insightCaution
                    : styles.insightCaution,
            )}>
              <h4 className={styles.insightTitle}>
                {t('lagnaSync')}
                <span
                  className={cn(
                    styles.pill,
                    karmaYoga.sync.status === 'synced' || karmaYoga.sync.status === 'element-bridge'
                      ? styles.pillVg
                      : undefined,
                  )}
                  style={{ marginLeft: 8 }}
                >
                  {karmaYoga.sync.statusLabel}
                </span>
              </h4>
              <p className={styles.insightText} style={{ fontWeight: 600, marginTop: 4 }}>
                {karmaYoga.sync.headline}
              </p>
              <p className={styles.insightText} style={{ marginTop: 6 }}>
                D1 {karmaYoga.sync.d1LagnaName} · D10 {karmaYoga.sync.d10LagnaName}
              </p>
              <p className={styles.insightText} style={{ marginTop: 8 }}>{karmaYoga.sync.text}</p>
              <p className={styles.insightText} style={{ marginTop: 10, color: 'var(--text-secondary)' }}>
                {karmaYoga.sync.d1Role}
              </p>
              <p className={styles.insightText} style={{ marginTop: 6, color: 'var(--text-secondary)' }}>
                {karmaYoga.sync.d10Role}
              </p>
              <p className={styles.insightText} style={{ marginTop: 10 }}>
                <strong style={{ fontWeight: 600 }}>{t('howToBridge')}</strong> {karmaYoga.sync.bridge}
              </p>
              <ul style={{ margin: '0.65rem 0 0', paddingLeft: '1.1rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                {karmaYoga.sync.recharge.map((r) => (
                  <li key={r} style={{ marginBottom: 4 }}>{r}</li>
                ))}
              </ul>
              <p className={styles.insightText} style={{ marginTop: 10, fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                {karmaYoga.sync.counsel}
              </p>
            </article>
          </Section>

          <Section title={t('dashaHouseEvents')}>
            {karmaYoga.dashaEvents.length === 0 ? (
              <p className={styles.heroSub}>{t('noDashaOverlay')}</p>
            ) : (
              <div className={styles.insightGrid}>
                {karmaYoga.dashaEvents.map((e) => (
                  <article key={`${e.levelLabel}-${e.lordName}`} className={cn(styles.insightCard, toneClass(e.tone) === styles.toneChallenging ? styles.insightCaution : styles.insightInfo)}>
                    <h4 className={styles.insightTitle}>
                      {e.levelLabel} · {e.lordName}
                      {e.d10House != null && (
                        <span className={styles.pill} style={{ marginLeft: 8 }}>H{e.d10House}</span>
                      )}
                    </h4>
                    <p className={styles.insightText}>{e.event}</p>
                    {e.pathHint && (
                      <p style={{ margin: '0.45rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                        {e.pathHint}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </Section>

          <Section title={t('crisisMode')}>
            <article className={cn(styles.insightCard, karmaYoga.crisisMode.active ? styles.insightCaution : styles.insightInfo)}>
              <h4 className={styles.insightTitle}>{karmaYoga.crisisMode.headline}</h4>
              <p className={styles.insightText}>{karmaYoga.crisisMode.acceptanceRule}</p>
              <p className={styles.insightText} style={{ marginTop: 8 }}><strong>{t('jnana')}</strong> {karmaYoga.crisisMode.jnanaPath}</p>
              <p className={styles.insightText} style={{ marginTop: 6 }}><strong>{t('bhaktiKarma')}</strong> {karmaYoga.crisisMode.bhaktiPath}</p>
            </article>
          </Section>

          <Section title={t('panchaRemedies')}>
            <div className={styles.insightGrid}>
              {karmaYoga.triads.map((triad) => (
                <article key={triad.id} className={cn(styles.insightCard, triad.active ? styles.insightHighlight : styles.insightInfo)}>
                  <h4 className={styles.insightTitle}>
                    {triad.houses} · {triad.element}
                    {triad.active
                      ? <span className={cn(styles.pill, styles.pillVg)} style={{ marginLeft: 8 }}>{t('active')}</span>
                      : <span className={styles.pill} style={{ marginLeft: 8 }}>{t('quiet')}</span>}
                  </h4>
                  <p style={{ margin: '0 0 0.35rem', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    {triad.signs}
                  </p>
                  <p className={styles.insightText}>{triad.remedy}</p>
                  <p style={{ margin: '0.4rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>{triad.reason}</p>
                </article>
              ))}
            </div>
          </Section>

          <Section title={t('planetCorruption')}>
            {karmaYoga.corruption.length === 0 ? (
              <p className={styles.heroSub}>{t('noCorruption')}</p>
            ) : (
              <div className={styles.insightGrid}>
                {karmaYoga.corruption.map((c) => (
                  <article key={c.id} className={cn(styles.insightCard, styles.insightCaution)}>
                    <h4 className={styles.insightTitle}>{c.name}</h4>
                    <p className={styles.insightText}>
                      D1 {c.d1Dignity} → D9 {c.d9Dignity}
                    </p>
                    <p className={styles.insightText} style={{ marginTop: 6 }}>{c.d10Note}</p>
                  </article>
                ))}
              </div>
            )}
          </Section>

          <Section title={t('oilField')}>
            <article className={cn(styles.insightCard, styles.insightInfo)} style={{ marginBottom: '0.75rem' }}>
              <h4 className={styles.insightTitle}>{t('energyDrainRecharge')}</h4>
              <p className={styles.insightText}>{karmaYoga.oilField}</p>
            </article>
            <ul style={{ margin: '0 0 0.85rem', paddingLeft: '1.1rem', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.55 }}>
              {karmaYoga.multiChart.map((n) => (
                <li key={n} style={{ marginBottom: 6 }}>{n}</li>
              ))}
            </ul>
            <ol style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.55 }}>
              {karmaYoga.ethics.map((e) => (
                <li key={e} style={{ marginBottom: 6 }}>{e}</li>
              ))}
            </ol>
          </Section>
        </>
      )}
    </>
  )
}
