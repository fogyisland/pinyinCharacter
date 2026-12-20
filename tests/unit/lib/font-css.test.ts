/**
 * lib/font-css.ts — the stylesheet links the layout renders.
 *
 * The manifest carries the file names and the version; the module turns
 * them into URLs. A mismatch between the two is what serves a stale
 * stylesheet, so it is pinned here.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

import manifest from '@/public/font/fonts-manifest.json';
import { getFontCssLinks } from '@/lib/font-css';
import { buildFontExtLoader } from '@/lib/font-css-flip';

describe('getFontCssLinks', () => {
  it('gives every family a stylesheet that exists on disk', () => {
    const links = getFontCssLinks();
    for (const [name, url] of Object.entries(links)) {
      const path = join(process.cwd(), 'public', url.split('?')[0]);
      expect(existsSync(path), `${name} points at ${url}, which does not exist`).toBe(true);
    }
  });

  it('carries the manifest version on every URL', () => {
    const links = getFontCssLinks();
    for (const url of Object.values(links)) {
      expect(url).toContain(`?v=${manifest.version}`);
    }
  });

  it('gives the sans family a hot tier and an ext tier', () => {
    const links = getFontCssLinks();
    // The hot tier blocks the first paint; the ext tier does not. They
    // are two files, not one — a single stylesheet would put 2458 ext
    // faces in front of every first paint.
    expect(links.sans).toContain('-hot.css');
    expect(links.sansExt).toContain('-ext.css');
    expect(links.sans).not.toBe(links.sansExt);
  });

  it('keeps the manifest and the module in step', () => {
    // The manifest is the single source of truth. If the module hardcodes
    // a file name, the two drift and the browser gets a 404 for a
    // stylesheet the layout waits for.
    const raw = readFileSync(
      join(process.cwd(), 'public', 'font', 'fonts-manifest.json'),
      'utf8',
    );
    const parsed = JSON.parse(raw) as { files: Record<string, string> };
    const links = getFontCssLinks();
    for (const [key, url] of Object.entries(parsed.files)) {
      // The manifest holds the bare path; the module appends the version
      // token. Compare the paths, not the whole URL.
      expect(url).toBe(links[key as keyof typeof links].split('?')[0]);
    }
  });

  it('loads the ext tier without blocking the first paint', () => {
    // The layout is the only place that decides which stylesheet blocks
    // the first paint. Read it as text: rendering the root layout needs
    // a database and a request context, and what matters here is the
    // markup, not the render.
    const layout = readFileSync(
      join(process.cwd(), 'app', 'layout.tsx'),
      'utf8',
    );

    // The body hot tier is the ONLY render-blocking stylesheet.
    expect(layout).toMatch(/<link\s+rel="stylesheet"\s+href=\{fontCss\.sans\}\s*\/>/);

    // The 1.93 MiB ext tiers are injected during idle after `load`, rather
    // than linked in <head>: a print link still downloads and parses during
    // the critical path, which is exactly what we are avoiding here.
    expect(layout).toContain('buildFontExtLoader');
    expect(buildFontExtLoader(['/a.css'])).toContain('requestIdleCallback');
    expect(layout).toContain('ASYNC_STYLESHEET_FLIP');
  });

  it('loads the ext tier of every family, not just the body typeface', () => {
    const layout = readFileSync(
      join(process.cwd(), 'app', 'layout.tsx'),
      'utf8',
    );
    const loaderCall = /buildFontExtLoader\(\[([^\]]+)\]\)/.exec(layout)?.[1] ?? '';
    for (const key of ['sansExt', 'wenkaiExt', 'serifExt']) {
      expect(loaderCall, `${key} is not in the deferred font loader`).toContain(
        `fontCss.${key}`,
      );
    }
  });
});
