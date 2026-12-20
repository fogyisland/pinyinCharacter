/** 各地技艺的数据结构。 */

export type ArtCategory = '戏曲' | '曲艺' | '乐舞' | '民俗技艺';

export interface ArtImage {
  src: string;
  alt: string;
  caption: string;
}

export interface RegionalArt {
  id: string;
  name: string;
  region: string;
  category: ArtCategory;
  /** 一句话概括它是什么。 */
  intro: string;
  /** 起源：它从什么土壤里长出来。 */
  origin: string;
  /** 发展：它如何变成今天的样子。 */
  development: string;
  /** 代表剧目或曲目。 */
  representative: string;
  /** 非遗级别。 */
  status: string;
  /** 仅核心项目配图。 */
  image?: ArtImage;
}

export interface RegionGroup {
  id: string;
  label: string;
  note: string;
  arts: readonly RegionalArt[];
}
