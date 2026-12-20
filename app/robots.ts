// app/robots.ts
import type { MetadataRoute } from 'next';
import { getRuntimeSiteUrl } from '@/lib/seo/config';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await getRuntimeSiteUrl(process.env, { requireConfigured: true });
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/api',
          '/account',
          '/init',
          '/login',
          '/register',
          '/forgot-password',
          '/reset-password',
          '/activate',
          '/history',
          '/profile',
          '/worksheet/history',
          '/classes',
        ],
      },
    ],
    // Multiple sitemap directives are valid; search engines treat them as
    // peers. The core sitemap holds canonical pages and each collection has
    // its own file, so no URL is submitted twice.
    sitemap: [
      `${base}/sitemap.xml`,
      `${base}/sitemap/poetry.xml`,
      `${base}/sitemap/ancient.xml`,
      `${base}/sitemap/chars.xml`,
      `${base}/sitemap/etymology.xml`,
      `${base}/sitemap/sutras.xml`,
      `${base}/sitemap/stories.xml`,
      `${base}/sitemap/rare-chars.xml`,
      `${base}/sitemap/regional-arts.xml`,
      `${base}/sitemap/festivals.xml`,
      `${base}/sitemap/culture.xml`,
      `${base}/sitemap/heritage.xml`,
      `${base}/sitemap/guochao.xml`,
      `${base}/sitemap/guohua.xml`,
      `${base}/sitemap/dynasties.xml`,
    ],
  };
}
