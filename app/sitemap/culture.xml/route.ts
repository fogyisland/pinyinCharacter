import { getRuntimeSiteUrl } from '@/lib/seo/config';
import { readings } from '@/app/culture/readings';
import { cultureFacts, quickReferences } from '@/app/culture/culture-facts';
import { cultureTopics } from '@/app/culture/topics';

export const revalidate = 21_600;

export async function GET() {
  const base = await getRuntimeSiteUrl(process.env, { requireConfigured: true });
  const urls: string[] = [];

  for (const topic of cultureTopics) {
    urls.push(`<url><loc>${base}/culture/${topic.id}</loc><priority>0.7</priority></url>`);

    const topicReadings = readings[topic.id as keyof typeof readings] ?? [];
    for (let index = 0; index < topicReadings.length; index += 1) {
      urls.push(
        `<url><loc>${base}/culture/reading/${topic.id}/${index}</loc><priority>0.6</priority></url>`,
      );
    }

    const topicFacts = cultureFacts[topic.id] ?? [];
    for (let index = 0; index < topicFacts.length; index += 1) {
      urls.push(
        `<url><loc>${base}/culture/fact/${topic.id}/${index}</loc><priority>0.6</priority></url>`,
      );
    }
  }

  for (let index = 0; index < quickReferences.length; index += 1) {
    urls.push(`<url><loc>${base}/culture/reference/${index}</loc><priority>0.6</priority></url>`);
  }

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
}
