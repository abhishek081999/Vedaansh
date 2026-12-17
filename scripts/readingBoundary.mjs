// Paid-reading modules that browser code may import as types only.
// They are built on the server (/api/readings/*). Shared by eslint.config.mjs
// and __tests__/security/readingsClientBoundary.test.ts.

const ENGINES = [
  // Career
  'careerProfession', 'careerMethod', 'careerChange',
  // AI prompt
  'aiPrompt', 'aiPromptTopics',
  // Relationship & marriage (single chart)
  'marriedLifeAnalysis', 'intimateLife', 'seventhAxis', 'jayaBhava', 'marriageClass', 'marriageHouses',
  'seventhLord', 'karmicDebt', 'venusJupiterBond', 'marriageVivah', 'marriageMars', 'marriageKarma',
  'venusMarriage', 'marriageGochar', 'partnerNature', 'divorceEnergy', 'classicalMarriage', 'marriageCaseBrief',
  'vargaBond', 'locale/vargaBond.hi', 'vargaBondHome', 'locale/vargaBondHome.hi',
  // Kundali Milan (pair)
  'milanMarriedLife', 'matchMaking', 'marriageSynastry',
  // Interpretation hub
  'interpretationHub',
  // Planet panels (Planets workspace)
  'sunAdityas', 'sunReadingMethod', 'sunHousesYuti', 'moonKalasManas', 'marsAnalysis', 'mercuryAnalysis',
  'jupiterAnalysis', 'venusAnalysis', 'saturnAnalysis', 'rahuAnalysis', 'ketuAnalysis',
  // Nakshatra lab Profession / Medical, and the nakshatra part of the D10 Synthesis card.
  // (The English 27-profile table, nakshatraProfessionProfiles, stays shared: Social Studio posts use it.)
  'nakshatraProfession', 'locale/nakshatraProfession.hi', 'locale/nakshatraProfessionD10.hi',
  'dashamsaNakshatra', 'nakshatraMedical',
  // Seven chakras (birth chart + transit)
  'sevenChakras', 'locale/sevenChakras.hi',
  // Bharatiya Jyotish chapter rules (/api/readings/bharatiya)
  'bharatiyaJyotish/rules', 'bharatiyaJyotish/rules/*',
  // Finance & wealth desk (the whole folder)
  'finance', 'finance/*',
  // Remedy Workbench (power users + admins; /api/remedies/workbench)
  'remedyWorkbench', 'remedyWorkbench/*',
  // Yogini Dasha lab (power users + admins; /api/study/yogini)
  'yoginiLab', 'yoginiLab/*',
  // Medical Astrology lab (power users + admins; /api/study/medical)
  'medicalLab', 'medicalLab/*',
  // Profession lab (power users + admins; /api/study/profession)
  'professionLab', 'professionLab/*',
  // Spiritual lab (power users + admins; /api/study/spiritual)
  'spiritualLab', 'spiritualLab/*',
  // Rashi Yatra lab (power users + admins; /api/study/rashi-yatra)
  'rashiYatra', 'rashiYatra/*',
  // Marriage lab (power users + admins; /api/study/marriage)
  'marriageLab', 'marriageLab/*',
  // Child lab (power users + admins; /api/study/child)
  'childLab', 'childLab/*',
]

/** Module ids as written in imports (`@/…`). `@/lib/readings/*` covers the whole folder. */
export const READING_SERVER_ONLY = [
  ...ENGINES.map((m) => `@/lib/engine/${m}`),
  '@/lib/pdf/milanHtml',
  '@/lib/readings/*',
]
