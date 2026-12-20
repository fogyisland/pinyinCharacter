import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { readings } from '../readings';
import { cultureFacts } from '../culture-facts';
import { cultureTopics, findTopic, topicImage } from '../topics';
import { topicNoteExtra } from '../culture-enrichment';

interface Props {
  params: Promise<{ topicId: string }>;
}

export async function generateStaticParams() {
  return cultureTopics.map((topic) => ({ topicId: topic.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topicId } = await params;
  const topic = findTopic(topicId);
  if (!topic) return { title: '传统文化 · 字·韵' };
  return buildMetadata({
    title: `${topic.title} · 传统文化 · 字·韵`,
    description: `${topic.subtitle}：${topic.note}`,
    path: `/culture/${topic.id}`,
    ogType: 'website',
    image: topicImage(topic.id),
  });
}

export default async function CultureTopicPage({ params }: Props) {
  const { topicId } = await params;
  const topic = findTopic(topicId);
  if (!topic) notFound();

  const topicReadings = readings[topic.id as keyof typeof readings] ?? [];
  const topicFacts = cultureFacts[topic.id] ?? [];
  const index = cultureTopics.findIndex((item) => item.id === topic.id);
  const prev = index > 0 ? cultureTopics[index - 1] : null;
  const next = index < cultureTopics.length - 1 ? cultureTopics[index + 1] : null;

  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <nav aria-label="面包屑" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-ink-faint">
          <Link href="/culture" className="hover:text-seal">
            传统文化
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-soft">{topic.title}</span>
        </nav>

        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">{topic.subtitle}</div>
          <h1>{topic.title}</h1>
          <p>{topic.note}</p>
          {topicNoteExtra(topic.id) && (
            <p className="mt-3 text-sm leading-7 text-ink-soft">{topicNoteExtra(topic.id)}</p>
          )}
        </header>

        <figure className="mb-12 overflow-hidden rounded-sm border border-ink/10">
          <Image
            src={topicImage(topic.id)}
            alt={`${topic.title}工笔插画`}
            width={1200}
            height={900}
            sizes="(min-width: 1024px) 64rem, 100vw"
            priority
            className="h-auto w-full"
          />
          <figcaption className="border-t border-ink/10 bg-paper-soft px-4 py-3 text-center font-kai text-sm text-ink-soft">
            {topic.title} · {topic.subtitle}
          </figcaption>
        </figure>

        <blockquote className="mb-10 border-l-[3px] border-seal pl-4 font-kai text-xl leading-relaxed sm:text-2xl">
          {topic.passage}
        </blockquote>

        <div className="grid gap-12 lg:grid-cols-[1fr_18rem] lg:items-start">
          <div className="min-w-0 space-y-12">
            <section aria-labelledby="readings-title">
              <div className="mb-5 flex items-baseline gap-4">
                <h2 id="readings-title" className="font-kai text-3xl text-ink">
                  经典导读
                </h2>
                <span className="text-xs text-ink-faint">{topicReadings.length} 篇</span>
              </div>
              <ul className="space-y-4">
                {topicReadings.map((reading, readingIndex) => (
                  <li key={reading.title}>
                    <Link
                      href={`/culture/reading/${topic.id}/${readingIndex}`}
                      className="group block border-t-2 border-ink/20 bg-paper-soft p-5 hover:bg-paper sm:p-6"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-kai text-xl text-ink group-hover:text-seal">
                          {reading.title}
                        </h3>
                        <span aria-hidden="true" className="font-kai text-xs text-ink-faint">
                          {String(readingIndex + 1).padStart(2, '0')}
                        </span>
                      </div>
                      <blockquote className="mt-3 border-l-2 border-seal/50 pl-3 font-kai text-base leading-relaxed text-ink-soft">
                        {reading.quote}
                      </blockquote>
                      <p className="mt-2 text-sm leading-7 text-ink-soft">{reading.note}</p>
                      <span className="mt-2 inline-block text-xs text-seal">
                        读全文 · {reading.source} →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="facts-title">
              <div className="mb-5 flex items-baseline gap-4">
                <h2 id="facts-title" className="font-kai text-3xl text-ink">
                  国学常识
                </h2>
                <span className="text-xs text-ink-faint">{topicFacts.length} 则</span>
              </div>
              <ul className="grid gap-4 sm:grid-cols-2">
                {topicFacts.map((fact, factIndex) => (
                  <li key={fact.term}>
                    <Link
                      href={`/culture/fact/${topic.id}/${factIndex}`}
                      className="group flex h-full flex-col border border-ink/20 bg-paper-soft p-5 hover:bg-paper"
                    >
                      <h3 className="font-kai text-xl text-ink group-hover:text-seal">{fact.term}</h3>
                      <p className="mt-2 text-sm font-medium text-seal">{fact.summary}</p>
                      <p className="mt-2 line-clamp-3 text-sm leading-7 text-ink-soft">
                        {fact.detail}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="quiz-title" className="border-t border-ink/15 pt-6">
              <h2 id="quiz-title" className="font-kai text-2xl text-ink">
                想一想
              </h2>
              <p className="mt-2 font-kai text-lg text-ink-soft">{topic.question}</p>
              <details className="mt-3">
                <summary className="min-h-11 cursor-pointer font-kai text-sm text-seal">
                  显示参考答案
                </summary>
                <p className="mt-2 leading-7 text-ink-soft">{topic.answer}</p>
              </details>
            </section>
          </div>

          <aside aria-label="主题导航" className="lg:sticky lg:top-6 lg:self-start">
            <h2 className="font-kai text-xl text-ink">五大题域</h2>
            <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {cultureTopics.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/culture/${item.id}`}
                    aria-current={item.id === topic.id ? 'page' : undefined}
                    className="flex min-h-11 items-baseline justify-between gap-3 py-2 text-sm text-ink-soft hover:text-seal aria-[current=page]:font-medium aria-[current=page]:text-seal"
                  >
                    <span>
                      <span aria-hidden="true" className="mr-2 font-kai text-xs text-ink-faint">
                        {item.ordinal}
                      </span>
                      {item.title}
                    </span>
                    <span className="shrink-0 font-kai text-xs text-ink-faint">
                      {(readings[item.id as keyof typeof readings] ?? []).length}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <nav aria-label="相邻主题" className="mt-6 flex flex-wrap gap-3 text-sm">
              {prev && (
                <Link href={`/culture/${prev.id}`} className="text-ink-soft hover:text-seal">
                  ← {prev.title}
                </Link>
              )}
              {next && (
                <Link href={`/culture/${next.id}`} className="text-ink-soft hover:text-seal">
                  {next.title} →
                </Link>
              )}
            </nav>
          </aside>
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
          <Link href="/culture" className="text-ink-soft underline underline-offset-4 hover:text-seal">
            ← 返回传统文化
          </Link>
          <Link href="/regional-arts" className="text-ink-soft hover:text-seal">
            看各地技艺 →
          </Link>
        </footer>
      </PageContainer>
      <Footer />
    </>
  );
}
