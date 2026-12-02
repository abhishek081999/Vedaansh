// /horoscope builds today's report (ephemeris work on a cache miss) before
// redirecting to /horoscope/[sign], so show the same skeleton as that page.
export { default } from './[sign]/loading'
