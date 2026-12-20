/** 传统节日数据结构。 */

export interface FestivalImage {
  src: string;
  alt: string;
  caption: string;
}

export interface Festival {
  id: string;
  name: string;
  /** 农历或公历日期。 */
  date: string;
  /** 一句话定位。 */
  summary: string;
  /** 起源与演变。 */
  origin: string;
  /** 主要习俗。 */
  customs: readonly string[];
  /** 相关诗词或典籍（可选）。 */
  quote?: { text: string; source: string; href?: string };
  image: FestivalImage;
}

export const festivalList: readonly Festival[] = [
  {
    id: 'chunjie',
    name: '春节',
    date: '农历正月初一',
    summary: '一年之始，辞旧迎新的总节点。',
    origin:
      '春节的核心是"过年"。"年"最初与谷物成熟、岁首祭祀有关，先秦已有岁末驱傩、祭祀祖先的礼俗；汉代以后，正月初一逐渐固定为一年之始。贴春联、放爆竹、守岁、拜年等习俗在唐宋渐成规模，明清时已与今天相近。',
    customs: ['贴春联与门神', '守岁', '放爆竹', '拜年', '吃年夜饭与饺子'],
    quote: {
      text: '爆竹声中一岁除，春风送暖入屠苏。',
      source: '王安石《元日》',
      href: '/poetry/1217',
    },
    image: {
      src: '/images/festivals/chunjie.webp',
      alt: '春节场景工笔插画：红灯笼、春联、爆竹与团圆饭桌',
      caption: '爆竹一声 · 新岁启封',
    },
  },
  {
    id: 'yuanxiao',
    name: '元宵节',
    date: '农历正月十五',
    summary: '张灯结彩、彻夜游赏的上元之夜。',
    origin:
      '元宵节又称上元节、灯节。汉代已有正月十五燃灯祭祀太一神的记载，唐代长安放灯三夜，宋代延长至五夜并出现灯谜与鳌山灯，明清时灯市与舞龙舞狮已遍及城乡。',
    customs: ['赏花灯', '猜灯谜', '吃元宵/汤圆', '舞龙舞狮', '走百病'],
    quote: {
      text: '火树银花合，星桥铁锁开。',
      source: '苏味道《正月十五夜》',
      href: '/poetry/283',
    },
    image: {
      src: '/images/festivals/yuanxiao.webp',
      alt: '元宵节灯会工笔插画：花灯、灯谜与舞龙',
      caption: '火树银花 · 上元灯会',
    },
  },
  {
    id: 'longtaitou',
    name: '龙抬头',
    date: '农历二月初二',
    summary: '春耕将起，祈愿风调雨顺。',
    origin:
      '二月初二又称春耕节、农事节。此时角宿（龙角）在黄昏东升，民间以"龙抬头"象征蛰龙苏醒、春耕开始。明清时期，撒灰引龙、剃龙头、吃龙须面等习俗在北方尤为普遍。',
    customs: ['剃龙头', '吃龙须面/春饼', '撒灰引龙', '祭土地'],
    image: {
      src: '/images/festivals/longtaitou.webp',
      alt: '龙抬头工笔插画：春耕田野与东方龙角星',
      caption: '蛰龙苏醒 · 春耕将起',
    },
  },
  {
    id: 'she-ri',
    name: '社日',
    date: '春分前后（立春后第五个戊日）',
    summary: '祭土地、祈丰年的春社。',
    origin:
      '社日分春社与秋社，是古代祭祀土地神的日子。春社在立春后第五个戊日，祈求丰年；秋社在立秋后第五个戊日，酬谢土地。先秦已有社祭，唐宋时春社尤盛，乡民聚会、饮酒、赛神，是村落共同体的重要节点。',
    customs: ['祭土地神', '赛神演戏', '乡饮聚会', '祈求丰年'],
    quote: {
      text: '箫鼓追随春社近，衣冠简朴古风存。',
      source: '陆游《游山西村》',
    },
    image: {
      src: '/images/festivals/she-ri.webp',
      alt: '社日工笔插画：土地庙前祭社，供桌五谷、乡民聚集与锣鼓',
      caption: '祭社祈年 · 箫鼓春社',
    },
  },
  {
    id: 'shangsi',
    name: '上巳节',
    date: '农历三月初三',
    summary: '临水祓禊、曲水流觞的春日雅集。',
    origin:
      '上巳原在三月上旬的巳日，魏晋后固定为三月初三。先秦已有临水祓禊以祛不祥的习俗；魏晋文人将其发展为曲水流觞、饮酒赋诗的雅集，王羲之《兰亭集序》所记正是永和九年的上巳修禊。',
    customs: ['临水祓禊', '曲水流觞', '踏青', '佩兰赠芍'],
    quote: {
      text: '永和九年，岁在癸丑，暮春之初，会于会稽山阴之兰亭，修禊事也。',
      source: '王羲之《兰亭集序》',
    },
    image: {
      src: '/images/festivals/shangsi.webp',
      alt: '上巳节工笔插画：溪边曲水流觞与文人雅集',
      caption: '曲水流觞 · 兰亭修禊',
    },
  },
  {
    id: 'hanshi',
    name: '寒食节',
    date: '清明前一二日',
    summary: '禁火冷食，纪念介子推。',
    origin:
      '寒食在清明前一两日，旧俗禁火三日、只吃冷食。相传与春秋晋国介子推有关，但其源头更可能与古代改火习俗相关。唐宋时寒食与清明渐合，禁火、踏青、蹴鞠、荡秋千等风俗并行。',
    customs: ['禁火冷食', '祭扫', '踏青', '蹴鞠与秋千'],
    quote: {
      text: '春城无处不飞花，寒食东风御柳斜。',
      source: '韩翃《寒食》',
      href: '/poetry/283',
    },
    image: {
      src: '/images/festivals/hanshi.webp',
      alt: '寒食节工笔插画：禁火冷食与柳色飞花',
      caption: '禁火冷食 · 东风御柳',
    },
  },
  {
    id: 'qingming',
    name: '清明节',
    date: '公历四月五日前后',
    summary: '祭祖扫墓与踏青赏春并行的节气节日。',
    origin:
      '清明本是二十四节气之一，因与寒食相近而渐成节日。唐代已将扫墓纳入清明礼俗，宋代踏青、插柳、斗草、放风筝等活动盛行。它是少数按太阳历（节气）而非农历定日的传统大节。',
    customs: ['祭祖扫墓', '踏青', '插柳', '放风筝', '吃青团'],
    quote: {
      text: '清明时节雨纷纷，路上行人欲断魂。',
      source: '杜牧《清明》',
    },
    image: {
      src: '/images/festivals/qingming.webp',
      alt: '清明节工笔插画：细雨中祭扫与踏青',
      caption: '雨纷纷 · 祭扫踏青',
    },
  },
  {
    id: 'duanwu',
    name: '端午节',
    date: '农历五月初五',
    summary: '龙舟竞渡、粽叶飘香的仲夏大节。',
    origin:
      '端午又称端阳、重午。先秦已有五月驱疫避邪的习俗；后世与屈原投汨罗的传说结合，形成龙舟竞渡与投粽祭江的叙事。挂艾草菖蒲、佩香囊、饮雄黄酒等，都指向仲夏时令的卫生与防疫。',
    customs: ['赛龙舟', '包粽子', '挂艾草菖蒲', '佩香囊', '系五色丝'],
    quote: {
      text: '彩线轻缠红玉臂，小符斜挂绿云鬟。',
      source: '苏轼《浣溪沙·端午》',
    },
    image: {
      src: '/images/festivals/duanwu.webp',
      alt: '端午节工笔插画：龙舟竞渡、粽子与艾草',
      caption: '龙舟竞渡 · 粽叶飘香',
    },
  },
  {
    id: 'qixi',
    name: '七夕节',
    date: '农历七月初七',
    summary: '乞巧观星，牛郎织女的相会之夜。',
    origin:
      '七夕源于对牵牛、织女二星的观察。汉代已有七夕穿针乞巧的记载；唐宋时乞巧楼、蛛丝卜巧、拜织女等风俗盛行，也逐渐成为以爱情为主题的节日。',
    customs: ['穿针乞巧', '观星', '拜织女', '吃巧果'],
    quote: {
      text: '天阶夜色凉如水，坐看牵牛织女星。',
      source: '杜牧《秋夕》',
      href: '/poetry/78',
    },
    image: {
      src: '/images/festivals/qixi.webp',
      alt: '七夕节工笔插画：银河下牵牛织女与乞巧楼',
      caption: '银河相会 · 穿针乞巧',
    },
  },
  {
    id: 'zhongyuan',
    name: '中元节',
    date: '农历七月十五',
    summary: '祭祖追远、普度亡魂的"鬼节"。',
    origin:
      '中元节源于道教三元信仰（上元、中元、下元），佛教盂兰盆节同日，主旨为超度亡者、报答亲恩。唐宋时放河灯、焚纸钱、设盂兰盆供已成定制，民间也称"七月半"。',
    customs: ['祭祖', '放河灯', '焚纸钱', '盂兰盆供'],
    image: {
      src: '/images/festivals/zhongyuan.webp',
      alt: '中元节工笔插画：河灯与祭祖供桌',
      caption: '河灯顺水 · 追远报恩',
    },
  },
  {
    id: 'zhongqiu',
    name: '中秋节',
    date: '农历八月十五',
    summary: '赏月团圆，以月寄情的秋夜。',
    origin:
      '中秋在唐代已成为赏月的重要节令，宋代盛行通宵赏月、饮酒赋诗，明清时月饼成为节令食品并形成"团圆"主题。嫦娥奔月、吴刚伐桂等神话也在这一节日里反复被讲述。',
    customs: ['赏月', '吃月饼', '拜月', '燃灯', '观潮'],
    quote: {
      text: '但愿人长久，千里共婵娟。',
      source: '苏轼《水调歌头》',
      href: '/poetry/405',
    },
    image: {
      src: '/images/festivals/zhongqiu.webp',
      alt: '中秋节工笔插画：圆月、桂花与月饼供桌',
      caption: '月满中天 · 千里婵娟',
    },
  },
  {
    id: 'chongyang',
    name: '重阳节',
    date: '农历九月初九',
    summary: '登高插茱萸、敬老赏菊的秋日节令。',
    origin:
      '九为阳数，九月初九两九相重，故名重阳。汉代已有重阳佩茱萸、饮菊花酒的记载；魏晋以后登高赋诗成风，明清时重阳糕流行。近代又将重阳与敬老主题相连。',
    customs: ['登高', '插茱萸', '赏菊饮酒', '吃重阳糕', '敬老'],
    quote: {
      text: '遥知兄弟登高处，遍插茱萸少一人。',
      source: '王维《九月九日忆山东兄弟》',
      href: '/poetry/148',
    },
    image: {
      src: '/images/festivals/chongyang.webp',
      alt: '重阳节工笔插画：登高、茱萸与菊花酒',
      caption: '登高插萸 · 赏菊敬老',
    },
  },
  {
    id: 'dongzhi',
    name: '冬至',
    date: '公历十二月二十一日前后',
    summary: '一阳来复，昼最短而夜最长。',
    origin:
      '冬至是二十四节气之一，也是古代重要的岁首节点之一。周代已有冬至祭天的礼制，汉代列为重要节令，唐宋时"冬至大如年"，民间吃饺子或汤圆、祭祖贺冬。',
    customs: ['祭祖贺冬', '吃饺子/汤圆', '数九', '赠鞋袜'],
    quote: {
      text: '天时人事日相催，冬至阳生春又来。',
      source: '杜甫《小至》',
    },
    image: {
      src: '/images/festivals/dongzhi.webp',
      alt: '冬至工笔插画：长夜灯火、饺子与数九图',
      caption: '一阳来复 · 冬至大如年',
    },
  },
  {
    id: 'laba',
    name: '腊八节',
    date: '农历十二月初八',
    summary: '熬粥供佛、驱寒迎年的岁末节令。',
    origin:
      '腊八与古代腊祭有关，佛教传入后又与佛成道日（十二月初八）结合，寺院施粥、民间熬腊八粥的习俗自宋元以来广泛流传。腊八也被视为春节序幕的开始。',
    customs: ['熬腊八粥', '泡腊八蒜', '祭祀先祖', '寺院施粥'],
    image: {
      src: '/images/festivals/laba.webp',
      alt: '腊八节工笔插画：腊八粥、蒜坛与岁末庭院',
      caption: '腊八熬粥 · 岁末迎年',
    },
  },
  {
    id: 'xiaonian',
    name: '小年',
    date: '农历腊月二十三或二十四',
    summary: '祭灶送神，正式进入年节。',
    origin:
      '小年又称祭灶节。灶神信仰起源很早，汉代已有腊日祭灶；唐宋以后，腊月二十三或二十四祭灶、送灶神上天言事的习俗在南北分化，北方多在二十三，南方多在二十四。',
    customs: ['祭灶', '扫尘', '吃灶糖', '贴年画'],
    image: {
      src: '/images/festivals/xiaonian.webp',
      alt: '小年工笔插画：祭灶糖瓜与扫尘',
      caption: '祭灶送神 · 扫尘迎年',
    },
  },
  {
    id: 'chuxi',
    name: '除夕',
    date: '农历腊月最后一天',
    summary: '守岁团圆，旧年的最后一夜。',
    origin:
      '除夕是一年最后一天的夜晚，源于先秦岁末驱傩与祭祀。晋代已有守岁记载，唐宋时燃爆竹、贴桃符、饮屠苏酒，明清形成年夜饭、压岁钱、守岁到天明的完整年俗。',
    customs: ['年夜饭', '守岁', '贴春联/桃符', '放爆竹', '压岁钱'],
    quote: {
      text: '儿童强不睡，相守夜欢哗。',
      source: '苏轼《守岁》',
    },
    image: {
      src: '/images/festivals/chuxi.webp',
      alt: '除夕工笔插画：年夜饭、红烛与守岁',
      caption: '守岁团圆 · 旧年最后一夜',
    },
  },
] as const;
