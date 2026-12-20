import { describe, expect, it } from 'vitest';
import { connectTestClient, toolData } from './route-harness';

/**
 * Every culture column exposed through MCP, driven over the real transport.
 * A tool that reads a missing file or returns an empty payload fails here.
 */
describe('the culture tools', () => {
  it('lists and reads an idiom', async () => {
    const { client, close } = await connectTestClient();
    try {
      const list = toolData(
        await client.callTool({ name: 'list_idioms', arguments: { q: '昂首' } }),
      ) as { total: number; items: { word: string }[] };
      expect(list.total).toBeGreaterThan(0);
      expect(list.items[0]?.word).toBe('昂首挺胸');

      const idiom = toolData(
        await client.callTool({ name: 'get_idiom', arguments: { word: '昂首挺胸' } }),
      ) as { word: string; meaning: string };
      expect(idiom.word).toBe('昂首挺胸');
      expect(idiom.meaning.length).toBeGreaterThan(0);
    } finally {
      await close();
    }
  });

  it('lists and reads a rare character', async () => {
    const { client, close } = await connectTestClient();
    try {
      const list = toolData(
        await client.callTool({ name: 'list_rare_chars', arguments: { page: 1, pageSize: 5 } }),
      ) as { total: number; items: unknown[] };
      expect(list.total).toBeGreaterThan(1000);
      expect(list.items).toHaveLength(5);

      const rare = toolData(
        await client.callTool({ name: 'get_rare_char', arguments: { char: '㑇' } }),
      ) as { char: string; pinyin: string };
      expect(rare.char).toBe('㑇');
      expect(rare.pinyin).toBe('zhòu');
    } finally {
      await close();
    }
  });

  it('reads traditional culture topics and guochao trends', async () => {
    const { client, close } = await connectTestClient();
    try {
      const topics = toolData(
        await client.callTool({ name: 'list_culture_topics', arguments: {} }),
      ) as { total: number };
      expect(topics.total).toBe(5);

      const topic = toolData(
        await client.callTool({ name: 'get_culture_topic', arguments: { id: 'crafts' } }),
      ) as { readings: unknown[]; facts: unknown[] };
      expect(topic.readings.length).toBeGreaterThan(0);
      expect(topic.facts.length).toBeGreaterThan(0);

      const trends = toolData(
        await client.callTool({ name: 'list_guochao_trends', arguments: {} }),
      ) as { total: number };
      expect(trends.total).toBe(10);

      const trend = toolData(
        await client.callTool({ name: 'get_guochao_trend', arguments: { id: 'hanfu-daily' } }),
      ) as { trend: { name: string }; cities: unknown[] };
      expect(trend.trend.name).toContain('汉服');
      expect(trend.cities.length).toBeGreaterThan(0);
    } finally {
      await close();
    }
  });

  it('reads both Chinese painting entries and their long-form articles', async () => {
    const { client, close } = await connectTestClient();
    try {
      const list = toolData(
        await client.callTool({ name: 'list_guohua_entries', arguments: {} }),
      ) as { total: number; items: { kind: string }[] };
      expect(list.total).toBe(10);
      expect(list.items.filter((item) => item.kind === 'era')).toHaveLength(6);
      expect(list.items.filter((item) => item.kind === 'trait')).toHaveLength(4);

      const detail = toolData(
        await client.callTool({ name: 'get_guohua_detail', arguments: { id: 'song' } }),
      ) as { title: string; sections: { heading: string }[] };
      expect(detail.title).toBe('宋');
      expect(detail.sections.length).toBeGreaterThanOrEqual(5);
    } finally {
      await close();
    }
  });

  it('reads heritage, festivals, regional arts and dynasties', async () => {
    const { client, close } = await connectTestClient();
    try {
      const heritage = toolData(
        await client.callTool({ name: 'get_heritage_item', arguments: { id: 'nirenzhang' } }),
      ) as { name: string; transmission: string[] };
      expect(heritage.name).toBe('天津泥人张');
      expect(heritage.transmission.length).toBe(2);

      const festival = toolData(
        await client.callTool({ name: 'get_festival', arguments: { id: 'laba' } }),
      ) as { name: string; quote: { text: string }; customNotes: { note: string }[] };
      expect(festival.name).toBe('腊八节');
      expect(festival.quote.text.length).toBeGreaterThan(0);
      expect(festival.customNotes.every((entry) => entry.note.length > 0)).toBe(true);

      const art = toolData(
        await client.callTool({ name: 'get_regional_art', arguments: { id: 'jingju' } }),
      ) as { name: string; image: { src: string } };
      expect(art.name).toBe('京剧');
      expect(art.image.src).toContain('/images/');

      const dynasty = toolData(
        await client.callTool({ name: 'get_dynasty', arguments: { id: 'northern-song' } }),
      ) as { name: string; period: string };
      expect(dynasty.name).toContain('宋');
      expect(dynasty.period.length).toBeGreaterThan(0);
    } finally {
      await close();
    }
  });
});
