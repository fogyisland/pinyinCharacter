import type { MetadataRoute } from 'next';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { loadManifest } from '@/lib/poetry';
import { getRuntimeSiteUrl } from '@/lib/seo/config';

interface ClassicsManifest {
  updatedAt: string;
}
interface ContentManifest {
  generatedAt: string;
}

function loadJsonSync<T>(p: string): T | null {
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), p), 'utf8')) as T;
  } catch {
    return null;
  }
}

export const revalidate = 3600;

/**
 * Canonical/static pages only.
 *
 * Large collections live in dedicated child sitemaps (see app/sitemap/*), all
 * of which are declared in robots.txt. Listing both the child sitemap URLs
 * AND the same detail pages here used to double-submit thousands of URLs and
 * made crawlers treat sitemap files as thin content pages.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await getRuntimeSiteUrl(process.env, { requireConfigured: true });
  const [manifest, classics, content] = await Promise.all([
    loadManifest(),
    Promise.resolve(loadJsonSync<ClassicsManifest>('data/classics-manifest.json')),
    Promise.resolve(loadJsonSync<ContentManifest>('data/content-manifest.json')),
  ]);

  const contentMtime = content?.generatedAt ?? manifest.updatedAt;
  const staticDate = new Date(contentMtime);
  const page = (
    url: string,
    lastModified: string | Date,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
  ) => ({
    url: `${base}${url}`,
    lastModified: new Date(lastModified),
    priority,
    changeFrequency,
  });

  return [
    page('/', staticDate, 1.0, 'daily'),
    page('/poetry', manifest.updatedAt, 0.9, 'daily'),
    page('/ancient', classics?.updatedAt ?? staticDate, 0.9, 'weekly'),
    page('/dictionary', contentMtime, 0.9, 'weekly'),
    page('/pinyin', contentMtime, 0.9, 'weekly'),
    page('/prosody', staticDate, 0.8, 'monthly'),
    page('/culture', staticDate, 0.8, 'monthly'),
    page('/regional-arts', staticDate, 0.8, 'monthly'),
    page('/heritage', staticDate, 0.8, 'monthly'),
    page('/festivals', staticDate, 0.8, 'monthly'),
    page('/guochao', staticDate, 0.8, 'monthly'),
    page('/guohua', staticDate, 0.8, 'monthly'),
    page('/dynasties', staticDate, 0.8, 'monthly'),
    page('/calligraphy', staticDate, 0.8, 'monthly'),
    page('/idioms', staticDate, 0.7, 'monthly'),
    page('/sutra', staticDate, 0.9, 'weekly'),
    page('/classes', staticDate, 0.6, 'monthly'),
    page('/game', staticDate, 0.7, 'monthly'),
    page('/worksheet', staticDate, 0.8, 'monthly'),
    page('/worksheet/practice', staticDate, 0.7, 'monthly'),
    page('/dictation', staticDate, 0.8, 'monthly'),
    page('/rare-chars', staticDate, 0.8, 'weekly'),
    page('/stories', staticDate, 0.8, 'weekly'),
    page('/notes', staticDate, 0.5, 'monthly'),
    page('/membership', staticDate, 0.5, 'monthly'),
    page('/guide', staticDate, 0.7, 'monthly'),
    page('/about', staticDate, 0.5, 'yearly'),
  ];
}
