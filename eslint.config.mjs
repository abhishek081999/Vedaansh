import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import { READING_SERVER_ONLY } from './scripts/readingBoundary.mjs'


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
    // to visitors who have not paid. Mongoose models stay in src/lib/services.
    files: ['src/components/**', 'src/features/**', 'src/hooks/**', 'src/app/**/*.tsx'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{
          name: '@/lib/db/mongodb',
          message: 'Only src/lib/services may connect to MongoDB. Put queries in a service.',
        }],
        patterns: [
          {
            group: READING_SERVER_ONLY,
            allowTypeImports: true,
            message: 'Built on the server: fetch it with useReading() and import types only.',
          },
          {
            group: ['@/lib/db/models', '@/lib/db/models/*'],
            allowTypeImports: true,
            message: 'Only src/lib/services may import Mongoose models. Put queries in a service.',
          },
        ],
      }],
    },
  },
  {
    // API routes, security, admin helpers, pages as .ts, etc.: models live in services.
    // services/ and db/ are exempt; engine and UI files use their own rules above/below.
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/lib/services/**',
      'src/lib/db/**',
      'src/lib/engine/**',
      'src/components/**',
      'src/features/**',
      'src/hooks/**',
      'src/app/**/*.tsx',
    ],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{
          name: '@/lib/db/mongodb',
          message: 'Only src/lib/services may connect to MongoDB. Put queries in a service.',
        }],
        patterns: [{
          group: ['@/lib/db/models', '@/lib/db/models/*'],
          allowTypeImports: true,
          message: 'Only src/lib/services may import Mongoose models. Put queries in a service.',
        }],
      }],
    },
  },
  {
    // The engine is pure astrology maths: no React, Next, database, Redis or auth,
    // and from the app only the domain types and the Jyotish glossary.
    files: ['src/lib/engine/**'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: ['react', 'react-dom', 'mongoose', 'next-auth', 'next-intl'].map(name => ({
          name,
          message: 'src/lib/engine is pure: no UI, database or auth code.',
        })),
        patterns: [
          {
            group: ['next', 'next/*', '@upstash/*', 'mongodb', 'resend', 'razorpay'],
            message: 'src/lib/engine is pure: no framework, database or service clients.',
          },
          {
            regex: '^@/(?!lib/engine(?:/|$)|types/astrology$|i18n/jyotish$)',
            message: 'src/lib/engine may import only @/lib/engine/**, @/types/astrology and @/i18n/jyotish.',
          },
        ],
      }],
    },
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
