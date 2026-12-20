// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { heritageItems } from '@/app/heritage/heritage-data';
import { heritageExtraParagraphs } from '@/app/heritage/heritage-enrichment';
import { festivalList } from '@/app/festivals/festivals-data';
import { customNote, FESTIVAL_QUOTE_EXTRA, originExtra } from '@/app/festivals/festivals-enrichment';
import { cultureFacts, quickReferences } from '@/app/culture/culture-facts';
import { readings } from '@/app/culture/readings';
import { cultureTopics } from '@/app/culture/topics';
import {
  factExtra,
  quickRefNoteExtra,
  readingExtra,
  topicNoteExtra,
} from '@/app/culture/culture-enrichment';
import { traditionalColors, guochaoFacets } from '@/app/guochao/guochao-data';
import { guochaoCities, guochaoTimeline } from '@/app/guochao/guochao-trends';
import {
  cityExtra,
  colorExtra,
  facetExtra,
  timelineExtra,
} from '@/app/guochao/guochao-enrichment';
import { regionGroups } from '@/app/regional-arts/regional-arts-data';
import { developmentExtra } from '@/app/regional-arts/regional-arts-enrichment';
import { dynastyPeriods } from '@/app/dynasties/dynasty-data';
import { cultureExtra } from '@/app/dynasties/dynasties-enrichment';

describe('全站文化栏目增补正文', () => {
  it('为全部 126 项非遗补充传承段落', () => {
    expect(heritageItems).toHaveLength(126);
    for (const item of heritageItems) {
      const paragraphs = heritageExtraParagraphs(item);
      expect(paragraphs.length).toBeGreaterThan(0);
      expect(paragraphs.join('').length).toBeGreaterThan(20);
    }
    // 原本只有一句 status 的条目要有专门撰写的两段正文
    expect(heritageExtraParagraphs(heritageItems.find((i) => i.id === 'nirenzhang')!)).toHaveLength(2);
  });

  it('为全部节日习俗补上说明，并为缺诗文的节日补上引文', () => {
    for (const festival of festivalList) {
      expect(originExtra(festival.id), festival.id).toBeDefined();
      festival.customs.forEach((_custom, index) => {
        const note = customNote(festival.id, index);
        expect(note, `${festival.id}[${index}]`).toBeDefined();
        expect(note!.length).toBeGreaterThan(10);
      });
    }
    for (const id of ['longtaitou', 'zhongyuan', 'laba', 'xiaonian']) {
      expect(FESTIVAL_QUOTE_EXTRA[id]).toBeDefined();
    }
  });

  it('为全部国学常识、导读与主题补充正文', () => {
    for (const list of Object.values(cultureFacts)) {
      for (const fact of list) {
        expect(factExtra(fact.term), fact.term).toBeDefined();
      }
    }
    for (const list of Object.values(readings)) {
      for (const reading of list) {
        expect(readingExtra(reading.title), reading.title).toBeDefined();
      }
    }
    for (const topic of cultureTopics) {
      expect(topicNoteExtra(topic.id), topic.id).toBeDefined();
    }
    for (const ref of quickReferences) {
      expect(quickRefNoteExtra(ref.label), ref.label).toBeDefined();
    }
  });

  it('为国潮的色卡、切面、城市与时间线补充正文', () => {
    for (const color of traditionalColors) expect(colorExtra(color.name), color.name).toBeDefined();
    for (const facet of guochaoFacets) expect(facetExtra(facet.id), facet.id).toBeDefined();
    for (const city of guochaoCities) expect(cityExtra(city.city), city.city).toBeDefined();
    for (const moment of guochaoTimeline) {
      expect(timelineExtra(moment.title), moment.title).toBeDefined();
    }
  });

  it('为全部各地技艺与朝代补充正文', () => {
    for (const group of regionGroups) {
      for (const art of group.arts) {
        expect(developmentExtra(art).length, art.id).toBeGreaterThan(20);
      }
    }
    for (const period of dynastyPeriods) {
      for (const era of period.eras) {
        expect(cultureExtra(era.id), era.id).toBeDefined();
      }
    }
  });
});
