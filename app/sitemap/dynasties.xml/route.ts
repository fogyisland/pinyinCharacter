import { getRuntimeSiteUrl } from '@/lib/seo/config';
import { dynastyPeriods } from '@/app/dynasties/dynasty-data';

export const revalidate = 21_600;

export async function GET() {
  const base = await getRuntimeSiteUrl(process.env, { requireConfigured: true });
  const urls = dynastyPeriods
    .flatMap((period) => period.eras)
    .map(
      (era) =>
        `<url><loc>${base}/dynasties/${era.id}</loc><priority>0.7</priority></url>`,
    )
    .join('');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
}
