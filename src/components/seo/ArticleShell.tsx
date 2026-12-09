// Reading layout for long public articles (/guides, /learn): the article column plus
// an "On this page" list. Wide screens get a sticky side column; phones get the same
// list as a fold-out placed under the intro (<ArticleToc />). The side list highlights
// the section being read (TocSpy, a small client island); everything else is server-rendered.
import type { ReactNode } from 'react'
import styles from './ArticleShell.module.css'
import { TocSpy } from './TocSpy'

export type TocItem = { id: string; label: string }

function TocList({ items }: { items: TocItem[] }) {
  return (
    <ol className={styles.tocList}>
      {items.map((it) => (
        <li key={it.id}><a href={`#${it.id}`}>{it.label}</a></li>
      ))}
    </ol>
  )
}

/** The fold-out contents list for narrow screens; hidden once the side column shows. */
export function ArticleToc({ items, label }: { items: TocItem[]; label: string }) {
  if (items.length < 3) return null
  return (
    <details className={styles.tocInline}>
      <summary>{label}</summary>
      <nav aria-label={label}><TocList items={items} /></nav>
    </details>
  )
}

export function ArticleShell({
  children,
  className,
  toc,
  tocLabel,
}: {
  children: ReactNode
  /** The article column's own class (e.g. GuideArticle `wrap`). */
  className: string
  toc?: TocItem[]
  tocLabel?: string
}) {
  const side = toc && toc.length >= 3 && tocLabel
  return (
    <div className={side ? `${styles.shell} ${styles.withToc}` : styles.shell}>
      <article className={`${className} ${styles.main}`}>{children}</article>
      {side && (
        <aside className={styles.side}>
          <nav aria-label={tocLabel} className={styles.sticky}>
            <p className={styles.tocHeading}>{tocLabel}</p>
            <TocList items={toc} />
            <TocSpy ids={toc.map((t) => t.id)} />
          </nav>
        </aside>
      )}
    </div>
  )
}
