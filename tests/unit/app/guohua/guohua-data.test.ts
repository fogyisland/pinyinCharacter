// @vitest-environment node
import { describe, it, expect } from 'vitest';
import {
  guohuaBridge,
  guomanTraits,
  paintingEras,
  paintingGenres,
  paintingTechniques,
} from '@/app/guohua/guohua-data';
import { findGuohuaDetail, guohuaDetailViews } from '@/app/guohua/guohua-details';

describe('国画栏目数据', () => {
  it('covers the major dynasties of Chinese painting', () => {
    const dynasties = paintingEras.map((era) => era.dynasty).join(' ');
    expect(paintingEras).toHaveLength(6);
    for (const keyword of ['两汉', '魏晋', '隋唐', '宋', '元', '明清']) {
      expect(dynasties).toContain(keyword);
    }
    // 每个时代都要给出特点、代表画家与作品，不能只有标题
    for (const era of paintingEras) {
      expect(era.traits.length).toBeGreaterThanOrEqual(3);
      expect(era.masters.length).toBeGreaterThan(0);
      expect(era.works.length).toBeGreaterThan(0);
      expect(era.legacy.length).toBeGreaterThan(0);
    }
  });

  it('covers the defining traits of contemporary Chinese animation', () => {
    const titles = guomanTraits.map((trait) => trait.title).join(' ');
    expect(guomanTraits).toHaveLength(4);
    for (const keyword of ['传统美学', '神话', '写意', '工业化']) {
      expect(titles).toContain(keyword);
    }
    for (const trait of guomanTraits) {
      expect(trait.points.length).toBeGreaterThanOrEqual(3);
      expect(trait.examples.length).toBeGreaterThan(0);
    }
  });

  it('documents the three genres and three brush methods', () => {
    expect(paintingGenres.map((genre) => genre.name)).toEqual(['人物画', '山水画', '花鸟画']);
    expect(paintingTechniques.map((technique) => technique.name)).toEqual(['工笔', '写意', '兼工带写']);
  });

  it('points every card at an existing local illustration', () => {
    for (const item of [...paintingEras, ...guomanTraits]) {
      expect(item.image.src).toMatch(/^\/images\//);
      expect(item.image.alt.length).toBeGreaterThan(0);
    }
  });

  it('has a long-form detail page for every card', () => {
    const cardIds = [...paintingEras, ...guomanTraits].map((item) => item.id);
    expect(guohuaDetailViews).toHaveLength(cardIds.length);
    for (const id of cardIds) {
      const detail = findGuohuaDetail(id);
      expect(detail, `missing detail for ${id}`).toBeDefined();
      if (!detail) continue;
      expect(detail.sections.length).toBeGreaterThanOrEqual(5);
      for (const section of detail.sections) {
        expect(section.paragraphs.length).toBeGreaterThanOrEqual(2);
      }
      // 详情页正文要明显长于卡片摘要（五章、十段以上）
      const paragraphs = detail.sections.flatMap((section) => section.paragraphs);
      expect(paragraphs.length).toBeGreaterThanOrEqual(10);
      const bodyLength = paragraphs.join('').length;
      expect(bodyLength).toBeGreaterThan(800);
    }
  });

  it('splits details into six dynasties and four guoman traits', () => {
    expect(guohuaDetailViews.filter((view) => view.kind === 'era')).toHaveLength(6);
    expect(guohuaDetailViews.filter((view) => view.kind === 'trait')).toHaveLength(4);
  });

  it('includes classical quotations on the era pages', () => {
    const quoted = guohuaDetailViews.filter((view) =>
      view.sections.some((section) => section.quote !== undefined),
    );
    expect(quoted.length).toBeGreaterThanOrEqual(4);
    for (const view of quoted) {
      for (const section of view.sections) {
        if (section.quote) {
          expect(section.quote.text.length).toBeGreaterThan(0);
          expect(section.quote.source.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('maps classical principles to modern animation practice', () => {
    expect(guohuaBridge).toHaveLength(6);
    for (const item of guohuaBridge) {
      expect(item.ancient.length).toBeGreaterThan(0);
      expect(item.modern.length).toBeGreaterThan(0);
      expect(item.note.length).toBeGreaterThan(10);
    }
  });
});
