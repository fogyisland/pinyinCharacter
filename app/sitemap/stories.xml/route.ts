import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getRuntimeSiteUrl } from '@/lib/seo/config';

export const revalidate = 21_600;

interface ContentFile {
  char?: string;
  etymology?: { story?: string };
}

/**
 * Story detail pages, derived from the content files that actually carry a
 * story. The build may run without a database, so enumerating the filesystem
 * is the only source that is always available.
 */
export async function GET() {
  const dir = join(process.cwd(), 'data', 'content');
  const base = await getRuntimeSiteUrl(process.env, { requireConfigured: true });
  const files = readdirSync(dir).filter((name) => name.endsWith('.json'));
  const urls: string[] = [];
  for (const file of files) {
    try {
      const data = JSON.parse(readFileSync(join(dir, file), 'utf8')) as ContentFile;
      if (!data.etymology?.story) continue;
      const char = data.char ?? file.slice(0, -5);
      urls.push(
        `<url><loc>${base}/stories/${encodeURIComponent(char)}</loc><priority>0.6</priority></url>`,
      );
    } catch (error) {
      // A malformed content file must not take the whole sitemap down, but
      // the operator should still learn that one was skipped.
      console.warn(`[sitemap] skipped malformed content file ${file}:`, error);
      continue;
    }
  }
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
}
