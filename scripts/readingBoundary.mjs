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
  // Kundali Milan (pair)
  'milanMarriedLife', 'matchMaking', 'marriageSynastry',
  // Interpretation hub
  'interpretationHub',
  // Planet panels (Planets workspace)
  'sunAdityas', 'sunReadingMethod', 'sunHousesYuti', 'moonKalasManas', 'marsAnalysis', 'mercuryAnalysis',
  'jupiterAnalysis', 'venusAnalysis', 'saturnAnalysis', 'rahuAnalysis', 'ketuAnalysis',
  // Nakshatra lab Medical. (nakshatraProfession is built on the server for the Nakshatra lab
  // too, but the free Dashamsa workspace still imports it via dashamsaSynthesis, and Social
  // Studio via its post templates, so it cannot be listed until those move.)
  'nakshatraMedical',
]

/** Module ids as written in imports (`@/…`). `@/lib/readings/*` covers the whole folder. */
export const READING_SERVER_ONLY = [
  ...ENGINES.map((m) => `@/lib/engine/${m}`),
  '@/lib/pdf/milanHtml',
  '@/lib/readings/*',
]
