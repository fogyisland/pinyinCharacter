/**
 * 国潮栏目内容。
 *
 * 「国潮」不是把传统纹样贴在现代商品上，而是把传统的文字、色彩、器物与
 * 叙事转译成今天仍在使用的设计语言。这里按四个切面组织，每个切面都给出
 * 站内可继续深入的入口。
 */

export interface AttireGalleryItem {
  era: string;
  image: string;
  alt: string;
  caption: string;
}

/** 历代服饰图集（AI 生成的国风工笔插画），放在页面右侧展示。 */
export const attireGallery: readonly AttireGalleryItem[] = [
  {
    era: '商周',
    image: '/images/guochao/attire-shangzhou.webp',
    alt: '商周时期士人服饰工笔插画：玄色交领上襦配朱色下裳，佩玉，衣缘饰云雷纹',
    caption: '上衣下裳 · 衣缘云雷纹',
  },
  {
    era: '汉',
    image: '/images/guochao/attire-han.webp',
    alt: '汉代女子曲裾深衣工笔插画：交领右衽，衣襟绕襟而下，大袖垂饰',
    caption: '曲裾深衣 · 绕襟而下',
  },
  {
    era: '唐',
    image: '/images/guochao/attire-tang.webp',
    alt: '唐代女子齐胸襦裙工笔插画：大袖衫、披帛、高髻簪花与额间花钿',
    caption: '齐胸襦裙 · 披帛花钿',
  },
  {
    era: '宋',
    image: '/images/guochao/attire-song.webp',
    alt: '宋代女子褙子工笔插画：直领对襟，两侧开衩，内搭抹胸与百褶裙',
    caption: '直领褙子 · 清雅内敛',
  },
  {
    era: '明',
    image: '/images/guochao/attire-ming.webp',
    alt: '明代女子服饰工笔插画：立领对襟袄配马面裙，肩披霞帔，头戴凤冠',
    caption: '立领袄 · 马面裙霞帔',
  },
  {
    era: '清',
    image: '/images/guochao/attire-qing.webp',
    alt: '清代女子旗装工笔插画：长袍马蹄袖，旗头珠饰，绣纹精致',
    caption: '旗装 · 马蹄袖旗头',
  },
] as const;

export interface GuochaoFacet {
  id: string;
  ordinal: string;
  title: string;
  subtitle: string;
  description: string;
  examples: readonly string[];
  link: { href: string; label: string };
}

export const guochaoFacets: readonly GuochaoFacet[] = [
  {
    id: 'script',
    ordinal: '壹',
    title: '文字与书法',
    subtitle: '最直接的国潮符号',
    description:
      '汉字本身就是最容易被认出的中国视觉。篆刻的朱白、碑帖的笔意、手写的温度，进入品牌字标、包装与空间设计。把字写好、把字认准，是这一切的起点。',
    examples: ['篆刻与印章', '碑帖与书法字体', '品牌字标', '手写与字帖'],
    link: { href: '/calligraphy', label: '从书法入门开始' },
  },
  {
    id: 'color',
    ordinal: '贰',
    title: '传统色',
    subtitle: '从器物与绘画里取色',
    description:
      '朱红来自印泥与漆器，青绿来自山水长卷，月白与缃色来自织物与纸张。传统色不是怀旧的滤镜，而是一套有出处、有名称、可以继续调配的色彩系统。',
    examples: ['朱红 · 印泥与漆', '青绿 · 山水长卷', '月白 · 织物', '黛 · 远山与眉色'],
    link: { href: '/culture', label: '看传统文化中的器物与技艺' },
  },
  {
    id: 'pattern',
    ordinal: '叁',
    title: '纹样与器物',
    subtitle: '可复用的造型语言',
    description:
      '云纹、回纹、缠枝、龙凤与山水，原本属于青铜器、瓷器和织物。把它们拆解成线条与结构，就成了今天仍在使用的装饰语法——关键在理解来处，而不是堆砌符号。',
    examples: ['云纹与回纹', '缠枝与团花', '龙凤与瑞兽', '山水与留白'],
    link: { href: '/ancient', label: '读古籍里的名物' },
  },
  {
    id: 'stage',
    ordinal: '肆',
    title: '舞台与屏幕',
    subtitle: '传统题材重新抵达年轻人',
    description:
      '古典题材借舞蹈、电视节目与游戏重新被看见。无论是翩跹的宫廷乐舞，还是取景于真实古建的神魔世界，背后都是同一件事：让古老的叙事拥有当下的讲述方式。',
    examples: ['古典舞与节庆节目', '博物馆文创', '国风音乐', '古典题材游戏'],
    link: { href: '/poetry', label: '从诗词里找到叙事的源头' },
  },
] as const;

export interface TraditionalColor {
  name: string;
  hex: string;
  note: string;
}

export const traditionalColors: readonly TraditionalColor[] = [
  { name: '朱红', hex: '#A43129', note: '印泥、漆器与印章' },
  { name: '玄', hex: '#2B2B2B', note: '深色礼服与墨' },
  { name: '石绿', hex: '#2F8F83', note: '青绿山水' },
  { name: '黛蓝', hex: '#4A5D70', note: '远山与织物' },
  { name: '月白', hex: '#D6ECF0', note: '素色织物' },
  { name: '缃色', hex: '#F0C239', note: '桑叶与书衣' },
] as const;

