import './globals.css';
import { THEME_INIT } from '@/lib/site-theme';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AuthSync } from './_auth-sync';
import { ToastViewport } from '@/components/common/Toast';
import { ActivationGuard } from '@/components/ActivationGuard';
import { SetupGuard } from '@/components/SetupGuard';
import { PageViewTracker } from '@/components/PageViewTracker';
import { buildOrganization, buildWebSite, serializeJsonLd } from '@/lib/seo/jsonld';
import { getRuntimeSiteUrl } from '@/lib/seo/config';
import { getFontCssLinks } from '@/lib/font-css';
import { ASYNC_STYLESHEET_FLIP, buildFontExtLoader } from '@/lib/font-css-flip';

const SITE_TITLE = '字·韵 — 汉字与拼音互转';
const SITE_DESCRIPTION = '公益汉字工具：字↔拼音互转、千字罕见库、字帖打印、游戏识字。';

/**
 * Root metadata. Pages that do not export their own metadata inherit a
 * complete, canonicalised default instead of a bare title; pages that call
 * `buildMetadata()` override it with `title: { absolute }`.
 */
export async function generateMetadata(): Promise<Metadata> {
  const baseUrl = await getRuntimeSiteUrl();
  return {
    metadataBase: new URL(baseUrl),
    title: { default: SITE_TITLE, template: '%s | 字·韵' },
    description: SITE_DESCRIPTION,
    // No canonical here: a child that does not override it would inherit
    // "/" and declare every page a duplicate of the home page.
    openGraph: {
      type: 'website',
      siteName: '字·韵',
      locale: 'zh_CN',
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      images: [{ url: '/og-default.png', width: 1200, height: 630, alt: SITE_TITLE }],
    },
    twitter: {
      card: 'summary_large_image',
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      images: ['/og-default.png'],
    },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const baseUrl = await getRuntimeSiteUrl();
  const fontCss = getFontCssLinks();
  const siteJsonLd = [
    await buildOrganization(),
    // No /search route exists; the dictionary's `?q=` is the real search.
    await buildWebSite(`${baseUrl}/dictionary?q={search_term_string}`),
  ];
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        {/* Body typeface — render-blocking; every glyph of every page uses it. */}
        <link rel="stylesheet" href={fontCss.sans} />
        {/*
          Hot tiers of the brand and serif faces (3–6 KB each). They cover the
          nav, the hero and the section titles. `media="print"` keeps them off
          the blocking path; the inline flip promotes them to `media="all"`
          as soon as they arrive. That promotion rewrites a React-rendered
          attribute before hydration, hence suppressHydrationWarning.
        */}
        <link
          rel="stylesheet"
          href={fontCss.wenkai}
          media="print"
          suppressHydrationWarning
        />
        <link
          rel="stylesheet"
          href={fontCss.serif}
          media="print"
          suppressHydrationWarning
        />
        <script dangerouslySetInnerHTML={{ __html: ASYNC_STYLESHEET_FLIP }} />
        {/*
          The three EXT tiers total ~1.93 MiB of CSS (~8,000 @font-face rules).
          A print-media link would not block rendering, but the browser still
          downloads and parses every byte while the first screen paints.
          Injecting them during idle AFTER `load` removes that work from the
          critical path. The hot tiers above cover the LCP text, so nothing
          visible regresses.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: buildFontExtLoader([fontCss.sansExt, fontCss.wenkaiExt, fontCss.serifExt]),
          }}
        />
        <meta name="theme-color" content="#23372e" />
        <link rel="manifest" href="/manifest.json" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteJsonLd) }}
        />
      </head>
      <body className="font-sans antialiased min-h-screen">
        <a href="#main" className="skip-link">
          跳转到主要内容
        </a>
        <AuthSync />
        <SetupGuard>
          <ActivationGuard>{children}</ActivationGuard>
        </SetupGuard>
        <PageViewTracker />
        <ToastViewport />
      </body>
    </html>
  );
}
