'use client'
// Jaimini panel → Info tab: static explainer of the Jaimini method.
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/ui/cn'
import css from './JaiminiInfoTab.module.css'

type Row = { label: string; val: string | number }

function RefTable({ rows, gold }: { rows: Row[]; gold?: boolean }) {
  return (
    <table className={css.table}>
      <tbody>
        {rows.map((item, idx) => (
          <tr key={idx} className={css.row}>
            <td className={cn(css.cell, css.bold)}>{item.label}</td>
            <td className={cn(css.value, gold && css.valueGold)}>{item.val}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function JaiminiInfoTab({ isMobile }: { isMobile: boolean }) {
  const t = useTranslations('jaimini')
  const grid = cn(css.grid, isMobile && css.gridMobile)
  return (
    <div className={cn('scrollbar-hide', css.root)}>

      {/* Header Title for the section */}
      <div className={css.titleBar}>
        <h2 className={css.title}>{t('info.title')}</h2>
      </div>

      <div className={grid}>

        {/* Planet's Dignity Strength */}
        <div className={cn('card-glass', css.card, css.tGold)}>
          <div className={css.cardHead}>
            {t('info.dignityTitle')}
          </div>
          <RefTable gold rows={[
            { label: t('info.exalted'), val: 60 },
            { label: t('info.moolatrikona'), val: 45 },
            { label: t('info.own'), val: 30 },
            { label: t('info.friendly'), val: 22.5 },
            { label: t('info.neutral'), val: 15 },
            { label: t('info.enemy'), val: 7.5 },
            { label: t('info.debilitated'), val: 3.75 },
          ]} />
        </div>

        {/* Chara Karaka Strength */}
        <div className={cn('card-glass', css.card, css.tTeal)}>
          <div className={css.cardHead}>
            {t('info.karakaTitle')}
          </div>
          <RefTable rows={[
            { label: t('info.atma'), val: 60 },
            { label: t('info.amatya'), val: 45 },
            { label: t('info.bhratru'), val: 30 },
            { label: t('info.matru'), val: 22.5 },
            { label: t('info.putra'), val: 15 },
            { label: t('info.gnati'), val: 7.5 },
            { label: t('info.dara'), val: 3.75 },
          ]} />
        </div>

        {/* Sign & House Strength Combined */}
        <div className={cn('card-glass', css.card, css.tIndigo)}>
          <div className={css.cardHead}>
            {t('info.signTitle')}
          </div>
          <table className={css.table}>
            <tbody>
              {[
                { label: t('info.dual'), val: '60', desc: t('info.dualDesc') },
                { label: t('info.fixed'), val: '30', desc: t('info.fixedDesc') },
                { label: t('info.movable'), val: '15', desc: t('info.movableDesc') }
              ].map((item, idx) => (
                <tr key={idx} className={css.row}>
                  <td className={css.cell}>
                    <div className={css.bold}>{item.label}</div>
                    <div className={css.desc}>{item.desc}</div>
                  </td>
                  <td className={css.value}>{item.val}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className={css.subHead}>
            {t('info.houseTitle')}
          </div>
          <RefTable rows={[
            { label: t('info.kendra'), val: 60 },
            { label: t('info.panapara'), val: 30 },
            { label: t('info.apoklima'), val: 15 },
          ]} />
        </div>

        {/* Occupancy & Aspect Strength Combined */}
        <div className={cn('card-glass', css.card, css.tCombust)}>
          <div className={css.cardHead}>
            {t('info.countTitle')}
          </div>
          <RefTable rows={[
            { label: t('info.onePlanet'), val: t('info.units60') },
            { label: t('info.twoPlanets'), val: t('info.units75') },
            { label: t('info.threePlanets'), val: t('info.units90') },
            { label: t('info.morePlanets'), val: t('info.evenHigher') },
          ]} />

          <div className={css.subHead}>
            {t('info.aspectTitle')}
          </div>
          <div className={css.aspects}>
            {[
              { label: t('info.jupiterAspect'), val: t('info.plus60') },
              { label: t('info.mercuryAspect'), val: t('info.plus60') },
              { label: t('info.lordAspect'), val: t('info.plus60') }
            ].map((item, idx) => (
              <div key={idx} className={css.aspect}>
                <span className={css.bold}>{item.label}</span>
                <span className={css.accent}>{item.val}</span>
              </div>
            ))}
            <div className={css.synergy}>
              <div className={css.synergyLabel}>{t('info.maxSynergy')}</div>
              <div className={css.synergyValue}>{t('info.units180')}</div>
              <div className={css.synergyNote}>{t('info.veryPowerful')}</div>
            </div>
          </div>
        </div>

      </div>

      {/* Bonus Strength Logic Section */}
      <div className={grid}>

        {/* Odd Sign Logic */}
        <div className={cn('card-glass', css.logic, css.tGold)}>
          <div className={css.watermark}></div>
          <h3 className={css.logicTitle}>
            {t('info.oddTitle')}
          </h3>
          <div className={css.stack}>
            <div className={css.body}>
              {t('info.oddBody')}
            </div>
            <div className={css.reason}>
              <div className={css.reasonLabel}>{t('info.reason')}</div>
              <div className={css.reasonText}>
                {t('info.oddReason')}
              </div>
            </div>
          </div>
        </div>

        {/* Kartari Logic */}
        <div className={cn('card-glass', css.logic, css.tTeal)}>
          <div className={css.watermark}>✂️</div>
          <h3 className={css.logicTitle}>
            {t('info.kartariTitle')}
          </h3>
          <div className={cn(css.stack, css.stackLoose)}>
            <div className={css.body}>
              {t('info.kartariBody')}
            </div>

            <div className={css.bonus}>
              <span className={css.bonusLabel}>{t('info.oddKartari')}</span>
              <span className={css.bonusValue}>{t('info.bonus60')}</span>
            </div>

            <div className={css.pair}>
              <div className={css.side}>
                <div className={cn(css.sideLabel, css.teal)}>{t('info.positive')}</div>
                <div className={css.sideText}>{t('info.positiveBody')}</div>
              </div>
              <div className={css.side}>
                <div className={cn(css.sideLabel, css.combust)}>{t('info.negative')}</div>
                <div className={css.sideText}>{t('info.negativeBody')}</div>
              </div>
            </div>

            <div className={css.foot}>
              {t('info.kartariFoot')}
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
