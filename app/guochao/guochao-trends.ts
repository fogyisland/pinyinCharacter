/**
 * 当下国潮：按「穿、用、看、游」四个生活场景，收录正在流行的国潮方向。
 *
 * 每条给出：它是什么、今天具体长什么样、常见的样子、为什么现在流行，
 * 以及「从哪看起」。不追求给品牌排名，只记录一种正在被使用的审美与
 * 生活方式。详情页路径为 /guochao/trend/[id]。
 */

export interface GuochaoTrendLink {
  href: string;
  label: string;
}

export interface GuochaoTrend {
  id: string;
  name: string;
  summary: string;
  /** 展开说明：它今天具体长什么样、出现在哪些场景。 */
  detail: string;
  examples: readonly string[];
  why: string;
  /** 想入门的话，从哪看起。 */
  start: readonly string[];
  links: readonly GuochaoTrendLink[];
  image: { src: string; alt: string; caption: string };
}

export interface GuochaoTrendGroup {
  id: 'wear' | 'use' | 'watch' | 'travel';
  label: string;
  note: string;
  trends: readonly GuochaoTrend[];
}

const IMG = '/images/guochao/trend';

export const guochaoTrendGroups: readonly GuochaoTrendGroup[] = [
  {
    id: 'wear',
    label: '穿',
    note: '把传统形制拆成今天能穿出门的元素。',
    trends: [
      {
        id: 'new-chinese',
        name: '新中式穿搭',
        summary:
          '立领、盘扣、斜襟、香云纱与马面裙，被拆成可以配衬衫、风衣与外搭的日常单品。',
        detail:
          '新中式不是一整套古装，而是「拿走一个结构，配回现代衣橱」：立领衬衫配西裤、盘扣短袄配牛仔裤、马面裙配针织衫与运动鞋、香云纱外套叠穿风衣。它出现在通勤、约会、婚礼与春节拜年等真实场景里，面料也常换成好打理的棉麻与混纺。',
        examples: ['马面裙配针织衫', '立领盘扣短袄', '香云纱衬衫', '新中式婚礼'],
        why: '它不再要求整套古装，而是把一两个传统结构放进现代衣橱。门槛低、可搭配，是国潮进入通勤场景的关键。',
        start: [
          '先从一个结构开始：立领或盘扣，配现有衣服就行。',
          '看版型是否日常：肩线、袖长、开衩位置决定能不能走路、坐下。',
          '面料优先选棉麻、香云纱与混纺，打理成本低才穿得勤。',
        ],
        links: [
          { href: '/guochao', label: '回到国潮看历代服饰' },
          { href: '/worksheet', label: '把纹样写成字帖' },
        ],
        image: {
          src: `${IMG}/new-chinese.webp`,
          alt: '新中式穿搭工笔插画：立领盘扣上衣配马面裙，外搭风衣，行走在青砖街巷与现代橱窗之间',
          caption: '立领盘扣 · 日常可穿',
        },
      },
      {
        id: 'hanfu-daily',
        name: '汉服日常化',
        summary:
          '从景区拍照走向通勤、婚礼与节庆。交领右衽、明制袄裙、宋制褙子各有稳定的穿着群体。',
        detail:
          '汉服日常化的关键在「减重」：明制袄裙改短、宋制褙子用薄料、马面裙换成可机洗面料，配上现代鞋包与通勤路线。节庆、婚礼、成人礼与城市汉服文化周是集中出现的场景，日常通勤则以「一件汉元素单品」为主。',
        examples: ['明制袄裙', '宋制褙子', '马面裙', '汉服文化周'],
        why: '当形制知识被讲清楚、面料与版型被改良，穿汉服就不再是「角色扮演」，而是一种明确的穿衣选择。',
        start: [
          '先分清形制与朝代：交领右衽、圆领袍、袄裙、褙子不是一回事。',
          '从一件单品试起：马面裙或褙子最容易和现代衣服混搭。',
          '注意场合：通勤选短款与耐脏色，节庆再上全套。',
        ],
        links: [
          { href: '/guochao#colors', label: '看传统色卡' },
          { href: '/dynasties', label: '看朝代时间线' },
        ],
        image: {
          src: `${IMG}/hanfu-daily.webp`,
          alt: '汉服日常化工笔插画：明制袄裙女子撑伞走过现代街道，远处古建牌楼',
          caption: '交领右衽 · 走出景区',
        },
      },
      {
        id: 'heritage-fashion',
        name: '非遗时尚',
        summary:
          '苗绣、云锦、缂丝、香云纱等手工技艺，被时装设计师带进秀场与成衣。',
        detail:
          '设计师常把非遗拆成「工艺」而不是「图案」：苗绣的破线绣与打籽绣变成局部刺绣，云锦的提花做成礼服面料，缂丝被用在手袋与小面积拼片，香云纱的薯莨染整做成夏季外套。它让一件衣服的价值从「样子」转向「谁做的、做了多久」。',
        examples: ['苗绣刺绣外套', '云锦提花礼服', '香云纱连衣裙', '缂丝手袋'],
        why: '机器印花容易复制，手工技艺不能。非遗进入时尚，卖的不只是纹样，还有「谁做的、做了多久」。',
        start: [
          '先认工艺名：苗绣、云锦、缂丝、香云纱是四种不同技法。',
          '看细节：针脚、经纬、染整痕迹，是手工与仿制的分界。',
          '从小面积入手：领口、袖口、手袋拼片，比整身更容易驾驭。',
        ],
        links: [
          { href: '/heritage/yunjin', label: '读南京云锦' },
          { href: '/heritage/kesi', label: '读苏州缂丝' },
        ],
        image: {
          src: `${IMG}/heritage-fashion.webp`,
          alt: '非遗时尚工笔插画：绣娘在绣架前穿针，云锦与苗绣纹样环绕模特',
          caption: '苗绣云锦 · 走上秀场',
        },
      },
    ],
  },
  {
    id: 'use',
    label: '用',
    note: '把博物馆、妆台与茶杯变成日常接触点。',
    trends: [
      {
        id: 'museum-creative',
        name: '博物馆文创',
        summary:
          '文物被转成盲盒、玩偶、文具与冰箱贴。故宫、河南博物院、三星堆、甘肃省博各有爆款。',
        detail:
          '常见做法是把一件文物的造型、纹样或「表情」抽出来，做成低成本、高频使用的物件：考古盲盒把「挖宝」做成体验，毛绒玩偶把青铜器与陶俑变成可拥抱的形象，冰箱贴与徽章把纹样压缩成随身携带的记忆。',
        examples: ['考古盲盒', '文物毛绒玩偶', '宫廷纹样文具', '冰箱贴与徽章'],
        why: '它把「看不懂的展品」变成「带得走的记忆」。一次几十元的消费，让博物馆第一次走进年轻人的桌面。',
        start: [
          '先看文物本身的出处：哪件、哪个朝代、藏于哪家博物馆。',
          '再看转化方式：是还原造型，还是只借用纹样与配色。',
          '买之前想用途：会不会真的用，比「好看」更重要。',
        ],
        links: [
          { href: '/heritage', label: '看非遗与文物技艺' },
          { href: '/dictionary', label: '查文物上的字' },
        ],
        image: {
          src: `${IMG}/museum-creative.webp`,
          alt: '博物馆文创工笔插画：展柜中的青铜器与瓷瓶，旁边陈列盲盒、玩偶与文具',
          caption: '文物 · 带回家',
        },
      },
      {
        id: 'guochao-beauty',
        name: '国潮美妆',
        summary:
          '东方妆面与器物美学进入产品：螺黛眉、花钿、雕花口红、宋式香氛与瓷瓶包装。',
        detail:
          '国潮美妆往往从「传统妆面」找灵感：细长螺黛眉、额间花钿、胭脂晕染与点唇；器物上则借瓷瓶、漆盒、铜镜与雕花膏体。它同时出现在日常通勤妆与汉服旅拍妆里，产品命名常取词牌、节气与古画意象。',
        examples: ['螺黛眉笔', '雕花口红', '东方香调香水', '瓷瓶与漆盒包装'],
        why: '美妆是最高频的日用品。把传统色彩与纹样做进包装与妆效，国潮就变成了每天照镜子时的细节。',
        start: [
          '先找妆面的出处：螺黛、花钿、点唇分别对应什么时代与画作。',
          '看配色是否可用：传统色上脸要考虑肤色与光线。',
          '包装可以传统，配方要看成分表，别只看外观。',
        ],
        links: [
          { href: '/guochao#colors', label: '看传统色卡' },
          { href: '/culture/people', label: '读历史人物与审美' },
        ],
        image: {
          src: `${IMG}/guochao-beauty.webp`,
          alt: '国潮美妆工笔插画：妆台铜镜、雕花口红与螺黛眉笔，女子对镜画花钿',
          caption: '螺黛花钿 · 妆台新语',
        },
      },
      {
        id: 'guochao-tea',
        name: '国潮茶饮',
        summary:
          '新式茶饮用东方美学命名与包装：原叶鲜奶茶、国风杯身、联名文物与节气限定。',
        detail:
          '国潮茶饮把「喝茶」做成高频消费：原叶鲜奶茶、冷泡与围炉煮茶并行；杯身、手提袋与门店装潢用东方纹样、书法字与节气配色；联名博物馆、古籍与地方风物，形成季节性的新品节奏。',
        examples: ['原叶鲜奶茶', '国风杯身与手提袋', '节气限定', '博物馆联名'],
        why: '一杯茶是最低门槛的国潮体验。排队、拍照、分享，让传统视觉在社交平台获得二次传播。',
        start: [
          '先分清茶底：绿茶、乌龙、红茶、黑茶的风味差别很大。',
          '看联名是否讲清出处：纹样来自哪件器物、哪本书。',
          '想慢下来，可以试围炉煮茶或盖碗冲泡，不只喝奶茶。',
        ],
        links: [
          { href: '/ancient/chajing-1', label: '读陆羽《茶经》' },
          { href: '/culture/crafts', label: '看传统技艺' },
        ],
        image: {
          src: `${IMG}/guochao-tea.webp`,
          alt: '国潮茶饮工笔插画：国风杯身与东方纹样手提袋置于木案，旁有茶汤、瓦罐与炭炉',
          caption: '一杯茶 · 东方纹样',
        },
      },
    ],
  },
  {
    id: 'watch',
    label: '看',
    note: '古典叙事借游戏与动画重新被看见。',
    trends: [
      {
        id: 'guochao-games',
        name: '国风游戏',
        summary:
          '以古典神魔、山水与古建为场景的游戏，把「读过的故事」变成「可进入的空间」。',
        detail:
          '国风游戏常做三件事：以古典小说或神话为叙事底本，以真实古建与山水为场景参考，以民乐与戏曲为声音设计。玩家会在游戏里第一次「走进」一座殿、一片山，再去查它的出处与年代。',
        examples: ['《西游记》题材', '实景扫描古建', '山水地图与节气系统', '民乐配乐'],
        why: '游戏提供沉浸与互动，是这一代年轻人接触古典叙事最直接的入口。古建与民乐也因此被重新研究。',
        start: [
          '先看叙事底本：故事取自哪部小说、哪段神话。',
          '再看场景出处：殿、塔、山门是否有真实原型。',
          '留意声音：民乐与戏曲唱腔常被重新编配。',
        ],
        links: [
          { href: '/ancient/xiyouji-1', label: '读《西游记》原典' },
          { href: '/dynasties', label: '看朝代与建筑' },
        ],
        image: {
          src: `${IMG}/guochao-games.webp`,
          alt: '国风游戏场景工笔插画：云雾中的古建山门与石阶，行者持棍立于门前',
          caption: '古建入景 · 故事可走',
        },
      },
      {
        id: 'guochao-animation',
        name: '国风动画',
        summary:
          '以唐诗、舞狮、神话为题材的动画电影，用现代镜头语言重述传统故事。',
        detail:
          '国风动画把诗、画、戏的审美压进两小时：以唐诗串起人物命运，以舞狮与岭南街巷做成长故事，以水墨与工笔做美术风格。它让「背过的诗」第一次有了画面、有声音，也让观众回头去读原诗。',
        examples: ['唐诗题材动画', '舞狮题材', '神话改编', '水墨与工笔美术'],
        why: '动画把诗、画、戏的审美压缩进两小时。它让「背过的诗」第一次有了画面与声音。',
        start: [
          '看完先回头读原诗，注意诗里被略去的部分。',
          '留意美术风格：水墨、工笔、壁画各有来处。',
          '把片中的场景与真实古建对照着看。',
        ],
        links: [
          { href: '/poetry', label: '读古诗词' },
          { href: '/prosody', label: '看诗词格律' },
        ],
        image: {
          src: `${IMG}/guochao-animation.webp`,
          alt: '国风动画工笔插画：水墨山水与诗人剪影，光束如银幕投影，诗卷展开',
          caption: '诗入银幕 · 水墨成景',
        },
      },
    ],
  },
  {
    id: 'travel',
    label: '游',
    note: '城市把历史场景变成可体验的街区。',
    trends: [
      {
        id: 'city-guochao',
        name: '城市国潮',
        summary:
          '西安的唐风街区、洛阳的汉服出行、苏州的园林夜游，城市用一条街重现一段历史。',
        detail:
          '城市国潮是把「看文物」改成「进场景」：街区按某个朝代做建筑与灯光，店铺提供妆造、租赁与旅拍，演出把乐舞、戏曲与灯会排进固定时段。游客穿什么、吃什么、拍什么，被统一设计成完整的一晚。',
        examples: ['唐风不夜城', '汉服友好城市', '园林夜游', '古城灯会'],
        why: '文旅把「看文物」改成「进场景」。穿什么、吃什么、拍什么被统一设计，形成完整的体验。',
        start: [
          '先查街区的历史依据：它模仿哪个朝代、哪座城。',
          '把演出时间表存好，夜游的核心是灯光与节目。',
          '妆造与租赁提前预约，现场排队会吃掉大半时间。',
        ],
        links: [
          { href: '/dynasties', label: '看朝代时间线' },
          { href: '/festivals', label: '看岁时节日' },
        ],
        image: {
          src: `${IMG}/city-guochao.webp`,
          alt: '城市国潮工笔插画：唐风街市灯火与游人，城楼与飞檐，汉服与现代服饰人群交错',
          caption: '一街一景 · 入戏其中',
        },
      },
      {
        id: 'zanhuawei',
        name: '簪花围旅拍',
        summary:
          '泉州蟳埔女的簪花围被旅拍带火，鲜花盘头成为海边小村最醒目的视觉符号。',
        detail:
          '簪花围是泉州蟳埔女的传统头饰：把鲜花与绢花盘成圆髻，配大裾衫与阔脚裤。旅拍让它从渔村日常变成可参与的体验，蚵壳厝、海堤与渔船成为背景，妆造店、花材与摄影形成完整链条。',
        examples: ['簪花围盘发', '蚵壳厝背景', '渔村旅拍', '鲜花与绢花'],
        why: '它把地方生活习俗直接变成可参与的体验。游客不只是观看，而是把「当地人的头饰」戴在自己头上。',
        start: [
          '先了解簪花围的来历，它属于蟳埔女的日常劳作装扮。',
          '尊重当地习俗：拍摄前问一声，别堵住人家的门口与渔道。',
          '花材选择影响上镜，红色与黄色在灰石墙前最跳。',
        ],
        links: [
          { href: '/heritage', label: '看非遗名录' },
          { href: '/festivals', label: '看岁时节日' },
        ],
        image: {
          src: `${IMG}/zanhuawei.webp`,
          alt: '簪花围旅拍工笔插画：闽南女子头戴鲜花盘发，着对襟上衣，蚵壳厝与海景背景',
          caption: '簪花围 · 海风与鲜花',
        },
      },
    ],
  },
] as const;

export function findTrend(id: string): { trend: GuochaoTrend; group: GuochaoTrendGroup } | null {
  for (const group of guochaoTrendGroups) {
    const trend = group.trends.find((item) => item.id === id);
    if (trend) return { trend, group };
  }
  return null;
}

export interface GuochaoCity {
  city: string;
  signature: string;
  detail: string;
}

/** 国潮地图：城市与其最鲜明的国潮记忆点。 */
export const guochaoCities: readonly GuochaoCity[] = [
  { city: '西安', signature: '唐风街区', detail: '以唐长安为意象的夜游街区，把灯会、市集与演出合成一条街。' },
  { city: '洛阳', signature: '汉服出行', detail: '牡丹季与古城街区形成「汉服友好」的旅行氛围，妆造与租赁成链。' },
  { city: '泉州', signature: '簪花围', detail: '蟳埔渔村的盘花头饰被旅拍带火，蚵壳厝与海风成为背景。' },
  { city: '苏州', signature: '园林夜游', detail: '拙政园、网师园的夜游把昆曲、评弹与灯影放回园林。' },
  { city: '景德镇', signature: '陶溪川', detail: '老瓷厂改造的文创街区，青年陶艺与市集延续制瓷传统。' },
  { city: '成都', signature: '宽窄与川剧', detail: '茶馆、变脸与盖碗茶构成最日常的巴蜀国潮。' },
  { city: '杭州', signature: '宋韵', detail: '宋韵文化节把点茶、插花、香道与丝织重新带回日常。' },
  { city: '敦煌', signature: '壁画与色彩', detail: '壁画纹样与矿物色进入文创、服饰与数字展示。' },
] as const;

export interface GuochaoTimelineNode {
  year: string;
  title: string;
  description: string;
}

/** 国潮时间线：从 2018 年到当下的观察节点。 */
export const guochaoTimeline: readonly GuochaoTimelineNode[] = [
  {
    year: '2018',
    title: '「中国李宁」亮相纽约时装周',
    description: '四个汉字被放进运动品牌的视觉中心，成为国潮进入大众视野的标志性画面。',
  },
  {
    year: '2018 前后',
    title: '博物馆文创走进日常',
    description: '故宫等博物馆把馆藏转化为文具、器物与数字内容，让文物变成可以带回家的东西。',
  },
  {
    year: '2020 前后',
    title: '国风游戏与「璃月」式东方场景',
    description: '以山水、节气与古建为蓝本的虚构地域，让海外玩家也开始查「这是哪座山」。',
  },
  {
    year: '2021',
    title: '《唐宫夜宴》等古典题材节目出圈',
    description: '舞蹈、实景与影像重新演绎唐代乐舞，传统题材第一次以短视频节奏被转发。',
  },
  {
    year: '2022 前后',
    title: '围炉煮茶与新中式茶空间',
    description: '炭炉、陶壶与茶点把「慢」做成可消费的场景，茶器与器物美学随之流行。',
  },
  {
    year: '2023',
    title: '马面裙与汉服日常化',
    description: '马面裙被搭配进通勤穿搭，汉服从景区走向街头；同年《长安三万里》让唐诗有了银幕形象。',
  },
  {
    year: '2023 — 2024',
    title: '泉州簪花围与城市国潮旅拍',
    description: '地方头饰被旅拍带火，城市开始整体设计「可穿、可拍、可吃」的历史场景。',
  },
  {
    year: '2024',
    title: '《黑神话：悟空》与古建热',
    description: '游戏以《西游记》为底本，以真实古建为场景参考，带动取景地的古建参观热。',
  },
  {
    year: '2024 — 2025',
    title: '新中式成为日常衣橱的一部分',
    description: '立领、盘扣、香云纱不再只出现在节庆，而是被拆成可以每天穿的单品。',
  },
];

export const guochaoTrendCount = guochaoTrendGroups.reduce(
  (total, group) => total + group.trends.length,
  0,
);
