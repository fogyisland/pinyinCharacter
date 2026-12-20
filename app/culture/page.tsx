import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { readings } from './readings';
import { cultureFacts, quickReferences } from './culture-facts';
import { cultureTopics, topicImage } from './topics';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: '传统文化 · 字·韵',
    description:
      '岁时、礼俗、人物、诸子、技艺五大主题；每篇经典导读、每则国学常识、每组速查都有独立页面，含起源介绍、图片与原文入口。',
    path: '/culture',
    ogType: 'website',
  });
}

const totalReadings = Object.values(readings).reduce((sum, items) => sum + items.length, 0);
const totalFacts = Object.values(cultureFacts).reduce((sum, items) => sum + items.length, 0);

export default function CulturePage() {
  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">
            五大题域 · {totalReadings} 篇导读 · {totalFacts} 则常识 · 皆有独立页面
          </div>
          <h1>传统文化</h1>
          <p>
            从时令、称谓、人物、义理到百工。每个主题、每篇经典导读、每则国学常识、每组速查都可以单独打开：先读经典句子，再看常识解释，最后回到诗词与古籍原文。
          </p>
        </header>

        {/* 五大主题 */}
        <section aria-labelledby="topics-title" className="mb-16">
          <div className="mb-6 flex items-baseline gap-5">
            <h2 id="topics-title" className="shrink-0 font-kai text-3xl text-ink sm:text-4xl">
              五大题域
            </h2>
            <span aria-hidden="true" className="h-px grow bg-gradient-to-r from-ink/30 to-transparent" />
          </div>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {cultureTopics.map((topic) => {
              const topicReadings =
                readings[topic.id as keyof typeof readings] ?? [];
              const topicFacts = cultureFacts[topic.id] ?? [];
              return (
                <li key={topic.id}>
                  <Link
                    href={`/culture/${topic.id}`}
                    className="card-paper group flex h-full flex-col overflow-hidden p-0"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                      <Image
                        src={topicImage(topic.id)}
                        alt={`${topic.title}工笔插画`}
                        width={1200}
                        height={900}
                        sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw"
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-4 sm:p-5">
                      <div className="flex items-baseline gap-3">
                        <span aria-hidden="true" className="font-kai text-2xl text-seal/50">
                          {topic.ordinal}
                        </span>
                        <h3 className="font-kai text-2xl text-ink group-hover:text-seal">
                          {topic.title}
                        </h3>
                      </div>
                      <p className="mt-1 font-kai text-xs tracking-widest text-ink-faint">
                        {topic.subtitle}
                      </p>
                      <p className="mt-3 line-clamp-2 flex-1 text-sm leading-7 text-ink-soft">
                        {topic.passage} {topic.note}
                      </p>
                      <span className="mt-3 text-xs text-ink-faint">
                        {topicReadings.length} 篇导读 · {topicFacts.length} 则常识
                      </span>
                      <span className="mt-2 inline-flex min-h-11 items-center text-xs text-seal">
                        打开主题 →
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* 经典导读与国学常识的独立页面入口 */}
        <section aria-labelledby="all-readings-title" className="mb-16">
          <div className="mb-4 flex items-baseline gap-5">
            <h2 id="all-readings-title" className="shrink-0 font-kai text-2xl text-ink">
              各主题导读与常识
            </h2>
            <span aria-hidden="true" className="h-px grow bg-gradient-to-r from-ink/30 to-transparent" />
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {cultureTopics.map((topic) => {
              const topicReadings =
                readings[topic.id as keyof typeof readings] ?? [];
              const topicFacts = cultureFacts[topic.id] ?? [];
              return (
                <div key={topic.id} className="border-t-2 border-ink/25 bg-paper-soft p-4">
                  <Link
                    href={`/culture/${topic.id}`}
                    className="group inline-flex items-baseline gap-2"
                  >
                    <span aria-hidden="true" className="font-kai text-sm text-seal/60">
                      {topic.ordinal}
                    </span>
                    <h3 className="font-kai text-lg text-ink group-hover:text-seal">
                      {topic.title}
                    </h3>
                  </Link>
                  <ul className="mt-3 space-y-1">
                    {topicReadings.slice(0, 3).map((reading, index) => (
                      <li key={reading.title}>
                        <Link
                          href={`/culture/reading/${topic.id}/${index}`}
                          className="block truncate text-xs text-ink-soft hover:text-seal"
                        >
                          · {reading.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-ink-faint">
                    {topicReadings.length} 篇导读 ·{' '}
                    <Link
                      href={`/culture/fact/${topic.id}/0`}
                      className="text-seal hover:underline"
                    >
                      {topicFacts.length} 则常识
                    </Link>
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 国学常识速查 */}
        <section aria-labelledby="quick-ref-title" className="mb-16 scroll-mt-6">
          <div className="mb-6 flex items-baseline gap-5">
            <h2 id="quick-ref-title" className="shrink-0 font-kai text-3xl text-ink sm:text-4xl">
              国学常识速查
            </h2>
            <span aria-hidden="true" className="h-px grow bg-gradient-to-r from-ink/30 to-transparent" />
          </div>
          <p className="mb-5 max-w-3xl text-sm leading-7 text-ink-soft">
            三皇五帝、四书五经、六艺、天干地支、五行八卦与九流十家。每组速查都可单独打开。
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {quickReferences.map((ref, index) => (
              <li key={ref.label}>
                <Link
                  href={`/culture/reference/${index}`}
                  className="group flex h-full flex-col border-t-2 border-ink/30 bg-paper-soft p-5 hover:bg-paper"
                >
                  <h3 className="font-kai text-xl text-ink group-hover:text-seal">{ref.label}</h3>
                  <p className="mt-2 flex flex-wrap gap-1.5">
                    {ref.items.slice(0, 6).map((item) => (
                      <span
                        key={item}
                        className="border border-ink/15 bg-paper px-2 py-0.5 font-kai text-xs text-ink"
                      >
                        {item}
                      </span>
                    ))}
                    {ref.items.length > 6 && (
                      <span className="px-1 font-kai text-xs text-ink-faint">
                        +{ref.items.length - 6}
                      </span>
                    )}
                  </p>
                  <span className="mt-3 flex-1 text-xs text-ink-faint">{ref.note}</span>
                  <span className="mt-2 text-xs text-seal">打开速查 →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* 延伸栏目 */}
        <section aria-labelledby="extend-title" className="border-t-2 border-ink/30 pt-8">
          <div className="mb-4 flex items-baseline gap-5">
            <h2 id="extend-title" className="shrink-0 font-kai text-3xl text-ink sm:text-4xl">
              继续深入
            </h2>
            <span aria-hidden="true" className="h-px grow bg-gradient-to-r from-ink/30 to-transparent" />
          </div>
          <ul className="grid gap-4 sm:grid-cols-3">
            {[
              { href: '/regional-arts', label: '各地技艺', note: '七大区域 · 47 项戏曲曲艺乐舞民俗' },
              { href: '/festivals', label: '传统节日', note: '十六个节日 · 起源、习俗与诗文' },
              { href: '/heritage', label: '非遗', note: '剪纸、宣纸、云锦、古琴与皮影' },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="group flex h-full flex-col border-t-2 border-ink/30 bg-paper-soft p-5 hover:bg-paper"
                >
                  <h3 className="font-kai text-xl text-ink group-hover:text-seal">{item.label}</h3>
                  <p className="mt-2 text-sm leading-7 text-ink-soft">{item.note}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </PageContainer>
      <Footer />
    </>
  );
}
