'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/M1Reference.tsx
//  Reference tables from Chapter 2: the seven natures (which
//  nakshatras and weekday belong to each, and what they suit) and
//  the three facings of nakshatras.
// ─────────────────────────────────────────────────────────────

import {
  ABHIJIT, NAKSHATRA_MUKHA, NAKSHATRA_NATURE, VAAR_NATURE, WORK_NATURES, type Mukha,
} from '@/lib/engine/muhurtaM1/tables'
import { useM1Text } from './useM1Text'
import css from './M1.module.css'

const MUKHAS: Mukha[] = ['urdhva', 'adho', 'tiryak']
const NAKS = [...Array.from({ length: 27 }, (_, i) => i), ABHIJIT]

export function M1Reference() {
  const x = useM1Text()
  return (
    <details className={css.block}>
      <summary className={css.blockTitle}>{x.t('reference.title')}</summary>
      <div className={css.tableWrap}>
        <table className={css.table}>
          <thead>
            <tr>
              <th scope="col">{x.t('reference.nature')}</th>
              <th scope="col">{x.t('reference.nakshatras')}</th>
              <th scope="col">{x.t('reference.weekday')}</th>
              <th scope="col">{x.t('reference.uses')}</th>
            </tr>
          </thead>
          <tbody>
            {WORK_NATURES.map(n => (
              <tr key={n}>
                <th scope="row">{x.nature(n)}</th>
                <td>{NAKS.filter(i => NAKSHATRA_NATURE[i] === n).map(x.nakshatra).join(', ')}</td>
                <td>{x.lists.weekday[VAAR_NATURE.indexOf(n)]}</td>
                <td>{x.t(`natures.${n}.uses`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={css.hint}>{x.t('reference.alsoAllows')}</p>

      <h3 className={css.stripTitle}>{x.t('reference.mukhaTitle')}</h3>
      <div className={css.tableWrap}>
        <table className={css.table}>
          <tbody>
            {MUKHAS.map(m => (
              <tr key={m}>
                <th scope="row">{x.t(`names.mukha.${m}`)}</th>
                <td>{Array.from({ length: 27 }, (_, i) => i).filter(i => NAKSHATRA_MUKHA[i] === m).map(x.nakshatra).join(', ')}</td>
                <td>{x.t(`names.mukhaUses.${m}`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
