import type { NextConfig } from 'next';

/**
 * `npm run build:lowmem` sets this flag. It turns Next's parallel build
 * workers off so the whole build runs linearly in one process — slower, but
 * with a much lower memory peak on small hosts.
 */
const LOW_MEMORY_BUILD = process.env.LOW_MEMORY_BUILD === '1';
if (LOW_MEMORY_BUILD) console.info('[next.config] low-memory build mode enabled');

const config: NextConfig = {
  reactStrictMode: true,
  // Type-check only the shipped app. The root tsconfig intentionally covers
  // tests and data-build scripts for editors and ESLint, but making `next
  // build` walk hundreds of test files and 78 scripts adds minutes to every
  // build without checking a single line that ships to the browser.
  typescript: {
    tsconfigPath: './tsconfig.build.json',
  },
  // ESLint is a separate CI step (`npm run lint`). Running it again inside
  // the build spends CPU and memory on ~1000 source files (typescript-eslint
  // type-aware rules were observed dominating the build's CPU peak), so the
  // production build never lints — in low-memory mode or not.
  eslint: { ignoreDuringBuilds: true },
  ...(LOW_MEMORY_BUILD
    ? {
        experimental: {
          // Compile Webpack on the main thread instead of a worker thread.
          webpackBuildWorker: false,
          // Static generation uses one CPU instead of one worker per core.
          cpus: 1,
          // Do not fork for server compilation or build-trace collection.
          parallelServerCompiles: false,
          parallelServerBuildTraces: false,

        },
      }
    : {}),
  // Keep `ws` (and its native `bufferutil` binding) out of the bundler —
  // webpack otherwise stubs `bufferutil.mask` and tts-edge's ws.send() throws
  // "bufferUtil.mask is not a function" on first frame.
  // `fontkit` reads the font files from public/fonts/ at runtime; as an
  // external package it stays in node_modules and is required from there
  // instead of being bundled.
  serverExternalPackages: ['ws', 'bufferutil', 'fontkit'],
  // @react-pdf/renderer ships ESM-only ("type":"module") and imports
  // Node-only modules in its main entry. transpilePackages lets webpack
  // handle the ESM imports; combined with `dynamic({ ssr: false })` for
  // PDFDownloadLink in PracticeTemplate, this avoids the "PDFDownloadLink
  // is a web specific API" throw on SSR.
  transpilePackages: ['@react-pdf/renderer'],
  // Image Optimization fallback (2026-07-09): when sharp is missing or the
  // wrong platform binary (e.g. prod Linux without `sharp-linux-x64` after
  // `npm ci` from a Windows-built lockfile), `/_next/image` returns 400
  // "The requested resource isn't a valid image". `unoptimized: true` makes
  // <Image> render the raw src instead — no resize, no WebP/AVIF, just the
  // original file. Trade-off: more bytes on the wire, but no native deps
  // and the page actually loads. Long-term: install sharp properly via
  // `rm -rf node_modules && npm ci --legacy-peer-deps` on the target
  // platform, then flip this back to false.
  images: {
    unoptimized: true,
  },
  // Long-lived caching for the static assets that are content-addressed or
  // effectively immutable. Without this, Next serves everything in public/
  // with `Cache-Control: public, max-age=0`, so the browser revalidates the
  // 54 KB render-blocking font stylesheet (and the handful of subsets the
  // page actually draws) on EVERY page load.
  //
  //   /font/    — TWO LAYERS, and the two rules are deliberately disjoint.
  //     /font/web/:path*  (one year, immutable) — the woff2 subsets. Their
  //               names are stable — `hot.woff2` / `ext-001.woff2` for the
  //               variable families, `hot-400.woff2` / `hot-700.woff2` for
  //               the static one — and they carry a per-family token,
  //               `?v=<family token>`, written into the stylesheet when
  //               they are built. The bytes behind such a URL never change,
  //               so `immutable` can never serve a stale file — and a
  //               returning visitor must not re-download ~800 KB of subsets
  //               every month.
  //     /font/:path((?!web/|web$).*)  (30 days) — the mutable layer: the three
  //               stylesheets (fonts-{sans,serif,wenkai}.css), versioned
  //               with the manifest hash that lib/font-css.ts appends as
  //               `?v=<manifest version>`, and fonts-manifest.json. They
  //               are rewritten on every apply, so they get a FINITE TTL —
  //               the release/cleanup rules depend on that upper bound.
  //               No `immutable` here: these bytes do change.
  //               The negative lookahead keeps the two layers disjoint: it
  //               rejects a path segment that is `web` followed by a slash
  //               (`web/…`) or by the end of the path (`web`), so the bare
  //               release directory `/font/web` belongs to the year layer
  //               too and every path matches exactly one of the two rules.
  //               "The later rule overwrites the earlier one" is not a
  //               guarantee Next.js makes, and a third rule must not be able
  //               to break it.
  //               ⚠️ The lookahead is a TOP-LEVEL alternation on purpose:
  //               Next's bundled path-to-regexp rejects a nested `(` inside
  //               a custom pattern ("Capturing groups are not allowed"), so
  //               the equivalent `web($|/)` would not even compile.
  //   /fonts/   — the hard-pen / brush fonts. Fixed names, replaced when the
  //               fonts are rebuilt, so they get a long but finite TTL.
  //   /strokes/ — one JSON per character, never changes for a given char.
  async headers() {
    const year = 'public, max-age=31536000, immutable';
    const month = 'public, max-age=2592000';
    return [
      { source: '/font/web/:path*', headers: [{ key: 'Cache-Control', value: year }] },
      { source: '/font/:path((?!web/|web$).*)', headers: [{ key: 'Cache-Control', value: month }] },
      { source: '/fonts/:path*', headers: [{ key: 'Cache-Control', value: month }] },
      { source: '/strokes/:path*', headers: [{ key: 'Cache-Control', value: month }] },
      // The baseline security headers, on EVERY route.
      //
      // ⚠️ The catch-all comes FIRST on purpose. Next.js applies every
      // matching rule, and a later rule's header wins over an earlier
      // one for the same key. These rules set different keys from the
      // cache rules above, so the two groups do not actually collide —
      // but the order is kept explicit so that adding a Cache-Control
      // rule later cannot accidentally shadow it.
      //
      // ⚠️ There is deliberately NO Content-Security-Policy here. The
      // layout carries three inline <script> blocks (the async stylesheet
      // flip and two JSON-LD blocks) and several pages use
      // dangerouslySetInnerHTML. A strict CSP needs a nonce threaded
      // through every one of them; that is its own piece of work with
      // its own risk, and a half-done CSP breaks the site rather than
      // protecting it. The four headers below are the ones that need no
      // such change.
      {
        source: '/:path*',
        headers: [
          // The site cannot be framed by another origin, so a hostile page
          // cannot overlay the login form and harvest what is typed into
          // it (clickjacking).
          { key: 'X-Frame-Options', value: 'DENY' },
          // The browser does not second-guess the Content-Type. Without
          // it, a "text/plain" response that happens to hold HTML can be
          // sniffed into script.
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // The URL of a page is not handed to the third party it links
          // to. The site has URLs that carry the reading position, and a
          // password-reset link that carries a token.
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // The browser features the site does not use are switched off
          // for the whole origin. `microphone=(self)` stays allowed for
          // pronunciation practice (SpeechRecognition and Azure assessment
          // recording via `getUserMedia`).
          //
          // `interest-cohort` (FLoC) was removed from Chrome's recognized
          // feature list when the Privacy Sandbox replaced it; keeping it
          // makes every page log "Unrecognized feature: 'interest-cohort'"
          // in the console while protecting nothing. Dropped for that
          // reason — the remaining features are live.
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(self), geolocation=()',
          },
        ],
      },
    ];
  },
  // Dev-only, webpack path (`npm run dev:webpack`) only: keep webpack's file
  // watcher out of the large data directories. The app reads data/ at runtime
  // through the filesystem and public/strokes/ is served statically, so
  // neither belongs in the module graph — but webpack's watcher crawls all
  // 20 000+ files on every rebuild. Turbopack (the default `npm run dev`)
  // watches the module graph rather than these directories, so it does not
  // go through this hook.
  webpack: (config, { dev }) => {
    if (!dev) return config;
    const ignored = [
      '**/data/**',
      '**/public/strokes/**',
      '**/public/font/**',
      '**/Up/**',
      '**/backups/**',
    ];
    config.watchOptions = { ...config.watchOptions, ignored };
    return config;
  },
  // Turbopack is the dev bundler (`npm run dev`). The alias mirrors the
  // `@/*` path mapping in tsconfig.json so both bundlers resolve imports
  // identically; declaring it here also tells Next.js that the Turbopack
  // pipeline is configured, which silences the "Webpack is configured while
  // Turbopack is not" warning that the `webpack` hook above would raise.
  turbopack: {
    resolveAlias: {
      '@': './',
    },
  },
};

export default config;
