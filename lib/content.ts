import 'server-only';
import {
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
  mkdirSync,
  readdirSync,
} from 'node:fs';
import { join, resolve, sep } from 'node:path';
import type { RowDataPacket } from 'mysql2';
import { getPool } from './db';
import { CharContentSchema, ContentManifestSchema } from '@/scripts/schemas/content';
import type { CharContent } from '@/scripts/schemas/content';
import type { GetContentOptions } from './content-types';
import { getLegacyContentSchema, toSelectList } from './legacy-content-schema';
import { readJsonAuto } from './json-fs';

const CONTENT_DIR = join(process.cwd(), 'data', 'content');
const MANIFEST_FILE = join(process.cwd(), 'data', 'content-manifest.json');

/**
 * Build the path of a per-character content file, refusing anything that
 * could escape CONTENT_DIR. Page routes used to pass `decodeURIComponent()`
 * output straight through here, so `/stories/..%2F..%2Fpackage` could probe
 * arbitrary JSON files in the repository root.
 */
function safeContentFilePath(char: string): string | null {
  if (
    !char ||
    char.includes('/') ||
    char.includes('\\') ||
    char.includes('\0') ||
    char.includes('..')
  ) {
    return null;
  }
  const filePath = resolve(CONTENT_DIR, `${char}.json`);
  if (!filePath.startsWith(CONTENT_DIR + sep)) return null;
  return filePath;
}

/**
 * Parsed-content cache.
 *
 * The content JSON was re-read and re-validated (a full Zod pass) on every
 * call. On hot paths that hydrate dozens of chars (dictionary lists,
 * /api/chain/chars, related-by-radical) that is hundreds of redundant
 * validations per request for a result that never changes at runtime.
 *
 * We deliberately do NOT use the shared `readJsonAutoCached` here: it would
 * keep the raw JSON object alive next to the validated copy, doubling the
 * heap held for the 7.9k content files. Only the validated object is kept.
 *
 * Keyed by file path so the DB fallback path is untouched. Invalidated by
 * writeContent() so an admin edit takes effect immediately.
 */
const parsedContentCache = new Map<string, CharContent>();
const MAX_PARSED_CONTENT_ENTRIES = 4096;

function cacheParsedContent(filePath: string, value: CharContent): void {
  if (parsedContentCache.size >= MAX_PARSED_CONTENT_ENTRIES) {
    const oldest = parsedContentCache.keys().next().value;
    if (oldest !== undefined) parsedContentCache.delete(oldest);
  }
  parsedContentCache.set(filePath, value);
}

/**
 * A row of the legacy `chars` table, read by the DB fallback below.
 *
 * The rich schema carried the dict columns as JSON-encoded strings; the
 * slim schema only has `level` + `pinyin`. Columns that the running schema
 * does not have come back as `undefined`, hence the optional members.
 */
interface LegacyCharRow extends RowDataPacket {
  level?: number | null;
  pinyin?: string | null;
  meaning_zh?: string | null;
  meaning_en?: string | null;
  pinyin_alt?: string | null;
  variants?: string | null;
}

/** A row of the legacy `char_etymology` table. */
interface LegacyEtymologyRow extends RowDataPacket {
  story?: string | null;
  generated_by?: string | null;
  generated_at?: string | Date | null;
}

/** A row of the legacy `char_story` table. */
interface LegacyStoryRow extends RowDataPacket {
  story?: string | null;
}

/** A row of the legacy `rare_chars` table. */
interface LegacyRareCharRow extends RowDataPacket {
  pinyin?: string | null;
  meaning?: string | null;
  story?: string | null;
  generated_by?: string | null;
  generated_at?: string | Date | null;
}

/** A row of `chars` as the coverage stat reads it. */
interface CharLevelRow extends RowDataPacket {
  char: string;
  level: number;
}

function invalidateParsedContent(filePath: string): void {
  parsedContentCache.delete(filePath);
}

function stripThinking(s: string): string {
  return s
    .replace(/<think[^>]*>[\s\S]*?<\/think>/gi, '')
    .replace(/<thinking[^>]*>[\s\S]*?<\/thinking>/gi, '')
    .replace(/<reasoning[^>]*>[\s\S]*?<\/reasoning>/gi, '')
    .trim();
}

/**
 * Read a single char's content from JSON (preferred) or DB (legacy fallback).
 *
 * JSON shape (data/content/<char>.json) is the source of truth; see
 * scripts/schemas/content.ts. Falls back to aggregating four DB tables
 * (chars, char_etymology, char_story, rare_chars) for legacy installs that
 * haven't run export-content yet.
 */
export async function getContent(
  char: string,
  opts: GetContentOptions = {},
): Promise<CharContent | null> {
  // 1. Read from data/content/<char>.json (preferred). The Up/ deploy bundle
  //    ships .json.gz for these; readJsonAuto tries .json then .json.gz.
  if (!opts.dbOnly) {
    const filePath = safeContentFilePath(char);
    if (filePath) {
      const cached = parsedContentCache.get(filePath);
      if (cached) return cached;
      const raw = readJsonAuto(filePath);
      if (raw) {
        const parsed = CharContentSchema.parse(raw);
        cacheParsedContent(filePath, parsed);
        return parsed;
      }
    }
  }

  // 2. Legacy fallback: aggregate from DB tables, for a rich install that has
  //    not been migrated to the slim schema yet. Schema can be "slim" (6 cols
  //    in chars, no separate char_story) or "rich" (16+ cols + char_story
  //    table). `getLegacyContentSchema` reports which legacy columns this
  //    database actually has, so no query below can name a column that is not
  //    there — a slim install simply yields fewer fields.
  const pool = getPool();
  const schema = await getLegacyContentSchema(pool);

  const charColumns = ['level', 'pinyin', ...schema.chars];
  const [charRows] = await pool.query<LegacyCharRow[]>(
    `SELECT ${toSelectList(charColumns)}
     FROM chars WHERE \`char\` = ? LIMIT 1`,
    [char],
  );
  if (charRows.length === 0) return null;

  const etymRows: LegacyEtymologyRow[] =
    schema.etymology.length > 0
      ? (
          await pool.query<LegacyEtymologyRow[]>(
            `SELECT ${toSelectList(schema.etymology)}
             FROM char_etymology WHERE \`char\` = ? LIMIT 1`,
            [char],
          )
        )[0]
      : [];

  const storyRows: LegacyStoryRow[] = schema.hasCharStoryTable
    ? (
        await pool.query<LegacyStoryRow[]>(
          `SELECT story FROM char_story WHERE \`char\` = ? LIMIT 1`,
          [char],
        )
      )[0]
    : [];

  const rareColumns = ['pinyin', ...schema.rare];
  const [rareRows] = await pool.query<LegacyRareCharRow[]>(
    `SELECT ${toSelectList(rareColumns)}
     FROM rare_chars WHERE \`char\` = ? LIMIT 1`,
    [char],
  );

  const c = charRows[0];
  const content: CharContent = {
    char,
    pinyin: rareRows[0]?.pinyin ?? c.pinyin ?? '',
    level: c.level ?? undefined,
  };
  const dict: NonNullable<CharContent['dict']> = {};
  if (c.meaning_zh) dict.meaning_zh = stripThinking(c.meaning_zh);
  if (c.meaning_en) dict.meaning_en = stripThinking(c.meaning_en);
  if (c.pinyin_alt) {
    try {
      dict.pinyin_alt = JSON.parse(c.pinyin_alt);
    } catch {
      /* skip */
    }
  }
  if (c.variants) {
    try {
      dict.variants = JSON.parse(c.variants);
    } catch {
      /* skip */
    }
  }
  if (Object.keys(dict).length > 0) content.dict = dict;

  const et = etymRows[0];
  if (et && (et.story || et.generated_by || et.generated_at)) {
    content.etymology = {
      story: et.story ? stripThinking(et.story) : undefined,
      generated_by: et.generated_by ?? undefined,
      generated_at: et.generated_at ? new Date(et.generated_at).toISOString() : undefined,
    };
  }
  const st = storyRows[0];
  if (st?.story) content.hanzi_story = stripThinking(st.story);

  const r = rareRows[0];
  if (r && (r.meaning || r.story)) {
    content.rare = {
      meaning: r.meaning ? stripThinking(r.meaning) : undefined,
      story: r.story ? stripThinking(r.story) : undefined,
      generated_by: r.generated_by ?? undefined,
      generated_at: r.generated_at ? new Date(r.generated_at).toISOString() : undefined,
    };
  }

  const stamps = [content.etymology?.generated_at, content.rare?.generated_at].filter(
    Boolean,
  ) as string[];
  if (stamps.length > 0) {
    stamps.sort().reverse();
    content.generated_at = stamps[0];
    const byWho = content.etymology?.generated_by ?? content.rare?.generated_by;
    if (byWho) content.generated_by = byWho;
  }

  return content;
}

/**
 * Read content synchronously from data/content/<char>.json only. Used by
 * build scripts and any non-RSC code that needs to skip the DB fallback.
 */
export function readContentFromFs(char: string): CharContent | null {
  const filePath = join(CONTENT_DIR, `${char}.json`);
  const cached = parsedContentCache.get(filePath);
  if (cached) return cached;
  const raw = readJsonAuto(filePath);
  if (!raw) return null;
  try {
    const parsed = CharContentSchema.parse(raw);
    parsedContentCache.set(filePath, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export interface WriteContentOptions {
  /** Merge into existing file instead of overwriting (preserves unset fields). */
  merge?: boolean;
}

/**
 * Write content to data/content/<char>.json atomically. Validates against
 * CharContentSchema before writing. Pass merge=true to preserve existing
 * fields (so a single-field write doesn't erase other fields).
 *
 * If the content doesn't pass schema validation (e.g. empty char), throws.
 */
export function writeContent(
  char: string,
  content: Partial<CharContent>,
  opts: WriteContentOptions = {},
): CharContent {
  if (!existsSync(CONTENT_DIR)) mkdirSync(CONTENT_DIR, { recursive: true });

  let merged: CharContent;
  if (opts.merge) {
    const existing = readContentFromFs(char);
    merged = { ...(existing ?? { char, pinyin: '' }), ...content, char };
  } else {
    merged = { char, pinyin: content.pinyin ?? '', ...content };
  }

  const validated = CharContentSchema.parse(merged);
  const filePath = join(CONTENT_DIR, `${char}.json`);
  const tmp = `${filePath}.tmp`;
  writeFileSync(tmp, JSON.stringify(validated, null, 2) + '\n', 'utf8');
  renameSync(tmp, filePath);
  invalidateParsedContent(filePath);
  updateStoryIndex(char, validated);
  return validated;
}

export interface ContentCoverageByLevel {
  level: number;
  total: number;
  with_story: number;
}

export interface ContentCoverage {
  totalChars: number;
  withStory: number;
  byLevel: ContentCoverageByLevel[];
}

/**
 * Coverage stats aligned to DB chars as the anchor. A char "has story"
 * iff it exists in `chars` AND `data/content/<char>.json` has a non-empty
 * `etymology.story`. The `char_etymology` table is intentionally NOT used
 * (legacy cache, empty on slim-schema installs); JSON is the source of
 * truth per Plan content-bulk-gen (2026-06-17).
 *
 * Why anchored to DB: the manifest counts JSON files (incl. orphan files
 * whose char was dropped from DB), so manifest.byField.etymology_story can
 * drift from the per-DB-char coverage we actually want. Iterating
 * DB-side gives a self-consistent numerator + denominator.
 *
 * Performance: "which chars have an etymology story" only depends on the
 * JSON files, so it is indexed once per process (`buildStoryIndex`) instead
 * of re-reading 8k+ files on every admin render (~960 ms per request before).
 * The DB-side totals are cheap and are re-read on every call.
 */
let storyIndex: Set<string> | null = null;

/** Chars whose content JSON carries a non-empty `etymology.story`. */
function getStoryIndex(): Set<string> {
  if (storyIndex) return storyIndex;
  storyIndex = buildStoryIndex();
  return storyIndex;
}

function buildStoryIndex(): Set<string> {
  const index = new Set<string>();
  let files: string[] = [];
  try {
    files = readdirSync(CONTENT_DIR);
  } catch {
    return index;
  }
  for (const file of files) {
    // The deploy bundle ships `<char>.json.gz`, dev ships `<char>.json`.
    const name = file.endsWith('.gz') ? file.slice(0, -3) : file;
    if (!name.endsWith('.json')) continue;
    const char = name.slice(0, -5);
    const raw = readJsonAuto(join(CONTENT_DIR, `${char}.json`)) as {
      etymology?: { story?: string };
    } | null;
    if (raw?.etymology?.story) index.add(char);
  }
  return index;
}

/** Keep the story index in sync after a content write. */
function updateStoryIndex(char: string, content: CharContent): void {
  if (!storyIndex) return;
  if (content.etymology?.story) storyIndex.add(char);
  else storyIndex.delete(char);
}

export async function getContentCoverage(): Promise<ContentCoverage> {
  const pool = getPool();
  const [charRows] = await pool.query<CharLevelRow[]>(
    `SELECT \`char\`, level FROM chars ORDER BY level`,
  );
  const totalChars = charRows.length;

  // Manifest is only used as a hint for the global "已生成字源" stat when
  // the DB is empty (e.g. fresh deploy before any chars are seeded). When
  // DB has chars, we always count from JSON files anchored to those chars.
  let manifestTotal = 0;
  if (totalChars === 0 && existsSync(MANIFEST_FILE)) {
    try {
      const manifest = ContentManifestSchema.parse(JSON.parse(readFileSync(MANIFEST_FILE, 'utf8')));
      manifestTotal = manifest.byField.etymology_story;
    } catch {
      // ignore
    }
  }

  const withStoryChars = getStoryIndex();
  let withStory = 0;
  const byLevelMap = new Map<number, number>();
  const byLevelTotals = new Map<number, number>();
  for (const row of charRows) {
    const level = Number(row.level);
    byLevelTotals.set(level, (byLevelTotals.get(level) ?? 0) + 1);
    if (!withStoryChars.has(row.char)) continue;
    withStory++;
    byLevelMap.set(level, (byLevelMap.get(level) ?? 0) + 1);
  }

  const byLevel: ContentCoverageByLevel[] = [...byLevelTotals.entries()]
    .sort(([a], [b]) => a - b)
    .map(([level, total]) => ({
      level,
      total,
      with_story: byLevelMap.get(level) ?? 0,
    }));

  return {
    totalChars,
    withStory: totalChars > 0 ? withStory : manifestTotal,
    byLevel,
  };
}
