/**
 * Build `data/rare-chars-index.json` from data/content/*.json(.gz).
 *
 * The MCP rare-character tools must not touch MySQL, but scanning 7909 content
 * files on every request would be far too slow. This index is the file-only
 * equivalent of the `rare_chars` table: regenerate it after copying a new
 * data/content/ bundle into the server.
 */
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readJsonAuto } from '../lib/json-fs';

const DATA_DIR = join(process.cwd(), 'data');

interface RareEntry {
  char: string;
  pinyin: string;
  meaning: string;
}

function isRare(value: unknown): value is {
  char: string;
  pinyin?: string;
  rare?: { meaning?: string };
} {
  return typeof value === 'object' && value !== null && 'char' in value;
}

function main(): void {
  const dir = join(DATA_DIR, 'content');
  const seen = new Set<string>();
  const entries: RareEntry[] = [];

  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.json') && !file.endsWith('.json.gz')) continue;
    const name = file.replace(/\.gz$/, '');
    if (seen.has(name)) continue;
    seen.add(name);
    const value = readJsonAuto(join(dir, name));
    if (!isRare(value)) continue;
    const meaning = value.rare?.meaning?.trim();
    if (!meaning) continue;
    entries.push({ char: value.char, pinyin: value.pinyin ?? '', meaning });
  }

  entries.sort((a, b) => a.char.localeCompare(b.char));
  const target = join(DATA_DIR, 'rare-chars-index.json');
  writeFileSync(target, JSON.stringify(entries), 'utf8');
  console.log(`OK  ${target} (${entries.length} rare characters)`);
}

main();
