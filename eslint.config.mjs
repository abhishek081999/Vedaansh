import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'

/** Single-chart marriage readings, built by /api/readings/relationship. */
const MARRIAGE_READING_ENGINES = [
  'marriedLifeAnalysis', 'intimateLife', 'seventhAxis', 'jayaBhava', 'marriageClass', 'marriageHouses',
  'seventhLord', 'karmicDebt', 'venusJupiterBond', 'marriageVivah', 'marriageMars', 'marriageKarma',
  'venusMarriage', 'marriageGochar', 'partnerNature', 'divorceEnergy', 'classicalMarriage', 'marriageCaseBrief',
].map((m) => `@/lib/engine/${m}`)

/** @type {import('eslint').Linter.Config[]} */
const eslintConfig = [
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'out/**',
      'build/**',
      'public/sw.js',
      'next-env.d.ts',
      'scratch/**',
      'ephe/**',
      'remotion/**',
    ],
  },
  ...nextCoreWebVitals,
  {
    // Bypass react version auto-detection (uses removed context.getFilename() on ESLint 10)
    settings: {
      react: { version: '19' },
    },
  },
  {
    rules: {
      // New in eslint-plugin-react-hooks v7 — many existing client effects use this pattern
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/error-boundaries': 'off',
    },
  },
  {
    // Paid readings are built on the server (/api/readings/*). Browser code may
    // import their types only, so the reading code and its Gold text never ship
    // to visitors who have not paid.
    files: ['src/components/**', 'src/hooks/**', 'src/app/**/*.tsx'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: [
            '@/lib/engine/careerProfession',
            '@/lib/engine/careerMethod',
            '@/lib/engine/careerChange',
            '@/lib/engine/aiPrompt',
            '@/lib/engine/aiPromptTopics',
            ...MARRIAGE_READING_ENGINES,
            '@/lib/readings/*',
          ],
          allowTypeImports: true,
          message: 'Built on the server: fetch it with useReading() and import types only.',
        }],
      }],
    },
  },
  {
    // TODO(readings): Kundali Milan still builds the pair reading in the browser.
    // Remove this exemption once it moves to /api/readings/milan.
    files: ['src/components/ui/MilanMarriedLifePanel.tsx', 'src/components/ui/MilanExpandPanel.tsx'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    // next/og ImageResponse requires raw <img> (next/image is not supported there)
    files: ['**/opengraph-image.tsx'],
    rules: {
      '@next/next/no-img-element': 'off',
    },
  },
]

export default eslintConfig
