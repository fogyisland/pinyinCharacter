import { getRuntimeSiteUrl, SITE_NAME } from './config';

/**
 * Serialize a JSON-LD object for injection into a `<script>` element.
 *
 * ⚠️ `JSON.stringify` alone is NOT safe in a `<script>` context.
 *
 * The HTML parser ends a script element at the FIRST `</script`, whether
 * or not it appears inside a JSON string. `JSON.stringify` escapes quotes
 * and backslashes, but NOT `<`, `>` or `/`, so a value containing
 * `</script>` closes the element early:
 *
 *   JSON.stringify({name: 'Book </script><script>alert(1)</script>'})
 *   → {"name":"Book </script><script>alert(1)</script>"}
 *
 * Everything after that closing tag is parsed as LIVE MARKUP in the
 * document, not as JSON-LD text — so it executes.
 *
 * The standard fix is to escape the characters that could close or open a
 * tag, using the JSON escape sequences so the string still parses to the
 * same value:
 *
 *   <  →  <   >  →  >   &  →  &
 *
 * The values here are not user input today (they are book titles, poem
 * titles, a dictionary meaning), but several of them ARE editable or
 * scraped — `chars.meaning_zh` is LLM-generated and admin-editable, and
 * the classics come from a third-party scrape. A single hostile record
 * would otherwise become stored XSS on the live site.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export interface PoemForJsonLd {
  title: string;
  author: string;
  dynasty: string;
  content: string[];
  url?: string;
}

export function buildCreativeWork(p: PoemForJsonLd) {
  return {
    '@context': 'https://schema.org',
    ...(p.url ? { '@id': p.url, url: p.url } : {}),
    '@type': 'CreativeWork',
    name: p.title,
    author: { '@type': 'Person', name: p.author || '佚名' },
    inLanguage: 'zh-CN',
    text: p.content.join('\n'),
  };
}

export interface ArticleForJsonLd {
  headline: string;
  description?: string;
  url: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
}

export function buildArticle(a: ArticleForJsonLd) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.headline,
    ...(a.description ? { description: a.description } : {}),
    mainEntityOfPage: { '@type': 'WebPage', '@id': a.url },
    url: a.url,
    inLanguage: 'zh-CN',
    author: { '@type': 'Organization', name: '字·韵' },
    publisher: { '@type': 'Organization', name: '字·韵' },
    ...(a.image ? { image: a.image } : {}),
    ...(a.datePublished ? { datePublished: a.datePublished } : {}),
    ...(a.dateModified ? { dateModified: a.dateModified } : {}),
  };
}

export interface BookForJsonLd {
  title: string;
  author: string | null;
  era: string | null;
  url?: string;
}

export function buildBook(b: BookForJsonLd) {
  // `datePublished` must be an ISO 8601 date/year. The manifest stores dynasty
  // names ("东汉", "战国", "明清"), which are not dates and make the whole
  // Book entity invalid. Keep them as temporalCoverage instead.
  const isoDate = b.era && /^\d{4}(-\d{2}-\d{2})?$/.test(b.era) ? b.era : null;
  return {
    '@context': 'https://schema.org',
    ...(b.url ? { '@id': b.url, url: b.url } : {}),
    '@type': 'Book',
    name: b.title,
    author: { '@type': 'Person', name: b.author || '佚名' },
    inLanguage: 'zh-CN',
    ...(isoDate ? { datePublished: isoDate } : {}),
    ...(!isoDate && b.era ? { temporalCoverage: b.era } : {}),
  };
}

export interface TermForJsonLd {
  char: string;
  meaning: string | null;
  url?: string;
}

export function buildDefinedTerm(t: TermForJsonLd) {
  return {
    '@context': 'https://schema.org',
    ...(t.url ? { '@id': t.url, url: t.url } : {}),
    '@type': 'DefinedTerm',
    name: t.char,
    ...(t.meaning ? { description: t.meaning } : {}),
    inLanguage: 'zh-CN',
  };
}

export async function buildBreadcrumbList(items: Array<{ name: string; url: string }>) {
  const base = await getRuntimeSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${base}${item.url.startsWith('/') ? item.url : '/' + item.url}`,
    })),
  };
}

export async function buildOrganization() {
  const base = await getRuntimeSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${base}/#organization`,
    name: SITE_NAME,
    url: base,
    logo: `${base}/logo.png`,
  };
}

export async function buildWebSite(searchTargetTemplate?: string) {
  const base = await getRuntimeSiteUrl();
  // Caller passes a fully-qualified URL template (e.g.
  // `https://example.com/dictionary?q={search_term_string}`). Default is the
  // legacy `/search?q=…` for back-compat with sites that have a /search route;
  // most sites should pass an explicit template pointing to their real search.
  const template = searchTargetTemplate || `${base}/search?q={search_term_string}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    name: SITE_NAME,
    url: base,
    publisher: { '@id': `${base}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: template,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}
