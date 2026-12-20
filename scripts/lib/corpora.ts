import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Shared downloader for the two public corpora used by both `dict:words` and
 * `dict:tone`. Previously each script downloaded the same ~8 MB through its
 * own mirror × retry implementation; a disk cache keyed by the source URL
 * list removes the duplicate transfer and lets both scripts share one retry
 * policy.
 */
const CACHE_DIR = join(process.cwd(), 'data', '.cache');

function cachePath(urls: readonly string[]): string {
  const key = createHash('sha256').update(urls.join('\n')).digest('hex').slice(0, 16);
  return join(CACHE_DIR, `${key}.txt`);
}

export interface LoadCorpusOptions {
  attempts?: number;
  /** Bypass the on-disk cache and re-download. */
  refresh?: boolean;
}

export async function loadCorpus(
  urls: readonly string[],
  options: LoadCorpusOptions = {},
): Promise<string> {
  const path = cachePath(urls);
  if (!options.refresh) {
    try {
      return readFileSync(path, 'utf8');
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT' && code !== 'EISDIR') {
        console.warn('[corpora] could not read the cache entry:', error);
      }
    }
  }

  const attempts = options.attempts ?? 2;
  let lastError: unknown = null;
  for (const url of urls) {
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`fetch ${url} -> ${res.status}`);
        const text = await res.text();
        mkdirSync(CACHE_DIR, { recursive: true });
        writeFileSync(path, text, 'utf8');
        return text;
      } catch (error) {
        lastError = error;
        console.log(`  attempt ${attempt}/${attempts} failed: ${String(error).slice(0, 80)}`);
        if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
      }
    }
  }
  throw new Error(`every source failed: ${String(lastError)}`);
}
