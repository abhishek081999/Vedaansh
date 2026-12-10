'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/M1Matching.tsx
//  Chapter 6 matching card: the eight kootas of bride and groom,
//  the total against 18, and the chapter's notes (Bhakoota,
//  Nadi and Gana exceptions, the star right after, name varga,
//  Stri-doora).
// ─────────────────────────────────────────────────────────────

import type { KootaRow, M1Matching as Matching } from '@/lib/engine/muhurtaM1/matching'
import { useM1Text } from './useM1Text'
import { cn } from '@/lib/ui/cn'
import css from './M1.module.css'

export function M1Matching({ data }: { data: Matching }) {
  const x = useM1Text()
  const t = (k: string, v?: Record<string, string | number>) => x.t(`matching.${k}`, v)
  const value = (r: KootaRow, v: string) => {
    switch (r.koota) {
      case 'varna': return x.t(`names.varnaRank.${v}`)
      case 'vashya': return x.t(`names.vashyaGroup.${v}`)
      case 'tara': return x.t(`names.taraResult.${v}`)
      case 'yoni': return x.t(`names.yoni.${v}`)
      case 'maitri': return x.graha(v)
      case 'gana': return x.t(`names.gana.${v}`)
      case 'bhakoota': return x.lists.sign[Number(v) - 1]
      case 'nadi': return x.t(`names.nadi.${v}`)
    }
  }
  const num = (n: number) => new Intl.NumberFormat(x.tag, { maximumFractionDigits: 1 }).format(n)

  const notes: { text: string; bad?: boolean }[] = []
  const b = data.bhakoota
  notes.push({ text: t(`bhakoota.${b.relation.replace('/', '_')}`), bad: b.dushta })
  if (b.note) notes.push({ text: t(`bhakootaNote.${b.note}`), bad: b.dushta })
  if (b.dushta && b.cancelledBy.length) {
    notes.push({ text: t('cancelled', { list: b.cancelledBy.map(c => t(`cancel.${c}`)).join(', ') }) })
  }
  if (data.nadi.same) notes.push({ text: t(data.nadi.exception ? `nadiException.${data.nadi.exception}` : 'nadiDosha'), bad: !data.nadi.exception })
  if (data.gana.cancelled) notes.push({ text: t('ganaCancelled') })
  if (data.adjacentStar) notes.push({ text: t('adjacentStar'), bad: true })
  if (data.varga) notes.push({ text: t(`varga.${data.varga.result}`), bad: data.varga.result === 'hostile' })
  else notes.push({ text: t('vargaNone') })
  notes.push({ text: t(`striDoora.${data.striDoora.grade}`, { count: data.striDoora.count }), bad: data.striDoora.grade === 'bad' })
  notes.push({ text: t(data.navamshaLordsFriendly ? 'navamshaFriendly' : 'navamshaNot') })

  return (
    <section className={cn(css.block, css.matching)} aria-labelledby="m1-matching">
      <header className={css.cardHead}>
        <h3 id="m1-matching" className={css.cardTitle}>{t('title')}</h3>
        <span className={cn(css.chip, data.pass ? css.good : css.avoid)}>
          {t('total', { total: num(data.total), max: data.max })}
        </span>
      </header>
      <p className={css.hint}>{t(data.pass ? 'pass' : 'fail', { need: 18 })}</p>
      <div className={css.tableWrap}>
        <table className={css.table}>
          <thead>
            <tr>
              <th scope="col">{t('colKoota')}</th>
              <th scope="col">{t('colBride')}</th>
              <th scope="col">{t('colGroom')}</th>
              <th scope="col">{t('colPoints')}</th>
            </tr>
          </thead>
          <tbody>
            {data.kootas.map(r => (
              <tr key={r.koota}>
                <th scope="row">{x.t(`names.koota.${r.koota}`)}</th>
                <td>{value(r, r.bride)}</td>
                <td>{value(r, r.groom)}</td>
                <td className={cn(r.points === 0 && css.cellBad)}>{num(r.points)} / {r.max}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className={css.checks}>
        {notes.map(n => <li key={n.text} className={cn(css.note, n.bad && css.noteBad)}>{n.text}</li>)}
      </ul>
      <p className={css.hint}>{t('onlyOne')}</p>
    </section>
  )
}
