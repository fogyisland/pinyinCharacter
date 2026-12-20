import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getRuntimeSiteUrl } from '@/lib/seo/config';

export const revalidate = 21_600;

interface ContentFile {
  char?: string;
  rare?: { meaning?: string; story?: string };
}

/** Rare-character detail pages with actual rare-character content. */
export async function GET() {
  const dir = join(process.cwd(), 'data', 'content');
  const base = await getRuntimeSiteUrl(process.env, { requireConfigured: true });
  const files = readdirSync(dir).filter((name) => name.endsWith('.json'));
  const urls: string[] = [];
  for (const file of files) {
    try {
      const data = JSON.parse(readFileSync(join(dir, file), 'utf8')) as ContentFile;
      if (!data.rare?.meaning && !data.rare?.story) continue;
      const char = data.char ?? file.slice(0, -5);
      urls.push(
        `<url><loc>${base}/rare-chars/${encodeURIComponent(char)}</loc><priority>0.6</priority></url>`,
      );
    } catch (error) {
      console.warn(`[sitemap] skipped malformed content file ${file}:`, error);
      continue;
    }
  }
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
}
