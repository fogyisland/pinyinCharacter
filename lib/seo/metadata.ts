import type { Metadata } from 'next';
import { getRuntimeSiteUrl } from './config';

export interface BuildMetadataArgs {
  title: string;
  description: string;
  path: string;
  ogType?: 'website' | 'article' | 'book';
  image?: string;
}

/** 1200x630 social-card image generated from the brand mark. */
export const DEFAULT_OG_IMAGE = '/og-default.png';

export async function buildMetadata(args: BuildMetadataArgs): Promise<Metadata> {
  // Honor the admin-configured site URL override so canonical + og:url use
  // the real production domain instead of localhost.
  const base = await getRuntimeSiteUrl();
  const canonical = /^https?:\/\//.test(args.path)
    ? args.path
    : `${base}${args.path.startsWith('/') ? args.path : `/${args.path}`}`;
  const ogType = args.ogType ?? 'website';
  const image = args.image ?? DEFAULT_OG_IMAGE;
  return {
    // The root layout defines a title template; pages use `absolute` so a
    // title that already includes the brand is not suffixed a second time.
    title: { absolute: args.title },
    description: args.description,
    alternates: { canonical },
    openGraph: {
      title: args.title,
      description: args.description,
      url: canonical,
      type: ogType,
      siteName: '字·韵',
      locale: 'zh_CN',
      images: [{ url: image, width: 1200, height: 630, alt: '字·韵 — 汉字与拼音互转' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: args.title,
      description: args.description,
      images: [image],
    },
  };
}
