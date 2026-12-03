'use client'
// Jaimini panel state: tabs, chart settings, selected sign, derived Jaimini data.
import { useState, useEffect, useMemo, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { GrahaId, Rashi, RASHI_NAMES, RASHI_SHORT, GRAHA_NAMES, DashaNode, ArudhaData } from '@/types/astrology'
import { GRAHA_HI, NAKSHATRA_HI, RASHI_HI, termHi } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { calcCharaKarakas } from '@/lib/engine/karakas'
import { ensureCharaDashas } from '@/lib/engine/dasha/hydrateChara'
import { calculateGatewaySigns, getRashiDrishti, evaluateArgala, detectJaiminiRajayogas, recommendMandook } from '@/lib/engine/jaimini'
import { buildArudhaBundle, pickArudhaSet, countArudhaDifferences } from '@/lib/engine/arudhas'
import { JaiminiDeepReading, type JaiminiInsightSection } from '@/features/jaimini/JaiminiInsights'
import { type JaiminiMethod } from '@/lib/engine/jaimini/method'
import { calculateJaiminiTrinity } from '@/lib/engine/jaimini/trinity'
import type { BoardSystem } from '@/lib/engine/jaimini/dashaBoard'
import styles from './JaiminiPanel.module.css'
import { useChartStyle } from '@/components/providers/ChartStyleProvider'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { JaiminiAspectChart, JaiminiAspectChartNorth } from '@/features/jaimini/JaiminiAspectCharts'
import { JaiminiPanelProps, JaiminiTabId, JAIMINI_TABS } from './jaiminiShared'

export function useJaiminiPanel({ chart, userPlan = 'free' }: JaiminiPanelProps) {

  const t = useTranslations('jaimini')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const rashiName = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const rashiShort = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_SHORT[r])
  const grahaName = (id: GrahaId) => (hi ? GRAHA_HI[id] : GRAHA_NAMES[id])
  const nakName = (name: string, index?: number) => (hi ? (index != null ? NAKSHATRA_HI[index] ?? termHi(name) : termHi(name)) : name)
  const dignityLine = (detail: string) => {
    const suffix = ' + Adhipati (+60)'
    const hasAdhipati = detail.endsWith(suffix)
    const base = hasAdhipati ? detail.slice(0, -suffix.length) : detail
    const keys = {
      Neutral: 'dignity.Neutral',
      Exalted: 'dignity.Exalted',
      Debilitated: 'dignity.Debilitated',
      Moolatrikona: 'dignity.Moolatrikona',
      'Own Sign': 'dignity.Own Sign',
      'Friend Sign': 'dignity.Friend Sign',
      'Enemy Sign': 'dignity.Enemy Sign',
    } as const
    const key = keys[base as keyof typeof keys]
    const label = key ? t(key) : base
    return hasAdhipati ? `${label} ${t('intel.adhipati')}` : label
  }
  const { grahas, vargas, lagnas, jaiminiBala } = chart;
  const jaiminiTrinity = useMemo(
    () => (hi ? calculateJaiminiTrinity({ grahas, lagnas }, 'hi') : chart.jaiminiTrinity),
    [hi, grahas, lagnas, chart.jaiminiTrinity],
  )
  const karakas = calcCharaKarakas(
    grahas.map((g) => ({ id: g.id, lonSidereal: g.lonSidereal, degree: g.degree })),
    7
  );
  const [activeTab, setActiveTab] = useState<JaiminiTabId>('essence');
  const [method, setMethod] = useState<JaiminiMethod>('classical');
  const [charaDashaMode, setCharaDashaMode] = useState<'chara' | 'chara_fe' | 'mandook' | 'sthir' | 'navamsha' | 'brahma'>(
    chart.meta.gender === 'female' ? 'chara_fe' : 'chara',
  );

  const charaDashas = useMemo(
    () => ensureCharaDashas(grahas, lagnas, chart.meta, chart.dashas),
    [grahas, lagnas, chart.meta, chart.dashas],
  );

  const activeCharaDashas = useMemo(() => {
    switch (charaDashaMode) {
      case 'chara_fe': return charaDashas.chara_fe
      case 'mandook': return method === 'practical' ? charaDashas.mandookPractical : charaDashas.mandook
      case 'sthir': return method === 'practical' ? charaDashas.sthirPractical : charaDashas.sthir
      case 'navamsha': return charaDashas.navamsha
      case 'brahma': return charaDashas.brahma
      default: return charaDashas.chara
    }
  }, [charaDashaMode, charaDashas, method])

  const boardSystems = useMemo<BoardSystem[]>(() => [
    { id: 'chara', name: t('dasha.systemChara'), kind: 'sign', nodes: charaDashas.chara },
    { id: 'chara_fe', name: t('dasha.systemCharaFe'), kind: 'sign', nodes: charaDashas.chara_fe },
    { id: 'mandook', name: t('dasha.systemMandook'), kind: 'sign', nodes: method === 'practical' ? charaDashas.mandookPractical : charaDashas.mandook },
    { id: 'sthir', name: t('dasha.systemSthir'), kind: 'sign', nodes: method === 'practical' ? charaDashas.sthirPractical : charaDashas.sthir },
    { id: 'vimshottari', name: t('dasha.systemVimshottari'), kind: 'graha', nodes: chart.dashas?.vimshottari ?? [] },
    { id: 'yogini', name: t('dasha.systemYogini'), kind: 'graha', nodes: chart.dashas?.yogini ?? [] },
  ], [charaDashas, method, chart.dashas, t])

  const dashaTitle = useMemo(() => {
    if (charaDashaMode === 'mandook') return t('dasha.titleMandook')
    if (charaDashaMode === 'sthir') return t('dasha.titleSthir')
    if (charaDashaMode === 'navamsha') return t('dasha.titleNavamsha')
    if (charaDashaMode === 'brahma') return t('dasha.titleBrahma')
    return t('dasha.titleChara')
  }, [charaDashaMode, t])

  const dashaShort = useMemo(() => {
    if (charaDashaMode === 'mandook') return t('dasha.shortMandook')
    if (charaDashaMode === 'sthir') return t('dasha.shortSthir')
    if (charaDashaMode === 'navamsha') return t('dasha.shortNavamsha')
    if (charaDashaMode === 'brahma') return t('dasha.shortBrahma')
    return t('dasha.shortChara')
  }, [charaDashaMode, t])

  // Gateway calculation
  const rashiOfDashaLord = (lord: string | undefined): Rashi | null => {
    if (!lord) return null
    const entry = Object.entries(RASHI_SHORT).find(([, val]) => val === lord)
    return entry ? Number(entry[0]) as Rashi : null
  }
  const currentDashaNode = activeCharaDashas.find((n) => n.isCurrent);
  const dwaraRashi = rashiOfDashaLord(currentDashaNode?.lord)
  const antarRashi = rashiOfDashaLord(
    currentDashaNode?.children?.find((n) => n.isCurrent && n.level === 2)?.lord,
  )
  const mandookNote = useMemo(
    () => recommendMandook(grahas, lagnas.ascRashi, lang),
    [grahas, lagnas.ascRashi, lang],
  )
  const gateways = dwaraRashi ? calculateGatewaySigns(lagnas.ascRashi as Rashi, dwaraRashi) : null;
  const [selectedAspectSign, setSelectedAspectSign] = useState<Rashi | null>(null);
  // Global chart-style store — Jaimini renderers support north/south only,
  // so any non-south global style maps to north here.
  const { chartStyle: globalChartStyle, setChartStyle: setGlobalChartStyle } = useChartStyle();
  const chartStyle: 'south' | 'north' = globalChartStyle === 'south' ? 'south' : 'north';
  const [activeVarga, setActiveVarga] = useState<string>('D1');
  const [activeLagnaRef, setActiveLagnaRef] = useState<'natal' | 'AL' | 'KL' | 'dasha' | 'house'>('natal');
  const [rotationHouse, setRotationHouse] = useState<number>(1);
  const [showSettings, setShowSettings] = useState(false);
  const [vizMode, setVizMode] = useState<'drishti' | 'argala' | 'both'>('drishti');
  const [arScale, setArScale] = useState(1.0);
  const [plScale, setPlScale] = useState(1.0);
  const [chartScale, setChartScale] = useState(1.0);
  const [showArudhaOverlay, setShowArudhaOverlay] = useState(true);
  const [arudhaBphsMode, setArudhaBphsMode] = useState(false);
  // Start false so we don't portal MobileBottomNavShell before layout measure
  // (true→false remount + AnimatePresence was causing removeChild crashes on React 19).
  const [isMobile, setIsMobile] = useState(false);
  const [isTinyMobile, setIsTinyMobile] = useState(false);
  const [mobileChartVarga, setMobileChartVarga] = useState<'D1' | 'D9'>('D1');
  const panelRef = useRef<HTMLDivElement>(null);
  const tabContentRef = useRef<HTMLDivElement>(null);
  const skipMobileTabScrollRef = useRef(true);
  /** Bumped on re-tap of the active mobile tab to re-run scroll-into-view without reading refs in render. */
  const [mobileScrollNonce, setMobileScrollNonce] = useState(0);

  // Stack/compact based on actual panel width (accounts for open sidenav), not viewport alone.
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;

    const apply = (width: number) => {
      const stack = width < 960;
      const tiny = width < BREAKPOINTS.xs;
      setIsMobile(stack);
      setIsTinyMobile(tiny);
    };

    apply(el.getBoundingClientRect().width);

    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (typeof w === 'number') apply(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Mobile: fill width + slightly larger glyphs (matches main kundali defaults).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.innerWidth < 1024) {
      setChartScale(1.0);
      setPlScale(1.2);
      setArScale(1.25);
    }
  }, []);

  // Mobile: chart stays on top; bottom-bar tabs scroll the selected panel into view below it.
  // Scroll #main-content (not window) — that is the app scroll container.
  useEffect(() => {
    if (!isMobile) return;
    if (skipMobileTabScrollRef.current) {
      skipMobileTabScrollRef.current = false;
      return;
    }
    const id = window.requestAnimationFrame(() => {
      const el = tabContentRef.current;
      if (!el) return;
      const main = document.getElementById('main-content');
      if (main) {
        const mainRect = main.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const top = elRect.top - mainRect.top + main.scrollTop - 8;
        main.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      } else {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [activeTab, isMobile, mobileScrollNonce]);

  const d1Grahas = grahas;
  const d9Grahas = vargas['D9'] ?? grahas;
  const d1AscBase = (chart.vargaLagnas?.D1 ?? lagnas.ascRashi) as Rashi;
  const d9AscBase = (chart.vargaLagnas?.D9 ?? chart.vargaLagnas?.D1 ?? lagnas.ascRashi) as Rashi;

  const d1GrahaSlim = useMemo(
    () => d1Grahas.map((g) => ({ id: g.id, rashi: g.rashi as Rashi })),
    [d1Grahas],
  );
  const d9GrahaSlim = useMemo(
    () => d9Grahas.map((g) => ({ id: g.id, rashi: g.rashi as Rashi })),
    [d9Grahas],
  );

  const d1ArudhaBundle = useMemo(
    () => buildArudhaBundle(d1AscBase, d1GrahaSlim),
    [d1AscBase, d1GrahaSlim],
  );

  const d9ArudhaBundle = useMemo(
    () => buildArudhaBundle(d9AscBase, d9GrahaSlim),
    [d9AscBase, d9GrahaSlim],
  );

  const d1EffectiveArudhas = useMemo(
    () => pickArudhaSet(d1ArudhaBundle.raw, d1ArudhaBundle.bphs, arudhaBphsMode),
    [d1ArudhaBundle, arudhaBphsMode],
  );
  const d9EffectiveArudhas = useMemo(
    () => pickArudhaSet(d9ArudhaBundle.raw, d9ArudhaBundle.bphs, arudhaBphsMode),
    [d9ArudhaBundle, arudhaBphsMode],
  );

  const d1ArudhaDiffCount = useMemo(
    () => countArudhaDifferences(d1ArudhaBundle.raw, d1ArudhaBundle.bphs),
    [d1ArudhaBundle],
  );
  const d9ArudhaDiffCount = useMemo(
    () => countArudhaDifferences(d9ArudhaBundle.raw, d9ArudhaBundle.bphs),
    [d9ArudhaBundle],
  );

  const currentGrahas = vargas[activeVarga] || grahas;

  const getLagnaForVarga = (varga: 'D1' | 'D9'): Rashi => {
    const vAsc = (varga === 'D9' ? d9AscBase : d1AscBase) as Rashi;
    const vArudhas = varga === 'D9' ? d9EffectiveArudhas : d1EffectiveArudhas;
    if (activeLagnaRef === 'AL') return vArudhas.AL as Rashi;
    if (activeLagnaRef === 'KL') {
      const akId = karakas.AK;
      const akNav = vargas['D9']?.find(g => g.id === akId);
      return (akNav?.rashi || 1) as Rashi;
    }
    if (activeLagnaRef === 'dasha') {
      const currentDashaNode = activeCharaDashas.find(n => n.isCurrent);
      if (currentDashaNode) {
        const short = currentDashaNode.lord;
        const entry = Object.entries(RASHI_SHORT).find(([_, val]) => val === short);
        if (entry) return Number(entry[0]) as Rashi;
      }
    }
    if (activeLagnaRef === 'house') {
      return (((vAsc + rotationHouse - 2) % 12) + 1) as Rashi;
    }
    return vAsc;
  };

  const currentAsc = getLagnaForVarga(activeVarga === 'D9' ? 'D9' : 'D1');

  const getArgalaIntervention = (sign: Rashi) => evaluateArgala(sign, currentGrahas)

  const getNavamshaRashi = (gid: GrahaId): Rashi => {
    const d9 = vargas['D9'];
    const p = d9?.find(g => g.id === gid);
    return p ? p.rashi : (1 as Rashi);
  };

  const akGid = karakas.AK;
  const karakamshaRashi = getNavamshaRashi(akGid);
  const akInD9 = vargas.D9?.some(g => g.id === karakas.AK) ?? false

  const jaiminiYogas = useMemo(
    () => detectJaiminiRajayogas(grahas, lagnas.ascRashi, karakas, d1EffectiveArudhas.AL, {
      d9: vargas.D9,
      d9Lagna: chart.vargaLagnas?.D9,
      karakamsha: akInD9 ? karakamshaRashi : undefined,
      method,
      lang,
    }),
    [grahas, lagnas.ascRashi, karakas, d1EffectiveArudhas.AL, vargas.D9, chart.vargaLagnas, akInD9, karakamshaRashi, method, lang],
  )

  const tabs = JAIMINI_TABS.map((tab) => ({
    ...tab,
    label: t(`tabs.${tab.id}.label`),
    short: t(`tabs.${tab.id}.short`),
  }))

  const mobileTabs = tabs.map((tab) => ({
    id: tab.id,
    icon: tab.Icon,
    label: tab.short,
  }))

  const argalaInterventions = selectedAspectSign ? getArgalaIntervention(selectedAspectSign) : [];

  const renderInsight = (section: JaiminiInsightSection) => (
    <JaiminiDeepReading
      chart={chart}
      karakas={karakas}
      method={method}
      nodes={activeCharaDashas as DashaNode[]}
      arudhas={{ AL: d1EffectiveArudhas.AL, A7: d1EffectiveArudhas.A7, A12: d1EffectiveArudhas.A12 }}
      dwaraSign={dwaraRashi}
      section={section}
    />
  )

  const renderJaiminiChartBlock = (
    label: string,
    varga: 'D1' | 'D9',
    grahasForChart: typeof grahas,
    chartArudhas: ArudhaData,
    diffCount: number,
  ) => {
    const asc = getLagnaForVarga(varga);
    const chartKey = `${varga}-${arudhaBphsMode ? 'bphs' : 'raw'}-${showArudhaOverlay ? 'on' : 'off'}`;
    const scale = Math.min(Math.max(chartScale, 0.5), 2.0);
    // Desktop: also fit the screen height (app bar, header and controls take ~20.5rem
    // above the chart), so the whole chart shows without scrolling on short windows.
    // Zoom still scales it.
    const chartMaxPx = isMobile
      ? undefined
      : `min(100%, ${(30 * scale).toFixed(2)}rem, max(14rem, calc((100dvh - 20.5rem) * ${scale.toFixed(2)})))`;
    const chartProps = {
      ascRashi: asc,
      grahas: grahasForChart,
      selectedSign: selectedAspectSign,
      onSelectSign: setSelectedAspectSign,
      aspectingSigns: selectedAspectSign ? getRashiDrishti(selectedAspectSign) : [],
      arudhas: chartArudhas,
      showArudhas: showArudhaOverlay,
      argalaData: argalaInterventions,
      vizMode,
      arScale,
      plScale,
      karakas,
    };
    return (
      <div
        key={chartKey}
        className="jaimini-chart-block"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          maxWidth: chartMaxPx ?? '100%',
          marginInline: 'auto',
          minWidth: 0,
        }}
      >
        <div className={styles.chartLabel}>
          {label}
          <span className={styles.chartLabelSub}>
            {showArudhaOverlay
              ? `${arudhaBphsMode ? t('chart.bphsCorrected') : t('chart.rawPada')} · ${t('chart.alIn', { sign: rashiShort(chartArudhas.AL) })}${diffCount > 0 ? ` · ${t('chart.padasDiffer', { count: diffCount })}` : ''}`
              : t('chart.arudhaHidden')}
          </span>
        </div>
        {chartStyle === 'south' ? (
          <JaiminiAspectChart {...chartProps} />
        ) : (
          <JaiminiAspectChartNorth {...chartProps} />
        )}
      </div>
    );
  };

  const panelPad = isTinyMobile ? '0.35rem' : isMobile ? '0.6rem' : '0.7rem'

  return {
    chart,
    userPlan,
    t,
    lang,
    hi,
    rashiName,
    rashiShort,
    grahaName,
    nakName,
    dignityLine,
    grahas,
    vargas,
    lagnas,
    jaiminiBala,
    jaiminiTrinity,
    karakas,
    activeTab,
    setActiveTab,
    method,
    setMethod,
    charaDashaMode,
    setCharaDashaMode,
    charaDashas,
    activeCharaDashas,
    boardSystems,
    dashaTitle,
    dashaShort,
    rashiOfDashaLord,
    currentDashaNode,
    dwaraRashi,
    antarRashi,
    mandookNote,
    gateways,
    selectedAspectSign,
    setSelectedAspectSign,
    globalChartStyle,
    setGlobalChartStyle,
    chartStyle,
    activeVarga,
    setActiveVarga,
    activeLagnaRef,
    setActiveLagnaRef,
    rotationHouse,
    setRotationHouse,
    showSettings,
    setShowSettings,
    vizMode,
    setVizMode,
    arScale,
    setArScale,
    plScale,
    setPlScale,
    chartScale,
    setChartScale,
    showArudhaOverlay,
    setShowArudhaOverlay,
    arudhaBphsMode,
    setArudhaBphsMode,
    isMobile,
    setIsMobile,
    isTinyMobile,
    setIsTinyMobile,
    mobileChartVarga,
    setMobileChartVarga,
    panelRef,
    tabContentRef,
    skipMobileTabScrollRef,
    mobileScrollNonce,
    setMobileScrollNonce,
    d1Grahas,
    d9Grahas,
    d1AscBase,
    d9AscBase,
    d1GrahaSlim,
    d9GrahaSlim,
    d1ArudhaBundle,
    d9ArudhaBundle,
    d1EffectiveArudhas,
    d9EffectiveArudhas,
    d1ArudhaDiffCount,
    d9ArudhaDiffCount,
    currentGrahas,
    getLagnaForVarga,
    currentAsc,
    getArgalaIntervention,
    getNavamshaRashi,
    akGid,
    karakamshaRashi,
    akInD9,
    jaiminiYogas,
    tabs,
    mobileTabs,
    argalaInterventions,
    renderInsight,
    renderJaiminiChartBlock,
    panelPad,
  }
}

export type JaiminiPanelState = ReturnType<typeof useJaiminiPanel>
