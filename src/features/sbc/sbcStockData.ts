// SBC stock panel: props, tabs, planet sectors and the nakshatra / hora / weekday / strategy tables.

import type { SBCAnalysisExtended } from '@/lib/engine/sarvatobhadra'
import { NAKSHATRA_HI } from '@/i18n/jyotish'
import { HORA_GUIDE_HI, JUPITER_SIGN_HI, NAK_TRADING_HI, PLANET_SECTORS_HI, PORTFOLIO_HI, STRATEGIES_HI, WEEKDAY_PLAN_HI } from '@/features/sbc/sbc/stockHi'

// ── Types ──────────────────────────────────────────────────────
export interface TithiInfo {
  paksha: 'shukla' | 'krishna'
  name:   string
  type:   string
  quality: string
  num:    number
}

export interface TransitGraha {
  id:          string
  lonSidereal: number
  isRetro?:    boolean
}

export interface Props {
  pulse?:       { score: number; trend: string; bullish: string[]; bearish: string[] } | null
  tithi?:       TithiInfo | null
  transitDate:  string
  transitRaw:   TransitGraha[]
  analysis?:    SBCAnalysisExtended | null
}

// ── Constants ─────────────────────────────────────────────────

export const PLANET_COLOR: Record<string, string> = {
  Su: '#f59e0b', Mo: '#e2e8f0', Ma: '#ef4444', Me: '#22c55e',
  Ju: '#DAA520', Ve: '#ec4899', Sa: '#94a3b8', Ra: '#7c3aed', Ke: '#a78bfa',
}

export type StockTabId = 'signal' | 'sectors' | 'daily' | 'nakshatras' | 'hora' | 'strategies' | 'portfolio'

export const STOCK_TABS: { id: StockTabId; icon: string }[] = [
  { id: 'signal',     icon: '' },
  { id: 'sectors',    icon: '' },
  { id: 'daily',      icon: '' },
  { id: 'nakshatras', icon: '' },
  { id: 'hora',       icon: '' },
  { id: 'strategies', icon: '' },
  { id: 'portfolio',  icon: '' },
]

export interface PlanetSector {
  id:      string
  symbol:  string
  name:    string
  sectors: string
  stocks:  string
  color:   string
}

export const PLANET_SECTORS: PlanetSector[] = [
  { id:'Su', symbol:'☀', name:'Sun',     sectors:'Government · PSU · Power',          stocks:'ONGC, NTPC, Coal India, BHEL, BEL',        color:'#f59e0b' },
  { id:'Mo', symbol:'', name:'Moon',   sectors:'FMCG · Retail · Consumer',           stocks:'HUL, ITC, DMART, Dabur, Britannia',         color:'#e2e8f0' },
  { id:'Ma', symbol:'♂', name:'Mars',   sectors:'Real Estate · Defence · Steel',      stocks:'DLF, HAL, Tata Steel, GAIL, BEL',           color:'#ef4444' },
  { id:'Me', symbol:'☿', name:'Mercury',sectors:'IT · Telecom · Banking',             stocks:'TCS, Infosys, HDFC, Airtel, Wipro',         color:'#22c55e' },
  { id:'Ju', symbol:'♃', name:'Jupiter',sectors:'Finance · Pharma · Education',       stocks:'Bajaj Finance, Sun Pharma, Dr Reddy, Cipla', color:'#DAA520' },
  { id:'Ve', symbol:'♀', name:'Venus',  sectors:'Auto · Luxury · Entertainment',      stocks:'Maruti, Titan, Hero Moto, PVR, Tata Motors', color:'#ec4899' },
  { id:'Sa', symbol:'♄', name:'Saturn', sectors:'Infrastructure · Mining · Metals',   stocks:'L&T, Hindalco, SAIL, JSW Steel, Adani Ports',color:'#94a3b8' },
  { id:'Ra', symbol:'☊', name:'Rahu',   sectors:'New-age Tech · Foreign · Crypto',    stocks:'Zomato, Adani Group, Paytm, Info Edge',     color:'#7c3aed' },
  { id:'Ke', symbol:'☋', name:'Ketu',   sectors:'Spiritual · Old Economy · Pharma',   stocks:'ITC, Coal India, Divis Labs',               color:'#a78bfa' },
]

export interface NakGuide {
  nak: string; lord: string; effect: string; action: string; stocks: string; color: string
}

export const NAK_TRADING: NakGuide[] = [
  { nak:'Ashwini',           lord:'Ke', effect:'Sudden moves · Fast reversals',    action:'Watch carefully · Scalp only', stocks:'Pharma/Old Economy', color:'#a78bfa' },
  { nak:'Bharani',           lord:'Ve', effect:'Luxury & Auto UP · Stable trend',  action:'BUY Venus stocks',             stocks:'Maruti, Titan, PVR', color:'#ec4899' },
  { nak:'Krittika',          lord:'Su', effect:'PSU/Govt stocks UP',               action:'BUY Sun sectors',              stocks:'ONGC, NTPC, BHEL',   color:'#f59e0b' },
  { nak:'Rohini',            lord:'Mo', effect:'FMCG/Consumer very strong',        action:'STRONG BUY Moon stocks',       stocks:'HUL, ITC, DMART',    color:'#e2e8f0' },
  { nak:'Mrigashira',        lord:'Ma', effect:'Energy/Steel UP · Volatile',       action:'BUY Mars sectors',             stocks:'Tata Steel, GAIL',   color:'#ef4444' },
  { nak:'Ardra',             lord:'Ra', effect:'Volatile · Tech spikes',           action:'CAUTION · Wait for trend',     stocks:'IT/New-age',         color:'#7c3aed' },
  { nak:'Punarvasu',         lord:'Ju', effect:'Finance/Pharma UP · Recovery',     action:'BUY Jupiter stocks',           stocks:'Bajaj Finance, Cipla',color:'#DAA520' },
  { nak:'Pushya',            lord:'Sa', effect:'Best nakshatra · Steady gains',    action:'MAXIMUM BUY',                  stocks:'L&T, all large-caps', color:'#94a3b8' },
  { nak:'Ashlesha',          lord:'Me', effect:'IT UP but deceptive moves',        action:'BUY IT cautiously',            stocks:'TCS, Infosys',       color:'#22c55e' },
  { nak:'Magha',             lord:'Ke', effect:'Risk of a sudden fall',   action:'REDUCE positions',             stocks:'Avoid new entries',  color:'#a78bfa' },
  { nak:'Purva Phalguni',    lord:'Ve', effect:'Entertainment/Auto UP',            action:'BUY Venus stocks',             stocks:'PVR, Titan, Maruti', color:'#ec4899' },
  { nak:'Uttara Phalguni',   lord:'Su', effect:'Govt/Leadership stocks UP',        action:'BUY Sun sectors',              stocks:'ONGC, PSU banks',    color:'#f59e0b' },
  { nak:'Hasta',             lord:'Mo', effect:'Consumer/FMCG UP · Media',         action:'BUY Moon stocks',              stocks:'HUL, Zee, DMART',    color:'#e2e8f0' },
  { nak:'Chitra',            lord:'Ma', effect:'Manufacturing/Engineering UP',     action:'BUY Mars sectors',             stocks:'HAL, L&T, BEL',      color:'#ef4444' },
  { nak:'Swati',             lord:'Ra', effect:'Foreign stocks UP · MNC surge',    action:'BUY Nifty/FII stocks',         stocks:'IT, FMCG MNCs',      color:'#7c3aed' },
  { nak:'Vishakha',          lord:'Ju', effect:'Banking/Finance UP',               action:'BUY Jupiter stocks',           stocks:'HDFC, Bajaj Finance', color:'#DAA520' },
  { nak:'Anuradha',          lord:'Sa', effect:'Mining/Metals steady',             action:'BUY Saturn sectors',           stocks:'Hindalco, SAIL',     color:'#94a3b8' },
  { nak:'Jyeshtha',          lord:'Me', effect:'Telecom/IT UP · Authority',        action:'BUY Mercury stocks',           stocks:'Airtel, TCS, Wipro', color:'#22c55e' },
  { nak:'Moola',             lord:'Ke', effect:'Risk of a sharp market fall',        action:'EXIT all positions',           stocks:'No new entries',     color:'#a78bfa' },
  { nak:'Purva Ashadha',     lord:'Ve', effect:'Luxury/Auto strong UP',            action:'BUY Venus stocks',             stocks:'Maruti, Titan, Hero',color:'#ec4899' },
  { nak:'Uttara Ashadha',    lord:'Su', effect:'Leadership/Govt stocks UP',        action:'BUY Sun sectors',              stocks:'ONGC, NTPC, BHEL',   color:'#f59e0b' },
  { nak:'Shravana',          lord:'Mo', effect:'Media/FMCG/Consumer UP',           action:'BUY Moon stocks',              stocks:'Zee, HUL, ITC',      color:'#e2e8f0' },
  { nak:'Dhanishtha',        lord:'Ma', effect:'Steel/Metals strong UP',           action:'BUY Mars sectors',             stocks:'Tata Steel, SAIL',   color:'#ef4444' },
  { nak:'Shatabhisha',       lord:'Ra', effect:'Pharma/Tech selective UP',         action:'Selective buy only',           stocks:'Sun Pharma, TCS',    color:'#7c3aed' },
  { nak:'Purva Bhadrapada',  lord:'Ju', effect:'Finance cautious period',          action:'CAREFUL trading',              stocks:'Reduce Finance',     color:'#DAA520' },
  { nak:'Uttara Bhadrapada', lord:'Sa', effect:'Long-term investments favored',    action:'SIP / Long-term BUY',          stocks:'Index funds, MFs',   color:'#94a3b8' },
  { nak:'Revati',            lord:'Me', effect:'IT/Small-caps UP · Cycle end',     action:'BUY Mercury stocks',           stocks:'Infosys, Wipro',     color:'#22c55e' },
]

export interface HoraGuide {
  planet: string; symbol: string; effect: string; action: string; color: string
}

export const HORA_GUIDE: HoraGuide[] = [
  { planet:'Sun',     symbol:'☀', effect:'Strong opening · PSU surge',      action:'BUY PSU/Govt stocks',    color:'#f59e0b' },
  { planet:'Moon',    symbol:'', effect:'Consumer goods UP · Sentiment',   action:'BUY FMCG stocks',        color:'#e2e8f0' },
  { planet:'Mars',    symbol:'♂', effect:'Volatile sharp move · Energy',    action:'Reduce size · Careful',  color:'#ef4444' },
  { planet:'Mercury', symbol:'☿', effect:'IT/Banking move · Quick gains',   action:'BUY IT/Banking',         color:'#22c55e' },
  { planet:'Jupiter', symbol:'♃', effect:'Overall positive · Finance UP',   action:'BUY Finance/Pharma',     color:'#DAA520' },
  { planet:'Venus',   symbol:'♀', effect:'Auto/Luxury UP · Smooth trend',   action:'BUY Auto/Luxury',        color:'#ec4899' },
  { planet:'Saturn',  symbol:'♄', effect:'Slow/Bearish · Heavy selling',    action:'AVOID / Short only',     color:'#94a3b8' },
  { planet:'Rahu',    symbol:'☊', effect:'Sudden spike or fall · Trap',     action:'Very careful · No FOMO', color:'#7c3aed' },
  { planet:'Ketu',    symbol:'☋', effect:'Unexpected reversal · Confusion', action:'EXIT positions · Cash',  color:'#a78bfa' },
]

export const WEEKDAY_PLAN = [
  { day:'Monday',    planet:'Moon',    color:'#e2e8f0', tendency:'FMCG/Retail UP',        stocks:'HUL, ITC, DMART, Dabur',        icon:'' },
  { day:'Tuesday',   planet:'Mars',    color:'#ef4444', tendency:'Real Estate/Defence UP', stocks:'DLF, HAL, Tata Power, BEL',     icon:'♂' },
  { day:'Wednesday', planet:'Mercury', color:'#22c55e', tendency:'IT/Banking UP',          stocks:'TCS, HDFC, Infosys, Wipro',     icon:'☿' },
  { day:'Thursday',  planet:'Jupiter', color:'#DAA520', tendency:'Finance/Pharma UP',      stocks:'Bajaj Finance, Cipla, Dr Reddy', icon:'♃' },
  { day:'Friday',    planet:'Venus',   color:'#ec4899', tendency:'Auto/Luxury UP',         stocks:'Maruti, Titan, Hero Moto',      icon:'♀' },
  { day:'Saturday',  planet:'Saturn',  color:'#94a3b8', tendency:'Infrastructure steady',  stocks:'L&T, SAIL, Hindalco',           icon:'♄' },
  { day:'Sunday',    planet:'Sun',     color:'#f59e0b', tendency:'Market Closed',          stocks:'Watch PSU stocks for Monday',   icon:'☀' },
]

export const STRATEGIES = [
  {
    id: 'rotation',
    icon: '',
    name: 'Nakshatra Rotation',
    color: '#22c55e',
    tagline: 'Trade with Moon\'s daily nakshatra lord',
    steps: [
      'Track Moon\'s current nakshatra each day',
      'Identify which planet rules that nakshatra',
      'BUY stocks of that planet\'s sector',
      'Hold 2–3 days until Moon changes nakshatra',
      'EXIT when Moon enters difficult planet nakshatra (Ardra/Moola/Ashlesha)',
    ],
    example: 'Moon in Rohini (Moon) → BUY HUL, ITC, DMART → Exit at Ardra (Rahu)',
    risk: 'Low',
  },
  {
    id: 'vedha',
    icon: '',
    name: 'Vedha Breakout',
    color: '#DAA520',
    tagline: 'Trade planetary vedha for big directional moves',
    steps: [
      'Jupiter Vedha on market nakshatra → STRONG RALLY → BUY breakout',
      'Saturn Vedha → STRONG FALL → SELL/SHORT breakdown',
      'Rahu Vedha → VOLATILE SPIKE → Wait for direction then trade',
      'Mars Vedha → Sharp volatile move → Reduce position, strict SL',
      'Venus Vedha → Auto/Luxury surge → BUY sector',
    ],
    example: 'Jupiter creates Vedha on Rohini → BUY Nifty for 2–3% gain',
    risk: 'Medium',
  },
  {
    id: 'benefic',
    icon: '',
    name: 'Benefic vs Malefic',
    color: '#4db66a',
    tagline: 'Simple buy/sell based on planet quality today',
    steps: [
      'Jupiter + Venus + Mercury positive → BUY index, full position',
      'Saturn + Mars + Rahu negative → SELL/SHORT, maximum cash',
      'Mixed vedha → Range-bound trading, small size, quick exits',
      'No overnight positions on mixed/difficult planet days',
    ],
    example: 'Jupiter & Venus both positive → BUY Nifty at open, target 1.5–2%',
    risk: 'Low',
  },
  {
    id: 'sector',
    icon: '',
    name: 'Sector Rotation',
    color: '#ec4899',
    tagline: 'Rotate portfolio based on planetary strength weekly',
    steps: [
      'Identify strongest planet from SBC vedha analysis',
      'Overweight that planet\'s market sector',
      'Underweight sectors of troubled planets',
      'Hold rotation for 1–2 weeks (or until planet changes sign)',
      'Re-evaluate every Sunday night using new transit data',
    ],
    example: 'Jupiter strongest this week → Overweight Banking + Pharma (40%)',
    risk: 'Low',
  },
  {
    id: 'eclipse',
    icon: '',
    name: 'Eclipse Trading',
    color: '#7c3aed',
    tagline: 'Rahu/Ketu vedha = big market events around eclipses',
    steps: [
      'Before eclipse (15 days): Reduce positions 50%, keep cash',
      'During eclipse: DO NOT trade — extreme uncertainty',
      'After eclipse (15 days): New trend starts — BUY in new direction',
      'Rahu nakshatra sector volatile during eclipse period',
      'Ketu nakshatra sector likely to see losses — avoid',
    ],
    example: 'Post-eclipse day: Nifty breaks out → Strong BUY signal for new trend',
    risk: 'High (eclipse) / Low (post-eclipse)',
  },
]

export const PORTFOLIO_PLANS = [
  {
    planet: 'Jupiter',
    symbol: '♃',
    color: '#DAA520',
    condition: 'Strong/Positive Vedha',
    type: 'bull',
    allocation: [
      { label: 'Finance/Banking', pct: 40, color: '#DAA520' },
      { label: 'Pharma',         pct: 20, color: '#22c55e' },
      { label: 'Quality Large-caps', pct: 20, color: '#4db66a' },
      { label: 'Mid-caps',       pct: 10, color: '#f59e0b' },
      { label: 'Cash Reserve',   pct: 10, color: '#94a3b8' },
    ],
  },
  {
    planet: 'Saturn',
    symbol: '♄',
    color: '#94a3b8',
    condition: 'Malefic/Weak Vedha',
    type: 'bear',
    allocation: [
      { label: 'Strong Stocks (best only)', pct: 10, color: '#4db66a' },
      { label: 'Gold/Silver',  pct: 20, color: '#DAA520' },
      { label: 'Fixed Deposits', pct: 30, color: '#22c55e' },
      { label: 'Cash Reserve', pct: 40, color: '#94a3b8' },
    ],
  },
  {
    planet: 'Rahu',
    symbol: '☊',
    color: '#7c3aed',
    condition: 'Volatile/Mixed Vedha',
    type: 'volatile',
    allocation: [
      { label: 'Defensive Stocks', pct: 30, color: '#22c55e' },
      { label: 'IT/Tech',          pct: 20, color: '#22c55e' },
      { label: 'Gold',             pct: 20, color: '#DAA520' },
      { label: 'Cash Reserve',     pct: 30, color: '#94a3b8' },
    ],
  },
  {
    planet: 'Venus',
    symbol: '♀',
    color: '#ec4899',
    condition: 'Benefic Bull Market',
    type: 'bull',
    allocation: [
      { label: 'Auto/Luxury',      pct: 30, color: '#ec4899' },
      { label: 'Consumer Goods',   pct: 20, color: '#e2e8f0' },
      { label: 'Finance',          pct: 20, color: '#DAA520' },
      { label: 'Mid/Small-caps',   pct: 20, color: '#f59e0b' },
      { label: 'Cash Reserve',     pct: 10, color: '#94a3b8' },
    ],
  },
]

export const JUPITER_SIGNS: [string, string][] = [
  ['Aries','Defense/Sports'],['Taurus','Banking/Finance'],['Gemini','IT/Telecom'],['Cancer','FMCG/Real Estate'],
  ['Leo','Govt/PSU'],['Virgo','Healthcare'],['Libra','Luxury/Auto'],['Scorpio','Research/Mining'],
  ['Sagittarius','Education/Travel'],['Capricorn','Infrastructure'],['Aquarius','Technology/AI'],['Pisces','Pharma/Spiritual'],
]

// ── Display tables in the page language ──────────────────────
// `actionEn` / `riskEn` keep the English word the colour logic reads.

export function buildStockTables(hi: boolean) {
  const nak = NAK_TRADING.map((row, i) => {
    const h = hi ? NAK_TRADING_HI[i] : undefined
    return { ...row, actionEn: row.action, ...(h ? { nak: NAKSHATRA_HI[i] ?? row.nak, effect: h[0], action: h[1], stocks: h[2] } : {}) }
  })
  const hora = HORA_GUIDE.map((row, i) => {
    const h = hi ? HORA_GUIDE_HI[i] : undefined
    return { ...row, actionEn: row.action, ...(h ? { planet: h[0], effect: h[1], action: h[2] } : {}) }
  })
  const week = WEEKDAY_PLAN.map((row, i) => {
    const h = hi ? WEEKDAY_PLAN_HI[i] : undefined
    return { ...row, planetEn: row.planet, ...(h ? { day: h[0], planet: h[1], tendency: h[2], stocks: h[3] ?? row.stocks } : {}) }
  })
  const strategies = STRATEGIES.map((row) => ({ ...row, riskEn: row.risk, ...(hi ? STRATEGIES_HI[row.id] : {}) }))
  const portfolio = PORTFOLIO_PLANS.map((row) => {
    const h = hi ? PORTFOLIO_HI[row.planet] : undefined
    return h
      ? { ...row, planet: h.planet, condition: h.condition, allocation: row.allocation.map((a, i) => ({ ...a, label: h.labels[i] ?? a.label })) }
      : row
  })
  const sectors = PLANET_SECTORS.map((row) => ({ ...row, nameEn: row.name, ...(hi ? PLANET_SECTORS_HI[row.id] : {}) }))
  return { NAK_TRADING: nak, HORA_GUIDE: hora, WEEKDAY_PLAN: week, STRATEGIES: strategies, PORTFOLIO_PLANS: portfolio, PLANET_SECTORS: sectors, JUPITER_SIGNS: hi ? JUPITER_SIGN_HI : JUPITER_SIGNS }
}

export const STOCK_EN = buildStockTables(false)

export const STOCK_HI = buildStockTables(true)
