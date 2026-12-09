import type { NextConfig } from "next";

/**
 * Content Security Policy.
 *
 * The app is server-rendered and self-hosts its fonts, so everything it needs is
 * on 'self'. Two exceptions are unavoidable with the App Router:
 *   - Next.js ships an inline bootstrap script, so script-src needs 'unsafe-inline';
 *   - next/font and the theme class swap write inline styles, so style-src does too.
 * Everything else is locked to 'self': no third-party scripts, no frames, no
 * objects, and no form posts anywhere but this site.
 *
 * connect/media allow the two content providers the app actually calls
 * (Quran.com for audio resolution, Supabase for accounts and sync) plus their
 * audio CDNs.
 */
// Recitation files come from Quran.com's CDN (mirror: quranicaudio.com). They must be in
// BOTH directives: media-src for the <audio> element, and connect-src because the service
// worker re-fetches audio and Chrome checks that fetch against the page's connect-src.
const AUDIO_HOSTS = ["https://verses.quran.com", "https://mirrors.quranicaudio.com"];

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' https://api.quran.com https://hadeethenc.com https://*.supabase.co wss://*.supabase.co ${AUDIO_HOSTS.join(" ")}`,
  `media-src 'self' blob: ${AUDIO_HOSTS.join(" ")}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  // The Quran dataset is read from disk at request time, so it has to travel with the
  // deployment bundle (Vercel traces these files automatically when listed here).
  outputFileTracingIncludes: {
    "/**": ["./src/data/quran/**"],
  },
  async redirects() {
    return [{ source: "/", destination: "/ar", permanent: false }];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  poweredByHeader: false,
};

export default nextConfig;
