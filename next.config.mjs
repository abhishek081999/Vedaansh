import withSerwistInit from '@serwist/next'
import createNextIntlPlugin from 'next-intl/plugin'
import { withSentryConfig } from '@sentry/nextjs/config'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

const withSerwist = withSerwistInit({
  swSrc: 'src/sw.ts',
  swDest: 'public/sw.js',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  reloadOnOnline: false,
})

/** @type {import('next').NextConfig} */
const nextConfig = {
  productionBrowserSourceMaps: false,
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Allow native addons like sweph
      config.externals = [...(config.externals || []), 'sweph', 'better-sqlite3']
    }
    return config
  },

  cacheMaxMemorySize: 0, // Disable ISR memory cache to prevent OOM
  serverExternalPackages: ['sweph'],
  experimental: {
    // Reduce Webpack workers to prevent OOM on memory-constrained platforms like Render Free Tier
    cpus: 1,
    memoryBasedWorkersCount: true,
    optimizePackageImports: ['lucide-react', 'date-fns', 'date-fns-tz'],
  },
  transpilePackages: ['next-auth'],

  // Block open remote image optimizer SSRF (GHSA-9g9p-9gw9-jx7f)
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'lh3.googleusercontent.com', pathname: '/**' },
      { protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' },
    ],
  },

  typescript: {
    ignoreBuildErrors: true,
  },

  // Permanent redirects
  async redirects() {
    return [
      // Old reel generator → Social Studio
      {
        source:      '/admin/reel/:path*',
        destination: '/admin/social',
        permanent:   false,
      },
      {
        source:      '/admin/reel',
        destination: '/admin/social',
        permanent:   false,
      },
      {
        source:      '/asrology',
        destination: '/',
        permanent:   true,
      },
      {
        source:      '/asrology/:path*',
        destination: '/',
        permanent:   true,
      },
      {
        source:      '/astrology',
        destination: '/',
        permanent:   true,
      },
      {
        source:      '/astrology/:path*',
        destination: '/',
        permanent:   true,
      },
      {
        source:      '/home',
        destination: '/',
        permanent:   true,
      },
      {
        source:      '/roadmap',
        destination: '/transit/roadmap',
        permanent:   true,
      },
      {
        source:      '/scrubber',
        destination: '/transit/scrubber',
        permanent:   true,
      },
    ]
  },

  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=()' },
          // allow-popups: Razorpay opens PayPal in a popup that must talk back to this
          // page; plain 'same-origin' severs it and the PayPal window stays blank.
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
          { key: 'X-DNS-Prefetch-Control', value: 'off' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
          { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
        ],
      },
    ]
  },
}

const baseConfig = withSerwist(withNextIntl(nextConfig))

// Sentry's build plugin only uploads source maps. It is skipped unless SENTRY_AUTH_TOKEN
// is set, so local and token-less builds keep their current memory footprint.
// Runtime error capture works either way (src/instrumentation*.ts).
export default process.env.SENTRY_AUTH_TOKEN
  ? withSentryConfig(baseConfig, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      silent: !process.env.CI,
      telemetry: false,
      widenClientFileUpload: false,
      sourcemaps: { deleteSourcemapsAfterUpload: true },
    })
  : baseConfig

