import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getRuntimeSiteUrl } from '@/lib/seo/config';

export const revalidate = 3600;

interface SutrasManifest {
  generatedAt: string;
  items: Array<{ id: number; slug: string }>;
}

export async function GET() {
  const raw = readFileSync(join(process.cwd(), 'data', 'sutras', 'manifest.json'), 'utf8');
  const manifest = JSON.parse(raw) as SutrasManifest;
  const base = await getRuntimeSiteUrl(process.env, { requireConfigured: true });
  const lastmod = new Date(manifest.generatedAt).toISOString();
  const urls = manifest.items
    // The detail route parses Number(id); a slug would 404 for every entry.
    .map(
      (item) =>
        `<url><loc>${base}/sutra/${item.id}</loc><lastmod>${lastmod}</lastmod><priority>0.7</priority></url>`,
    )
    .join('');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
}
