/**
 * 「国画」栏目数据：历代绘画的特点，以及这些美学如何流入今天的国漫。
 *
 * 配图复用站内已有的国风工笔插画：图片的说明写的是「气韵示意」，不冒充
 * 某一件真实古画；史实与作品信息以文字为准。
 */

export interface PaintingEra {
  id: string;
  ordinal: string;
  dynasty: string;
  period: string;
  image: { src: string; alt: string };
  summary: string;
  traits: readonly string[];
  masters: string;
  works: string;
  legacy: string;
}

export interface GuomanTrait {
  id: string;
  ordinal: string;
  title: string;
  subtitle: string;
  image: { src: string; alt: string };
  summary: string;
  points: readonly string[];
  examples: string;
}

export interface PaintingGenre {
  id: string;
  name: string;
  essence: string;
  note: string;
}

export const paintingEras: readonly PaintingEra[] = [
  {
    id: 'qin-han',
    ordinal: '壹',
    dynasty: '先秦 · 两汉',
    period: '远古 — 公元 220 年',
    image: {
      src: '/images/guohua/qin-han.webp',
      alt: '秦汉气象国风插画：高台建筑与古拙纹样，示意早期绘画的时代背景',
    },
    summary: '以墓室壁画、帛画与画像石为起点。线条古拙劲健、色彩浓烈，重在「存形」与叙事。',
    traits: [
      '以线造型，轮廓简劲有力，造型带有装饰意味',
      '帛画、壁画与画像石并行，多为无名画工所作',
      '云气、神兽、神仙与升天题材占据主体',
      '用色以赭石、朱砂、石青为主，厚重而热烈',
    ],
    masters: '多以无名画工为主体',
    works: '《人物龙凤帛画》《马王堆 T 形帛画》',
    legacy: '奠下「以线为骨」的东方造型根基。',
  },
  {
    id: 'wei-jin',
    ordinal: '贰',
    dynasty: '魏晋 · 南北朝',
    period: '220 — 589 年',
    image: {
      src: '/images/guohua/wei-jin.webp',
      alt: '魏晋文人雅集国风插画：三名宽袍文士展卷论艺，示意人物品藻与写神风气',
    },
    summary: '人物品藻与玄学清谈兴起，绘画从「存形」走向「写神」，独立的画科与画论在此诞生。',
    traits: [
      '顾恺之提出「以形写神」「迁想妙得」',
      '游丝描细密连绵，衣纹如春蚕吐丝',
      '谢赫「六法」确立品评标准，「气韵生动」居首',
      '山水开始脱离人物背景，走向独立画科',
    ],
    masters: '顾恺之、陆探微、张僧繇',
    works: '《洛神赋图》《女史箴图》',
    legacy: '「气韵生动」成为此后千年的最高准则。',
  },
  {
    id: 'sui-tang',
    ordinal: '叁',
    dynasty: '隋唐',
    period: '581 — 907 年',
    image: {
      src: '/images/guohua/sui-tang.webp',
      alt: '工笔重彩纹样国风插画：朱红与石绿的团花刺绣，示意隋唐富丽的色彩体系',
    },
    summary: '国力强盛、胡汉交融。人物画抵达顶峰，青绿山水与敦煌壁画一同展开宏大气象。',
    traits: [
      '吴道子「吴带当风」，线条奔放而有运动感',
      '阎立本、张萱、周昉以工笔重彩写宫廷人物',
      '李思训父子确立青绿山水的经典范式',
      '敦煌壁画用色富丽、构图宏大，融汇多元文化',
    ],
    masters: '吴道子、阎立本、张萱、周昉',
    works: '《步辇图》《簪花仕女图》《历代帝王图》',
    legacy: '工笔重彩的装饰性，是今日国漫色彩美学的重要源头。',
  },
  {
    id: 'song',
    ordinal: '肆',
    dynasty: '宋',
    period: '960 — 1279 年',
    image: {
      src: '/images/guohua/song.webp',
      alt: '青绿山水国风插画：远山重叠、江上孤舟与崖畔文士，示意宋人留白与造境',
    },
    summary: '格物精神与文人趣味并行。山水成为主流，留白与意境被推到极致。',
    traits: [
      '全景山水与「三远」构图确立空间法则',
      '李唐、范宽、郭熙以写实笔法造境',
      '文人画兴起，苏轼主张「诗画一律」',
      '水墨渲淡、计白当黑，少笔墨而多意味',
    ],
    masters: '范宽、郭熙、李唐、苏轼、米芾',
    works: '《溪山行旅图》《早春图》《千里江山图》',
    legacy: '留白与散点透视，正是国漫镜头语言的古典模板。',
  },
  {
    id: 'yuan',
    ordinal: '伍',
    dynasty: '元',
    period: '1271 — 1368 年',
    image: {
      src: '/images/guohua/yuan.webp',
      alt: '松梅山林间的文人雅集国风插画，示意元代文人画寄情山水的意趣',
    },
    summary: '文人画成为主流，诗、书、画、印融为一体，写意精神开始压过形似。',
    traits: [
      '赵孟頫主张「书画同源」，以书入画',
      '元四家以水墨写意抒写胸臆',
      '题跋与印章成为画面结构的一部分',
      '逸笔草草，不求形似，但求笔墨意趣',
    ],
    masters: '赵孟頫、黄公望、倪瓒、王蒙、吴镇',
    works: '《富春山居图》《六君子图》',
    legacy: '书写性的线条，直接转化为动画里的运笔与节奏。',
  },
  {
    id: 'ming-qing',
    ordinal: '陆',
    dynasty: '明清',
    period: '1368 — 1912 年',
    image: {
      src: '/images/guohua/ming-qing.webp',
      alt: '传统戏曲人物国风插画：红金帷幕前的生旦净丑，示意明清人物画的传神与民间趣味',
    },
    summary: '画派林立、写意大兴。宫廷画与文人画并行，年画画谱走入民间，绘画开始面向大众。',
    traits: [
      '浙派、吴门、松江、金陵等画派相继兴起',
      '徐渭、八大山人以大写意水墨直抒性情',
      '任伯年、齐白石融工写于一炉，雅俗共赏',
      '年画与画谱刊行，让图像进入寻常生活',
    ],
    masters: '沈周、文徵明、徐渭、八大山人、任伯年',
    works: '《墨葡萄图》《荷石水禽图》',
    legacy: '民间美术与出版传播，与今天国漫的大众传播遥相呼应。',
  },
];

export const guomanTraits: readonly GuomanTrait[] = [
  {
    id: 'aesthetic-return',
    ordinal: '一',
    title: '传统美学的当代回归',
    subtitle: '从符号到体系',
    image: {
      src: '/images/guohua/aesthetic-return.webp',
      alt: '国风人物妆造插画：花钿、团花与传统纹样入画，示意国漫中的传统美学',
    },
    summary: '水墨、青绿、敦煌色与工笔线条重新成为画面的主角，国风不再是几片花纹的堆砌。',
    points: [
      '以传统色系定调：朱砂、石青、赭石、藤黄各有情绪与场景',
      '工笔线条结合数字渲染，衣纹云纹都讲究「骨法用笔」',
      '建筑、服饰、器物考据细化，视觉设定有可追溯的来源',
    ],
    examples: '《长安三万里》《白蛇：缘起》',
  },
  {
    id: 'myth-retell',
    ordinal: '二',
    title: '神话与志怪的重构',
    subtitle: '古老想象的新叙事',
    image: {
      src: '/images/guohua/myth-retell.webp',
      alt: '民间传说主题国风插画，示意国漫对上古神话与志怪题材的当代演绎',
    },
    summary: '《山海经》《封神演义》《西游记》的想象被重新搬上屏幕，古老母题获得当代性格。',
    points: [
      '神话 IP 的现代化改编与世界观重构',
      '奇兽造型借鉴古画、青铜纹样与壁画意象',
      '家国、师徒、因果等传统价值以当代叙事重述',
    ],
    examples: '《哪吒之魔童降世》《姜子牙》与《山海经》题材作品',
  },
  {
    id: 'xieyi-space',
    ordinal: '三',
    title: '写意与留白的叙事',
    subtitle: '以少胜多',
    image: {
      src: '/images/guohua/xieyi-space.webp',
      alt: '山水留白国风插画：云气、远山与一叶小舟，示意国漫中的写意镜头',
    },
    summary: '从「满」转向「空」。气韵与节奏承担情绪，画面不必把话说尽。',
    points: [
      '散点透视与长卷式运镜，继承「三远」构图',
      '留白与虚化表达情绪，不依赖台词说破',
      '水墨晕染、云雾与粒子成为自然的转场语言',
    ],
    examples: '《大鱼海棠》与《白蛇：缘起》的水墨段落',
  },
  {
    id: 'tech-industry',
    ordinal: '四',
    title: '技术与工业化的合力',
    subtitle: '美学之外，还有体系',
    image: {
      src: '/images/guohua/tech-industry.webp',
      alt: '传统手工艺国风插画：织造、制陶与茶事，示意绘画美学与工艺体系的结合',
    },
    summary: '国漫的「国」在美学，「漫」在工业。传统笔墨需要现代化的制作管线才能规模化。',
    points: [
      '3D 建模与动作捕捉支撑大体量、长周期制作',
      '渲染管线模拟宣纸、绢本与矿物颜料的质感',
      '系列化开发与人才培养，形成可持续的生产体系',
    ],
    examples: '《凡人修仙传》《灵笼》等工业化国漫作品',
  },
];

export const paintingGenres: readonly PaintingGenre[] = [
  {
    id: 'figure',
    name: '人物画',
    essence: '以形写神',
    note: '先立骨线，再求神韵；从帛画到仕女、从道释到写意人物，始终以人的精神为核心。',
  },
  {
    id: 'landscape',
    name: '山水画',
    essence: '以景造境',
    note: '三远法经营空间，留白吞吐云气；画的不是地图，而是可游可居的心中丘壑。',
  },
  {
    id: 'bird-flower',
    name: '花鸟画',
    essence: '借物抒情',
    note: '一花一鸟皆有性情；工笔写生见其精微，写意墨戏见其洒脱。',
  },
];

export const paintingTechniques: readonly PaintingGenre[] = [
  {
    id: 'gongbi',
    name: '工笔',
    essence: '精工细写',
    note: '细笔勾勒、层层渲染，线为骨、色为衣，富丽而秩序井然。',
  },
  {
    id: 'xieyi',
    name: '写意',
    essence: '逸笔草草',
    note: '以少胜多、以墨代色，重笔墨节奏与胸中意气，不求形似但求传神。',
  },
  {
    id: 'gongxie',
    name: '兼工带写',
    essence: '收放有度',
    note: '工写结合：主体精到、背景疏朗，既有可观之形，又有可味之笔。',
  },
];

export interface GuohuaBridge {
  id: string;
  ancient: string;
  modern: string;
  note: string;
}

/** 古法与今用：把传统绘画的原则一一对应到国漫的具体做法。 */
export const guohuaBridge: readonly GuohuaBridge[] = [
  {
    id: 'line',
    ancient: '以线为骨',
    modern: '线稿的骨法用笔',
    note: '国画的轮廓线要有提按顿挫；动画线稿把它变成可批量执行的规范，让整部作品保持同一种笔意。',
  },
  {
    id: 'space',
    ancient: '三远法',
    modern: '长卷式运镜',
    note: '高远变成仰拍，深远变成层层推进的纵深，平远变成横移的开阔镜头；观众的观看顺序与展开卷轴一致。',
  },
  {
    id: 'blank',
    ancient: '计白当黑',
    modern: '留白叙事',
    note: '不画之处可以是雾、是水、是未说出口的情绪；国漫用留白与静默替代台词，把判断留给观众。',
  },
  {
    id: 'brush',
    ancient: '书画同源',
    modern: '笔意的动态转译',
    note: '书法式的书写性进入角色动作与衣纹运动，线条不再只是描边，而有了起承转合的节奏。',
  },
  {
    id: 'color',
    ancient: '随类赋彩',
    modern: '传统色体系',
    note: '朱砂、石青、赭石各有场景与情绪；国漫以矿物颜料的配色逻辑建立整部作品的色彩秩序。',
  },
  {
    id: 'copy',
    ancient: '传移模写',
    modern: '工业化传承',
    note: '从画谱到分镜模板，先掌握程式再跳出程式；传承方式变了，临摹与创新的关系没有变。',
  },
];

export const guohuaCount = paintingEras.length + guomanTraits.length;
