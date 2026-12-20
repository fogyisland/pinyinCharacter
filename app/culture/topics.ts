/** 传统文化五大主题。页面与详情页共用，避免同一份文案两处维护。 */

export interface CultureTopic {
  id: string;
  ordinal: string;
  title: string;
  subtitle: string;
  passage: string;
  note: string;
  question: string;
  answer: string;
}

export const cultureTopics: readonly CultureTopic[] = [
  {
    id: 'seasons',
    ordinal: '壹',
    title: '岁时节令',
    subtitle: '四时流转 · 节令与农事',
    passage: '清明前后，种瓜点豆。',
    note: '这句农谚把春播与清明联系起来。节气以太阳在黄道上的位置划分，实际播种还要看当地的气温与土壤。',
    question: '清明与端午，哪个也是节气？',
    answer: '清明既是节气，也是节日。端午在农历五月初五。',
  },
  {
    id: 'customs',
    ordinal: '贰',
    title: '礼仪民俗',
    subtitle: '称谓有度 · 礼在其中',
    passage: '名丘，字仲尼。',
    note: '古人除了名，还可能有字和号。读人物传记时，先把同一人的不同称呼放在一起，就能分清叙事里的人物。',
    question: '仲尼与孔子是什么关系？',
    answer: '两者都指孔丘。仲尼是他的字，“子”在孔子这一称呼中表示尊敬。',
  },
  {
    id: 'people',
    ordinal: '叁',
    title: '历史人物',
    subtitle: '知人论世 · 读传观史',
    passage: '太史公写屈原。',
    note: '屈原生活在战国楚国，司马迁生活在西汉。《史记·屈原贾生列传》是后代史家为前人作传的例子。',
    question: '读列传时应区分哪两个时代？',
    answer: '传主所处的时代，以及作者著书的时代。这里分别是战国与西汉。',
  },
  {
    id: 'thought',
    ordinal: '肆',
    title: '诸子百家',
    subtitle: '百家争鸣 · 义理源流',
    passage: '己所不欲，勿施于人。',
    note: '《论语·卫灵公》记载，子贡问有没有可以终身奉行的一句话，孔子用“恕”来回答。先读懂这个问答，再比较墨家“兼爱”等主张。',
    question: '同学不愿被取笑，这句话怎样用？',
    answer:
      '设身处地去想，自己不愿遭受的对待，也不要加在别人身上。这是从日常相处理解“恕”的一种办法。',
  },
  {
    id: 'crafts',
    ordinal: '伍',
    title: '传统技艺',
    subtitle: '百工之事 · 器以载道',
    passage: '蒸之，捣之，拍之，焙之，穿之，封之，茶之干矣。',
    note: '陆羽《茶经·三之造》以一串动词记录饼茶制作。把动词按顺序读一遍，就像沿着制茶工序走了一遍。',
    question: '“拍”与“焙”哪个在前？',
    answer: '先拍打成形，再焙干。这里记的是唐代饼茶的一种制法。',
  },
] as const;

export const topicImage = (id: string): string => `/images/culture/topic-${id}.webp`;

export function findTopic(id: string): CultureTopic | undefined {
  return cultureTopics.find((topic) => topic.id === id);
}
