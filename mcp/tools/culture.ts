import { z } from 'zod';
import { join } from 'node:path';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { readJsonAuto } from '@/lib/json-fs';
import { cultureFacts } from '@/app/culture/culture-facts';
import { cultureTopics } from '@/app/culture/topics';
import { readings } from '@/app/culture/readings';
import { traditionalColors, guochaoFacets } from '@/app/guochao/guochao-data';
import { findTrend, guochaoCities, guochaoTimeline, guochaoTrendGroups } from '@/app/guochao/guochao-trends';
import { guohuaBridge, guomanTraits, paintingEras } from '@/app/guohua/guohua-data';
import { findGuohuaDetail } from '@/app/guohua/guohua-details';
import { findHeritage, heritageImage, heritageItems } from '@/app/heritage/heritage-data';
import { heritageExtraParagraphs } from '@/app/heritage/heritage-enrichment';
import { festivalList } from '@/app/festivals/festivals-data';
import { FESTIVAL_QUOTE_EXTRA, customNote, originExtra } from '@/app/festivals/festivals-enrichment';
import { artImage, regionGroups } from '@/app/regional-arts/regional-arts-data';
import { dynastyPeriods, findDynasty } from '@/app/dynasties/dynasty-data';
import { McpError, notFound } from '../errors';
import { runTool } from '../tool-result';
import { requireCjkChar, requireText } from './shared';

/**
 * The culture tools — every content column the site exposes beyond the core
 * character/pinyin/poetry tools. Like the other MCP tools they read files,
 * never MySQL, so the server still works without a database.
 */

const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

const DATA_DIR = join(process.cwd(), 'data');
const DEFAULT_PAGE_SIZE = 12;

function jsonFile<T>(name: string): T {
  const value = readJsonAuto(join(DATA_DIR, name));
  if (!value) {
    throw new McpError('data_unavailable', `${name} is missing or unreadable`);
  }
  return value as T;
}

interface ListArgs {
  q?: string;
  page?: number;
  pageSize?: number;
}

function list<T>(
  all: readonly T[],
  args: ListArgs,
  search: (item: T) => string,
  project: (item: T) => unknown,
): { total: number; page: number; pageSize: number; items: unknown[] } {
  const query = args.q?.trim().toLowerCase() ?? '';
  const matched = query
    ? all.filter((item) => search(item).toLowerCase().includes(query))
    : [...all];
  const pageSize = Math.min(50, Math.max(1, args.pageSize ?? DEFAULT_PAGE_SIZE));
  const page = Math.max(1, args.page ?? 1);
  const start = (page - 1) * pageSize;
  return {
    total: matched.length,
    page,
    pageSize,
    items: matched.slice(start, start + pageSize).map(project),
  };
}

const listSchema = {
  q: z.string().max(80).optional().describe('a search term matched against the name/title'),
  page: z.number().int().min(1).optional().describe('the page number, 1-based'),
  pageSize: z
    .number()
    .int()
    .min(1)
    .max(50)
    .optional()
    .describe(`how many entries a page holds (default ${DEFAULT_PAGE_SIZE})`),
};

export function registerCultureTools(server: McpServer): void {
  // ── 成语 ────────────────────────────────────────────────────
  interface Idiom {
    word: string;
    pinyin: string;
    meaning: string;
    level: number;
    category: string;
    source?: string;
  }
  const idiomList = () => jsonFile<Idiom[]>('idioms.json');

  server.registerTool(
    'list_idioms',
    {
      title: 'List the Chinese idioms',
      description: 'The idiom collection with word, pinyin, meaning, level, category and source.',
      inputSchema: listSchema,
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => ({
        data: list(idiomList(), args, (i) => `${i.word} ${i.pinyin} ${i.meaning} ${i.category}`, (i) => ({
          word: i.word,
          pinyin: i.pinyin,
          meaning: i.meaning,
          level: i.level,
          category: i.category,
        })),
      })),
  );

  server.registerTool(
    'get_idiom',
    {
      title: 'Look up one Chinese idiom',
      description: 'One idiom: its pinyin, meaning, difficulty level, category and source.',
      inputSchema: { word: z.string().min(1).max(20).describe('the four-character idiom to look up') },
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => {
        const word = requireText(args.word, 'word', 20);
        const idiom = idiomList().find((i) => i.word === word);
        if (!idiom) throw notFound('idiom', word);
        return { data: idiom };
      }),
  );

  // ── 罕见字 ──────────────────────────────────────────────────
  interface RareEntry {
    char: string;
    pinyin: string;
    meaning: string;
  }
  const rareList = () => jsonFile<RareEntry[]>('rare-chars-index.json');

  server.registerTool(
    'list_rare_chars',
    {
      title: 'List the rare Han characters',
      description: 'Rare characters with their reading and meaning, from the local content index.',
      inputSchema: listSchema,
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => ({
        data: list(rareList(), args, (i) => `${i.char} ${i.pinyin} ${i.meaning}`, (i) => i),
      })),
  );

  server.registerTool(
    'get_rare_char',
    {
      title: 'Look up one rare Han character',
      description: 'One rare character: its reading, meaning, variants and etymology story.',
      inputSchema: { char: z.string().min(1).max(4).describe('exactly one Han character') },
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => {
        const char = requireCjkChar(args.char);
        const entry = rareList().find((i) => i.char === char);
        if (!entry) throw notFound('rare character', char);
        const full = readJsonAuto(join(DATA_DIR, 'content', `${char}.json`)) as
          | { dict?: unknown; etymology?: unknown; rare?: unknown }
          | null;
        return { data: { ...entry, dict: full?.dict ?? null, etymology: full?.etymology ?? null } };
      }),
  );

  // ── 传统文化 ────────────────────────────────────────────────
  server.registerTool(
    'list_culture_topics',
    {
      title: 'List the traditional culture topics',
      description: 'The five traditional-culture themes, with their subtitle and reading count.',
      inputSchema: listSchema,
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => ({
        data: list(
          cultureTopics,
          args,
          (t) => `${t.title} ${t.subtitle}`,
          (t) => ({
            id: t.id,
            title: t.title,
            subtitle: t.subtitle,
            readings: ((readings as Record<string, unknown[]>)[t.id] ?? []).length,
            facts: ((cultureFacts as Record<string, unknown[]>)[t.id] ?? []).length,
          }),
        ),
      })),
  );

  server.registerTool(
    'get_culture_topic',
    {
      title: 'Read one traditional culture topic',
      description: 'One theme: its introduction, passage, all classical readings and common-knowledge entries.',
      inputSchema: { id: z.string().min(1).max(40).describe('the topic id — list_culture_topics reports them') },
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => {
        const id = requireText(args.id, 'id', 40);
        const topic = cultureTopics.find((t) => t.id === id);
        if (!topic) throw notFound('culture topic', id);
        return {
          data: {
            topic,
            readings: (readings as Record<string, unknown[]>)[id] ?? [],
            facts: (cultureFacts as Record<string, unknown[]>)[id] ?? [],
          },
        };
      }),
  );

  // ── 国潮 ────────────────────────────────────────────────────
  const trendList = () => guochaoTrendGroups.flatMap((group) => group.trends);
  server.registerTool(
    'list_guochao_trends',
    {
      title: 'List the guochao trends',
      description: 'Current Chinese-trend movements, with a summary and the group they belong to.',
      inputSchema: listSchema,
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => ({
        data: list(
          trendList(),
          args,
          (t) => `${t.name} ${t.summary}`,
          (t) => ({ id: t.id, name: t.name, summary: t.summary }),
        ),
      })),
  );

  server.registerTool(
    'get_guochao_trend',
    {
      title: 'Read one guochao trend',
      description: 'One trend: why it is popular, its examples, origins, related links, colours and cities.',
      inputSchema: { id: z.string().min(1).max(60).describe('the trend id — list_guochao_trends reports it') },
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => {
        const id = requireText(args.id, 'id', 60);
        const found = findTrend(id);
        if (!found) throw notFound('guochao trend', id);
        return {
          data: {
            trend: found.trend,
            group: found.group.label,
            facets: guochaoFacets,
            traditionalColors,
            cities: guochaoCities,
            timeline: guochaoTimeline,
          },
        };
      }),
  );

  // ── 国画 ────────────────────────────────────────────────────
  const guohuaEntries = [
    ...paintingEras.map((era) => ({
      id: era.id,
      title: era.dynasty,
      kind: 'era' as const,
      summary: era.summary,
    })),
    ...guomanTraits.map((trait) => ({
      id: trait.id,
      title: trait.title,
      kind: 'trait' as const,
      summary: trait.summary,
    })),
  ];
  server.registerTool(
    'list_guohua_entries',
    {
      title: 'List the Chinese painting entries',
      description: 'Six dynasties of painting and four traits of contemporary Chinese animation.',
      inputSchema: listSchema,
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => ({
        data: list(guohuaEntries, args, (e) => `${e.title} ${e.summary}`, (e) => e),
      })),
  );

  server.registerTool(
    'get_guohua_detail',
    {
      title: 'Read one Chinese painting article',
      description: 'One dynasty or animation trait: the full long-form article with its chapters and quotations.',
      inputSchema: { id: z.string().min(1).max(60).describe('the entry id — list_guohua_entries reports it') },
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => {
        const id = requireText(args.id, 'id', 60);
        const detail = findGuohuaDetail(id);
        if (!detail) throw notFound('Chinese painting entry', id);
        return { data: { ...detail, bridge: guohuaBridge } };
      }),
  );

  // ── 非遗 ────────────────────────────────────────────────────
  server.registerTool(
    'list_heritage_items',
    {
      title: 'List the intangible cultural heritage items',
      description: 'The heritage items with their category, region, level and one-line introduction.',
      inputSchema: listSchema,
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => ({
        data: list(
          heritageItems,
          args,
          (i) => `${i.name} ${i.intro} ${i.region}`,
          (i) => ({ id: i.id, name: i.name, category: i.category, region: i.region, intro: i.intro }),
        ),
      })),
  );

  server.registerTool(
    'get_heritage_item',
    {
      title: 'Read one heritage item',
      description: 'One item: origin, technique, status, transmission notes and its illustration.',
      inputSchema: { id: z.string().min(1).max(80).describe('the item id — list_heritage_items reports it') },
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => {
        const id = requireText(args.id, 'id', 80);
        const item = findHeritage(id);
        if (!item) throw notFound('heritage item', id);
        return {
          data: { ...item, image: heritageImage(item), transmission: heritageExtraParagraphs(item) },
        };
      }),
  );

  // ── 传统节日 ────────────────────────────────────────────────
  server.registerTool(
    'list_festivals',
    {
      title: 'List the traditional festivals',
      description: 'The festivals with their date, one-line summary and number of customs.',
      inputSchema: listSchema,
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => ({
        data: list(
          festivalList,
          args,
          (f) => `${f.name} ${f.date} ${f.summary}`,
          (f) => ({ id: f.id, name: f.name, date: f.date, summary: f.summary, customs: f.customs.length }),
        ),
      })),
  );

  server.registerTool(
    'get_festival',
    {
      title: 'Read one traditional festival',
      description: 'One festival: origin, each custom explained, the related poem and its illustration.',
      inputSchema: { id: z.string().min(1).max(40).describe('the festival id — list_festivals reports it') },
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => {
        const id = requireText(args.id, 'id', 40);
        const festival = festivalList.find((f) => f.id === id);
        if (!festival) throw notFound('festival', id);
        return {
          data: {
            ...festival,
            quote: festival.quote ?? FESTIVAL_QUOTE_EXTRA[id] ?? null,
            originExtra: originExtra(id) ?? null,
            customNotes: festival.customs.map((custom, index) => ({
              custom,
              note: customNote(id, index) ?? '',
            })),
          },
        };
      }),
  );

  // ── 各地技艺 ────────────────────────────────────────────────
  const allArts = () => regionGroups.flatMap((group) => group.arts);
  server.registerTool(
    'list_regional_arts',
    {
      title: 'List the regional arts',
      description: 'Traditional arts by region and category — opera, folk arts, music, dance and crafts.',
      inputSchema: listSchema,
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => ({
        data: list(
          allArts(),
          args,
          (a) => `${a.name} ${a.region} ${a.category} ${a.intro}`,
          (a) => ({ id: a.id, name: a.name, region: a.region, category: a.category, intro: a.intro }),
        ),
      })),
  );

  server.registerTool(
    'get_regional_art',
    {
      title: 'Read one regional art',
      description: 'One art: its origin, development, representative works and transmission status.',
      inputSchema: { id: z.string().min(1).max(80).describe('the art id — list_regional_arts reports it') },
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => {
        const id = requireText(args.id, 'id', 80);
        const art = allArts().find((a) => a.id === id);
        if (!art) throw notFound('regional art', id);
        return { data: { ...art, image: artImage(art) } };
      }),
  );

  // ── 朝代 ────────────────────────────────────────────────────
  const allEras = () => dynastyPeriods.flatMap((period) => period.eras);
  server.registerTool(
    'list_dynasties',
    {
      title: 'List the Chinese dynasties',
      description: 'The dynasty timeline with capital, keyword, dates and one-line summary.',
      inputSchema: listSchema,
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => ({
        data: list(
          allEras(),
          args,
          (e) => `${e.name} ${e.range} ${e.summary}`,
          (e) => ({ id: e.id, name: e.name, range: e.range, capital: e.capital, summary: e.summary }),
        ),
      })),
  );

  server.registerTool(
    'get_dynasty',
    {
      title: 'Read one dynasty',
      description: 'One dynasty: its key events, notable figures, culture and the site links for further reading.',
      inputSchema: { id: z.string().min(1).max(40).describe('the dynasty id — list_dynasties reports it') },
      annotations: READ_ONLY,
    },
    async (args) =>
      runTool(async () => {
        const id = requireText(args.id, 'id', 40);
        const found = findDynasty(id);
        if (!found) throw notFound('dynasty', id);
        return { data: { ...found.era, period: found.period.label } };
      }),
  );
}
